// Expand the exact meshoptimizer buffers used by Open Anatomy 3D v0.1.0.
// This offline build helper is not shipped to the visitor's browser.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import MeshoptDecoder from './meshopt_decoder.cjs';

const [input, outputPrefix] = process.argv.slice(2);
if (!input || !outputPrefix) throw Error('Usage: node unpack-oa.mjs input.glb output-prefix');
const glb = await readFile(input);
const hash = createHash('sha1').update(`blob ${glb.length}\0`).update(glb).digest('hex');
const allowed = ['f173c5a08e93fb3eef85c64859680b94ad7c2aed', '53a6203083490251fd7bb6421f5698db9bccd4c9'];
if (!allowed.includes(hash)) throw Error(`Unknown source revision ${hash}`);
const length = glb.readUInt32LE(12);
const json = JSON.parse(glb.toString('utf8', 20, 20 + length));
const compressed = glb.subarray(28 + length);
const expanded = new Uint8Array(json.buffers[1].byteLength);
await MeshoptDecoder.ready;
for (const view of json.bufferViews) {
  const extension = view.extensions.EXT_meshopt_compression;
  if (view.buffer !== 1 || extension.buffer !== 0 || view.byteLength !== extension.count * extension.byteStride) {
    throw Error('Invalid compressed buffer range');
  }
  const source = compressed.subarray(extension.byteOffset, extension.byteOffset + extension.byteLength);
  const target = expanded.subarray(view.byteOffset, view.byteOffset + view.byteLength);
  MeshoptDecoder.decodeGltfBuffer(target, extension.count, extension.byteStride, source, extension.mode, extension.filter);
}
await writeFile(`${outputPrefix}.json`, JSON.stringify(json));
await writeFile(`${outputPrefix}.bin`, expanded);
