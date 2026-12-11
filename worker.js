const RUNTIME='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
let lib, pipe, active, chain=Promise.resolve();
const notify=(id,type,data={})=>postMessage({id,type,...data});
async function load(id,model,backend,storage='cache'){
  if(backend!=='wasm')throw Error('WebGPU disabled pending validation.');
  if(pipe && active===model+'|'+backend+'|'+storage)return;
  if(pipe){await pipe.dispose();pipe=null;active=null;}
  if(!lib)lib=await import(storage==='folder'?new URL('./api/runtime/transformers.min.js',self.location.href).href:RUNTIME);
  const {env,pipeline}=lib;
  env.allowLocalModels=storage==='folder';env.allowRemoteModels=storage!=='folder';env.useBrowserCache=false;env.useCustomCache=storage!=='folder';
  if(storage==='folder'){env.localModelPath=new URL('./api/model/',self.location.href).href;env.backends.onnx.wasm.wasmPaths=new URL('./api/runtime/',self.location.href).href;}
  else env.customCache=await caches.open('dictation-model-v1-'+model.replaceAll('/','--'));
  env.backends.onnx.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||1):1;
  pipe=await pipeline('automatic-speech-recognition',model,{device:backend,dtype:'q8',progress_callback:p=>notify(id,'progress',{progress:p})});
  active=model+'|'+backend+'|'+storage;
}
async function transcribe(audio){
  if(!pipe)throw Error('Load a model first.');
  const t=performance.now();
  const result=await pipe(audio,{chunk_length_s:30,stride_length_s:5,return_timestamps:false,do_sample:false});
  return {text:result.text||'',seconds:(performance.now()-t)/1000,audioSeconds:audio.length/16000};
}
self.onmessage=({data:m})=>{chain=chain.then(async()=>{try{
  if(m.action==='load'){await load(m.id,m.model,m.backend,m.storage);notify(m.id,'done');}
  else if(m.action==='unload'){if(pipe)await pipe.dispose();pipe=null;active=null;notify(m.id,'done');}
  else if(m.action==='transcribe'){notify(m.id,'done',await transcribe(m.audio));}
  else if(m.action==='benchmark'){await transcribe(m.audio.subarray(0,Math.min(m.audio.length,48000)));notify(m.id,'done',await transcribe(m.audio));}
  else throw Error('Unknown action');
}catch(e){notify(m.id,'error',{message:e?.message||String(e)});}});};
