"""Optional developer test using real Web Audio and a synthetic stereo MediaStream.
Does not invoke the operating system screen-sharing picker or Whisper inference.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
source=(root/'app.js').read_text()
connect=source[source.index('async function connectCapture('):source.index("$('mic').onchange=")]
# In isolated about:blank, a blob URL is needed for AudioWorklet; if unavailable,
# production connectCapture uses its ScriptProcessor fallback, also tested here.
worklet=(root/'capture.js').read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    page=browser.new_page()
    page.set_content('<button>Test synthetic stream</button><div id="micBar"></div><div id="micMeter"></div><span id="micDb"></span>')
    page.add_script_tag(content='''let ctx,stream,node,source,mute,captureMode='tab',captureEnded=false,recording=false,micTest=false,latestDiag={},received=[];const $=id=>document.getElementById(id);function receive(a){received.push(new Float32Array(a));}function stopRecording(){}function status(){};'''+connect.replace("'./capture.js'",'window.workletURL'))
    page.locator('button').click()
    result=page.evaluate('''async worklet=>{
        window.workletURL=URL.createObjectURL(new Blob([worklet],{type:'text/javascript'}));
        const gen=new AudioContext(),dest=gen.createMediaStreamDestination(),osc=gen.createOscillator(),gain=gen.createGain(),pan=gen.createStereoPanner();osc.frequency.value=440;gain.gain.value=.1;pan.pan.value=0.5;osc.connect(gain);gain.connect(pan);pan.connect(dest);osc.start();await gen.resume();
        stream=dest.stream;const tracks=stream.getTracks();let result;
        try{await connectCapture(stream);const implementation=ctx.audioWorklet?'AudioWorklet':'ScriptProcessor';await new Promise(r=>setTimeout(r,700));const samples=received.flatMap(a=>Array.from(a)),rms=Math.sqrt(samples.reduce((s,v)=>s+v*v,0)/samples.length);await cleanup();result={samples:samples.length,rms,implementation,stopped:tracks.every(t=>t.readyState==='ended')};}finally{osc.stop();await gen.close();URL.revokeObjectURL(window.workletURL);}return result;
    }''',worklet)
    assert result['samples']>4000 and .005<result['rms']<.2 and result['stopped'],result
    print('PASS native audio graph, synthetic stereo MediaStream, capture and cleanup:',result)
    browser.close()
