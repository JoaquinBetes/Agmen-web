// Las figuras. Cada una dice dónde va cada punto de la multitud: el punto i es
// siempre el mismo, lo que cambia es su lugar.
// p = x, y, z y un dato propio · n = normal (cero: el tono ya viene resuelto) y tono/oclusión
const R = 0.75, YS = 0.5; // el arco: luz y arranque
export const TAU = Math.PI * 2;
export const G1 = 0.8191725133961645, G2 = 0.6710436067037893, G3 = 0.5497004779019703; // sucesión R3: pareja sin ser regular
export const fr = (x) => x - Math.floor(x);
const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const st = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hash = (x, y) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const make = (N) => ({ p: new Float32Array(N * 4), n: new Int8Array(N * 4) });
export const put = (f, i, x, y, z, w, nx, ny, nz, t) => {
  const k = i * 4; f.p[k] = x; f.p[k + 1] = y; f.p[k + 2] = z; f.p[k + 3] = w;
  f.n[k] = nx * 127; f.n[k + 1] = ny * 127; f.n[k + 2] = nz * 127; f.n[k + 3] = cl(t) * 127;
};

// relieve del muro: devuelve la altura en (x, y); -1 es el vano
const ramp3 = (a, b, x) => cl((x - a) / (b - a));
function relief(x, y) {
  const ax = Math.abs(x), r = Math.hypot(x, y - YS);
  if (y > YS ? r < R : ax < R) return -1;
  let h = 0;
  if (y >= YS && r < R + 0.3) { // arquivolta
    const q = r - R;
    h = 0.05 * ramp3(0, 0.025, q) - 0.03 * ramp3(0.07, 0.085, q) + 0.035 * ramp3(0.15, 0.17, q) + 0.03 * ramp3(0.22, 0.25, q) - 0.085 * ramp3(0.27, 0.3, q);
  }
  if (y < YS && y > YS - 0.13 && ax < R + 0.36) h = 0.07 - 0.05 * ramp3(YS - 0.05, YS - 0.09, y); // imposta
  if (y <= YS - 0.13 && ax < R + 0.3) { // pilar con tablero rehundido
    const dx = Math.min(ax - R - 0.05, R + 0.25 - ax), dy = Math.min(y + 0.78, YS - 0.2 - y);
    h = 0.04 - 0.035 * ramp3(0, 0.02, Math.min(dx, dy));
  }
  const top = YS + R; // clave
  if (y > top - 0.03 && y < top + 0.36 && ax < 0.1 + (y - top) * 0.14) h = 0.12 + 0.04 * Math.cos((x / 0.12) * 3);
  const dt = Math.hypot(ax - 1.1, y - 1.33); // tondo en la enjuta
  if (dt < 0.17) h = 0.05 * ramp3(0.17, 0.14, dt) - 0.05 * ramp3(0.115, 0.09, dt) + 0.06 * Math.sqrt(Math.max(0, 1 - (dt / 0.08) ** 2));
  if (y > 1.68) { // entablamento, dentículos y ático
    const q = y - 1.68;
    h = 0.03 + 0.03 * ramp3(0.07, 0.085, q) + 0.03 * ramp3(0.15, 0.165, q);
    if (q > 0.3 && q < 0.37) h = 0.04 + (fr(x / 0.09) < 0.58 ? 0.09 : 0);
    if (q >= 0.37) h = 0.16 + 0.08 * ramp3(0.37, 0.47, q) - 0.2 * ramp3(0.52, 0.55, q);
  }
  return h;
}
/** Tono 0..1 del muro, con luz rasante desde arriba a la derecha. */
function wallTone(x, y) {
  const h = relief(x, y); if (h < 0) return -1;
  const e = 0.012, hx = relief(x + e, y), hy = relief(x, y + e);
  let t = 0.4;
  const xc = 1.62, hw = 0.19, q = (Math.abs(x) - xc) * Math.sign(x) / hw; // media columna estriada
  if (Math.abs(q) < 1 && y < 1.56 && y > -0.86) {
    const nx = q + 0.32 * Math.sin(q * 19), nz = Math.sqrt(Math.max(0, 1 - q * q));
    t = cl(0.08 + 1.0 * Math.max(0, nx * 0.72 + nz * 0.5));
  } else if (Math.abs(q) < 1.35 && y < 1.68 && (y >= 1.56 || y < -0.86)) {
    t = 0.35 + 0.55 * fr(y * 14);
  } else {
    if (hx >= 0 && hy >= 0) t += cl(((h - hx) * 0.75 + (h - hy) * 0.85) / e * 0.5, -0.4, 0.62);
    if (h === 0) { // sillares
      const row = Math.floor(y / 0.21), u = x / 0.46 + (row & 1) * 0.5;
      const jy = Math.min(fr(y / 0.21), 1 - fr(y / 0.21)) * 0.21, jx = Math.min(fr(u), 1 - fr(u)) * 0.46;
      t = 0.27 + 0.26 * hash(Math.floor(u), row);
      if (Math.min(jx, jy) < 0.011) t *= 0.12;
    }
    if (y > YS && Math.hypot(x, y - YS) < R + 0.3) { const a = Math.atan2(y - YS, x) / (Math.PI / 17); if (Math.abs(fr(a) - 0.5) > 0.45) t *= 0.25; } // dovelas
  }
  t *= 0.72 + 0.56 * noise(x * 5 + 9, y * 5);
  const d = x * 0.5 + y * 0.42 + 0.35 + 0.18 * noise(x * 2, y * 2 + 5); // la sombra cae en diagonal
  return cl(t * (0.46 + 0.8 * st(-0.8, 0.4, d)));
}

/** 0 · Escalera: baja en espiral y cada vuelta es la anterior más chica, así que nunca termina.
 *  x = ángulo, y = hacia dónde mira, z = profundidad en vueltas, w = cada cuántas vueltas vuelve a empezar el punto (0: el brocal). */
export const Q = 0.62, STEPS = 24;
export function stairTone(a, z) { // a: 0..1 de una vuelta
  const k = Math.floor(a * STEPS), u = fr(a * STEPS), b = fr(z - a), c = fr(z - (k + 0.5) / STEPS); // b sigue la baranda; c, el escalón
  if (b > 0.8 && b < 0.862) return [1, 1]; // pasamanos
  if (b > 0.772 && b < 0.878) return [0, 0];
  if (b >= 0.878) { const g = Math.abs(fr(a * STEPS * 4) - 0.5) * 2, h = (b - 0.878) / 0.122; return [g < 0.3 + 0.16 * Math.cos(h * 9) ? 0.95 - 0.55 * h : 0, 1]; } // balaustres, en escorzo
  if (u < 0.055) return [0, 0]; // el filo de cada escalón
  return [(0.1 + 0.9 * st(0.0, 0.42, c)) * (1 - 0.8 * st(0.34, 1, u)) * (0.9 + 0.1 * hash(k, 2)), 0];
}
export function stair(N, rnd) {
  const f = make(N), J = 7, rho = (j) => (j < J ? Q ** (2 * j) : 0), acc = [];
  let s = 0, c = 0; for (let n = 1; n <= J; n++) { s += n * (rho(n - 1) - rho(n)); acc.push(s); }
  for (let i = 0; i < N; i++) {
    if (i % 29 === 0) { const e = rnd(); put(f, i, rnd(), 1.012 + 0.03 * e, 0, 0, 0, 0, 0, 1); continue; }
    const u = rnd() * s; let n = 0; while (acc[n] < u) n++; n++;
    let a, z, t; do { c++; a = fr(c * G1); z = fr(c * G2); t = stairTone(a, z); } while (fr(c * G3) > t[0]);
    put(f, i, a, t[1], z + Math.floor(rnd() * n), n, 0, 0, 0, 1);
  }
  return f;
}

/** La torre que tiene adentro la escalera. Unidad: el radio de la boca, que está en y = 0. T son vueltas de rampa hacia abajo;
 *  de -1 a 0 es la corona, que todavía no está terminada. */
export const TOWER = { g: 1.25, h: 0.6, turns: 5.4, arches: 20, out: 1.09, lip: 1.045 };
export const towerR = (T) => (T < 0 ? TOWER.lip : TOWER.out * TOWER.g ** T);
export const towerY = (T) => (-TOWER.h * (TOWER.g ** T - 1)) / (TOWER.g - 1);
export const crown = (T) => { // hasta dónde llega la corona
  if (T >= -0.6) return towerY(T); const k = Math.floor(fr(T) * TOWER.arches * 2);
  return T < -0.86 ? towerY(T + 1) + 0.03 : towerY(T + 1) + (towerY(T) - towerY(T + 1)) * cl((T + 0.9) / 0.3 + (hash(k, 4) - 0.5) * 0.5, 0.04, 1);
};
export function tower(N, rnd) {
  const f = make(N), { g, turns, arches } = TOWER, base = towerY(turns), a0 = g ** -2, a1 = g ** (2 * turns); let c = 11;
  for (let i = 0; i < N; i++) {
    const w = rnd(); let x, y, z, nx, ny, nz, t, tries = 0;
    do {
      c++; const T = Math.log(a0 + fr(c * G1) * (a1 - a0)) / (2 * Math.log(g)), v = fr(c * G2), u = fr(T), a = u * TAU, ca = Math.cos(a), sa = Math.sin(a);
      if (w < 0.56 || T < 0) { // muro, de una rampa a la de abajo
        const low = Math.max(base, towerY(T + 1)), top = towerY(T), r = towerR(T); y = low + v * (top - low); x = ca * r; z = sa * r; nx = ca; ny = 0.05; nz = sa;
        const m = Math.abs(fr(u * arches) - 0.5) * 2, h = v, jamb = fr(u * arches) > 0.5; t = 0.86;
        if (h > 0.1 && h < 0.72 && m < 0.6 && (h < 0.46 || Math.hypot(m / 0.6, (h - 0.46) / 0.26) < 1)) t = m > 0.46 && jamb ? 0.34 : 0;
        else if (h > 0.86) t = h > 0.93 ? 1 : 0.25; else if (h > 0.76 && h < 0.8) t = 0.2; else if (m > 0.86) t = 1; else if (Math.abs(fr(h * 9) - 0.5) > 0.44) t = 0.35;
        if (T < 0) { const e = crown(T); if (y > e) t = 0; else if (y > e - 0.035) t = 1; if (w > 0.74) { x *= 0.957; z *= 0.957; nx = -ca; nz = -sa; ny = 0; } } // la corona se ve también por dentro
      } else { // la rampa
        const r0 = T < 1 ? TOWER.lip : towerR(T - 1), r = towerR(T) + (r0 - towerR(T)) * v; y = towerY(T); x = ca * r; z = sa * r; nx = 0; ny = 1; nz = 0; t = v < 0.09 ? 1 : v < 0.15 ? 0.06 : Math.abs(fr(u * arches * 2) - 0.5) > 0.47 ? 0.15 : 0.85 * (1 - 0.72 * st(0.4, 1, v)); // losas, y sombra al pie del muro
      }
    } while (t <= 0.001 && ++tries < 12);
    put(f, i, x, y, z, 0, nx, ny, nz, t);
  }
  return f;
}

/** 1 · Agente: una esfera sola. */
export function sphere(N, rnd) {
  const f = make(N), j = 3.2 / Math.sqrt(N);
  for (let i = 0; i < N; i++) {
    const z = cl(1 - 2 * fr(i * G1) + (rnd() - 0.5) * 2 * j, -1, 1), a = TAU * (fr(i * G2) + (rnd() - 0.5) * j), r = Math.sqrt(1 - z * z), x = r * Math.cos(a), y = z, w = r * Math.sin(a);
    const lat = Math.asin(y) / (Math.PI / 12), lon = a / (Math.PI / 12); // meridianos y paralelos
    const g = Math.min(Math.abs(fr(lat + 0.5) - 0.5), Math.abs(fr(lon + 0.5) - 0.5) * r);
    put(f, i, x, y, w, 0, x, y, w, g < 0.035 ? 0.18 : 1);
  }
  return f;
}
/** 2 · Automatización: una cinta de una sola cara. La forma la calcula el shader. */
export function band(N) {
  const f = make(N);
  for (let i = 0; i < N; i++) {
    const t = fr(i * G1) * TAU, w = fr(i * G2) * 2 - 1, e = Math.abs(w);
    const tick = fr((t / TAU) * 96), rail = e > 0.9 || (e > 0.74 && e < 0.78);
    put(f, i, t, w, 0, 0, 0, 0, 1, rail ? 1 : e > 0.78 ? 0.12 : tick < 0.16 ? 0.16 : 0.8);
  }
  return f;
}
/** 3 · Enjambre: una esfera hecha de esferas, que a su vez están hechas de puntos. */
export function swarm(N, rnd) {
  const f = make(N), M = 92, s = [], j = 2.4 * Math.sqrt(M / N);
  for (let k = 0; k < M; k++) { const y = 1 - (2 * (k + 0.5)) / M, a = k * 2.399963, r = Math.sqrt(1 - y * y); s.push([r * Math.cos(a), y, r * Math.sin(a), 0.16 * (0.66 + 0.5 * hash(k, 3))]); }
  for (let i = 0; i < N; i++) {
    const u = fr(i * G1) * M, [cx, cy, cz, q] = s[Math.floor(u)], y = cl(1 - 2 * fr(u) + (rnd() - 0.5) * 2 * j, -1, 1), a = TAU * (fr(i * G2) + (rnd() - 0.5) * j), r = Math.sqrt(1 - y * y);
    const nx = r * Math.cos(a), nz = r * Math.sin(a), o = nx * cx + y * cy + nz * cz;
    put(f, i, cx * 0.86 + nx * q, cy * 0.86 + y * q, cz * 0.86 + nz * q, 0, nx, y, nz, 0.12 + 0.88 * st(-0.5, 0.5, o));
  }
  return f;
}
/** 4 · Página: una puerta que contiene una puerta. */
export function doors(N, rnd) {
  const f = make(N), S = 0.61, lv = [0.5, 0.26, 0.15, 0.09]; let c = 7;
  for (let i = 0; i < N; i++) {
    let u = rnd(), k = 0; while (k < 3 && u > lv[k]) { u -= lv[k]; k++; }
    const q = S ** k, sc = 0.7 * q, z0 = -k * 0.34, W = R + 0.36, H = 1.98; let x, y, z = 0, nx = 0, ny = 0, nz = 0, t;
    const w = rnd();
    if (w < 0.74) { do { c++; x = (fr(c * G1) - 0.5) * 2 * W; y = -1 + fr(c * G2) * (H + 1); t = wallTone(x, y); } while (t < 0); t = cl(t * 1.5); z = 0; } else if (w < 0.88) {
      c++; const a = fr(c * G1) * (Math.PI * R + 2 * (1 + YS)); z = -fr(c * G2) * 0.4;
      if (a < 1 + YS) { x = -R; y = -1 + a; nx = 1; } else if (a > 1 + YS + Math.PI * R) { x = R; y = -1 + (a - 1 - YS - Math.PI * R); nx = -1; } else { const g = Math.PI - (a - 1 - YS) / R; x = Math.cos(g) * R; y = YS + Math.sin(g) * R; nx = -Math.cos(g); ny = -Math.sin(g); } t = 1;
    } else { c++; x = (rnd() < 0.5 ? -1 : 1) * W; nx = Math.sign(x); y = -1 + fr(c * G1) * (H + 1); z = -fr(c * G2) * 0.4; t = 0.9; }
    // cada puerta apoya en el mismo piso que la anterior
    put(f, i, x * sc, -0.98 + (y + 1) * sc, z0 + z * sc, 0, nx, ny, nz, t);
  }
  return f;
}
/** 5 · Sistema: un anfiteatro. Muchos lugares y un solo centro. */
export function theatre(N, rnd) {
  const f = make(N), E = 0.84, H = 0.6; let c = 3;
  for (let i = 0; i < N; i++) {
    c++; const u = fr(c * G1), v = fr(c * G2), a = u * TAU, ca = Math.cos(a), sa = Math.sin(a), w = rnd(); let r, y, nx, ny, nz, t;
    if (w < 0.42) { // fachada: tres órdenes de arcos
      r = 1; const b = v * 3, lv = Math.min(2, Math.floor(b)), q = b - lv, n = u * 38, m = Math.abs(fr(n) - 0.5) * 2; y = (b / 3) * H; nx = ca; ny = 0; nz = sa; t = 1;
      const open = lv < 3 && q > 0.12 && q < 0.74 && m < 0.56 && (q < 0.5 || Math.hypot(m / 0.56, (q - 0.5) / 0.24) < 1);
      if (open) t = 0; else if (q > 0.86) t = q > 0.93 ? 1 : 0.35; else if (m > 0.8) t = 1; else t = 0.9;
    } else if (w < 0.5) { r = 0.9 + v * 0.1; y = H; nx = 0; ny = 1; nz = 0; t = 0.95; } else if (w < 0.88) { // gradas
      const q = Math.sqrt(0.2 + 0.8 * v), S = 13; r = 0.4 + 0.5 * ((q - 0.447) / 0.553); const k = ((r - 0.4) / 0.5) * S, s = Math.floor(k), d = k - s;
      y = 0.05 + (s / S) * (H - 0.08); if (d > 0.72) { y += ((d - 0.72) / 0.28 / S) * (H - 0.08); nx = -ca; ny = 0.2; nz = -sa; t = 0.3; } else { nx = 0; ny = 1; nz = 0; t = 0.9; }
      if (Math.abs(fr(u * 16) - 0.5) < 0.035 || s === 6) t *= 0.15;
    } else { r = 0.4 * Math.sqrt(v); y = 0.03; nx = 0; ny = 1; nz = 0; t = 0.62 + 0.3 * hash(Math.floor(r * 30), 1); }
    put(f, i, ca * r, y - 0.26, sa * r * E, 0, nx, ny, nz, t);
  }
  return f;
}
/** 6 · Columna en marcha que se bifurca. La forma la calcula el shader. w: rama. */
export function march(N, rnd) {
  const f = make(N), seen = Math.min(N, 7800);
  for (let i = 0; i < N; i++) {
    const g = Math.floor(i / 3), a = i % 3, u = fr(g * 0.6180339887) + (rnd() - 0.5) * 0.004;
    const v = (rnd() + rnd() + rnd() - 1.5) / 1.5;
    if (a === 0) put(f, i, u, v, a, hash(g, 1) < 0.5 ? -1 : 1, 0, 0, 0, i < seen ? 1 : 0);
    else { const k = (i - a) * 4; put(f, i, f.p[k], f.p[k + 1], a, f.p[k + 3], 0, 0, 0, i < seen ? 1 : 0); }
  }
  return f;
}
/** 7 · Ruido: la multitud sin rumbo. */
export function hum(N) {
  const f = make(N);
  for (let i = 0; i < N; i++) put(f, i, fr(i * G1) * 2 - 1, fr(i * G2) * 2 - 1, 0, 0, 0, 0, 0, 0.055);
  return f;
}
/** 8 · Un rostro. */
export async function face(N) {
  const s = atob((await import('./bust-data.js')).default), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  const [n, m] = new Uint32Array(b.buffer, 0, 2), P = new Int16Array(b.buffer, 8, n * 3), I = new Uint16Array(b.buffer, 8 + n * 6, m), A = new Uint8Array(b.buffer, 8 + n * 6 + m * 2, n), Q = new Int8Array(b.buffer, 8 + n * 7 + m * 2, n * 3);
  const F = m / 3, cdf = new Float32Array(F); let sum = 0;
  for (let k = 0; k < F; k++) {
    const a = I[k * 3] * 3, c = I[k * 3 + 1] * 3, d = I[k * 3 + 2] * 3, ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2];
    let ar = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 32767 ** 2; if ((P[a + 1] + P[c + 1] + P[d + 1]) / 98301 > 0.02) ar *= 2.6; // más gente en la cara
    cdf[k] = sum += ar;
  }
  const f = make(N);
  for (let i = 0; i < N; i++) {
    const u = fr(i * 0.6180339887498949) * sum; let lo = 0, hi = F - 1; while (lo < hi) { const h = (lo + hi) >> 1; if (cdf[h] < u) lo = h + 1; else hi = h; } const k = lo;
    let r = fr(i * G1), q = fr(i * G2); if (r + q > 1) { r = 1 - r; q = 1 - q; } const o = 1 - r - q, a = I[k * 3], c = I[k * 3 + 1], d = I[k * 3 + 2];
    const mix = (B, j) => B[a * 3 + j] * o + B[c * 3 + j] * r + B[d * 3 + j] * q; let nx = mix(Q, 0), ny = mix(Q, 1), nz = mix(Q, 2); const l = Math.hypot(nx, ny, nz) || 1;
    put(f, i, mix(P, 0) / 32767, mix(P, 1) / 32767, mix(P, 2) / 32767, 0, nx / l, ny / l, nz / l, (A[a] * o + A[c] * r + A[d] * q) / 255);
  }
  return f;
}
/** 9 · El nombre. x va de -1 a 1; devuelve también el alto y dónde va el punto rojo. */
export function word(N, text, font) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), S = 420;
  x.font = `${S}px ${font}`; const m = x.measureText(text), w = Math.ceil(m.width), dot = S * 0.2;
  c.width = w + dot; c.height = Math.ceil(S * 1.1); x.font = `${S}px ${font}`; x.fillText(text, 0, S * 0.8);
  const d = x.getImageData(0, 0, c.width, c.height).data, f = make(N), W = c.width; let k = 0, i = 0;
  while (i < N) {
    k++; const px = fr(k * G1) * W, py = fr(k * G2) * c.height; if (d[((py | 0) * W + (px | 0)) * 4 + 3] < 128) continue;
    put(f, i++, (px / W) * 2 - 1, -(py - S * 0.62) / (W / 2), 0, 0, 0, 0, 0, 0.62 - 0.46 * st(S * 0.2, S * 1.0, py));
  }
  return { ...f, dot: [((w + dot * 0.42) / W) * 2 - 1, -(S * 0.765 - S * 0.62) / (W / 2)] };
}
