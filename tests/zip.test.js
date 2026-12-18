import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { zipFiles } from '../src/core/zip.js';

test('zip keeps every file and makes duplicate names unique', async () => {
  const blob = await zipFiles([
    { name: 'a.jpg', blob: new Blob(['one']) },
    { name: 'a.jpg', blob: new Blob(['two']) },
    { name: 'b.png', blob: new Blob(['three']) },
  ]);
  assert.equal(blob.type, 'application/zip');
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  assert.deepEqual(Object.keys(files).sort(), ['a (2).jpg', 'a.jpg', 'b.png']);
  assert.equal(strFromU8(files['a (2).jpg']), 'two');
});
