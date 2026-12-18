// Sends PDF jobs to the PDF worker, one at a time.
let worker = null;
let nextId = 1;
const pending = new Map();
let queue = Promise.resolve();

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./pdf-worker.js', import.meta.url), { type: 'module' });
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

/** runPdf('merge', { files: [Uint8Array, ...] }) → { ok: true, result } | { ok: false, code } */
export function runPdf(op, args) {
  const job = queue.then(
    () =>
      new Promise((resolve) => {
        const id = nextId++;
        pending.set(id, resolve);
        getWorker().postMessage({ id, op, args });
      }),
  );
  queue = job.catch(() => {});
  return job;
}

export async function readBytes(file) {
  return new Uint8Array(await file.arrayBuffer());
}
