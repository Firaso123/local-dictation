class CaptureProcessor extends AudioWorkletProcessor {
  process(inputs,outputs){const x=inputs[0]?.[0];if(x?.length)this.port.postMessage(new Float32Array(x));return true;}
}
registerProcessor('local-capture',CaptureProcessor);
