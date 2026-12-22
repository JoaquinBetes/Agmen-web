// Empaqueta el busto (posición, normal y oclusión) como módulo JS, para que cargue también en enlaces públicos.
import { readFileSync, writeFileSync } from 'node:fs';
const src = process.argv[2] ?? new URL('./bust.bin', import.meta.url);
const b = readFileSync(src), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const [n, m] = new Uint32Array(ab, 0, 2);
const nor = Int8Array.from(new Int16Array(ab, 8 + n * 6, n * 3), (v) => Math.round((v / 32767) * 127));
const out = Buffer.concat([Buffer.from(ab, 0, 8 + n * 6), Buffer.from(ab, 8 + n * 16, m * 2), Buffer.from(ab, 8 + n * 16 + m * 2, n), Buffer.from(nor.buffer)]);
writeFileSync(new URL('../src/gl/bust-data.js', import.meta.url), `export default '${out.toString('base64')}';\n`);
console.log(n, 'vértices', m / 3, 'caras', out.length, 'bytes');
