// Small mono packets let the UI exclude pauses/seeks before submitting audio.
class PandaVideoPCM extends AudioWorkletProcessor {
  constructor() {
    super(); this.size = Math.max(128, Math.round(sampleRate / 4));
    this.buffer = new Float32Array(this.size); this.offset = 0;
    this.port.onmessage = event => {
      if (event.data?.type === 'flush' && this.offset) {
        const audio = this.buffer.slice(0, this.offset);
        this.port.postMessage({audio, sampleRate, final: true}, [audio.buffer]);
        this.buffer = new Float32Array(this.size); this.offset = 0;
      }
    };
  }
  process(inputs, outputs) {
    for (const output of outputs) for (const channel of output) channel.fill(0);
    const channels = inputs[0];
    if (!channels?.length) return true;
    for (let i = 0; i < channels[0].length; i++) {
      let value = 0;
      for (const channel of channels) value += channel[i] || 0;
      this.buffer[this.offset++] = value / channels.length;
      if (this.offset === this.size) {
        this.port.postMessage({audio: this.buffer, sampleRate}, [this.buffer.buffer]);
        this.buffer = new Float32Array(this.size); this.offset = 0;
      }
    }
    return true;
  }
}
registerProcessor('panda-video-pcm', PandaVideoPCM);
