import gsap from 'gsap';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
if (!reduced) root.classList.add('anim');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (a, b, x) => clamp((x - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

// ---------- la multitud y el rumbo
// s dice qué figura toca: 0 escalera · 1-5 entradas del diccionario · 6 columna que se bifurca
// 7 ruido · 8 rostro · 9 nombre. Sale del scroll, así que siempre se puede volver atrás.
const canvas = $('#multitud'), rumbo = $('.rumbo'), hero = $('.hero'), stage = $('.stage'), top = $('.hero-top'), inn = $('.hero-in');
const arts = $$('.dict article'), plates = $$('.plate span'), demo = $('.demo'), notes = $('.notes'), contact = $('.contact'), nest = $('.nest');
const shared = $('#spot'), rostro = $('#spot-rostro'), word = $('#word'), marchEl = $('#march');
const narrow = matchMedia('(max-width: 900px)'), upright = matchMedia('(max-width: 640px), (max-aspect-ratio: 4/5)');
const triggers = () => [narrow.matches ? arts[0] : $('.intro'), ...arts.slice(1), marchEl, $('.process'), notes, $('.end')];
// cuánto scroll dura cada transformación: empieza cuando el disparador está a [0] altos de pantalla del borde de arriba y termina en [1]
const WIDE = [[1, -0.2], [0.95, -0.28], [0.95, -0.28], [0.95, -0.28], [0.95, -0.28], [1.25, 0.2], [1.2, 0.05], [1.1, -0.1], [1.15, 0.4]];
const TALL = [[1.15, 0.16], [1.2, 0.16], [1.2, 0.16], [1.2, 0.16], [1.2, 0.16], [1.2, 0.2], [1.2, 0.1], [1.1, 0], [1.1, 0.45]];
let span = WIDE;
// portada: una sola cosa se mueve, la cámara. Sube en grúa, se asoma a la boca de la torre y baja hasta la escalera.
// Los movimientos se pisan para que se lean como un gesto y no como una lista.
const shot = { phi: 0.27, far: 1, ty: -2.7, yaw: 0, pan: 0, w: 0.25, ball: 1.45 };
const crane = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } })
  .to(shot, { phi: Math.PI / 2, duration: 0.84 }, 0)
  .to(shot, { yaw: 1.15, duration: 1 }, 0)
  .to(shot, { ty: 0, duration: 0.62 }, 0.02)
  .to(shot, { far: 0, duration: 0.86, ease: 'power1.inOut' }, 0.14)
  .to(shot, { pan: 1, duration: 0.72 }, 0.28)
  .to(shot, { w: 1, duration: 0.5 }, 0.5)
  .to(shot, { ball: -7.77, duration: 0.56, ease: 'power2.inOut' }, 0.44); // el punto entra primero
let reel = 0, reelV = 0, pp = 0, ppV = 0;
const DD = 3.33, FAR = 15.8; // distancias de llegada y de salida, en radios de la boca
let crowd = null, trig = triggers(), BAR = 64, W = 0, H = 0;
const PACE = 2.5; // más bajo, más lento
let s = 0, pull = 0, walk = 0, time = 0, loose = 1, lost = false, awake = false, hop = 0, speed = 0, last = 0, mx = 0, my = 0, px = 0, py = 0;
let under = 0, girth = 16, lift = 9, sway = 0, swayV = 0, lastY = scrollY, dot = null, off = [0, 0], where = '', picked = null, hidden = false, still = '';
const rect = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top - BAR, w: r.width, h: r.height, b: r.bottom - BAR }; };
const heroP = () => { const r = hero.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };

function texts(p) { // el texto de entrada se va, el segundo llega; en el medio sólo se camina
  const out = reduced ? (p < 0.35 ? 1 : 0) : 1 - ramp(0.04, 0.17, p), ina = reduced ? (p >= 0.35 ? 1 : 0) : ramp(0.58, 0.68, p);
  top.style.opacity = out; top.style.transform = reduced || upright.matches ? '' : `translateY(calc(-52% - ${(1 - out) * 44}px))`;
  top.style.visibility = out < 0.02 ? 'hidden' : 'visible';
  inn.style.opacity = ina; inn.style.visibility = ina < 0.02 ? 'hidden' : 'visible';
  return [out, ina];
}
function target() {
  let v = 0; const h = innerHeight;
  trig.forEach((e, i) => { const r = e.getBoundingClientRect(), [a, b] = span[i]; v += smooth(clamp((a * h - r.top) / ((a - (i === 8 ? Math.max(b, 1.04 - r.height / h) : b)) * h))); });
  return v;
}
function frame(now) {
  requestAnimationFrame(frame);
  if (hidden) return;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  const p = heroP(), raw = target(), scene = ramp(0.05, 0.57, p);
  // un salto largo no recorre lo que hay en el medio: la multitud se suelta y, cuando la página se queda quieta, se ordena directo en lo que toca
  speed = lerp(speed, Math.abs(scrollY - lastY) / dt, 1 - Math.exp(-dt * 14));
  if (reduced) loose = 0; else {
    if (Math.abs(raw + (raw > 0 ? 1 : scene) - s - reel) > 1.3) lost = true; // la distancia cuenta también el recorrido de la cámara
    if (lost) {
      loose = Math.min(1, loose + dt / 0.38);
      if (loose === 1 && speed < 700) { lost = false; s = raw; pull = 0; reel = raw > 0 ? 1 : scene; reelV = 0; pp = p; ppV = 0; walk = 0; hop++; }
    } else loose = Math.max(0, loose - dt / (awake ? 1.25 : 2.1));
    if (loose === 0) awake = true;
  }
  // la cámara va atrás del scroll con un poco de peso; si ya se pasó a otra sección, termina de llegar antes de soltar
  const aim = reduced ? (p < 0.35 ? 0 : 1) : s > 0.001 || raw > 0 ? 1 : scene;
  if (reduced) { reel = aim; pp = p; } else {
    reelV = clamp(reelV + (30 * (aim - reel) - 11 * reelV) * dt, -0.95, 0.95); reel = clamp(reel + reelV * dt); if (Math.abs(aim - reel) < 0.0004 && Math.abs(reelV) < 0.003) { reel = aim; reelV = 0; }
    ppV += (30 * (p - pp) - 11 * ppV) * dt; pp += ppV * dt;
  }
  const outside = reel < 1, goal = outside && !reduced ? 0 : raw;
  const [out, ina] = texts(lost || loose > 0 ? p : pp); // los textos van con la cámara
  // la multitud tiene peso: arranca despacio, se acomoda despacio y puede cambiar de idea a mitad de camino
  if (reduced) s = Math.round(goal);
  else if (!lost) { pull += (PACE * PACE * (goal - s) - 2 * PACE * pull) * dt; s = clamp(s + pull * dt, 0, 9); if (Math.abs(goal - s) < 0.0005 && Math.abs(pull) < 0.001) { s = goal; pull = 0; } }
  const cur = clamp(Math.round(s), 1, 5) - 1;
  if (plates[cur] && !plates[cur].hasAttribute('data-on')) plates.forEach((e, k) => e.toggleAttribute('data-on', k === cur));
  if (!crowd) return;
  if (reduced) { const k = `${scrollY}|${W}|${H}|${crowd.forms.filter(Boolean).length}|${fork.classList.contains('on')}${run.dataset.pick}|${document.body.scrollHeight}`; if (k === still) return; still = k; } // quieto: sólo se redibuja si algo cambió
  if (!reduced) { time += dt; mx = lerp(mx, px, 1 - Math.exp(-dt * 3)); my = lerp(my, py, 1 - Math.exp(-dt * 3)); }
  // la escalera baja sola, y más rápido con el scroll; nunca llega
  const way = reduced ? 0.2 : 0.2 + time * 0.03 + smooth(ramp(0.1, 1, pp)) * 3; walk = reduced ? way : walk ? lerp(walk, way, 1 - Math.exp(-dt * 3.4)) : way;
  const up = upright.matches; crane.progress(reel);
  const f = up ? Math.min(W * 0.45, H * 0.225, (H - under - 24) / 2.15) : Math.min(H * 0.45, W * 0.248);
  const mid = Math.sin(Math.PI * reel), vp = up ? [W * 0.5, lerp(H - 26 - f * 0.95, H * 0.74, shot.pan) - H * 0.19 * mid] : [W * lerp(0.728, 0.272, shot.pan), H * (lerp(0.53, 0.5, shot.pan) - 0.09 * mid)]; // sin texto en pantalla, la torre sube a ocupar el lugar
  const tilt = [f * (0.09 + mx * 0.16 + (reduced ? 0 : Math.sin(time * 0.31) * 0.035)), f * (-0.07 + my * 0.16 + (reduced ? 0 : Math.cos(time * 0.24) * 0.035))];
  const axis = crowd.aim({ phi: shot.phi, ty: shot.ty, w: shot.w, dist: DD * (FAR / DD) ** shot.far, yaw: shot.yaw + (reduced ? 0 : time * 0.05) + mx * 0.22 }, vp, f, tilt);
  const box = rect(out > ina ? top : inn), o = Math.max(out, ina);
  const mask = [box.x, box.y, box.x + box.w * (up ? 1 : 0.92), box.y + box.h];
  const place = (e, k = 0.42) => { const r = rect(e); return [r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w * k, r.h * k), r.h / 2]; };
  const art = (i) => { const q = place(narrow.matches ? $('.spot', arts[i]) : shared, narrow.matches ? 0.45 : 0.41); if (!narrow.matches) q[1] = Math.min(q[1], q[3]); return q; }; // la lámina espera en su lugar
  const m = rect(marchEl), w = rect(word), bust = place(narrow.matches ? $('.spot', contact) : rostro, narrow.matches ? 0.47 : 0.44);
  const anchors = [[vp[0], vp[1], f, f], art(0), art(1), art(2), art(3), art(4), [m.x + m.w / 2, m.y + m.h * 0.52, m.w / 2, m.h / 2], [0, 0, 1, 1], bust, [w.x + w.w / 2, w.y + w.h / 2, w.w / 2, w.h / 2]];
  const d = rect(demo), n = rect(notes);

  // el punto rojo sale primero; la multitud lo sigue
  const k = Math.min(9, Math.floor((lost ? raw : goal) + 0.86)); let id = String(k), at;
  const node = (e) => { const r = rect(e); return [r.x + r.w / 2, r.y + r.h / 2]; };
  if (k === 0) at = axis(shot.ball);
  else if (k === 6 && fork.classList.contains('on') && rect(fork).y < H * 0.86) { const e = picked ?? $('.ask .node'); id = picked ? `6${picked.dataset.k}` : '6n'; at = node(e); }
  else if (k === 7) at = node($('#fin-etapas'));
  else if (k === 8) { const low = contact.getBoundingClientRect().top < innerHeight * 0.55; id = low ? '8v' : '8'; at = node(low ? $('#punto-vos') : $('#punto-notas')); }
  else at = crowd.focus(k, anchors[k], time, mx, my);
  at = [at[0], Math.min(at[1], H - 34)]; // nunca se pierde de vista: si lo que sigue está abajo, espera en el borde
  if (!dot) { dot = at; where = id; }
  id += `·${hop}`; if (lost) { at = dot; id = where; off = [0, 0]; } // sin rumbo no hay a dónde ir: espera
  if (id !== where) { off = [dot[0] - at[0], dot[1] - at[1]]; where = id; }
  const e = reduced ? 0 : Math.exp(-dt * 3.6); off = [off[0] * e, off[1] * e]; dot = [at[0] + off[0], at[1] + off[1]];
  crowd.render({ s, t: time, walk, tilt, out: outside && s < 0.001, calm: lerp(0.2, 0.42, clamp(s)), anchors, bands: [[d.y, d.b, 1], [n.y, n.b, 1]], mask, lit: 1 - o, vp, f, mx, my, loose: smooth(loose), quiet: box.b > 0 && o > 0.3 ? [mask] : reading() });
  // flota siempre: sube y baja, se queda atrás cuando se mueve la página y vuelve pasándose un poco
  const word9 = k === 9, small = id.startsWith('8v') || word9 || k === 6, amp = small ? 2.6 : k === 0 ? 11 : 9, full = word9 ? clamp(w.w * 0.026, 12, 34) : k === 0 ? 24 : 16;
  girth = reduced ? full : lerp(girth, full, 1 - Math.exp(-dt * 4));
  let fx = 0, fy = 0, puff = 1;
  if (!reduced) {
    swayV += (clamp(scrollY - lastY, -90, 90) * -9 - 46 * sway - 6.2 * swayV) * dt; sway = clamp(sway + swayV * dt, -46, 46); lift = lerp(lift, amp, 1 - Math.exp(-dt * 2.4));
    fx = lift * (0.5 * Math.sin(time * 0.83 + 1) + 0.18 * Math.sin(time * 1.9)); fy = lift * (Math.sin(time * 1.35) + 0.22 * Math.sin(time * 2.3 + 2)) + sway * (small ? 0.3 : 1); puff = 1 + 0.045 * Math.sin(time * 1.35 + 0.9);
  }
  lastY = scrollY;
  rumbo.style.transform = `translate3d(${(dot[0] + fx).toFixed(2)}px,${(dot[1] + fy + BAR).toFixed(2)}px,0) scale(${((girth * puff) / 36).toFixed(4)})`;
  pace(dt);
}
// si el equipo no llega a tiempo, baja la definición y después la cantidad
// lo que se está leyendo: hasta cuatro bloques a la vista
const blocks = [[$('.intro h2'), $('.intro p')], ...arts.map((a) => [$('h3', a), $('.more', a), $('.def', a)]), ...['.demo-side', '.run', '.head', '.notes', '.contact form', '.contact h2'].map((q) => [$(q), $(q)])];
function reading() {
  const out = [];
  for (const [a, b, c] of blocks) {
    const r = rect(a), q = rect(b); if (q.b < 0 || r.y > H || !r.h) continue;
    const w = rect(c ?? a); out.push([Math.min(r.x, w.x), r.y, Math.max(r.x + r.w, w.x + w.w), q.b]); if (out.length === 4) break;
  }
  return out;
}
let slow = 0, tier = 0, frames = 0;
function pace(dt) {
  if (++frames < 90 || tier > 2) return;
  slow = lerp(slow, dt, 0.04);
  if (slow > 0.037) { tier++; frames = 0; slow = 0; tier === 1 ? size(1) : crowd.thin(tier === 2 ? 0.55 : 0.35); }
}
let cap = 2;
function size(max = cap) {
  cap = max; BAR = $('.bar').offsetHeight; W = canvas.clientWidth; H = canvas.clientHeight; trig = triggers(); under = top.offsetTop + top.offsetHeight; span = narrow.matches ? TALL : WIDE;
  crowd?.resize(W, H, Math.min(devicePixelRatio || 1, cap));
}
async function boot() {
  try {
    if (!document.createElement('canvas').getContext('webgl2')) throw new Error('sin WebGL');
    await Promise.all(['40px "Libre Caslon Display"'].map((x) => document.fonts.load(x))).catch(() => {});
    const { createCrowd } = await import('./gl/crowd.js');
    const N = matchMedia('(max-width: 900px), (pointer: coarse)').matches ? 150000 : 360000;
    crowd = await createCrowd(canvas, { N, reduced, name: import.meta.env.VITE_MARCA, font: '"Libre Caslon Display"' });
    size(); s = target(); pull = 0; pp = heroP(); reel = s > 0 ? 1 : ramp(0.05, 0.57, pp); $('[data-n]').textContent = N.toLocaleString('es-AR');
    root.classList.add('on-gl');
    const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 900 }) : (f) => setTimeout(f, 60);
    const near = Math.round(s), order = [1, 2, 3, 4, 5, 6, 8, 9].sort((a, b) => Math.abs(a - near) - Math.abs(b - near)); // primero lo que está a la vista
    for (const k of order) { await new Promise((r) => idle(r)); await crowd.need(k); }
    window.__listo = true;
  } catch (e) { console.warn(e); crowd = null; root.classList.remove('on-gl'); root.classList.add('flat'); }
}
size(); requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { hidden = document.hidden; });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (Math.abs(canvas.clientWidth - W) > 1 || Math.abs(canvas.clientHeight - H) > 1) size(); drawFork(); }, 100); });
if (matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', (e) => { px = (e.clientX / innerWidth) * 2 - 1; py = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

// ---------- el enjambre y su bifurcación
const CASES = [
  {
    name: 'Entra un pedido por WhatsApp', from: 'Un cliente, 22:47',
    msg: 'Hola! Necesito 40 cajas de guantes talle M para el jueves. ¿Me pasás precio?',
    steps: [['Lee', 'Pide 40 cajas, talle M, para el jueves.'], ['Recuerda', 'Es cliente mayorista y está al día.'], ['Compara', 'En el depósito hay 62 cajas.'], ['Duda', 'Diez de esas cajas ya están prometidas.'], ['Corrige', 'Quedan 52. Alcanza igual.']],
    ask: '¿Le mando el presupuesto?', ok: 'El cliente recibe el precio esta noche y las 40 cajas quedan reservadas.', no: 'El presupuesto queda en borrador y lo retoma ventas a la mañana.',
  },
  {
    name: 'Llega la factura de un proveedor', from: 'Correo de administración, 9:12',
    msg: 'Adjuntamos la factura de este mes. Vence el día 28.',
    steps: [['Lee', 'Tres ítems, con importes e impuestos.'], ['Recuerda', 'La orden de compra es del mes pasado.'], ['Compara', 'Las cantidades coinciden. Un ítem vino 8% más caro.'], ['Duda', 'Puede ser un aumento ya avisado.'], ['Corrige', 'No hay ningún aviso en el correo. La diferencia sigue.']],
    ask: '¿Freno el pago y mando el reclamo?', ok: 'El proveedor recibe el reclamo con la orden adjunta. El pago espera.', no: 'Se paga completo y la diferencia queda anotada para la próxima compra.',
  },
  {
    name: 'Un cliente reclama una demora', from: 'Chat de la web, 14:30',
    msg: 'Mi compra tenía que llegar ayer y nadie me avisa nada.',
    steps: [['Lee', 'Reclama una entrega de ayer.'], ['Recuerda', 'Salió del depósito el lunes.'], ['Compara', 'El correo la marca demorada: llega mañana.'], ['Duda', 'Ese correo ya falló dos veces esta semana.'], ['Corrige', 'Conviene prometer pasado mañana.']],
    ask: '¿Le aviso y devuelvo el costo del envío?', ok: 'El cliente recibe la fecha nueva y la devolución del envío.', no: 'No se le escribe. El caso pasa a una persona, con todo el contexto.',
  },
];
const run = $('.run'), trace = $('.trace'), ask = $('.ask'), fork = $('.fork'), ways = $('.ways'), way = $$('.way'), after = $('.after'), cases = $('.cases'), again = $('#again');
let timers = [], cur = 0, played = false;
const el = (tag, text) => { const n = document.createElement(tag); n.textContent = text; return n; };
CASES.forEach((c, i) => { const b = el('button', c.name); b.type = 'button'; b.addEventListener('click', () => play(i)); cases.append(b); });
function drawFork() {
  const w = fork.clientWidth || run.clientWidth; if (!w) return;
  const n = 8, half = (w - 24) / 2;
  $$('path', fork).forEach((p, i) => { const x = i ? half + 24 + 8 : 8; p.setAttribute('d', i ? `M${n} 2 C${n} 40 ${x} 20 ${x} 62` : `M${n} 2 C${n} 24 ${n} 40 ${n} 62`); });
}
function draw(i) { // cambiar de problema a mitad de camino corta lo pendiente y arranca de cero
  timers.forEach(clearTimeout); timers = []; cur = i; picked = null; delete run.dataset.pick;
  const c = CASES[i];
  $$('button', cases).forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $('.msg p').textContent = c.msg; $('.msg footer').textContent = c.from;
  trace.replaceChildren(...c.steps.map(([a, b]) => { const li = document.createElement('li'); li.append(el('strong', a), el('span', b)); return li; }));
  $('p', ask).textContent = c.ask; $('p', way[0]).textContent = c.ok; $('p', way[1]).textContent = c.no; way.forEach((w) => ($('b', w).textContent = ''));
  $('[role=status]').textContent = '';
  [ask, fork, ways, after].forEach((e) => e.classList.remove('on')); drawFork();
}
function play(i) {
  played = true; draw(i);
  const on = (e) => e.classList.add('on'), lis = [...trace.children];
  if (reduced) { [...lis, ask, fork, ways].forEach(on); return; }
  let t = 260; // el que duda se toma su tiempo
  lis.forEach((l, k) => { t += [0, 520, 560, 820, 700][k]; timers.push(setTimeout(on, t, l)); });
  timers.push(setTimeout(on, t + 620, ask), setTimeout(on, t + 900, fork), setTimeout(on, t + 980, ways));
}
function choose(k) {
  const c = CASES[cur]; run.dataset.pick = k; picked = $('.node', way[k]); picked.dataset.k = k;
  $('b', way[k]).textContent = 'Esto pasó.'; $('b', way[1 - k]).textContent = 'Esto pudo pasar.';
  $('[role=status]').textContent = `Elegiste ${k ? 'rechazar' : 'aprobar'}. ${k ? c.no : c.ok}`;
  after.classList.add('on'); again.focus({ preventScroll: true });
}
$('#ok').addEventListener('click', () => choose(0));
$('#no').addEventListener('click', () => choose(1));
again.addEventListener('click', () => { // volver es elegir de nuevo, no repetir todo
  picked = null; delete run.dataset.pick; way.forEach((w) => ($('b', w).textContent = '')); after.classList.remove('on'); $('[role=status]').textContent = ''; $('#ok').focus({ preventScroll: true });
});
draw(0);
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); if (!played) play(cur); } }, { threshold: 0.3 }).observe(run);

// ---------- etapas
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { nest.classList.add('in'); o.disconnect(); } }, { threshold: 0.2 }).observe(nest);

// ---------- notas: cada llamada abre la suya
const openNote = () => { const d = location.hash.match(/^#n\d+$/) && $(`${location.hash} details`); if (d) d.open = true; };
$$('.ref').forEach((a) => a.addEventListener('click', () => { const d = $(`${a.hash} details`); if (d) { d.open = true; setTimeout(() => $('summary', d).focus({ preventScroll: true }), 0); } }));
addEventListener('hashchange', openNote); openNote();

// ---------- menú
const burger = $('.burger'), menu = $('#menu');
const setMenu = (open) => {
  burger.setAttribute('aria-expanded', open); menu.classList.toggle('open', open); menu.inert = !open;
  document.body.style.overflow = open ? 'hidden' : '';
};
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
matchMedia('(min-width: 901px)').addEventListener('change', (e) => e.matches && setMenu(false));

// ---------- contacto
const form = $('#form'), idea = $('#idea'), err = $('#err'), sent = $('#sent'), copy = $('#copy');
$$('[data-pick]').forEach((a) => a.addEventListener('click', () => { const i = $$('input[name=tipo]').find((r) => r.value === a.dataset.pick); if (i) i.checked = true; }));
let body = '';
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(form);
  if (!d.get('idea').trim()) {
    err.textContent = 'Contanos en una línea qué pasa hoy, así sabemos por dónde empezar.';
    idea.setAttribute('aria-invalid', 'true'); idea.focus(); return;
  }
  const n = d.get('nombre').trim();
  body = `Hola:\n\n${d.get('idea').trim()}\n\nCreo que necesito: ${d.get('tipo')}${n ? `\n\n${n}` : ''}`;
  location.href = `mailto:${import.meta.env.VITE_CORREO}?subject=${encodeURIComponent(`Consulta: ${d.get('tipo')}`)}&body=${encodeURIComponent(body)}`;
  form.hidden = true; sent.hidden = false; sent.focus({ preventScroll: true });
  sent.scrollIntoView({ block: 'center', behavior: 'auto' });
});
idea.addEventListener('input', () => { err.textContent = ''; idea.removeAttribute('aria-invalid'); });
$('#back').addEventListener('click', () => { sent.hidden = true; form.hidden = false; idea.focus(); });
copy.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(body); copy.textContent = 'Mensaje copiado'; } catch { copy.textContent = 'No se pudo copiar'; }
  setTimeout(() => (copy.textContent = 'Copiar mensaje'), 2200);
});

boot();
