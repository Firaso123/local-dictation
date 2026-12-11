// Pure helpers, also exercised by the Node tests.
export function rms(a){let s=0;for(const x of a)s+=x*x;return a.length?Math.sqrt(s/a.length):0;}
export function dbfs(a){return Math.max(-100,20*Math.log10(Math.max(a,1e-5)));}
export function cleanText(text){return text.replace(/\b(?:um+|uh+|erm+)\b[ ,]*/gi,'').replace(/\b([A-Za-z]+)(?:[ \t]+\1\b)+/gi,'$1').replace(/ {2,}/g,' ').replace(/ +([,.!?])/g,'$1').trim();}
export function endpoint(state,level,frames,rate,maxSeconds,pauseMs,enabled){
 const active=level>=.012;
 state.total+=frames;state.speech+=active?frames:0;state.silence=active?0:state.silence+frames;
 return state.total>=rate*maxSeconds||(enabled&&state.speech>=rate*.15&&state.silence>=rate*pauseMs/1000);
}

export function normalizeNumber(value,min,max,fallback){const n=String(value).trim()===''?NaN:Number(value);return Number.isFinite(n)?Math.min(max,Math.max(min,Math.round(n))):fallback;}
