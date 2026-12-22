// Una sola multitud de puntos para toda la página. Cada figura es un orden posible;
// entre un orden y el siguiente, la multitud vuelve a ser ruido.
import * as THREE from 'three';
import { L, T, R, YS, rng, gallery, sphere, band, swarm, doors, theatre, march, hum, face, word } from './forms.js';

const HEX = (h) => new THREE.Color().setHex(h, THREE.LinearSRGBColorSpace);
const NEAR = 0.06, FAR = 40, ZA = (FAR + NEAR) / (FAR - NEAR), ZB = (-2 * FAR * NEAR) / (FAR - NEAR), BAYS = 11;
// tipo de cada figura en el shader: 0 galería, 1 cuerpo, 2 cinta, 3 columna, 4 pantalla, 5 plano
const KIND = [0, 1, 2, 1, 1, 1, 3, 4, 1, 5];

const place = /* glsl */ `
  attribute vec4 pA, pB, nA, nB, rnd;
  uniform int kA, kB; uniform float uM, uT, uDpr, uWalk, uF, uN, uLit; uniform vec2 uRes, uVp;
  uniform vec3 uDot; uniform vec4 cA, cB, uMask, uQuiet[4]; uniform mat3 rA, rB; uniform vec3 uBand[4];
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
    if (kind == 0 && p.w < .5) { // los que ya van adelante: caminan hacia el final y ahí se juntan
      float z = 3. + mod(p.z * 60. - uWalk * 1.5 + uT * .3, 60.); q.p = uVp + vec2(p.x, -p.y) * uF / z * (1. + z / 14.); q.z = -.2;
      q.t = min(1., 3.6e-6 * uF * uF / uN) * smoothstep(4., 26., z) * smoothstep(63., 55., z); q.s = 1.4 * sqrt(uN);
    } else if (kind == 0) {
      float z = mod(p.z - uWalk * ${L.toFixed(3)}, p.w * ${L.toFixed(3)}), far = p.w * ${L.toFixed(3)};
      q.p = uVp + vec2(p.x, -p.y) * uF / max(z, .02);
      q.z = z < .12 ? 2. : ${ZA.toFixed(6)} + (${ZB.toFixed(6)}) / (z * .985);
      vec2 m = max(max(uMask.xy - q.p, q.p - uMask.zw), 0.);
      q.t = smoothstep(far, far - .3, z) * mix(uLit, 1., smoothstep(0., 150., length(m)));
      q.s = .0044 * uF * pow(${L.toFixed(3)} / max(z, .5), .42);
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
    float e = clamp(uM * 1.7 - rnd.y * .7, 0., 1.); e = e * e * (3. - 2. * e);
    Q a = at(kA, pA, nA, cA, rA), b = at(kB, pB, nB, cB, rB);
    float fly = sin(e * 3.14159265), amb = step(.955, rnd.w);
    float an = rnd.z * 6.2831853;
    vec2 p = mix(a.p, b.p, e) + vec2(cos(an), sin(an * 1.7 + 1.)) * fly * (40. + 130. * h1(rnd.z)) ;
    p.x += fly * 60. * sin(p.y * .011 + rnd.w * 3.); p.y += fly * 44. * sin(p.x * .009 + 2.);
    float z = mix(a.z, b.z, e), k = mix(a.k, b.k, e), t = mix(a.t, b.t, e), s = mix(a.s, b.s, e) / sqrt(uN);
    if (fly > .02) z = min(z, 0.) - fly * .6;
    t = mix(t, .2, fly);
    // el resto de la multitud: unos pocos que nunca encuentran lugar
    vec2 w = vec2(fract(rnd.x * 7.13 + uT * .0011 * (h1(rnd.x) - .3)), fract(rnd.z * 5.7 + rnd.x * 3. - uT * .0009)) * uRes;
    p = mix(p, w, amb); z = mix(z, -.9, amb); t = mix(t, .5, amb);
    // la multitud le abre lugar al que decide: nadie desaparece, se corren
    vec2 dv = p - uDot.xy; float dl = max(length(dv), .01), room = uDot.z * (.84 + .75 * pow(h1(rnd.x + 9.), 2.)); p = uDot.xy + dv / dl * sqrt(dl * dl + room * room);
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
    float e = clamp(uM * 1.7 - rnd.y * .7, 0., 1.); bool A = e < .02; Q q; if (A) q = at(kA, pA, nA, cA, rA); else q = at(kB, pB, nB, cB, rB); int k = A ? kA : kB;
    bool off = (e > .02 && e < .98) || (k != 1 && k != 2) || rnd.w >= .955; float s = (A ? cA.z : cB.z);
    gl_PointSize = (s * .021 / sqrt(uN) + 1.) * uDpr;
    gl_Position = off ? vec4(2., 2., 2., 1.) : vec4(q.p.x / uRes.x * 2. - 1., 1. - q.p.y / uRes.y * 2., q.z + .02, 1.);
  }
`;

/** Muros y piso de la galería, en color pleno: tapan lo que queda detrás. */
function walls() {
  const s = new THREE.Shape([[-14, -1], [14, -1], [14, 12], [-14, 12]].map(([x, y]) => new THREE.Vector2(x, y)));
  const h = new THREE.Path(); h.moveTo(-R, -1); h.lineTo(R, -1); h.lineTo(R, YS); h.absarc(0, YS, R, 0, Math.PI, false); h.lineTo(-R, -1); s.holes.push(h);
  const g = new THREE.ShapeGeometry(s, 24), P = [], I = [];
  const add = (v, idx) => { const o = P.length / 5; P.push(...v); I.push(...idx.map((i) => i + o)); };
  const pp = g.attributes.position.array, arc = [[-R, -1], ...Array.from({ length: 25 }, (_, i) => { const a = Math.PI * (1 - i / 24); return [Math.cos(a) * R, YS + Math.sin(a) * R]; }), [R, -1]];
  add([-14, -1, T, BAYS - 1, 0, 14, -1, T, BAYS - 1, 0, 14, 12, T, BAYS - 1, 0, -14, 12, T, BAYS - 1, 0], [0, 1, 2, 0, 2, 3]); // el último vano nunca queda abierto
  for (let b = BAYS - 1; b >= 0; b--) {
    const v = []; for (let i = 0; i < pp.length; i += 3) v.push(pp[i], pp[i + 1], 0, b, 0); add(v, [...g.index.array]);
    const q = [], ix = []; arc.forEach(([x, y], i) => { q.push(x * 1.004, y > 0 ? y + .003 : y, 0, b, 1, x * 1.004, y > 0 ? y + .003 : y, T, b, 1); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); add(q, ix);
    add([-14, -1, 0, b, 0, 14, -1, 0, b, 0, 14, -1, L, b, 0, -14, -1, L, b, 0], [0, 1, 2, 0, 2, 3]);
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 5)); o.setIndex(I); return o;
}

export async function createCrowd(canvas, { N, reduced, name, font }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  renderer.setClearColor(0, 0); renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const rnd = rng(1899), data = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { data[i * 4] = (i * 0.5497004779019703) % 1; data[i * 4 + 1] = rnd(); data[i * 4 + 2] = rnd(); data[i * 4 + 3] = rnd(); }
  const U = {
    kA: { value: 0 }, kB: { value: 0 }, uM: { value: 0 }, uT: { value: 0 }, uDpr: { value: 1 }, uWalk: { value: 0 }, uF: { value: 1 }, uN: { value: N / 1e5 }, uLit: { value: 0.12 },
    uRes: { value: new THREE.Vector2() }, uVp: { value: new THREE.Vector2() }, cA: { value: new THREE.Vector4() }, cB: { value: new THREE.Vector4() }, uMask: { value: new THREE.Vector4(-1e4, -1e4, -1e4, -1e4) },
    rA: { value: new THREE.Matrix3() }, rB: { value: new THREE.Matrix3() }, uBand: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    uQuiet: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(-1e4, -1e4, -1e4, -1e4)) }, uDot: { value: new THREE.Vector3(-1e4, -1e4, 0) }, uFlat: { value: 0 }, uC0: { value: HEX(0x560f1e) }, uC1: { value: HEX(0x6b1526) }, uC2: { value: HEX(0x84303f) },
  };
  const geo = new THREE.BufferGeometry(); geo.setAttribute('rnd', new THREE.BufferAttribute(data, 4)); geo.setDrawRange(0, N);
  const forms = []; // cada figura se calcula una vez, en un hueco libre
  const wrap = (f) => ({ p: new THREE.BufferAttribute(f.p, 4), n: new THREE.BufferAttribute(f.n, 4, true), dot: f.dot });
  const build = [() => gallery(N, rng(7)), () => sphere(N, rng(3)), () => band(N), () => swarm(N, rng(5)), () => doors(N, rng(11)), () => theatre(N, rng(13)), () => march(N, rng(17)), () => hum(N), () => face(N), () => word(N, name, font)];
  const need = async (k) => { if (!forms[k]) forms[k] = wrap(await build[k]()); return forms[k]; };
  await need(7); await need(0);
  const pmat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const dmat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: depthVert, fragmentShader: 'void main(){ vec2 c = gl_PointCoord - .5; if (dot(c, c) > .25) discard; gl_FragColor = vec4(0.); }', colorWrite: false });
  const wmat = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide,
    vertexShader: `uniform float uWalk, uF, uFlat; uniform vec2 uRes, uVp; uniform vec3 uC0, uC1, uC2; varying vec3 vC;
      void main(){ vec4 p = vec4(position.xyz, 1.); float b = bay, w = floor(uWalk), z = p.z + (b - fract(uWalk)) * ${L.toFixed(3)};
        vC = mix(mix(mix(uC1, uC0, part), uC2, smoothstep(3., 24., z)), uC1, uFlat); // un solo color: el canto va más hondo y la distancia lo aclara
        gl_Position = vec4((2. * uVp.x / uRes.x - 1.) * z + 2. * p.x * uF / uRes.x, (1. - 2. * uVp.y / uRes.y) * z + 2. * p.y * uF / uRes.y, ${ZA.toFixed(6)} * z + (${ZB.toFixed(6)}), z); }`.replace('uniform float uWalk', 'attribute float bay, part; uniform float uWalk'),
    fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.); }',
  });
  const wg = walls(), wp = wg.attributes.position.array, n5 = wp.length / 5, xyz = new Float32Array(n5 * 3), bay = new Float32Array(n5), part = new Float32Array(n5);
  for (let i = 0; i < bay.length; i++) { xyz.set(wp.subarray(i * 5, i * 5 + 3), i * 3); bay[i] = wp[i * 5 + 3]; part[i] = wp[i * 5 + 4]; }
  wg.setAttribute('position', new THREE.BufferAttribute(xyz, 3)); wg.setAttribute('bay', new THREE.BufferAttribute(bay, 1)); wg.setAttribute('part', new THREE.BufferAttribute(part, 1));
  const scene = new THREE.Scene(), cam = new THREE.Camera();
  const wall = new THREE.Mesh(wg, wmat), depth = new THREE.Points(geo, dmat), dots = new THREE.Points(geo, pmat);
  [wall, depth, dots].forEach((o, i) => { o.frustumCulled = false; o.renderOrder = i; scene.add(o); });

  let W = 0, H = 0; const m4 = new THREE.Matrix4(), eul = new THREE.Euler();
  const pose = (k, t, mx, my) => { // cada cuerpo gira a su manera
    const r = reduced ? 0 : t;
    if (k === 1) eul.set(0.36 + my * 0.12, r * 0.09 + mx * 0.3, 0.2);
    else if (k === 2) eul.set(0.62 + my * 0.12, 0.5 + r * 0.05 + mx * 0.3, 0.12);
    else if (k === 3) eul.set(0.25 + my * 0.12, r * 0.07 + mx * 0.3, 0);
    else if (k === 4) eul.set(0.1 + my * 0.06, 0.4 + Math.sin(r * 0.25) * 0.09 + mx * 0.2, 0);
    else if (k === 5) eul.set(0.66 + my * 0.1, r * 0.05 + mx * 0.2, 0);
    else eul.set(my * 0.05, -0.42 + Math.sin(r * 0.3) * 0.05 + mx * 0.22, 0);
    return m4.makeRotationFromEuler(eul);
  };
  const v = new THREE.Vector3(), CORE = { 4: [0, -0.84, -1.02], 5: [0, -0.22, 0] };
  return {
    N, need, forms,
    resize(w, h, dpr) { W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); U.uDpr.value = dpr; U.uRes.value.set(w, h); },
    /** dónde queda en pantalla el centro de una figura */
    focus(k, c, t, mx, my) {
      if (k === 9) { const d = forms[9]?.dot ?? [1, 0]; return [c[0] + d[0] * c[2], c[1] - d[1] * c[2]]; }
      if (k === 6) return [c[0] + 0.24 * c[2], c[1] - 0.05 * c[3]];
      if (!CORE[k]) return [c[0], c[1]];
      v.set(...CORE[k]).applyMatrix4(pose(k, t, mx, my)); const q = 1 / (1 - v.z * 0.15); return [c[0] + v.x * c[2] * q, c[1] - v.y * c[2] * q];
    },
    /** menos puntos si el equipo no llega: la forma se mantiene, el grano se abre */
    thin(k) { geo.setDrawRange(0, Math.floor(N * k)); U.uN.value = (N * k) / 1e5; },
    render({ s, t, walk, flat, anchors, bands, mask, lit = 0.12, vp, f, mx, my, quiet = [], wake = 1, dot = [-1e4, -1e4, 0] }) {
      U.uDot.value.set(...dot);
      for (let i = 0; i < 4; i++) U.uQuiet.value[i].set(...(quiet[i] ?? [-1e4, -1e4, -1e4, -1e4]));
      let a = Math.min(Math.floor(s), 9), b = Math.min(a + 1, 9), m = s - a;
      if (wake < 1) { a = 7; b = 0; m = wake; flat = Math.max(flat, 1 - wake); } U.uLit.value = lit;
      if (!forms[a]) { a = forms[b] && m > 0.5 ? b : 7; } if (!forms[b]) b = a;
      U.kA.value = KIND[a]; U.kB.value = KIND[b]; U.uM.value = a === b ? 0 : m; U.uT.value = t; U.uWalk.value = walk; U.uFlat.value = flat; U.uVp.value.set(...vp); U.uF.value = f; U.uMask.value.set(...mask);
      U.cA.value.set(...anchors[a]); U.cB.value.set(...anchors[b]); U.rA.value.setFromMatrix4(pose(a, t, mx, my)); U.rB.value.setFromMatrix4(pose(b, t, mx, my));
      for (let i = 0; i < 4; i++) U.uBand.value[i].set(...(bands[i] ?? [-1, -1, 0]));
      geo.attributes.pA = forms[a].p; geo.attributes.nA = forms[a].n; geo.attributes.pB = forms[b].p; geo.attributes.nB = forms[b].n;
      wall.visible = s < 0.02 && flat < 0.999; depth.visible = [a, b].some((k) => KIND[k] === 1 || KIND[k] === 2);
      renderer.clear(); renderer.render(scene, cam);
    },
  };
}
