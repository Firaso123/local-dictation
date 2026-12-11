class CaptureProcessor extends AudioWorkletProcessor {
  process(inputs){const channels=inputs[0];if(channels?.[0]?.length){const mono=new Float32Array(channels[0].length);for(const c of channels){for(let i=0;i<mono.length;i++)mono[i]+=c[i]/channels.length;}this.port.postMessage(mono);}return true;}
}
registerProcessor('local-capture',CaptureProcessor);
