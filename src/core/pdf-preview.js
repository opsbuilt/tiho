// Page thumbnails with pdf.js (Apache-2.0, Mozilla). Loaded only on pages that show previews.
// Previews are a convenience: if pdf.js can't draw a file, the tools still work without them.

let lib = null;

async function pdfjs() {
  if (!lib) {
    const [module, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
    module.GlobalWorkerOptions.workerSrc = worker.default;
    lib = module;
  }
  return lib;
}

/** openPreview(Uint8Array) → { count, render(index, maxPx) → canvas, destroy() } or null if it can't be read. */
export async function openPreview(bytes) {
  try {
    const { getDocument } = await pdfjs();
    // Copy: pdf.js takes over the buffer it is given. No eval, no scripts, nothing fetched from the network.
    const task = getDocument({ data: bytes.slice(), isEvalSupported: false, enableXfa: false, stopAtErrors: false });
    const doc = await task.promise;
    return {
      count: doc.numPages,
      async render(index, maxPx) {
        const page = await doc.getPage(index + 1);
        const base = page.getViewport({ scale: 1 });
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const scale = (maxPx * ratio) / Math.max(base.width, base.height);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        // 'print' draws without waiting for screen refreshes, so thumbnails also finish in a background tab.
        await page.render({ canvas, viewport, intent: 'print' }).promise;
        page.cleanup();
        return canvas;
      },
      /** Full-size page for export: dpi 72–300, white background, capped at maxPixels. → { canvas, limited } */
      async renderPage(index, dpi, maxPixels = 40e6) {
        const page = await doc.getPage(index + 1);
        const base = page.getViewport({ scale: 1 });
        let scale = dpi / 72;
        const limited = base.width * base.height * scale * scale > maxPixels;
        if (limited) scale = Math.sqrt(maxPixels / (base.width * base.height));
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        await page.render({ canvas, viewport, intent: 'print', background: '#ffffff' }).promise;
        page.cleanup();
        return { canvas, limited };
      },
      destroy: () => task.destroy(),
    };
  } catch {
    return null;
  }
}
