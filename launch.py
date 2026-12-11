"""Loopback-only static server and allowlisted model/runtime file store. No pip dependencies."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit, unquote
from urllib.request import urlopen, Request
from urllib.error import HTTPError
import argparse, json, os, re, shutil, threading, webbrowser, tempfile

ROOT = Path(__file__).resolve().parent
MODELS = {'onnx-community/whisper-tiny.en', 'onnx-community/whisper-base.en', 'onnx-community/whisper-small.en', 'Xenova/whisper-medium.en'}
REQUIRED = {'config.json','tokenizer.json','tokenizer_config.json','preprocessor_config.json','onnx/encoder_model_quantized.onnx','onnx/decoder_model_merged_quantized.onnx'}
ALLOWED = REQUIRED | {'generation_config.json','special_tokens_map.json','added_tokens.json','normalizer.json','vocab.json','merges.txt','processor_config.json'}
STATIC = {'/','/index.html','/app.js','/worker.js','/capture.js','/core.js','/sw.js','/manifest.webmanifest','/icon.svg','/icon-192.png','/icon-512.png'}
CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/'
LOCK = threading.RLock()

def safe_path(*parts):
    p = ROOT.joinpath(*parts)
    if not p.resolve().is_relative_to(ROOT) or any(x.is_symlink() for x in [p,*p.parents] if x != ROOT and x.is_relative_to(ROOT)):
        raise ValueError('Unsafe file path')
    return p

def model_dir(model):
    if model not in MODELS: raise ValueError('Unknown model')
    return safe_path('models', *model.split('/'))

def inventory():
    out = {}
    for m in sorted(MODELS):
        d = model_dir(m)
        files = [p for p in d.rglob('*') if p.is_file() and not p.is_symlink() and p.name != '.ready' and not p.name.endswith(('.part','.missing'))] if d.exists() else []
        out[m] = {'count':len(files), 'bytes':sum(p.stat().st_size for p in files), 'ready':(d/'.ready').is_file() and all((d/f).is_file() and (d/f).stat().st_size>0 for f in REQUIRED)}
    return out

def download(url, dest):
    if dest.is_file() and dest.stat().st_size: return
    dest.parent.mkdir(parents=True,exist_ok=True)
    tmp = None
    try:
        with urlopen(Request(url,headers={'User-Agent':'LocalDictation/0.1.3','Accept-Encoding':'identity'}),timeout=120) as src:
            if urlsplit(src.geturl()).scheme != 'https': raise OSError('Unsafe download redirect')
            size = int(src.headers.get('Content-Length') or 0)
            if size > 1_500_000_000: raise OSError('File exceeds download limit')
            with tempfile.NamedTemporaryFile(dir=dest.parent,suffix='.part',delete=False) as f:
                tmp=Path(f.name); n=0
                while chunk:=src.read(1024*1024):
                    n+=len(chunk)
                    if n>1_500_000_000: raise OSError('File exceeds download limit')
                    f.write(chunk)
            if not n or (size and n!=size): raise OSError('Incomplete download')
            if dest.suffix=='.json': json.loads(tmp.read_text(encoding='utf-8'))
            os.replace(tmp,dest)
    finally:
        if tmp and tmp.exists(): tmp.unlink()

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(ROOT),**kwargs)
    def end_headers(self):
        self.send_header('Cross-Origin-Opener-Policy','same-origin')
        self.send_header('Cross-Origin-Embedder-Policy','require-corp')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Cache-Control','no-store')
        super().end_headers()
    def guess_type(self,path):
        if path.endswith(('.js','.mjs')): return 'text/javascript'
        if path.endswith('.wasm'): return 'application/wasm'
        if path.endswith('.webmanifest'): return 'application/manifest+json'
        return super().guess_type(path)
    def allowed(self,write=False):
        hosts={f'localhost:{self.server.server_port}',f'127.0.0.1:{self.server.server_port}'}
        host=self.headers.get('Host',''); origin=self.headers.get('Origin')
        ok=host in hosts and self.headers.get('Sec-Fetch-Site') not in ('cross-site','same-site') and (not origin or origin=='http://'+host)
        if write: ok=ok and self.headers.get('X-Local-Dictation')=='1' and origin=='http://'+host
        if not ok: self.send_error(403)
        return ok
    def reply(self,obj,code=200):
        b=json.dumps(obj).encode(); self.send_response(code);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
    def serve_asset(self,p):
        with p.open('rb') as f:
            self.send_response(200);self.send_header('Content-Type',self.guess_type(str(p)));self.send_header('Content-Length',str(p.stat().st_size));self.end_headers();shutil.copyfileobj(f,self.wfile,1024*1024)
    def do_GET(self):
        if not self.allowed(): return
        path=unquote(urlsplit(self.path).path)
        if path in STATIC: return super().do_GET()
        try:
            with LOCK:
                if path=='/api/storage': return self.reply({'api':1,'models':inventory(),'path':'./models/','runtimeBytes':sum(p.stat().st_size for p in safe_path('runtime').glob('*') if p.is_file())})
                if path.startswith('/api/model/'):
                    parts=path[len('/api/model/'):].split('/'); model='/'.join(parts[:2]); name='/'.join(parts[2:]); d=model_dir(model)
                    if name not in ALLOWED: return self.send_error(404)
                    p=safe_path('models',*model.split('/'),*name.split('/'))
                    missing=safe_path('models',*model.split('/'),*name.split('/')).with_name(p.name+'.missing')
                    if missing.exists() and name not in REQUIRED: return self.send_error(404)
                    try: download('https://huggingface.co/'+model+'/resolve/main/'+name,p)
                    except HTTPError as e:
                        if e.code==404 and name not in REQUIRED:
                            missing.parent.mkdir(parents=True,exist_ok=True);missing.touch()
                        raise
                    return self.serve_asset(p)
                if path.startswith('/api/runtime/'):
                    name=path[len('/api/runtime/'):]
                    if not (name in ('transformers.min.js','transformers.web.js') or re.fullmatch(r'ort-wasm-[a-zA-Z0-9._-]+\.(?:wasm|mjs|js)',name)): return self.send_error(404)
                    p=safe_path('runtime',name);download(CDN+name,p);return self.serve_asset(p)
                return self.send_error(404)
        except HTTPError as e: self.send_error(404 if e.code==404 else 502,'Upstream download failed')
        except ValueError: self.send_error(400,'Invalid path or file')
        except (BrokenPipeError,ConnectionResetError): pass
        except OSError as e: self.send_error(502,str(e))
    def do_HEAD(self):
        if self.allowed():
            if urlsplit(self.path).path in STATIC: super().do_HEAD()
            else: self.send_error(405)
    def do_POST(self):
        if not self.allowed(write=True): return
        path=urlsplit(self.path).path
        try:
            n=int(self.headers.get('Content-Length','0'))
            if n<0 or n>4096: return self.send_error(413)
            body=json.loads(self.rfile.read(n) or b'{}')
            with LOCK:
                if path=='/api/mark':
                    d=model_dir(body.get('model'))
                    if not all(safe_path('models',*body['model'].split('/'),*f.split('/')).is_file() and (d/f).stat().st_size>0 for f in REQUIRED): return self.reply({'error':'Model files incomplete'},409)
                    safe_path('models',*body['model'].split('/'),'.ready').write_text('q8\n');return self.reply({'ok':True})
                if path=='/api/remove':
                    d=model_dir(body.get('model'));shutil.rmtree(d) if d.exists() else None;return self.reply({'ok':True})
                if path=='/api/reset':
                    for m in MODELS:
                        d=model_dir(m);shutil.rmtree(d) if d.exists() else None
                    d=safe_path('runtime');
                    if d.exists():
                        for p in d.iterdir():
                            if p.is_file() and not p.is_symlink() and (p.name in ('transformers.min.js','transformers.web.js') or re.fullmatch(r'ort-wasm-[a-zA-Z0-9._-]+\.(?:wasm|mjs|js)',p.name)): p.unlink()
                    return self.reply({'ok':True})
                return self.send_error(404)
        except (ValueError,TypeError,AttributeError): self.send_error(400,'Invalid request')
        except OSError as e: self.reply({'error':str(e)},500)

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8766);parser.add_argument('--no-browser',action='store_true');args=parser.parse_args()
    try: server=ThreadingHTTPServer(('127.0.0.1',args.port),Handler)
    except OSError as e: raise SystemExit(f'Could not start: {e}. Close the previous launcher first.')
    url=f'http://localhost:{server.server_port}/';print('Local Dictation:',url,'\nKeep this window open. Ctrl+C to stop.',flush=True)
    if not args.no_browser: threading.Timer(.5,lambda:webbrowser.open(url)).start()
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()
if __name__=='__main__': main()
