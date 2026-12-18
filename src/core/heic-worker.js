// Decodes HEIC/HEIF photos with libheif (LGPL-3.0), loaded at runtime from /vendor/libheif/ as a
// separate, unchanged file (see scripts/copy-vendor.js). Out: a JPG blob. Metadata is not copied.
// In:  { id, bytes: Uint8Array, quality }
// Out: { id, ok: true, blob, width, height } | { id, ok: false, code }
const MAX_PIXELS = 60e6;
let lib = null;

async function libheif() {
  if (!lib) {
    const url = new URL('/vendor/libheif/libheif-bundle.mjs', self.location.origin).href;
    const module = await import(/* @vite-ignore */ url);
    lib = module.default();
  }
  return lib;
}

const fail = (code) => Object.assign(new Error(code), { code });

self.onmessage = async (event) => {
  const { id, bytes, quality } = event.data;
  let images = [];
  try {
    const heif = await libheif().catch(() => {
      throw fail('failed');
    });
    const decoder = new heif.HeifDecoder();
    try {
      images = decoder.decode(bytes);
    } catch {
      throw fail('unreadable');
    }
    if (!images?.length) throw fail('unreadable');
    const image = images[0]; // the main picture; libheif applies the photo's rotation
    const width = image.get_width();
    const height = image.get_height();
    if (width * height > MAX_PIXELS) throw fail('tooManyPixels');
    const pixels = await new Promise((resolve, reject) =>
      image.display({ data: new Uint8ClampedArray(width * height * 4), width, height }, (data) => (data ? resolve(data) : reject(fail('unreadable')))),
    );
    const canvas = new OffscreenCanvas(width, height);
    canvas.getContext('2d').putImageData(new ImageData(pixels.data, width, height), 0, 0);
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    self.postMessage({ id, ok: true, blob, width, height });
  } catch (error) {
    self.postMessage({ id, ok: false, code: error?.code ?? 'failed' });
  } finally {
    for (const image of images ?? []) image.free?.();
  }
};
