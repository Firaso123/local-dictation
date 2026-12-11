const $=id=>document.getElementById(id);
const models=[
 {name:'Tiny.en',id:'onnx-community/whisper-tiny.en',params:'39 M',size:41,ram:'4 GB',gpu:'1 GB',quality:'Basic',note:'Fastest tier. Good for quick notes; more errors with noise or technical vocabulary.'},
 {name:'Base.en',id:'onnx-community/whisper-base.en',params:'74 M',size:77,ram:'4–8 GB',gpu:'2 GB',quality:'Good',note:'Recommended starting point for everyday English dictation.'},
 {name:'Small.en',id:'onnx-community/whisper-small.en',params:'244 M',size:249,ram:'8 GB',gpu:'3 GB',quality:'Higher',note:'Better candidate for technical vocabulary and varied accents; slower.'},
 {name:'Medium.en',id:'Xenova/whisper-medium.en',params:'769 M',size:776,ram:'16 GB',gpu:'5 GB',quality:'Highest tier',note:'Most demanding option here. Browser memory limitations may prevent loading.'}
];
const key=m=>'dictation-model-v1-'+m.id.replaceAll('/','--');
const chosen=()=>models[Number($('model').value)];
const backend=()=>$('backend').value;
let worker,seq=0,pending=new Map(),loaded=null,busy=false,recording=false,paused=false,draining=false,stream,ctx,node,source,mute,parts=[],partLen=0,queue=Promise.resolve(),queued=0,firstClip=null,cacheInfo=new Map(),results={},benchmarkLabel='',pwaEvent,activeTranscriptions=0,fileActive=false;
const safely=(fn,fallback)=>{try{return fn()}catch{return fallback}};
const read=(k,fallback)=>safely(()=>JSON.parse(localStorage.getItem(k))??fallback,fallback);
const write=(k,v)=>safely(()=>localStorage.setItem(k,JSON.stringify(v)));
const seconds=n=>Number.isFinite(n)?n.toFixed(1)+' s':'—';
const score=r=>Math.max(1,Math.min(100,Math.round(100*r.audioSeconds/Math.max(.001,r.seconds))));
function dictationState({recording,paused,draining,queued,activeTranscriptions,fileActive}){
 const listening=recording&&!paused;
 if(activeTranscriptions>0)return {label:listening?'Listening · transcribing…':'Transcribing…',animate:true};
 if(queued>0||draining)return {label:listening?'Listening · preparing audio…':'Processing remaining audio…',animate:true};
 if(fileActive)return {label:'Preparing audio file…',animate:true};
 if(listening)return {label:'Listening…',animate:true};
 if(recording&&paused)return {label:'Paused',animate:false};
 return null;
}
function updateDictationIndicator(){
 const state=dictationState({recording,paused,draining,queued,activeTranscriptions,fileActive});
 const indicator=$('dictationIndicator');
 indicator.hidden=!state;
 indicator.classList.toggle('animating',!!state?.animate);
 const label=$('dictationLabel');if(label.textContent!==(state?.label||''))label.textContent=state?.label||'';
}
async function transcribeAudio(audio){
 activeTranscriptions++;updateDictationIndicator();
 try{return await rpc('transcribe',{audio});}
 finally{activeTranscriptions--;updateDictationIndicator();}
}
function status(id,msg,error=false){$(id).textContent=msg;$(id).classList.toggle('err',error);}
function showError(id,e){status(id,e?.message||String(e),true);}
function rpc(action,extra={},onProgress){if(!worker){worker=new Worker('./worker.js',{type:'module'});worker.onmessage=({data:m})=>{const p=pending.get(m.id);if(!p)return;if(m.type==='progress'){p.onProgress?.(m.progress);return;}pending.delete(m.id);m.type==='error'?p.reject(Error(m.message)):p.resolve(m);};worker.onerror=e=>{for(const p of pending.values())p.reject(Error(e.message||'Inference worker failed'));pending.clear();worker.terminate();worker=null;loaded=null;render();};}return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject,onProgress});worker.postMessage({id,action,...extra});});}
async function inspectCache(){try{const names=await caches.keys();for(const m of models){const name=key(m);if(!names.includes(name)){cacheInfo.set(m.id,{count:0,ready:false});continue;}const c=await caches.open(name),entries=await c.keys();const urls=entries.map(e=>decodeURIComponent(e.url));const ready=urls.some(x=>x.includes('encoder_model_quantized.onnx'))&&urls.some(x=>x.includes('decoder_model_merged_quantized.onnx'))&&urls.some(x=>x.includes('config.json'))&&urls.some(x=>x.includes('tokenizer.json'))&&read('ready:'+m.id,false);cacheInfo.set(m.id,{count:entries.length,ready});}if(navigator.storage?.estimate){const s=await navigator.storage.estimate();$('storage').textContent=`Site storage: ${((s.usage||0)/1e6).toFixed(0)} MB · estimated quota: ${((s.quota||0)/1e9).toFixed(1)} GB`;}}catch(e){status('storage','Storage unavailable: '+e.message,true);}await updatePersistence();render();}
async function updatePersistence(){const button=$('persist');if(!navigator.storage?.persist||!navigator.storage?.persisted){button.disabled=true;status('persistStatus','Persistent storage is not supported in this browser.');return;}try{const granted=await navigator.storage.persisted();button.disabled=granted;button.textContent=granted?'Persistent storage granted':'Request persistent storage';status('persistStatus',granted?'Protected against routine automatic eviction.':'Standard browser storage · may be evicted under storage pressure.');}catch(e){showError('persistStatus',e);}}
function render(){updateDictationIndicator();const m=chosen();if(!m)return;const info=cacheInfo.get(m.id)||{};const locked=busy||recording||draining;const isLoaded=loaded?.id===m.id&&loaded?.backend===backend();$('spec').innerHTML=`<div class="spec"><div class="tile"><span>Parameters</span><strong>${m.params}</strong></div><div class="tile"><span>Weights (q8)</span><strong>~${m.size} MB</strong></div><div class="tile"><span>System RAM*</span><strong>${m.ram}</strong></div><div class="tile"><span>Backend</span><strong>CPU</strong></div></div><div class="callout"><b>${m.quality} accuracy tier</b><br>${m.note}<br><small>*Estimated planning guidance, not a certified minimum.</small></div><p class="note"><a href="https://huggingface.co/${m.id}/tree/main/onnx" target="_blank" rel="noreferrer">Model files / source ↗</a></p>`;
 $('model').disabled=$('backend').disabled=locked;$('installModel').disabled=locked||isLoaded;$('installModel').textContent=isLoaded?'Loaded':info.ready?'Load cached model':'Download & load';$('remove').disabled=locked||!info.count;$('start').disabled=locked||!isLoaded;$('pause').disabled=!recording;$('pause').textContent=paused?'Resume':'Pause';$('stop').disabled=!recording;$('chunk').disabled=locked;$('transcribe').disabled=locked||!isLoaded||!$('file').files.length;$('benchmark').disabled=locked||!models.some(x=>cacheInfo.get(x.id)?.ready)||!($('file').files.length||firstClip);$('benchOne').disabled=locked||!info.ready||!($('file').files.length||firstClip);$('loaded').textContent=loaded?`${models.find(x=>x.id===loaded.id)?.name} · ${loaded.backend.toUpperCase()}`:'No model loaded';$('start').classList.toggle('active',recording);
 $('results').innerHTML=models.map(x=>{const r=results[x.id],i=cacheInfo.get(x.id);return `<div class="modelrow"><b>${x.name}</b><span>${i?.ready?'Cached':i?.count?'Partial':'Not cached'}</span><div><div class="track"><i style="width:${r?score(r):0}%"></i></div><small>${r?score(r)+'%':'Not tested'}</small></div><span class="mono">${r?(r.audioSeconds/r.seconds).toFixed(2)+'×':'—'}</span><span class="mono">${r?seconds(r.seconds):'—'}</span></div>`;}).join('');}
function network(){ $('network').textContent=navigator.onLine?'Network available':'Offline · local only'; }window.addEventListener('online',network);window.addEventListener('offline',network);network();
// Hard reloads can bypass service-worker control. Model weights use their own
// cache; allow local inference, but do not claim the shared runtime is cached.
function waitForController(sw,active,timeout=2000){
 if(sw.controller)return Promise.resolve(true);
 return new Promise(resolve=>{
  let timer;
  const finish=()=>{clearTimeout(timer);sw.removeEventListener('controllerchange',changed);resolve(!!sw.controller);};
  const changed=()=>{if(sw.controller)finish();};
  sw.addEventListener('controllerchange',changed);
  timer=setTimeout(finish,timeout);
  if(sw.controller){finish();return;}
  try{active?.postMessage({type:'CLAIM_CLIENTS'});}catch{}
 });
}
const shellReady=(async()=>{
 if(!window.isSecureContext){status('offline','Use HTTPS or localhost',true);return false;}
 if(!('serviceWorker'in navigator)){status('offline','Offline shell unavailable · online setup only',true);return true;}
 const sw=navigator.serviceWorker;
 try{
  const reg=await sw.register('./sw.js',{updateViaCache:'none'});
  const ready=await Promise.race([sw.ready,new Promise(resolve=>setTimeout(()=>resolve(null),5000))]);
  const controlled=await waitForController(sw,ready?.active||reg.active);
  status('offline',controlled?'Offline shell ready':'Online setup only · normal reload for offline caching',!controlled);
  sw.addEventListener('controllerchange',()=>status('offline','App updated · normal reload recommended'));
  return true;
 }catch(e){status('offline','Offline shell unavailable: '+e.message,true);return true;}
})();
for(const [i,m] of models.entries())$('model').add(new Option('Whisper '+m.name,i));$('model').value=String(read('modelChoice',1));if(!chosen())$('model').value='1';$('backend').value='wasm';write('backendChoice','wasm');
(async()=>{
 let gpu=false;try{gpu=!!(navigator.gpu&&await navigator.gpu.requestAdapter());}catch{}
 $('device').textContent=`${navigator.hardwareConcurrency||'?'} logical CPU cores · ${navigator.deviceMemory?'~'+navigator.deviceMemory+' GB device RAM (browser estimate)':'RAM not exposed'} · WebGPU ${gpu?'detected; disabled pending validation':'not available'}`;
 render();
})();
function selectionChanged(){write('modelChoice',Number($('model').value));write('backendChoice',backend());const i=cacheInfo.get(chosen().id);status('modelStatus',i?.ready?'Model cached. Load it to start.':i?.count?'Partial cache. Download again to complete.':'Not downloaded.');$('downloadBar').style.width='0%';render();}
$('model').onchange=$('backend').onchange=selectionChanged;
async function load(m,b){if(loaded?.id===m.id&&loaded.backend===b)return;if(!await shellReady)throw Error('Open via localhost or HTTPS.');if(b!=='wasm')throw Error('WebGPU is temporarily disabled pending validation.');loaded=null;render();const progress=new Map();let total=0;status('modelStatus',`Loading ${m.name} (${b})…`);$('downloadBar').style.width='0%';await rpc('load',{model:m.id,backend:b},p=>{if(p.file&&['initiate','download','progress','done'].includes(p.status)){if(p.status==='progress'||p.status==='done'){const old=progress.get(p.file)||{};progress.set(p.file,{loaded:p.loaded??(p.status==='done'?old.total:old.loaded)??0,total:p.total??old.total??0});}total=[...progress.values()].reduce((s,x)=>s+x.loaded,0);const pct=Math.min(99,Math.round(total/(m.size*1e6)*100));$('downloadBar').style.width=pct+'%';$('downloadTrack').setAttribute('aria-valuenow',pct);$('downloadDetail').textContent=`${p.file} · ${(total/1e6).toFixed(1)} MB reported`;}});loaded={id:m.id,backend:b};write('ready:'+m.id,true);$('downloadBar').style.width='100%';$('downloadTrack').setAttribute('aria-valuenow',100);$('downloadDetail').textContent='Model loaded into memory.';status('modelStatus',`${m.name} ready on ${b.toUpperCase()}.`);status('activity','Ready to record or transcribe a file.');await inspectCache();}
$('installModel').onclick=async()=>{busy=true;render();try{await load(chosen(),backend());}catch(e){showError('modelStatus',e);status('activity','Model loading failed. Try CPU, a smaller model, or reconnect.');}finally{busy=false;await inspectCache();}};
$('remove').onclick=async()=>{const m=chosen();if(!confirm(`Remove cached ${m.name} files from this browser?`))return;busy=true;render();try{if(loaded?.id===m.id){await rpc('unload');loaded=null;}await caches.delete(key(m));write('ready:'+m.id,false);status('modelStatus',`${m.name} removed.`);$('downloadBar').style.width='0%';}catch(e){showError('modelStatus',e);}finally{busy=false;await inspectCache();}};
$('persist').onclick=async()=>{try{const ok=await navigator.storage.persist();await inspectCache();if(!ok)status('persistStatus','Browser did not grant persistence; cached data can still be used.');}catch(e){showError('persistStatus',e);}};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();pwaEvent=e;$('pwa').hidden=false;});$('pwa').onclick=async()=>{if(pwaEvent){await pwaEvent.prompt();pwaEvent=null;$('pwa').hidden=true;}};
function updateWords(){const t=$('text').value.trim();$('words').textContent=(t?t.split(/\s+/).length:0)+' words';} $('text').value=read('draft','');$('text').oninput=()=>{updateWords();write('draft',$('text').value);};updateWords();
function append(t){t=t.trim();if(t){const el=$('text');const bottom=el.scrollTop+el.clientHeight>=el.scrollHeight-50;const scroll=el.scrollTop;const editing=document.activeElement===el;const start=el.selectionStart,end=el.selectionEnd,direction=el.selectionDirection;const addition=(el.value&&!/\s$/.test(el.value)?' ':'')+t;el.setRangeText(addition,el.value.length,el.value.length,'preserve');if(editing)el.setSelectionRange(start,end,direction);el.dispatchEvent(new Event('input'));el.scrollTop=editing||!bottom?scroll:el.scrollHeight;}}
function metrics(r){$('speed').textContent=score(r)+'%';$('factor').textContent=(r.audioSeconds/Math.max(.001,r.seconds)).toFixed(2)+'× real-time';$('audioTime').textContent=seconds(r.audioSeconds);$('processTime').textContent=seconds(r.seconds);$('lag').textContent=r.seconds>r.audioSeconds?seconds(r.seconds-r.audioSeconds)+' slower than audio':'Faster than or at real-time';}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('text').value);status('activity','Transcript copied.');}catch{ $('text').select();status('activity','Select and copy the transcript manually.');}};
$('save').onclick=()=>{const url=URL.createObjectURL(new Blob([$('text').value],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='transcript-'+new Date().toISOString().slice(0,10)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};$('clear').onclick=()=>{if(confirm('Clear the transcript?')){$('text').value='';$('text').dispatchEvent(new Event('input'));}};
async function resample(a,rate){if(rate===16000)return a;const c=new OfflineAudioContext(1,Math.max(1,Math.round(a.length*16000/rate)),16000),b=c.createBuffer(1,a.length,rate);b.copyToChannel(a,0);const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start();return (await c.startRendering()).getChannelData(0);}
async function decode(file){const ac=new AudioContext();try{const b=await ac.decodeAudioData(await file.arrayBuffer());const mono=new Float32Array(b.length);for(let n=0;n<b.numberOfChannels;n++){const c=b.getChannelData(n);for(let i=0;i<mono.length;i++)mono[i]+=c[i]/b.numberOfChannels;}return await resample(mono,b.sampleRate);}finally{await ac.close();}}
function merge(arr,n){const a=new Float32Array(n);let at=0;for(const p of arr){a.set(p,at);at+=p.length;}return a;}
function hasSignal(audio){if(!audio.length)return false;let sum=0;for(const x of audio)sum+=x*x;return Math.sqrt(sum/audio.length)>=.0015;}
function enqueue(a,rate){if(a.length/rate<.25)return;queued++;updateDictationIndicator();status('activity',`${paused?'Paused':recording?'Recording':'Finishing'} · ${queued} chunk(s) queued`);queue=queue.then(async()=>{const audio=await resample(a,rate);if(!hasSignal(audio))return;if(!firstClip&&audio.length>=16000)firstClip=audio.slice(0,240000);const r=await transcribeAudio(audio);append(r.text);metrics(r);}).catch(e=>showError('activity',e)).finally(()=>{queued--;if(queued)status('activity',`${queued} chunk(s) queued`);else if(recording)status('activity',paused?'Paused':'Listening…');render();});}
function flush(){if(partLen&&ctx){enqueue(merge(parts,partLen),ctx.sampleRate);parts=[];partLen=0;}}
function receive(a){if(!recording||paused)return;parts.push(a);partLen+=a.length;if(partLen>=ctx.sampleRate*Number($('chunk').value))flush();}
async function cleanup(){try{node?.disconnect();source?.disconnect();mute?.disconnect();}catch{}stream?.getTracks().forEach(t=>t.stop());if(ctx&&ctx.state!=='closed')await ctx.close();stream=ctx=node=source=mute=null;}
$('start').onclick=async()=>{if(!loaded)return;busy=true;render();try{stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});ctx=new AudioContext();await ctx.resume();source=ctx.createMediaStreamSource(stream);mute=ctx.createGain();mute.gain.value=0;mute.connect(ctx.destination);if(ctx.audioWorklet){await ctx.audioWorklet.addModule('./capture.js');node=new AudioWorkletNode(ctx,'local-capture');node.port.onmessage=e=>receive(e.data);}else{node=ctx.createScriptProcessor(4096,1,1);node.onaudioprocess=e=>receive(new Float32Array(e.inputBuffer.getChannelData(0)));}source.connect(node);node.connect(mute);parts=[];partLen=0;firstClip=null;recording=true;paused=false;status('activity','Listening…');}catch(e){await cleanup();showError('activity',e);}finally{busy=false;render();}};
$('pause').onclick=()=>{if(!recording)return;if(!paused){paused=true;flush();status('activity','Paused. Processing queued chunks.');}else{paused=false;status('activity','Listening…');}render();};
$('stop').onclick=async()=>{if(!recording)return;recording=false;paused=false;draining=true;flush();render();status('activity','Finishing remaining audio…');try{await cleanup();await queue;status('activity','Recording stopped.');}catch(e){showError('activity',e);}finally{draining=false;render();}};
$('file').onchange=render;$('transcribe').onclick=async()=>{const f=$('file').files[0];if(!f||!loaded)return;busy=true;fileActive=true;render();try{status('activity','Decoding audio locally…');const audio=await decode(f);if(!audio.length)throw Error('Audio is empty.');const clip=audio.slice(0,240000);firstClip=clip.length>=16000&&hasSignal(clip)?clip:null;const start=performance.now();for(let i=0;i<audio.length;i+=16000*120){status('activity',`Transcribing ${Math.min(100,Math.round(i/audio.length*100))}%…`);const r=await transcribeAudio(audio.slice(i,i+16000*120));append(r.text);metrics(r);}status('activity',`File complete · ${seconds((performance.now()-start)/1000)} processing.`);}catch(e){showError('activity',e);}finally{fileActive=false;busy=false;render();}};
async function benchmark(all){busy=true;render();const previous=loaded?{...loaded}:null;const b=backend(),list=all?models.filter(m=>cacheInfo.get(m.id)?.ready):[chosen()];results={};try{const f=$('file').files[0];status('benchStatus','Preparing benchmark audio…');const audio=f?(await decode(f)).slice(0,240000):firstClip;if(!audio||audio.length<16000)throw Error('Choose an audio file or capture at least one second of speech.');if(!hasSignal(audio))throw Error('Benchmark sample is silent. Choose a clip starting with speech.');benchmarkLabel=`${seconds(audio.length/16000)} · ${b.toUpperCase()} · ${f?f.name:'microphone clip'}`;for(const m of list){status('benchStatus',`Testing ${m.name} · ${benchmarkLabel}`);try{await load(m,b);results[m.id]=await rpc('benchmark',{audio});}catch(e){status('benchStatus',`${m.name} failed: ${e.message}`,true);results[m.id]=null;}render();}const done=Object.values(results).filter(Boolean).length;status('benchStatus',`${done}/${list.length} measured · ${benchmarkLabel}${done<list.length?' · some models failed':''}`,done<list.length);}catch(e){showError('benchStatus',e);}finally{if(previous&&(!loaded||previous.id!==loaded.id||previous.backend!==loaded.backend)){try{await load(models.find(x=>x.id===previous.id),previous.backend);}catch(e){showError('modelStatus',e);}}busy=false;render();}}
$('benchmark').onclick=()=>benchmark(true);$('benchOne').onclick=()=>benchmark(false);render();inspectCache().then(selectionChanged);
