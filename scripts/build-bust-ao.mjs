// Agrega un byte de oclusión ambiental por vértice al final de bust.bin
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { readFileSync, writeFileSync } from 'node:fs';
const f = new URL('./bust.bin', import.meta.url);
const b = readFileSync(f), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const [n, m] = new Uint32Array(ab, 0, 2);
const pos = Float32Array.from(new Int16Array(ab, 8, n * 3), (v) => v / 32767);
const nor = Float32Array.from(new Int16Array(ab, 8 + n * 6, n * 3), (v) => v / 32767);
const idx = new Uint16Array(ab, 8 + n * 16, m);
const g = new THREE.BufferGeometry();
g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx.slice(), 1));
const bvh = new MeshBVH(g), ray = new THREE.Ray(), N = new THREE.Vector3(), d = new THREE.Vector3(), ao = Buffer.alloc(n);
for (let i = 0; i < n; i++) {
  N.fromArray(nor, i * 3); let o = 0;
  for (let k = 0; k < 64; k++) {
    const u = (k + 0.5) / 64, t = k * 2.399963, r = Math.sqrt(1 - (1 - 2 * u) ** 2);
    d.set(r * Math.cos(t), 1 - 2 * u, r * Math.sin(t)).multiplyScalar(0.98).add(N).normalize();
    ray.origin.fromArray(pos, i * 3).addScaledVector(N, 0.006); ray.direction.copy(d);
    const h = bvh.raycastFirst(ray, THREE.DoubleSide); o += h ? Math.min(1, h.distance / 0.7) : 1;
  }
  ao[i] = Math.round((o / 64) * 255);
}
writeFileSync(f, Buffer.concat([b.subarray(0, 8 + n * 16 + m * 2), ao]));
console.log('ao', n);
