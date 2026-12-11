"""Run with python -m unittest discover -s tests. Local HTTP + simulated upstream data."""
import unittest, tempfile, pathlib, sys, threading, urllib.request, urllib.error, json, io
from unittest.mock import patch
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
import launch
class FakeResponse(io.BytesIO):
    def __init__(self,data=b'{}',length=None):
        super().__init__(data); self.headers={'Content-Length':str(len(data) if length is None else length)}
    def geturl(self): return 'https://huggingface.co/test'
class LauncherTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=pathlib.Path(self.tmp.name);self.old=launch.ROOT;launch.ROOT=self.root
        (self.root/'index.html').write_text('test page');(self.root/'private.txt').write_text('private')
        self.server=launch.ThreadingHTTPServer(('127.0.0.1',0),launch.Handler);self.url=f'http://127.0.0.1:{self.server.server_port}';threading.Thread(target=self.server.serve_forever,daemon=True).start()
        self.model='onnx-community/whisper-tiny.en'
    def tearDown(self): self.server.shutdown();self.server.server_close();launch.ROOT=self.old;self.tmp.cleanup()
    def get(self,path,headers={}): return urllib.request.urlopen(urllib.request.Request(self.url+path,headers=headers),timeout=4).read()
    def post(self,path,data,headers=None):
        h={'Origin':self.url,'X-Local-Dictation':'1','Content-Type':'application/json'} if headers is None else headers
        return json.loads(urllib.request.urlopen(urllib.request.Request(self.url+path,data=json.dumps(data).encode(),headers=h),timeout=4).read())
    def status(self,code,fn):
        with self.assertRaises(urllib.error.HTTPError) as c: fn()
        self.assertEqual(c.exception.code,code)
    def test_inventory_and_static_security(self):
        self.assertEqual(self.get('/'),b'test page');self.assertEqual(len(json.loads(self.get('/api/storage'))['models']),4)
        self.status(404,lambda:self.get('/private.txt'));self.status(403,lambda:self.get('/api/storage',{'Host':'evil.example'}));self.status(403,lambda:self.get('/api/storage',{'Sec-Fetch-Site':'cross-site'}));self.status(403,lambda:self.post('/api/reset',{},{}));self.status(400,lambda:self.get('/api/model/evil/model/config.json'))
    def test_download_mark_reuse_and_remove(self):
        self.status(409,lambda:self.post('/api/mark',{'model':self.model}));
        with patch.object(launch,'urlopen',side_effect=lambda *a,**k:FakeResponse()):
            for f in launch.REQUIRED:self.assertEqual(self.get('/api/model/'+self.model+'/'+f),b'{}')
        self.assertTrue(self.post('/api/mark',{'model':self.model})['ok']);self.assertTrue(json.loads(self.get('/api/storage'))['models'][self.model]['ready'])
        with patch.object(launch,'urlopen',side_effect=AssertionError('network must not be used')):self.assertEqual(self.get('/api/model/'+self.model+'/config.json'),b'{}')
        self.assertTrue(self.post('/api/remove',{'model':self.model})['ok']);self.assertFalse(launch.model_dir(self.model).exists())
    def test_atomic_failure_and_reset(self):
        with patch.object(launch,'urlopen',return_value=FakeResponse(b'{}',length=100)):
            self.status(502,lambda:self.get('/api/model/'+self.model+'/config.json'))
        self.assertFalse((launch.model_dir(self.model)/'config.json').exists());self.assertEqual(list(self.root.rglob('*.part')),[])
        with patch.object(launch,'urlopen',side_effect=lambda *a,**k:FakeResponse(b'export {}')):self.assertEqual(self.get('/api/runtime/transformers.min.js'),b'export {}')
        self.assertTrue(self.post('/api/reset',{})['ok']);self.assertFalse((self.root/'runtime'/'transformers.min.js').exists());self.assertTrue((self.root/'private.txt').exists())
    def test_symlink_rejected(self):
        d=self.root/'models';d.mkdir();(d/'onnx-community').symlink_to(self.root,target_is_directory=True);self.status(400,lambda:self.post('/api/remove',{'model':self.model}));self.assertTrue((self.root/'private.txt').exists())
if __name__=='__main__':unittest.main()
