// El punto que decide. Está hecho de lo mismo que la multitud, granos torcidos, pero juntos:
// quieto es un cuerpo que respira; cuando sale, los granos lo siguen en fila y se vuelven a reunir.
export const BOX = 320;
export function createRumbo(canvas, color) {
  const x = canvas.getContext('2d'), G = [], LINKS = 12, chain = Array.from({ length: LINKS }, () => null);
  let seed = 41; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 430; i++) {
    const loose = i > 290, u = r();
    G.push({
      a: r() * 6.2832, d: loose ? 0.9 + 1.7 * u * u : 1.08 * u ** 0.62, s: (loose ? 0.45 : 0.62) + 0.62 * r(), w: (r() - 0.5) * (loose ? 0.5 : 0.24), q: r() * 6.2832,
      lag: loose ? 0.25 + 0.75 * r() : r() ** 2.6, t: r() * 3.1416, e: 0.58 + 0.34 * r(),
    });
  }
  let dpr = 0;
  /** at: dónde está el rumbo · R: radio del cuerpo, en px */
  return (at, R, t, dt, still) => {
    const d = Math.min(devicePixelRatio || 1, 2); if (d !== dpr) { dpr = d; canvas.width = canvas.height = BOX * d; }
    chain[0] = at;
    for (let i = 1; i < LINKS; i++) { const b = chain[i - 1], c = chain[i]; if (!c || still) { chain[i] = [...b]; continue; } const k = 1 - Math.exp(-dt * 26); c[0] += (b[0] - c[0]) * k; c[1] += (b[1] - c[1]) * k; }
    x.setTransform(d, 0, 0, d, (BOX / 2) * d, (BOX / 2) * d); x.clearRect(-BOX / 2, -BOX / 2, BOX, BOX); x.fillStyle = color(); x.beginPath();
    const M = BOX / 2 - 8, grain = Math.max(1, (R / 10) ** 0.7);
    for (const g of G) {
      const l = g.lag * (LINKS - 1), i = Math.min(LINKS - 2, Math.floor(l)), f = l - i, p = chain[i], q = chain[i + 1];
      const a = g.a + g.w * t, rr = R * g.d * (1 + 0.05 * Math.sin(t * 1.3 + g.q));
      const X = p[0] + (q[0] - p[0]) * f - at[0] + Math.cos(a) * rr, Y = p[1] + (q[1] - p[1]) * f - at[1] + Math.sin(a) * rr;
      if (Math.abs(X) > M || Math.abs(Y) > M) continue;
      const s = g.s * grain; x.moveTo(X + Math.cos(g.t) * s, Y + Math.sin(g.t) * s); x.ellipse(X, Y, s, s * g.e, g.t, 0, 6.2832);
    }
    x.fill();
  };
}
