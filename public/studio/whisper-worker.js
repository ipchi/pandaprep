// Pinned browser library, following Transformers.js' documented CDN installation.
// Audio inference stays in this worker; only model files are downloaded.
const LIBRARY = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
let pipelinePromise;
async function transcriber() {
  if (!pipelinePromise) pipelinePromise = (async () => {
    const {pipeline, env} = await import(LIBRARY);
    env.allowLocalModels = false;
    env.useBrowserCache = true;
    env.backends.onnx.wasm.numThreads = 1; // Also works without cross-origin isolation.
    env.backends.onnx.wasm.proxy = false;
    return pipeline('automatic-speech-recognition', 'onnx-community/whisper-tiny.en', {
      device: 'wasm', dtype: 'q8',
      progress_callback: progress => self.postMessage({type: 'progress', progress}),
    });
  })().catch(error => { pipelinePromise = null; throw error; });
  return pipelinePromise;
}
let queue = Promise.resolve();
self.addEventListener('message', event => {
  const {id, type, audio} = event.data || {};
  queue = queue.then(async () => {
    try {
      const pipe = await transcriber();
      if (type === 'init') { self.postMessage({type: 'ready', id}); return; }
      if (type !== 'transcribe' || !(audio instanceof Float32Array) || !audio.length || audio.length > 16000 * 30) throw Error('Invalid audio buffer');
      const result = await pipe(audio, {return_timestamps: true, max_new_tokens: 128});
      self.postMessage({type: 'result', id, text: result.text || '', chunks: result.chunks || []});
    } catch (error) {
      self.postMessage({type: 'error', id, message: String(error?.message || error)});
    }
  });
});
