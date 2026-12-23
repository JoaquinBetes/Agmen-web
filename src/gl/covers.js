// Otras portadas posibles, para comparar en la página real: ?portada=torre o imposible.
// Cuando se elija una, las demás se borran.
import { make, put, fr, st, hash, G1, G2, G3, TAU } from './forms.js';

/** Torre: una rampa que sube en espiral, arco sobre arco, y arriba todavía no está terminada. */
export function tower(N, rnd) {
  const f = make(N), LV = 5.4, q = 0.8, K = 20, y0 = -1.02, H = 0.47; let c = 11;
  const rad = (t) => 0.98 * q ** t, hgt = (t) => y0 + (H * (1 - q ** t)) / (1 - q); // cada vuelta es más chica y más baja que la anterior
  for (let i = 0; i < N; i++) {
    let x, y, z, nx, ny, nz, t, w = rnd();
    do {
      c++; const u = fr(c * G1), v = fr(c * G2), k = Math.log(1 - fr(c * G3) * (1 - q ** (2 * LV))) / (2 * Math.log(q)), lv = Math.floor(k), T = Math.min(LV, lv + u), a = u * TAU, ca = Math.cos(a), sa = Math.sin(a);
      if (w < 0.66) { // muro, de una rampa a la de abajo
        const r = rad(T), top = hgt(T), low = T < 1 ? y0 - 0.02 : hgt(T - 1); y = low + v * (top - low); x = ca * r; z = sa * r; nx = ca; ny = 0.05; nz = sa;
        const m = Math.abs(fr(u * K) - 0.5) * 2, h = v; t = 0.86;
        const open = h > 0.1 && h < 0.72 && m < 0.6 && (h < 0.46 || Math.hypot(m / 0.6, (h - 0.46) / 0.26) < 1);
        if (open) t = m > 0.44 && ca * 0.6 + fr(u * K) > 0.5 ? 0.3 : 0; else if (h > 0.86) t = h > 0.93 ? 1 : 0.25; else if (h > 0.76 && h < 0.8) t = 0.2; else if (m > 0.86) t = 1; else if (Math.abs(fr(h * 9) - 0.5) > 0.44) t = 0.35;
        const gone = T - (LV - 1.15) - 0.55 * hash(Math.floor(u * K), lv) - 0.5 * v; if (gone > 0) t *= gone > 0.12 ? 0 : 0.5; // lo que falta
      } else { // la rampa
        const r = rad(T) + (rad(T + 1) - rad(T)) * v; y = hgt(T); x = ca * r; z = sa * r; nx = 0; ny = 1; nz = 0; t = v < 0.1 ? 1 : v < 0.16 ? 0.1 : 0.72 * (1 - 0.6 * st(0.5, 1, v)); if (T > LV - 1.1) t = 0;
      }
    } while (rnd() > 0.15 && t <= 0.001);
    put(f, i, x * 0.86, y * 0.86 + 0.1, z * 0.86, 0, nx, ny, nz, t);
  }
  return f;
}

/** Imposible: cuatro tramos que siempre suben y vuelven al mismo escalón. */
const RUN = [[1, 0, 6], [0, 1, 6], [-1, 0, 3], [0, -1, 3]], RISE = 3 / 18, UX = 0.866, UY = 0.5;
export function path() { const o = []; let x = 0, y = 0, i = 0; for (const [a, b, n] of RUN) for (let k = 0; k < n; k++) { o.push([x, y, i * RISE]); x += a; y += b; i++; } return o; }
const flat = (x, y, z) => [(x - y) * UX, (x + y) * UY - z];
const MID = [1.3, 3.35], SPAN = 5.0;
export const treads = () => path().map(([x, y, z]) => { const [a, b] = flat(x + 0.5, y + 0.5, z); return [(a - MID[0]) / SPAN, -(b - MID[1]) / SPAN]; });
export function loop(N) {
  const S = 1300, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = S; const k = S / 2 / SPAN / 1.02;
  const P = (p) => { const [a, b] = flat(...p); return [(a - MID[0]) * k + S / 2, (b - MID[1]) * k + S / 2]; };
  const poly = (ps, fill) => { x.fillStyle = fill; x.beginPath(); ps.map(P).forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  const g = (v) => { const h = Math.round(v * 255); return `rgb(${h},${h},${h})`; };
  const grad = (a, b, v, w) => { const [x0, y0] = P(a), [x1, y1] = P(b), q = x.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, g(v)); q.addColorStop(1, g(w)); return q; };
  x.fillStyle = g(0); x.fillRect(0, 0, S, S); const e = 0.045, DEEP = 1.55;
  path().map((p, i) => [p, i]).sort((a, b) => a[0][0] + a[0][1] - b[0][0] - b[0][1]).forEach(([[X, Y, Z]]) => {
    poly([[X, Y + 1, Z], [X + 1, Y + 1, Z], [X + 1, Y + 1, Z - DEEP], [X, Y + 1, Z - DEEP]], '#000'); poly([[X + 1, Y, Z], [X + 1, Y + 1, Z], [X + 1, Y + 1, Z - DEEP], [X + 1, Y, Z - DEEP]], '#000');
    poly([[X + e, Y + 1, Z - e], [X + 1, Y + 1, Z - e], [X + 1, Y + 1, Z - DEEP], [X + e, Y + 1, Z - DEEP]], grad([X, Y + 1, Z], [X, Y + 1, Z - DEEP], 0.62, 0.0));
    poly([[X + 1, Y + e, Z - e], [X + 1, Y + 1, Z - e], [X + 1, Y + 1, Z - DEEP], [X + 1, Y + e, Z - DEEP]], grad([X + 1, Y, Z], [X + 1, Y, Z - DEEP], 0.3, 0.0));
    poly([[X, Y, Z], [X + 1, Y, Z], [X + 1, Y + 1, Z], [X, Y + 1, Z]], '#000');
    poly([[X + e, Y + e, Z], [X + 1 - e, Y + e, Z], [X + 1 - e, Y + 1 - e, Z], [X + e, Y + 1 - e, Z]], grad([X, Y, Z], [X + 1, Y + 1, Z], 0.78, 1));
  });
  const d = x.getImageData(0, 0, S, S).data, f = make(N); let j = 0, i = 0;
  while (i < N) { j++; const a = fr(j * G1), b = fr(j * G2), t = d[((b * S | 0) * S + (a * S | 0)) * 4] / 255; if (t < 0.03) continue; put(f, i++, (a * 2 - 1) * 1.02, -(b * 2 - 1) * 1.02, 0, 0, 0, 0, 0, 0.7 * t ** 1.5); }
  return f;
}
