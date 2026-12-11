const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const app=read('app.js');
function getFunction(name,next){const a=app.indexOf('function '+name+'('),b=app.indexOf('function '+next+'(',a+1);assert.ok(a>=0&&b>a);return app.slice(a,b);}
test('JavaScript source parses',()=>{for(const f of ['app.js','worker.js','sw.js','capture.js'])new vm.Script(read(f),{filename:f});});
test('append preserves active selection and scroll',()=>{
 const el={value:'existing text',scrollTop:12,clientHeight:100,scrollHeight:100,selectionStart:2,selectionEnd:5,selectionDirection:'backward',setRangeText(s,a,b){this.value=this.value.slice(0,a)+s+this.value.slice(b);this.selectionStart=this.selectionEnd=this.value.length;this.scrollTop=99;},setSelectionRange(a,b,d){Object.assign(this,{selectionStart:a,selectionEnd:b,selectionDirection:d});},dispatchEvent(){}};
 const append=new Function('$','document','Event',getFunction('append','metrics')+'return append;')(()=>el,{activeElement:el},class {});
 append('new words');assert.equal(el.value,'existing text new words');assert.deepEqual([el.selectionStart,el.selectionEnd,el.selectionDirection,el.scrollTop],[2,5,'backward',12]);
});
test('silence check runs before saving benchmark sample',()=>{
 const hasSignal=new Function(getFunction('hasSignal','enqueue')+'return hasSignal;')();
 assert.equal(hasSignal(new Float32Array(16000)),false);assert.equal(hasSignal(new Float32Array(16000).fill(.01)),true);
 const enqueue=getFunction('enqueue','flush');assert.ok(enqueue.indexOf('if(!hasSignal(audio))return;')<enqueue.indexOf('firstClip=audio.slice'));
});
test('service worker retires only old shell caches and handles claim',async()=>{
 const handlers={},deleted=[];let claims=0;
 vm.runInNewContext(read('sw.js'),{URL,self:{registration:{scope:'https://example.test/local-dictation/'},addEventListener:(n,fn)=>handlers[n]=fn,clients:{claim:async()=>{claims++;}}},caches:{keys:async()=>['dictation-shell-v1','dictation-shell-v0.1.1','dictation-shell-v0.1.2','dictation-runtime-v1','dictation-model-v1-test','unrelated'],delete:async n=>deleted.push(n)}});
 let done;handlers.activate({waitUntil:p=>done=p});await done;assert.deepEqual(deleted,['dictation-shell-v1','dictation-shell-v0.1.1']);assert.equal(claims,1);
 handlers.message({data:{type:'CLAIM_CLIENTS'},waitUntil:p=>done=p});await done;assert.equal(claims,2);
});
test('claim helper resolves even when a hard reload bypasses control',async()=>{
 const wait=new Function('setTimeout','clearTimeout',getFunction('waitForController','selectionChanged').split('const shellReady=')[0]+'return waitForController;')(setTimeout,clearTimeout);
 let listener,claimed=0;
 const sw={controller:null,addEventListener:(n,fn)=>listener=fn,removeEventListener:()=>listener=null};
 assert.equal(await wait(sw,{postMessage(){claimed++;}},5),false);assert.equal(claimed,1);
 const p=wait(sw,{postMessage(){sw.controller={};listener();}},20);assert.equal(await p,true);
});
test('worker blocks GPU before fetching any runtime',async()=>{
 const messages=[];const self={};vm.runInNewContext(read('worker.js'),{self,postMessage:m=>messages.push(m)});
 self.onmessage({data:{id:1,action:'load',model:'test',backend:'webgpu'}});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(messages[0].type,'error');assert.match(messages[0].message,/temporarily disabled/);
});

test('dictation activity reflects real state without affecting transcript',()=>{
 const state=new Function(getFunction('dictationState','updateDictationIndicator')+'return dictationState;')();
 assert.equal(state({}),null);
 assert.equal(state({recording:true}).label,'Listening…');
 assert.equal(state({recording:true,activeTranscriptions:1}).label,'Listening · transcribing…');
 assert.equal(state({recording:true,paused:true}).animate,false);
 assert.equal(state({recording:true,paused:true,activeTranscriptions:1}).label,'Transcribing…');
 assert.equal(state({draining:true,queued:1}).label,'Processing remaining audio…');
 assert.equal(state({fileActive:true}).label,'Preparing audio file…');
 assert.equal(state({fileActive:true,activeTranscriptions:1}).label,'Transcribing…');
});
