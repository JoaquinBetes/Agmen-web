// Una sola multitud de puntos para toda la página. Cada figura es un orden posible;
// entre un orden y el siguiente, la multitud vuelve a ser ruido.
import * as THREE from 'three';
import { Q, TOWER, towerR, towerY, crown, rng, stair, tower, sphere, band, swarm, doors, theatre, march, hum, face, word } from './forms.js';

// tipo de cada figura en el shader: 0 escalera, 1 cuerpo, 2 cinta, 3 columna, 4 pantalla, 5 plano
const ORDEN = [0, 1, 2, 1, 1, 1, 3, 4, 1, 5];

// cámara de la portada: mira la boca de la torre. A distancia DD y desde arriba coincide exactamente con la figura 0
export const DD = 3.33; const NEAR = 0.2, FAR = 90, ZA = (FAR + NEAR) / (FAR - NEAR), ZB = (-2 * FAR * NEAR) / (FAR - NEAR);
const camera = /* glsl */ `
  uniform vec3 uEye; uniform vec4 uCam; uniform float uYaw, uWalk, uF; uniform vec2 uRes, uVp, uTilt; // uCam: coseno y seno de la altura, peso del paralaje, reparto
  vec3 shot(vec3 X){ vec3 e = X - uEye; float zc = -(e.y * uCam.y + e.z * uCam.x); return vec3(uVp + uF * DD / max(zc, .05) * vec2(e.x, -(e.y * uCam.x - e.z * uCam.y)) + uTilt * uCam.z * (1. - DD / max(zc, .05)), zc); }
  vec3 turn(vec3 X){ float c = cos(uYaw), s = sin(uYaw); return vec3(c * X.x + s * X.z, X.y, c * X.z - s * X.x); }
  float deep(float zc){ return zc < .2 ? 2. : ZA + (ZB) / zc; }
`.replace(/DD/g, DD.toFixed(3)).replace('ZA', ZA.toFixed(6)).replace('ZB', ZB.toFixed(6));

const place = camera + /* glsl */ `
  attribute vec4 pA, pB, nA, nB, rnd;
  uniform int kA, kB; uniform float uM, uT, uDpr, uN, uLit, uInk, uAmb, uOut, uLoose;
  uniform vec4 cA, cB, uMask, uQuiet[4]; uniform mat3 rA, rB; uniform vec3 uBand[4];
  varying vec3 vC; varying vec2 vR; varying float vS;
  struct Q { vec2 p; float z, t, s, k; };
  float loose(){ float l = clamp(uLoose * 1.9 - rnd.y * .9, 0., 1.); return l * l * (3. - 2. * l); } // cuánto se soltó cada punto
  float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
  float light(vec3 n){
    float d = max(dot(n, normalize(vec3(-.62, .62, .55))), 0.);
    float rim = max(dot(n, normalize(vec3(.95, -.15, .05))), 0.);
    return .04 + .92 * pow(d, 1.15) + .34 * rim * rim + .2 * pow(max(dot(n, vec3(.42, -.1, .9)), 0.), 2.);
  }
  Q outside(vec4 p, vec4 n){ // un punto de la torre por fuera
    Q q; vec3 X = turn(p.xyz), N = turn(n.xyz), P = shot(X); q.p = P.xy; q.z = deep(P.z - .05); q.k = 0.; q.s = .0088 * uF;
    q.t = dot(N, uEye - X) < 0. ? -1. : (light(normalize(N)) * 1.12 + .34 * max(N.y, 0.)) * n.w * smoothstep(.25, .9, P.z) * smoothstep(1.02, .8, uCam.w); return q;
  }
  Q inside(vec4 p){ // el mismo escalón de la figura 0, pero en su lugar dentro de la torre
    Q q; q.k = 0.; bool rim = p.w < .5; float z = rim ? 0. : mod(p.z - uWalk, p.w), last = p.w - 1., a = 6.2831853 * (p.x + uWalk * .22), sc = pow(0.620, z), b = fract(p.z - p.x);
    float zt = rim ? 1. : max(1., pow(0.620, min(b, .878) - z)), ro = rim ? p.y : sc * zt;
    vec2 d = vec2(cos(a), sin(a)); vec3 P = shot(vec3(ro * d.x, -3.330 * (zt - 1.), ro * d.y)); q.p = P.xy; q.z = deep(P.z - .06);
    float lum = mix(.2, 1., smoothstep(-.9, .55, dot(d, vec2(.62, -.78)) * (p.y > .5 ? 1. : -1.))); if (!rim) lum *= smoothstep(1., .93, sc) * smoothstep(.035, .075, sc);
    float kept = !rim && z > last ? (pow(0.620, 2. * (z - last)) - 0.620 * 0.620) / (1. - 0.620 * 0.620) : 1.;
    q.t = h1(rnd.x + 5.) > kept ? 0. : lum * min(1., uInk * uF * uF / uN); q.s = 1.72 * sqrt(uN) * clamp(sqrt(uF / 400.), .85, 1.5); return q;
  }
  Q at(int kind, vec4 p, vec4 n, vec4 c, mat3 r){
    Q q; q.k = 0.; q.t = n.w; q.s = 1.; q.z = 0.;
    if (kind == 0) { // la escalera baja sin fin: al avanzar, cada vuelta ocupa el lugar de la anterior
      float z = p.w < .5 ? 0. : mod(p.z - uWalk, p.w), last = p.w - 1., a = 6.2831853 * (p.x + uWalk * .22), sc = pow(${Q.toFixed(3)}, z);
      float r = uF * (p.w < .5 ? p.y : sc), kept = p.w > .5 && z > last ? (pow(${Q.toFixed(3)}, 2. * (z - last)) - ${Q.toFixed(3)} * ${Q.toFixed(3)}) / (1. - ${Q.toFixed(3)} * ${Q.toFixed(3)}) : 1.;
      vec2 d = vec2(cos(a), sin(a)), sun = vec2(.62, -.78); q.p = uVp + d * r + uTilt * (1. - (p.w < .5 ? 1. : min(1., pow(0.620, z - min(fract(p.z - p.x), .878)))));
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
    float amb = step(.955, rnd.w), an = rnd.z * 6.2831853, z, k, t, s, fly; vec2 p;
    if (uOut > .5) { // un solo objeto y una sola cámara: a medida que se acerca, más puntos pasan de los muros a la escalera
      Q q; bool in_ = rnd.y < uCam.w; if (in_) q = inside(pB); else q = outside(pA, nA);
      p = q.p; fly = 0.; z = q.z; k = 0.; s = q.s / sqrt(uN); t = q.t * (uCam.w >= 1. ? 1. : smoothstep(0., .03, abs(rnd.y - uCam.w)));
    } else {
    float e = clamp(uM * 1.9 - rnd.y * .9, 0., 1.); e = e * e * (3. - 2. * e);
    Q a = at(kA, pA, nA, cA, rA), b = at(kB, pB, nB, cB, rB);
    fly = sin(e * 3.14159265);
    p = mix(a.p, b.p, e) + vec2(cos(an), sin(an * 1.7 + 1.)) * fly * (28. + 88. * h1(rnd.z)) ;
    p.x += fly * 42. * sin(p.y * .011 + rnd.w * 3.); p.y += fly * 32. * sin(p.x * .009 + 2.);
    z = mix(a.z, b.z, e); k = mix(a.k, b.k, e); t = mix(a.t, b.t, e); s = mix(a.s, b.s, e) / sqrt(uN);
    if (fly > .02) z = min(z, 0.) - fly * .6;
    t = mix(t, .2, fly);
    }
    // sin rumbo: al entrar, y en los saltos largos, la multitud se suelta y después se ordena de una vez en lo que toca
    float l = loose(), lf = sin(l * 3.14159265); vec2 w0 = vec2(fract(rnd.x * 9.31 + rnd.w), fract(rnd.z * 7.7 + rnd.x * 5.)) * uRes;
    p = mix(p, w0, l) + vec2(cos(an), sin(an * 1.7 + 1.)) * lf * 60.; t = mix(t, .055, l); s = mix(s, 1.5 / sqrt(uN), l); k *= 1. - l; if (l > .02) z = min(z, 0.);
    // el resto de la multitud: unos pocos que nunca encuentran lugar
    vec2 w = vec2(fract(rnd.x * 7.13 + uT * .0011 * (h1(rnd.x) - .3)), fract(rnd.z * 5.7 + rnd.x * 3. - uT * .0009)) * uRes;
    p = mix(p, w, amb); z = mix(z, -.9, amb); t = mix(t, uAmb, amb);
    // el ruido se aparta de las palabras
    for (int i = 0; i < 4; i++) { vec2 q = max(max(uQuiet[i].xy - p, p - uQuiet[i].zw), 0.); t *= 1. - max(amb, l) * (1. - smoothstep(4., 44., length(q))); } k *= 1. - amb; s = mix(s, 1.35 / sqrt(uN), amb);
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
    bool off = loose() > .02 || (e > .02 && e < .98) || (k != 1 && k != 2) || rnd.w >= .955; float s = (A ? cA.z : cB.z);
    gl_PointSize = (s * .021 / sqrt(uN) + 1.) * uDpr;
    gl_Position = off ? vec4(2., 2., 2., 1.) : vec4(q.p.x / uRes.x * 2. - 1., 1. - q.p.y / uRes.y * 2., q.z + .02, 1.);
  }
`;

/** Los muros, la rampa, el hueco y los escalones, sin color: sólo tapan lo que queda detrás. */
const SOLID = `attribute float kind;` + camera + `void main(){ vec3 X;
  if (kind > .5) { float zt = pow(${Q.toFixed(3)}, -position.x), a = 6.2831853 * (position.x + uWalk * 1.22); X = vec3(position.y * cos(a), -${DD.toFixed(3)} * (zt - 1.) - .03, position.y * sin(a)); } else X = turn(position);
  vec3 P = shot(X); gl_Position = P.z < .2 ? vec4(2., 2., 2., 1.) : vec4((P.x / uRes.x * 2. - 1.) * P.z, (1. - P.y / uRes.y * 2.) * P.z, deep(P.z) * P.z, P.z); }`;
function solid() {
  const P = [], K = [], I = [], strip = (n, at, kind) => { const o = K.length; for (let i = 0; i <= n; i++) { const [a, b] = at(i / n); P.push(...a, ...b); K.push(kind, kind); if (i) { const k = o + i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); } } };
  const on = (T, r, y) => [Math.cos(T * 2 * Math.PI) * r, y, Math.sin(T * 2 * Math.PI) * r], M = TOWER.turns, base = towerY(M);
  strip(300, (q) => { const T = q * M, r = towerR(T) * 0.994; return [on(T, r, towerY(T) - 0.012), on(T, r, Math.max(base, towerY(T + 1)))]; }, 0);
  strip(300, (q) => { const T = q * M; return [on(T, towerR(T) * 0.994, towerY(T) - 0.012), on(T, T < 1 ? TOWER.lip : towerR(T - 1), towerY(T) - 0.012)]; }, 0);
  strip(60, (q) => { const T = q - 1; return [on(T, 1.02, crown(T) - 0.02), on(T, 1.02, towerY(T + 1) - 0.1)]; }, 0);
  strip(64, (q) => [on(q, 1.012, 0), on(q, 1.012, -16)], 0);
  strip(220, (q) => [[q * 4.4, 1, 0], [q * 4.4, 0.67, 0]], 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(K), 1)); g.setIndex(I); return g;
}

export async function createCrowd(canvas, { N, reduced, name, font }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  renderer.setClearColor(0, 0); renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const rnd = rng(1899), data = new Float32Array(N * 4);
  // cada punto va a un lugar al azar de la lista, el mismo en todas las figuras: si hay que dibujar menos, cualquier tramo es una muestra pareja
  const seat = new Uint32Array(N).map((_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), q = seat[i]; seat[i] = seat[j]; seat[j] = q; }
  for (let i = 0; i < N; i++) { const k = seat[i] * 4; data[k] = (i * 0.5497004779019703) % 1; data[k + 1] = rnd(); data[k + 2] = rnd(); data[k + 3] = rnd(); }
  const shuffle = (a) => { const o = new a.constructor(a.length); for (let i = 0; i < N; i++) { const k = seat[i] * 4, j = i * 4; o[k] = a[j]; o[k + 1] = a[j + 1]; o[k + 2] = a[j + 2]; o[k + 3] = a[j + 3]; } return o; };
  const U = {
    kA: { value: 0 }, kB: { value: 0 }, uM: { value: 0 }, uT: { value: 0 }, uDpr: { value: 1 }, uWalk: { value: 0 }, uF: { value: 1 }, uN: { value: N / 1e5 }, uLit: { value: 0.12 },
    uRes: { value: new THREE.Vector2() }, uVp: { value: new THREE.Vector2() }, cA: { value: new THREE.Vector4() }, cB: { value: new THREE.Vector4() }, uMask: { value: new THREE.Vector4(-1e4, -1e4, -1e4, -1e4) },
    rA: { value: new THREE.Matrix3() }, rB: { value: new THREE.Matrix3() }, uBand: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    uQuiet: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(-1e4, -1e4, -1e4, -1e4)) }, uTilt: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector4() }, uYaw: { value: 0 }, uOut: { value: 0 }, uLoose: { value: 1 }, uInk: { value: 2.6e-5 }, uAmb: { value: 0.5 },
  };
  const geo = new THREE.BufferGeometry(); geo.setAttribute('rnd', new THREE.BufferAttribute(data, 4)); geo.setDrawRange(0, N);
  const forms = []; // cada figura se calcula una vez, en un hueco libre
  const wrap = (f, k) => { const mix = k === 6 ? (a) => a : shuffle; return { p: new THREE.BufferAttribute(mix(f.p), 4), n: new THREE.BufferAttribute(mix(f.n), 4, true), dot: f.dot }; }; // la columna usa sólo los primeros
  const build = [() => stair(N, rng(7)), () => sphere(N, rng(3)), () => band(N), () => swarm(N, rng(5)), () => doors(N, rng(11)), () => theatre(N, rng(13)), () => march(N, rng(17)), () => hum(N), () => face(N), () => word(N, name, font), () => tower(N, rng(19))];
  const need = async (k) => { if (!forms[k]) forms[k] = wrap(await build[k](), k); return forms[k]; };
  await need(7); await need(0); await need(10);
  const pmat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const dmat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: depthVert, fragmentShader: 'void main(){ vec2 c = gl_PointCoord - .5; if (dot(c, c) > .25) discard; gl_FragColor = vec4(0.); }', colorWrite: false });
  const smat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: SOLID, fragmentShader: 'void main(){ gl_FragColor = vec4(0.); }', colorWrite: false, side: THREE.DoubleSide });
  const scene = new THREE.Scene(), cam = new THREE.Camera(), body = new THREE.Mesh(solid(), smat);
  const depth = new THREE.Points(geo, dmat), dots = new THREE.Points(geo, pmat);
  [body, depth, dots].forEach((o, i) => { o.frustumCulled = false; o.renderOrder = i; scene.add(o); });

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
      const core = CORE[k]; if (!core) return [c[0], c[1]];
      v.set(...core).applyMatrix4(pose(k, t, mx, my)); const q = 1 / (1 - v.z * 0.15); return [c[0] + v.x * c[2] * q, c[1] - v.y * c[2] * q];
    },
    /** la cámara de la portada: altura en radianes, distancia, a qué altura mira, giro y peso del paralaje. Devuelve cómo proyectar un punto del eje */
    aim({ phi, dist, ty, yaw, w }, vp, f, tilt) {
      const c = Math.cos(phi), n = Math.sin(phi), ey = ty + dist * n, ez = dist * c, near = Math.min(1, (DD / Math.hypot(ey, ez)) ** 2.5);
      U.uEye.value.set(0, ey, ez); U.uCam.value.set(c, n, w, near * 1.04 - 0.02 * (1 - near)); U.uYaw.value = yaw;
      return (y) => { const zc = -((y - ey) * n - ez * c), k = (f * DD) / zc, q = w * (1 - DD / zc); return [vp[0] + tilt[0] * q, vp[1] - k * ((y - ey) * c + ez * n) + tilt[1] * q]; };
    },
    /** menos puntos si el equipo no llega: la forma se mantiene, el grano se abre */
    thin(k) { geo.setDrawRange(0, Math.floor(N * k)); U.uN.value = (N * k) / 1e5; },
    render({ s, t, walk, tilt = [0, 0], calm = 0.5, out = false, anchors, bands, mask, lit = 0.12, vp, f, mx, my, quiet = [], loose = 0 }) {
      U.uTilt.value.set(...tilt); U.uAmb.value = calm;
      for (let i = 0; i < 4; i++) U.uQuiet.value[i].set(...(quiet[i] ?? [-1e4, -1e4, -1e4, -1e4]));
      let a = Math.min(Math.floor(s), 9), b = Math.min(a + 1, 9), m = s - a;
      U.uOut.value = out ? 1 : 0; U.uLoose.value = loose; U.uLit.value = lit;
      if (out) { a = 10; b = 0; m = 0; }
      if (!forms[a]) { a = forms[b] && m > 0.5 ? b : 7; } if (!forms[b]) b = a;
      U.kA.value = ORDEN[a] ?? 0; U.kB.value = ORDEN[b]; U.uM.value = a === b ? 0 : m; U.uT.value = t; U.uWalk.value = walk; U.uVp.value.set(...vp); U.uF.value = f; U.uMask.value.set(...mask);
      U.cA.value.set(...(anchors[a] ?? anchors[0])); U.cB.value.set(...anchors[b]); U.rA.value.setFromMatrix4(pose(a, t, mx, my)); U.rB.value.setFromMatrix4(pose(b, t, mx, my));
      for (let i = 0; i < 4; i++) U.uBand.value[i].set(...(bands[i] ?? [-1, -1, 0]));
      geo.attributes.pA = forms[a].p; geo.attributes.nA = forms[a].n; geo.attributes.pB = forms[b].p; geo.attributes.nB = forms[b].n;
      body.visible = out; depth.visible = !out && [a, b].some((k) => ORDEN[k] === 1 || ORDEN[k] === 2);
      renderer.clear(); renderer.render(scene, cam);
    },
  };
}
