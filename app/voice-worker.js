// Zamienia nagranie na tekst na tym komputerze. Z sieci pobiera się tylko model, za pierwszym razem.
import { env, pipeline } from "./voice/transformers.min.js";

env.allowLocalModels = false;
env.backends.onnx.wasm.wasmPaths = new URL("./voice/", import.meta.url).href;
env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.min(8, Math.ceil(navigator.hardwareConcurrency / 2)) : 1;

let ready = null;
function prepare(model) {
  const files = new Map();
  ready ??= pipeline("automatic-speech-recognition", model, {
    dtype: "q8",
    device: "wasm",
    progress_callback: (p) => {
      if (p.status !== "progress" || !p.total) return;
      files.set(p.file, p);
      let loaded = 0, total = 0;
      for (const f of files.values()) [loaded, total] = [loaded + f.loaded, total + f.total];
      postMessage({ type: "progress", loaded, total });
    },
  }).catch((error) => {
    ready = null; // następne kliknięcie spróbuje jeszcze raz
    throw error;
  });
  return ready;
}

onmessage = async ({ data }) => {
  try {
    const listen = await prepare(data.model);
    if (!data.sound) return postMessage({ type: "ready" });
    const { text } = await listen(data.sound, { language: data.language, task: "transcribe", chunk_length_s: 30, stride_length_s: 5 });
    postMessage({ type: "text", id: data.id, text });
  } catch (error) {
    postMessage({ type: "error", id: data.id, message: String(error?.message ?? error) });
  }
};
