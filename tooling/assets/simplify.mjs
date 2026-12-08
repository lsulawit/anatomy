// Build-time binary filter. Input: uint32 vertex/face/target counts, XYZ Float32s, uint32 indices.
import { readFileSync, writeFileSync } from 'node:fs';
import MeshoptSimplifier from './meshopt_simplifier.cjs';
const input = readFileSync(0);
const verts = input.readUInt32LE(0);
const faces = input.readUInt32LE(4);
const target = input.readUInt32LE(8);
const bytes = Uint8Array.from(input).buffer;
const pos = new Float32Array(bytes, 12, 3 * verts);
const indices = new Uint32Array(bytes, 12 + pos.byteLength, faces * 3);
await MeshoptSimplifier.ready;
// End the reduction if further contractions exceed 0.75% of this group's extent.
const [reduced] = MeshoptSimplifier.simplify(indices, pos, 3, 3 * target, 0.0075);
writeFileSync(1, Buffer.from(reduced.buffer, reduced.byteOffset, reduced.byteLength));
