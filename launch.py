from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import os, threading, webbrowser
os.chdir(Path(__file__).resolve().parent)
class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        self.send_header('Cross-Origin-Embedder-Policy', 'require-corp')
        super().end_headers()
    def guess_type(self, path):
        if path.endswith('.js'): return 'text/javascript'
        if path.endswith('.webmanifest'): return 'application/manifest+json'
        return super().guess_type(path)
url='http://localhost:8765/'
try:
    server=ThreadingHTTPServer(('127.0.0.1',8765),Handler)
except OSError as e:
    print('Could not start port 8765:', e, '\nIf already running, open',url)
    raise SystemExit(1)
print('Local Dictation:',url,'\nKeep this window open. Press Ctrl+C to stop.')
threading.Timer(.6,lambda:webbrowser.open(url)).start()
try: server.serve_forever()
except KeyboardInterrupt: pass
finally: server.server_close()
