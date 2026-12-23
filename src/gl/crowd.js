// Una sola multitud de puntos para toda la página. Cada figura es un orden posible;
// entre un orden y el siguiente, la multitud vuelve a ser ruido.
import * as THREE from 'three';
import { Q, rng, stair, sphere, band, swarm, doors, theatre, march, hum, face, word } from './forms.js';

// tipo de cada figura en el shader: 0 escalera, 1 cuerpo, 2 cinta, 3 columna, 4 pantalla, 5 plano
const ORDEN = [0, 1, 2, 1, 1, 1, 3, 4, 1, 5];

const place = /* glsl */ `
  attribute vec4 pA, pB, nA, nB, rnd;
  uniform int kA, kB; uniform float uM, uT, uDpr, uWalk, uF, uN, uLit; uniform vec2 uRes, uVp, uTilt; uniform float uInk, uAmb;
  uniform vec4 cA, cB, uMask, uQuiet[4]; uniform mat3 rA, rB; uniform vec3 uBand[4];
  varying vec3 vC; varying vec2 vR; varying float vS;
  struct Q { vec2 p; float z, t, s, k; };
  float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
  float light(vec3 n){
    float d = max(dot(n, normalize(vec3(-.62, .62, .55))), 0.);
    float rim = max(dot(n, normalize(vec3(.95, -.15, .05))), 0.);
    return .04 + .92 * pow(d, 1.15) + .34 * rim * rim + .2 * pow(max(dot(n, vec3(.42, -.1, .9)), 0.), 2.);
  }
  Q at(int kind, vec4 p, vec4 n, vec4 c, mat3 r){
    Q q; q.k = 0.; q.t = n.w; q.s = 1.; q.z = 0.;
    if (kind == 0) { // la escalera baja sin fin: al avanzar, cada vuelta ocupa el lugar de la anterior
      float z = p.w < .5 ? 0. : mod(p.z - uWalk, p.w), last = p.w - 1., a = 6.2831853 * (p.x + uWalk * .22), sc = pow(${Q.toFixed(3)}, z);
      float r = uF * (p.w < .5 ? p.y : sc), kept = p.w > .5 && z > last ? (pow(${Q.toFixed(3)}, 2. * (z - last)) - ${Q.toFixed(3)} * ${Q.toFixed(3)}) / (1. - ${Q.toFixed(3)} * ${Q.toFixed(3)}) : 1.;
      vec2 d = vec2(cos(a), sin(a)), sun = vec2(.62, -.78); q.p = uVp + d * r + uTilt * (1. - (p.w < .5 ? 1. : sc));
      float side = dot(d, sun) * (p.y > .5 ? 1. : -1.), lum = mix(.2, 1., smoothstep(-.9, .55, side));
      if (p.w > .5) lum *= smoothstep(1., .93, sc) * smoothstep(.035, .075, sc);
      vec2 m = max(max(uMask.xy - q.p, q.p - uMask.zw), 0.);
      q.t = lum * min(1., uInk * uF * uF / uN) * mix(uLit, 1., smoothstep(0., 26., length(m)));
      if (h1(rnd.x + 5.) > kept) q.t = 0.; q.s = 1.72 * sqrt(uN) * clamp(sqrt(uF / 400.), .85, 1.5);
    } else if (kind == 1) {
      vec3 P = r * p.xyz, N = r * n.xyz; float g = dot(n.xyz, n.xyz), k = 1. / (1. - P.z * .15);
      q.p = c.xy + vec2(P.x, -P.y) * c.z * k; q.z = -P.z * .3;
      q.t = g < .2 ? n.w : (N.z < -.03 ? -1. : light(normalize(N)) * n.w); q.k = 1.; q.s = .0088 * c.z * k;
    } else if (kind == 2) {
      float a = p.x + uT * .16, w = p.y * .36; float turn = floor(a / 6.2831853); a -= turn * 6.2831853; if (mod(turn, 2.) > .5) w = -w;
      float h = a * .5, ca = cos(a), sa = sin(a), ch = cos(h), sh = sin(h), R = .76 + w * ch;
      vec3 X = vec3(R * ca, w * sh, R * sa);
      vec3 da = vec3(-R * sa - .5 * w * sh * ca, .5 * w * ch, R * ca - .5 * w * sh * sa), dw = vec3(ch * ca, sh, ch * sa);
      vec3 P = r * X, N = normalize(r * cross(da, dw)); if (N.z < 0.) N = -N; float k = 1. / (1. - P.z * .15);
      q.p = c.xy + vec2(P.x, -P.y) * c.z * k; q.z = -P.z * .3; q.t = (light(N) * .95 + .06) * n.w; q.k = 1.; q.s = .0082 * c.z * k;
    } else if (kind == 3) {
      float u = fract(p.x + uT * .0085), e = .5, b = p.w;
      #define PATH(U) vec2((U) * 2.3 - 1.15, sin((U) * 7.5 + .6) * .2 * (1. - smoothstep(.45, .7, U)) + b * .56 * smoothstep(e, .92, U) + .05 * sin((U) * 23. + b * 2.))
      vec2 a0 = PATH(u) * c.zw, a1 = PATH(u + .004) * c.zw, d = normalize(a1 - a0);
      float wd = mix(30., 17., smoothstep(e, .7, u)) * (.75 + c.z / 1400.) , sway = sin(u * 90. + p.y * 30. + uT * 1.4) * 1.3;
      q.p = c.xy + a0 + vec2(-d.y, d.x) * (p.y * wd + sway) + d * p.z * 3.1; q.s = (p.z > .5 && p.z < 1.5 ? 2.2 : 3.2) * sqrt(uN); q.z = -.5;
    } else if (kind == 4) {
      q.p = (p.xy + .012 * vec2(sin(uT * .3 + rnd.w * 40.), cos(uT * .23 + rnd.y * 40.))) * .5 * uRes * 1.04 + uRes * .5; q.s = 1.35;
    } else { q.p = c.xy + vec2(p.x, -p.y) * c.z; q.s = max(1.3, .0052 * c.z); }
    return q;
  }
`;
const vert = place + /* glsl */ `
  void main(){
    float e = clamp(uM * 1.9 - rnd.y * .9, 0., 1.); e = e * e * (3. - 2. * e);
    Q a = at(kA, pA, nA, cA, rA), b = at(kB, pB, nB, cB, rB);
    float fly = sin(e * 3.14159265), amb = step(.955, rnd.w);
    float an = rnd.z * 6.2831853;
    vec2 p = mix(a.p, b.p, e) + vec2(cos(an), sin(an * 1.7 + 1.)) * fly * (28. + 88. * h1(rnd.z)) ;
    p.x += fly * 42. * sin(p.y * .011 + rnd.w * 3.); p.y += fly * 32. * sin(p.x * .009 + 2.);
    float z = mix(a.z, b.z, e), k = mix(a.k, b.k, e), t = mix(a.t, b.t, e), s = mix(a.s, b.s, e) / sqrt(uN);
    if (fly > .02) z = min(z, 0.) - fly * .6;
    t = mix(t, .2, fly);
    // el resto de la multitud: unos pocos que nunca encuentran lugar
    vec2 w = vec2(fract(rnd.x * 7.13 + uT * .0011 * (h1(rnd.x) - .3)), fract(rnd.z * 5.7 + rnd.x * 3. - uT * .0009)) * uRes;
    p = mix(p, w, amb); z = mix(z, -.9, amb); t = mix(t, uAmb, amb);
    // el ruido se aparta de las palabras
    for (int i = 0; i < 4; i++) { vec2 q = max(max(uQuiet[i].xy - p, p - uQuiet[i].zw), 0.); t *= 1. - amb * (1. - smoothstep(4., 44., length(q))); } k *= 1. - amb; s = mix(s, 1.35 / sqrt(uN), amb);
    float pale = 0.; for (int i = 0; i < 4; i++) if (p.y >= uBand[i].x && p.y < uBand[i].y) pale = uBand[i].z;
    t = mix(t, t < -.5 ? -1. : (1. - t) * .82, k * pale); // sobre claro la tinta dibuja la sombra; sobre oscuro, la luz
    float on = smoothstep(rnd.x - .05, rnd.x + .05, t * 1.04) * smoothstep(.002, .03, t);
    s = clamp(s * (.68 + .72 * h1(rnd.x + 3.)), 1.05, 5.2) * mix(.55, 1., on);
    vC = mix(vec3(1., 1., .976), vec3(.03), pale); vS = on; vR = vec2(cos(an), sin(an)); 
    gl_PointSize = s * uDpr + 1.;
    gl_Position = on < .02 ? vec4(2., 2., 2., 1.) : vec4(p.x / uRes.x * 2. - 1., 1. - p.y / uRes.y * 2., z, 1.);
  }
`;
// ningún punto es un círculo: cada uno es un óvalo torcido, distinto del vecino
const frag = /* glsl */ `
  uniform float uDpr; varying vec3 vC; varying vec2 vR; varying float vS;
  void main(){
    vec2 c = gl_PointCoord - .5; c = mat2(vR.x, vR.y, -vR.y, vR.x) * c; c.y *= 1.22; c.x += c.y * .2;
    float d = length(c) * (1. + .07 * sin(atan(c.y, c.x) * 3. + vR.x * 9.)), w = max(fwidth(d), .001);
    float a = smoothstep(.5, .5 - max(w * 1.6, .12), d) * vS; if (a < .03) discard;
    gl_FragColor = vec4(vC * a, a);
  }
`;
const depthVert = place + /* glsl */ `
  void main(){
    float e = clamp(uM * 1.9 - rnd.y * .9, 0., 1.); bool A = e < .02; Q q; if (A) q = at(kA, pA, nA, cA, rA); else q = at(kB, pB, nB, cB, rB); int k = A ? kA : kB;
    bool off = (e > .02 && e < .98) || (k != 1 && k != 2) || rnd.w >= .955; float s = (A ? cA.z : cB.z);
    gl_PointSize = (s * .021 / sqrt(uN) + 1.) * uDpr;
    gl_Position = off ? vec4(2., 2., 2., 1.) : vec4(q.p.x / uRes.x * 2. - 1., 1. - q.p.y / uRes.y * 2., q.z + .02, 1.);
  }
`;

export async function createCrowd(canvas, { N, reduced, name, font, cover }) {
  // portadas en prueba: 'torre' empieza por afuera y termina en la escalera; 'imposible' la reemplaza
  const alt = cover === 'torre' || cover === 'imposible' ? await import('./covers.js') : null, tower = cover === 'torre', KIND = [...ORDEN, 1], steps = cover === 'imposible' ? alt.treads() : null; if (steps) KIND[0] = 5;
  let rise = 0;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  renderer.setClearColor(0, 0); renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const rnd = rng(1899), data = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { data[i * 4] = (i * 0.5497004779019703) % 1; data[i * 4 + 1] = rnd(); data[i * 4 + 2] = rnd(); data[i * 4 + 3] = rnd(); }
  const U = {
    kA: { value: 0 }, kB: { value: 0 }, uM: { value: 0 }, uT: { value: 0 }, uDpr: { value: 1 }, uWalk: { value: 0 }, uF: { value: 1 }, uN: { value: N / 1e5 }, uLit: { value: 0.12 },
    uRes: { value: new THREE.Vector2() }, uVp: { value: new THREE.Vector2() }, cA: { value: new THREE.Vector4() }, cB: { value: new THREE.Vector4() }, uMask: { value: new THREE.Vector4(-1e4, -1e4, -1e4, -1e4) },
    rA: { value: new THREE.Matrix3() }, rB: { value: new THREE.Matrix3() }, uBand: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    uQuiet: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(-1e4, -1e4, -1e4, -1e4)) }, uTilt: { value: new THREE.Vector2() }, uInk: { value: 2.6e-5 }, uAmb: { value: 0.5 },
  };
  const geo = new THREE.BufferGeometry(); geo.setAttribute('rnd', new THREE.BufferAttribute(data, 4)); geo.setDrawRange(0, N);
  const forms = []; // cada figura se calcula una vez, en un hueco libre
  const wrap = (f) => ({ p: new THREE.BufferAttribute(f.p, 4), n: new THREE.BufferAttribute(f.n, 4, true), dot: f.dot });
  const build = [() => (steps ? alt.loop(N) : stair(N, rng(7))), () => sphere(N, rng(3)), () => band(N), () => swarm(N, rng(5)), () => doors(N, rng(11)), () => theatre(N, rng(13)), () => march(N, rng(17)), () => hum(N), () => face(N), () => word(N, name, font), () => alt.tower(N, rng(19))];
  const need = async (k) => { if (!forms[k]) forms[k] = wrap(await build[k]()); return forms[k]; };
  await need(7); await need(0); if (tower) await need(10);
  const pmat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const dmat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: depthVert, fragmentShader: 'void main(){ vec2 c = gl_PointCoord - .5; if (dot(c, c) > .25) discard; gl_FragColor = vec4(0.); }', colorWrite: false });
  const scene = new THREE.Scene(), cam = new THREE.Camera();
  const depth = new THREE.Points(geo, dmat), dots = new THREE.Points(geo, pmat);
  [depth, dots].forEach((o, i) => { o.frustumCulled = false; o.renderOrder = i; scene.add(o); });

  let W = 0, H = 0; const m4 = new THREE.Matrix4(), eul = new THREE.Euler();
  const pose = (k, t, mx, my) => { // cada cuerpo gira a su manera
    const r = reduced ? 0 : t;
    if (k === 10) eul.set(0.3 + rise * 1.25 + my * 0.1 * (1 - rise), U.uWalk.value * 1.15 + mx * 0.3, 0);
    else if (k === 1) eul.set(0.36 + my * 0.12, r * 0.09 + mx * 0.3, 0.2);
    else if (k === 2) eul.set(0.62 + my * 0.12, 0.5 + r * 0.05 + mx * 0.3, 0.12);
    else if (k === 3) eul.set(0.25 + my * 0.12, r * 0.07 + mx * 0.3, 0);
    else if (k === 4) eul.set(0.1 + my * 0.06, 0.4 + Math.sin(r * 0.25) * 0.09 + mx * 0.2, 0);
    else if (k === 5) eul.set(0.66 + my * 0.1, r * 0.05 + mx * 0.2, 0);
    else eul.set(my * 0.05, -0.42 + Math.sin(r * 0.3) * 0.05 + mx * 0.22, 0);
    return m4.makeRotationFromEuler(eul);
  };
  const v = new THREE.Vector3(), CORE = { 10: [0, 0.76, 0], 4: [0, -0.84, -1.02], 5: [0, -0.22, 0] };
  return {
    N, need, forms, tower, steps: !!steps,
    resize(w, h, dpr) { W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); U.uDpr.value = dpr; U.uRes.value.set(w, h); },
    /** dónde queda en pantalla el centro de una figura */
    focus(k, c, t, mx, my) {
      if (k === 9) { const d = forms[9]?.dot ?? [1, 0]; return [c[0] + d[0] * c[2], c[1] - d[1] * c[2]]; }
      if (k === 6) return [c[0] + 0.24 * c[2], c[1] - 0.05 * c[3]];
      if (k === 0 && steps) { // sube de a un escalón, con un salto corto, y nunca llega
        const u = (reduced ? 9 : t * 1.15) % steps.length, i = Math.floor(u), e = u - i, h = e < 0.3 ? 0 : (e - 0.3) / 0.7, w = h * h * (3 - 2 * h), a = steps[i], b = steps[(i + 1) % steps.length];
        return [c[0] + (a[0] + (b[0] - a[0]) * w) * c[2], c[1] - (a[1] + (b[1] - a[1]) * w + 0.05 + 0.075 * Math.sin(Math.PI * h)) * c[2]];
      }
      const core = CORE[k]; if (!core) return [c[0], c[1]];
      v.set(...core).applyMatrix4(pose(k, t, mx, my)); const q = 1 / (1 - v.z * 0.15); return [c[0] + v.x * c[2] * q, c[1] - v.y * c[2] * q];
    },
    /** menos puntos si el equipo no llega: la forma se mantiene, el grano se abre */
    thin(k) { geo.setDrawRange(0, Math.floor(N * k)); U.uN.value = (N * k) / 1e5; },
    render({ s, t, walk, tilt = [0, 0], calm = 0.5, over = 0, pre = 1, anchors, bands, mask, lit = 0.12, vp, f, mx, my, quiet = [], wake = 1 }) {
      U.uTilt.value.set(...tilt); U.uAmb.value = calm;
      for (let i = 0; i < 4; i++) U.uQuiet.value[i].set(...(quiet[i] ?? [-1e4, -1e4, -1e4, -1e4]));
      let a = Math.min(Math.floor(s), 9), b = Math.min(a + 1, 9), m = s - a;
      rise = over; const out = tower && s <= 0 && pre < 1;
      if (wake < 1) { a = 7; b = out ? 10 : 0; m = wake; } else if (out) { a = 10; b = 0; m = pre; } U.uLit.value = lit;
      if (!forms[a]) { a = forms[b] && m > 0.5 ? b : 7; } if (!forms[b]) b = a;
      U.kA.value = KIND[a]; U.kB.value = KIND[b]; U.uM.value = a === b ? 0 : m; U.uT.value = t; U.uWalk.value = walk; U.uVp.value.set(...vp); U.uF.value = f; U.uMask.value.set(...mask);
      U.cA.value.set(...anchors[a]); U.cB.value.set(...anchors[b]); U.rA.value.setFromMatrix4(pose(a, t, mx, my)); U.rB.value.setFromMatrix4(pose(b, t, mx, my));
      for (let i = 0; i < 4; i++) U.uBand.value[i].set(...(bands[i] ?? [-1, -1, 0]));
      geo.attributes.pA = forms[a].p; geo.attributes.nA = forms[a].n; geo.attributes.pB = forms[b].p; geo.attributes.nB = forms[b].n;
      depth.visible = [a, b].some((k) => KIND[k] === 1 || KIND[k] === 2);
      renderer.clear(); renderer.render(scene, cam);
    },
  };
}
