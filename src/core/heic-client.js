// Sends HEIC photos to the HEIC worker, one at a time (each photo needs a lot of memory).
let worker = null;
let nextId = 1;
const pending = new Map();
let queue = Promise.resolve();

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./heic-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (event) => {
      const { id, ...result } = event.data;
      pending.get(id)?.(result);
      pending.delete(id);
    };
    worker.onerror = () => {
      for (const resolve of pending.values()) resolve({ ok: false, code: 'failed' });
      pending.clear();
      worker?.terminate();
      worker = null;
    };
  }
  return worker;
}

/** decodeHeic(file, quality) → { ok, blob, width, height } | { ok: false, code } */
export function decodeHeic(file, quality) {
  const job = queue.then(async () => {
    const bytes = new Uint8Array(await file.arrayBuffer());
    return new Promise((resolve) => {
      const id = nextId++;
      pending.set(id, resolve);
      getWorker().postMessage({ id, bytes, quality }, [bytes.buffer]);
    });
  });
  queue = job.catch(() => {});
  return job;
}
