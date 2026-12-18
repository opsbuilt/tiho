// Packs result files into one ZIP (fflate, MIT). Images are already compressed: store them as they are.
import { zipSync } from 'fflate';
import { uniqueNames } from './image-math.js';

/** files: [{ name, blob }] → Blob (application/zip) */
export async function zipFiles(files) {
  const names = uniqueNames(files.map((f) => f.name));
  const entries = {};
  for (let i = 0; i < files.length; i++) {
    entries[names[i]] = [new Uint8Array(await files[i].blob.arrayBuffer()), { level: 0 }];
  }
  return new Blob([zipSync(entries)], { type: 'application/zip' });
}
