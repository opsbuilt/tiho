// Sends image jobs to the image worker, one at a time (keeps memory use low on phones).

let worker = null;
let nextId = 1;
const pending = new Map();
let queue = Promise.resolve();

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./image-worker.js', import.meta.url), { type: 'module' });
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

/**
 * processImage(file, { type: 'image/jpeg', quality: 0.8, resize?, crop? })
 * Resolves { ok: true, blob, srcWidth, srcHeight, width, height } or { ok: false, code }.
 */
export function processImage(file, op) {
  const job = queue.then(
    () =>
      new Promise((resolve) => {
        const id = nextId++;
        pending.set(id, resolve);
        getWorker().postMessage({ id, file, op });
      }),
  );
  queue = job.catch(() => {});
  return job;
}
