"""Optional developer test: real Chromium Web Audio decoding, synthetic media fixtures.
Requires playwright, Chromium and ffmpeg on the test machine only."""
from pathlib import Path
import tempfile, subprocess, base64, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
source=(root/'app.js').read_text(); actual=source[source.index('async function resample('):source.index('function merge(')]
def ff(*args):subprocess.run(['ffmpeg','-loglevel','error','-y',*map(str,args)],check=True)
with tempfile.TemporaryDirectory() as td:
 p=Path(td);wav=p/'tone.wav';mp4=p/'tone.mp4';webm=p/'tone.webm';silent=p/'no-audio.mp4'
 ff('-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=2','-c:a','pcm_s16le',wav)
 for out,v,a in [(mp4,'libx264','aac'),(webm,'libvpx','libopus')]:ff('-f','lavfi','-i','color=c=blue:s=160x90:r=15:d=2','-i',wav,'-c:v',v,'-pix_fmt','yuv420p','-c:a',a,'-shortest',out)
 ff('-f','lavfi','-i','color=c=blue:s=160x90:r=15:d=1','-c:v','libx264','-pix_fmt','yuv420p','-an',silent)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox']);page=browser.new_page();page.set_content('<button>Decode test</button>');page.add_script_tag(content=actual+'\nwindow.decodeMedia=decode;');page.locator('button').click()
  def run(data,name):return page.evaluate('''async ([b64,name])=>{const f=new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],name);try{const a=await window.decodeMedia(f);return {samples:a.length,rms:Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length)}}catch(e){return {error:e.message}}}''',[base64.b64encode(data).decode(),name])
  for f in [wav,mp4,webm]:
   r=run(f.read_bytes(),f.name);assert 'error' not in r,(f.name,r);assert 31000<=r['samples']<=35000 and r['rms']>.02,(f.name,r);print('PASS native Chromium decoding:',f.name,r)
  for data,name in [(silent.read_bytes(),silent.name),(b'bad media','corrupt.mp4'),(b'','empty.wav')]:
   r=run(data,name);assert 'error' in r,(name,r);print('PASS expected error:',name,r['error'])
  browser.close()
