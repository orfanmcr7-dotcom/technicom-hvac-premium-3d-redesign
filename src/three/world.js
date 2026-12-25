import * as THREE from 'three';
import { createHouse, COURT } from './house.js';
import { createYard } from './yard.js';
import { createCars } from './cars.js';
import { createSystem, at } from './system.js';
import { VIEWS, LINKS, RIDES } from './views.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => mix(b, a, Math.exp(-k * dt)), ease = (t) => t * t * t * (t * (t * 6 - 15) + 10), D = Math.PI / 180;
export const quality = () => {
  const small = matchMedia('(max-width: 820px), (pointer: coarse)').matches, weak = (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 2;
  return { small, lite: small || weak, dpr: Math.min(devicePixelRatio || 1, 1.5) };
};
/* long softboxes in a dark room: what the metal reflects */
function studio(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(.012, .02, .036); const lamp = (c, i, w, h, p) => { const l = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); l.position.set(...p); l.lookAt(0, 0, 0); s.add(l); };
  lamp(0xfffaf2, 5, 9, 1.6, [0, 8, 2]); lamp(0xdcebff, 3.4, 1.6, 8, [-9, 3, 4]); lamp(0xa9c4f5, 3.2, 2, 9, [9, 3, -4]); lamp(0xfff0dd, 1.5, 6, 3, [5, 1, 9]);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}
const QUAD = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
/* Lens: bloom, a shallow focus, and blur along the camera's own movement. */
function lens(renderer) {
  const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, main = new THREE.WebGLRenderTarget(4, 4, { ...o, samples: 4 }); main.depthTexture = new THREE.DepthTexture(4, 4); const chain = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false })), up = Array.from({ length: 4 }, () => new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false }));
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  const sm = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: QUAD, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: true });
  const down = sm({ t: { value: null }, px: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 px; varying vec2 vU; void main(){ vec3 c = texture2D(t, vU).rgb * 4.; for (int i = 0; i < 4; i++) c += texture2D(t, vU + px * vec2(i < 2 ? -1. : 1., i % 2 == 0 ? -1. : 1.)).rgb; gl_FragColor = vec4(min(c / 8., vec3(24.)), 1.); }');
  const rise = sm({ t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } }, 'uniform sampler2D t, b; uniform vec2 px; varying vec2 vU; void main(){ vec3 c = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(t, vU + px * vec2(x, y)).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(mix(texture2D(b, vU).rgb, c / 16., .62), 1.); }');
  const fin = sm({ t: { value: main.texture }, z: { value: main.depthTexture }, g: { value: null }, s: { value: null }, inv: { value: new THREE.Matrix4() }, prev: { value: new THREE.Matrix4() }, nf: { value: new THREE.Vector2(.05, 220) }, focus: { value: new THREE.Vector2(10, 0) }, blur: { value: 1 }, time: { value: 0 }, vig: { value: 1 } }, `uniform sampler2D t, z, g, s; uniform mat4 inv, prev; uniform vec2 nf, focus; uniform float blur, time, vig; varying vec2 vU;
    float r(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){ float d = texture2D(z, vU).x; vec4 w = inv * vec4(vec3(vU, d) * 2. - 1., 1.); w /= w.w; vec4 q = prev * w; vec2 v = (vU - (q.xy / q.w * .5 + .5)) * blur; float m = length(v); v *= min(1., .06 / max(m, 1e-5));
      vec3 c = texture2D(t, vU).rgb; if (m > .0012) { float j = r(gl_FragCoord.xy + time) - .5; for (int i = 1; i < 9; i++) c += texture2D(t, vU - v * ((float(i) + j) / 9. - .5)).rgb; c /= 9.; }
      float lz = nf.x * nf.y / (nf.y - d * (nf.y - nf.x)), co = clamp((abs(lz - focus.x) - focus.x * .16) / lz * focus.y, 0., 1.); c = mix(c, texture2D(s, vU).rgb, smoothstep(0., .8, co) * .88);
      c += texture2D(g, vU).rgb * .085; vec2 e = (vU - .5) * vec2(1., .82); c *= mix(1., smoothstep(.86, .2, length(e)), .55 * vig); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += (r(gl_FragCoord.xy * .7 + fract(time)) - .5) * .014; }`);
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); };
  return { size: (w, h) => { main.setSize(w, h); chain.forEach((c, i) => c.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); up.forEach((c, i) => c.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); }, fin,
    render: (sc, camera) => { renderer.setRenderTarget(main); renderer.render(sc, camera); let src = main; for (const c of chain) { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); pass(down, c); src = c; } for (let i = 3; i >= 0; i--) { rise.uniforms.t.value = src.texture; rise.uniforms.b.value = chain[i].texture; rise.uniforms.px.value.set(1 / src.width, 1 / src.height); pass(rise, up[i]); src = up[i]; } fin.uniforms.g.value = up[0].texture; fin.uniforms.s.value = chain[1].texture; pass(fin, null); } };
}

export async function createWorld(canvas, { base, calm = false, progress, tooSlow, failed } = {}) {
  const q = quality(), renderer = new THREE.WebGLRenderer({ canvas, antialias: q.lite, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18; renderer.setClearColor(0x05080f, 1); renderer.debug.onShaderError = (g, p) => { console.warn('A graphics program was rejected.', g.getProgramInfoLog(p)); failed?.(); };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .05, 220), house = await createHouse(base, q.small, progress), yard = createYard(house, q.lite), cars = createCars(house), sys = createSystem(q.lite); scene.environment = studio(renderer); scene.environmentIntensity = .75; scene.add(yard.root, house.root, cars.root, sys.root); sys.root.updateMatrixWorld(true);
  const fx = q.lite ? null : lens(renderer), S = house.shared;
  /* three reflections, each taken once: the living room for polished surfaces indoors, the lit house for the forecourt, the pool and the cars outside, the hall of lights for the cars inside */
  { const blank = new THREE.WebGLCubeRenderTarget(2), tone = renderer.toneMapping, shot = (n, p) => { const rt = new THREE.WebGLCubeRenderTarget(n, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(.1, 200, rt); cc.position.set(...p); cc.update(renderer, scene); return rt.texture; };
    S.uRoom.value = S.uCourt.value = S.uHall.value = blank.texture; S.uBubble.value = 0; renderer.toneMapping = THREE.NoToneMapping; sys.root.visible = yard.root.visible = cars.root.visible = false; const room = shot(128, [3.0, 1.75, -3.4]), hall = shot(q.lite ? 128 : 256, [-11, 1.45, -4.9]); S.uRoom.value = room; yard.root.visible = true; const court = shot(q.lite ? 256 : 512, COURT);
    S.uHall.value = hall; S.uCourt.value = court; renderer.toneMapping = tone; sys.root.visible = cars.root.visible = true; }

  /* ---- camera: an orbit you can hold, joined by flights between places ---- */
  const free = { l: 0, r: 0, t: 0, b: 0 }, frame = { w: 1, h: 1, tall: false }, cur = { t: new THREE.Vector3(), az: 0, el: 0, r: 20, fov: 32, sx: 0, sy: 0 }, user = { az: 0, el: 0, z: 1, vaz: 0, vel: 0, idle: 9 }, sway = { x: 0, y: 0, tx: 0, ty: 0 };
  const st = { cut: 0, right: 0, back: 0, left: 0, wing: 0, top: 0, east: 0, pavl: 0, pavr: 0, night: 0, ghost: 0, sky: 1, out: 1, f1: 1, f2: 1, bs: 1, at: 1, focus: 0, amb: 1 }, goal = { ...st }; let view = null, name = '', flight = null, clock = 0, since = 0, on = {}, listeners = new Set(), power = calm ? 1 : 0;
  const P = new THREE.Vector3(), T = new THREE.Vector3(), tmp = new THREE.Vector3();
  /* how far out the camera may go in one direction: a rounded box keeps it clear of the walls all the way round */
  const reach = (t, b, az, r) => { const x = Math.sin(az), z = Math.cos(az), k = (d, s) => (s > 1e-4 ? (s / Math.max(d, .05)) ** 5 : 0); return (k(b[1] - t.x, x) + k(t.x - b[0], -x) + k(b[3] - t.z, z) + k(t.z - b[2], -z) + (1 / r) ** 5) ** -.2; };
  /* o: an orbit. Close to a wall the lens widens, so the subject keeps its size. Returns the field of view. */
  const orbit = (o, out) => {
    if (!o.box) { out.set(Math.sin(o.az) * Math.cos(o.el), Math.sin(o.el), Math.cos(o.az) * Math.cos(o.el)).multiplyScalar(o.r).add(o.t); return o.fov; }
    const r = reach(o.t, o.box, o.az, o.r), near = 1 - r / o.r, el = o.el + near * (o.lift || 0) * D; out.set(Math.sin(o.az) * r, Math.tan(el) * r, Math.cos(o.az) * r).add(o.t); if (o.box[4] !== undefined) out.y = clamp(out.y, o.box[4], o.box[5]);
    return Math.min(o.wide || 66, 2 * Math.atan(Math.tan(o.fov * D / 2) * (o.r / r) ** (o.dolly ?? .7)) / D);
  };
  /* small things on a wall: turning away from them backs the camera out into the room, and coming round again closes in */
  const p2 = new THREE.Vector3(), wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
  const spot = (o, out = new THREE.Vector3(), look = null) => {
    let fov = orbit(o, out); look?.copy(o.t); if (!o.pan) return look ? fov : out;
    const w = ease(clamp((Math.abs(wrap(o.az - o.home)) / D - 6) / 58, 0, 1)); if (w > 0) { const f2 = orbit({ ...o.pan, az: o.az, el: o.pan.el + (o.el - o.el0) }, p2); out.lerp(p2, w); look?.lerp(o.pan.t, w); fov = mix(fov, f2, w); } return look ? fov : out;
  };
  /* the subject sits in the middle of whatever the panels leave free, and backs off when that space is narrow */
  /* a view with a path: the page's scroll carries the camera along it. g is where it is, gGoal where the scroll wants it. */
  let g = 0, gGoal = 0; const rail = Object.fromEntries(Object.entries(VIEWS).filter(([, v]) => v.path).map(([k, v]) => [k, { at: v.path.map((p) => p[0]), fov: v.path.map((p) => p[3]), p: new THREE.CatmullRomCurve3(v.path.map((p) => new THREE.Vector3(...p[1])), false, 'centripetal'), t: new THREE.CatmullRomCurve3(v.path.map((p) => new THREE.Vector3(...p[2])), false, 'centripetal') }]));
  const along = (k) => { const v = VIEWS[k], c = rail[k], n = c.at.length - 1; let i = 0; while (i < n - 1 && g > c.at[i + 1]) i++; const f = clamp((g - c.at[i]) / (c.at[i + 1] - c.at[i]), 0, 1), u = (i + f) / n, p = c.p.getPoint(u), t = c.t.getPoint(u), d = p.clone().sub(t), r = d.length(), wide = clamp(1.5 / (frame.w / frame.h), 1, frame.tall ? 1.06 : 1.3); return { t, az: Math.atan2(d.x, d.z), el: Math.asin(d.y / r), home: 0, el0: 0, r, fov: Math.min(64, 2 * Math.atan(Math.tan(mix(c.fov[i], c.fov[i + 1], f) * D / 2) * wide) / D), sx: 0, sy: 0, low: v.low }; };
  const resolve = (k) => {
    if (rail[k]) return along(k);
    const v = frame.tall && VIEWS[k].tall ? { ...VIEWS[k], ...VIEWS[k].tall } : VIEWS[k], W = Math.max(120, frame.w - free.l - free.r), H = Math.max(120, frame.h - free.t - free.b), k1 = Math.max(.92, frame.h / W, .82 * frame.h / H);
    const lens = (f, p) => 2 * Math.atan(Math.tan(f * D / 2) * Math.pow(k1, p)) / D, half = (n) => { const b = VIEWS[n]; return { t: new THREE.Vector3(...b.t), el: b.el * D, r: b.r, fov: Math.min(80, lens(b.fov, .42)), box: b.box, lift: b.lift, dolly: b.dolly, wide: 84 }; };
    return { t: new THREE.Vector3(...v.t), az: v.az * D, el: v.el * D, home: v.az * D, el0: v.el * D, box: v.box, lift: v.lift, dolly: v.dolly, wide: v.room ? 84 : 66, pan: v.pan && half(v.pan), r: v.room ? v.r : v.r * Math.pow(k1, v.fit ?? .5), fov: v.room ? Math.min(80, lens(v.fov, .42)) : v.fov || 30, sx: (free.l - free.r) / 2 / frame.w * (v.lean ?? 1), sy: (free.b - free.t) / 2 / frame.h };
  };
  let carry = false; // warm air followed from the furnace into the room
  const set = (k) => { carry = !!RIDES[`${name}>${k}`]; view = VIEWS[k]; name = k; since = 0; Object.assign(goal, { cut: 0, right: 0, back: 0, left: 0, wing: 0, top: 0, east: 1, pavl: view.open ? 1 : 0, pavr: view.open ? 1 : 0, night: 0, ghost: 0, sky: 1, out: 1, f1: 1, f2: 1, bs: 1, at: 1, focus: 0, amb: 1 }, view.state); listeners.forEach((f) => f(k)); };
  const path = new THREE.Vector3(), gaze = new THREE.Vector3(), push = { on: false, p: new THREE.Vector3(), t: new THREE.Vector3() }; let rest = 0, swing = 0, lap = null, turned = 0; // lap: one automatic turn all the way round; idle drift starts from standstill each time the camera lands
  const endLap = (whole) => { if (!lap) return; const l = lap; lap = null; if (!whole) user.az += l.a; l.done(whole); };
  /* all the way round once, back to where it began */
  const LAP = .16, turn = () => { if (calm) { user.az += Math.PI / 2; return Promise.resolve(true); } endLap(false); hold(); return new Promise((done) => { lap = { a: 0, t: 0, T: view.turn || 16, done }; turned = 0; }); };
  const hold = () => { cur.az = wrap(cur.az + user.az + swing); swing = rest = 0; cur.el += user.el; cur.r *= user.z; user.az = user.el = user.vaz = user.vel = 0; user.z = 1; };
  function go(k, { instant = calm } = {}) {
    if (!VIEWS[k]) return Promise.resolve(); endLap(false); hold(); push.on = !!flight; push.go = push.p.clone(); push.gt = push.t.clone(); if (flight) { cur.t = gaze.clone(); P.copy(path); } else spot(cur, P, gaze); /* mid-flight, carry on from here */ const from = name, a = P.clone(), ta = gaze.clone(), fa = { fov: camera.fov, sx: cur.sx, sy: cur.sy }; set(k); const b = resolve(k);
    if (flight) flight.done(false); if (instant || !from) { Object.assign(cur, b); cur.t = b.t.clone(); flight = null; if (instant) { Object.assign(st, goal); jump = true; } return Promise.resolve(true); }
    const rd = RIDES[`${from}>${k}`]; if (rd && !calm) { const end = spot(b), bf = spot(b, tmp, p2), c = new THREE.CatmullRomCurve3([a, ...rd.path.map((p) => new THREE.Vector3(...p)), end], false, 'centripetal'); c.arcLengthDivisions = 400; return new Promise((res) => { flight = { ride: true, c, ta, fa, b, bf, t: 0, T: rd.time, done: res }; }); }
    const end = spot(b), bf = spot(b, tmp, p2), via = LINKS[`${from}>${k}`] || auto(from, k, a, end), pts = [a, ...via.map((v) => new THREE.Vector3(...v.p)), end], tg = [ta, ...via.map((v) => new THREE.Vector3(...v.t)), b.t], c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), d = new THREE.CatmullRomCurve3(tg, false, 'centripetal'), L = c.getLength() + d.getLength() * .35;
    c.arcLengthDivisions = d.arcLengthDivisions = 80; const cuts = c.getLengths(), all = cuts[cuts.length - 1] || 1; /* tie the gaze to the same way-points as the path */
    return new Promise((res) => { flight = { c, d, fa, b, bf, out: pts.some((p) => p.z > .5), t: 0, T: clamp(2 + L * .135, 2.5, 6), all, cuts, done: res }; });
  }
  /* default flight: lift off towards the open front so no wall is crossed */
  function auto(from, k, a, b) { const far = a.distanceTo(b); if (far < 3.2) return []; const A = VIEWS[from], B = VIEWS[k]; if (A.zone && A.zone === B.zone) return []; const inA = A.in, inB = B.in; if (!inA && !inB) return []; const m = a.clone().lerp(b, .5), t = new THREE.Vector3(...A.t).lerp(new THREE.Vector3(...B.t), .5); m.z = Math.max(m.z, 2.4 + far * .42); return [{ p: m.toArray(), t: t.toArray() }]; }
  let jump = true;

  /* ---- hands ---- */
  let drag = null, pinch = 0, dragged = 0; const touch = new Map(); const wake = () => { user.idle = 0; listeners.forEach((f) => f(null)); };
  canvas.addEventListener('pointerdown', (e) => { touch.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); drag = [e.clientX, e.clientY]; pinch = dragged = 0; wake(); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { sway.tx = e.clientX / innerWidth * 2 - 1; sway.ty = e.clientY / innerHeight * 2 - 1; } if (!touch.has(e.pointerId)) return; touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size > 1) { const [a, b] = [...touch.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; } if (!drag || flight) { drag = [e.clientX, e.clientY]; return; } const flat = e.pointerType === 'touch' && !grab; dragged += Math.hypot(e.clientX - drag[0], flat ? 0 : e.clientY - drag[1]); if (lap && dragged > 4) endLap(false); const k = 2.6 / Math.min(frame.w, frame.h) * (view.in ? .72 : 1); user.vaz = -(e.clientX - drag[0]) * k; user.vel = flat ? 0 : (e.clientY - drag[1]) * k; user.az += user.vaz; user.el += user.vel; drag = [e.clientX, e.clientY]; user.idle = 0; });
  const lift = (e) => { touch.delete(e.pointerId); if (!touch.size) drag = null; pinch = 0; }; canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  const zoom = (k) => { user.z = clamp(user.z * k, (view.zoom || [.55, 1.7])[0], (view.zoom || [.55, 1.7])[1]); user.idle = 0; };
  let grab = false; canvas.addEventListener('wheel', (e) => { if (!grab && !e.ctrlKey) return; e.preventDefault(); wake(); if (!flight) zoom(Math.exp(clamp(e.deltaY, -80, 80) * .0016)); }, { passive: false });
  const nudge = (x, y, z = 1) => { wake(); if (flight) return; if (x || y) endLap(false); user.vaz = x * .03; user.vel = y * .03; user.az += x * .12; user.el += y * .08; zoom(z); };

  /* ---- each frame ---- */
  const vp = new THREE.Matrix4(), last = new THREE.Matrix4(), color = { cool: [.22, .62, 1.5], warm: [1.7, .52, .12], fresh: [.35, 1.15, 1.05], stale: [.62, .58, .5], sig: [.3, .85, 1.9] };
  const flows = {}; const fl = (id, c, target, dt, k = 2.2) => { const f = flows[id] ||= { v: 0, c: [...color[c]] }; f.v = damp(f.v, target, k, dt); for (let i = 0; i < 3; i++) f.c[i] = damp(f.c[i], color[c][i], 3, dt); sys.setFlow(id, f.c[0], f.c[1], f.c[2], f.v); };
  const lit = {}, hi = (k, v, dt, col) => { lit[k] = damp(lit[k] || 0, v, 3, dt); sys.kit[k].hi.value = lit[k]; sys.kit[k].scan.value = air; if (col) sys.kit[k].tint.value.lerp(tmpC.setRGB(...col), 1 - Math.exp(-3 * dt)); }, tmpC = new THREE.Color(); let air = 0, lampA = 0, explode = 0, slide = 0, heat = 0, deg = 76, fslide = 0, build = 1;
  const DUCTS = ['trunk', 'riser', 'base', 'living', 'kitchen', 'attic', 'master', 'bath', 'bed'], order = Object.fromEntries(DUCTS.map((k, i) => [k, i]));
  function animate(dt) {
    const f = view.fx || {}, arrive = flight ? clamp(flight.t * 1.3 - .3, 0, 1) : 1, warm = f.air === 'warm'; heat = damp(heat, warm ? 1 : 0, 1.6, dt);
    sys.unit.tick(calm ? 0 : dt * (warm ? .15 : 1) * power); sys.fur.tick(calm ? 0 : dt, heat, .4 + .6 * arrive);
    explode = damp(explode, f.explode ? arrive : 0, 2.2, dt); sys.unit.explode(explode * .62);
    hi('ac', (f.hi === 'ac' ? 1 : 0) * arrive, dt, f.repair ? [1, .38, .1] : [.16, .55, 1]); hi('heat', (f.hi === 'heat' ? 1 : 0) * arrive, dt, f.service ? [.16, .55, 1] : [1, .42, .12]); hi('water', (f.hi === 'water' ? 1 : 0) * arrive, dt); hi('vent', (f.hi === 'vent' ? 1 : 0) * arrive, dt, [.2, .9, .85]); hi('filter', (f.hi === 'filter' ? .8 : 0) * arrive, dt);
    /* supply air: every branch, or a wave through them one by one */
    const ride = !!flight?.ride, ac = warm || ride || (carry && f.air === 'cool') ? 'warm' : f.air === 'fresh' ? 'fresh' : 'cool', b = f.build ? clamp((since - 1.2) / 6.5, 0, 1) : 1; build = f.build ? b : damp(build, 1, 3, dt);
    for (const k of DUCTS) for (const x of sys.ducts[k]) { const u = x.o.material.uniforms, i = order[k], wave = f.wave ? .45 + .55 * Math.max(0, Math.cos(clamp(((air * .55) % 1) * 9 - i, -1, 1) * Math.PI / 2)) : 1, want = ride ? 1.25 : (f.ducts || 0) * wave * arrive; u.uHi.value = damp(u.uHi.value, want, 4, dt); u.uT.value = air; u.uGlass.value = damp(u.uGlass.value, f.ducts && !ride ? 1 : 0, 3, dt); u.uCol.value.lerp(tmpC.setRGB(...color[ac]), 1 - Math.exp(-3 * dt)); u.uAmb.value = st.amb; u.uShow.value = f.build || build < .999 ? clamp(build * (DUCTS.length + 1.5) - i, 0, 1.001) : 1.001; }
    for (const [k, id] of [['return', 'stale'], ['fresh', 'fresh'], ['exhaust', 'stale']]) for (const x of sys.ducts[k]) { const u = x.o.material.uniforms; u.uHi.value = damp(u.uHi.value, (f[k] || 0) * arrive, 4, dt); u.uGlass.value = damp(u.uGlass.value, f[k] ? 1 : 0, 3, dt); u.uT.value = air; u.uCol.value.setRGB(...color[id]).multiplyScalar(.8); u.uAmb.value = st.amb; u.uShow.value = build < .999 ? clamp(build * 3 - 2, 0, 1.001) : 1.001; }
    const puff = (f.air && !f.build ? 1 : f.build ? clamp(build * 6 - 5, 0, 1) : 0) * arrive, rooms = f.rooms || []; for (const k of ['air', 'base', 'living', 'kitchen', 'master', 'bath', 'bed']) fl(k, ac, puff * (k === 'air' ? .8 : .7), dt); for (const k of ['living', 'kitchen', 'master', 'bath', 'bed', 'base']) fl(k + '+', ac, puff * (rooms === 'all' || rooms.includes(k) ? (f.soft || .34) : 0), dt, 1.6);
    fl('cold', 'cool', f.lines ? arrive : 0, dt); fl('warmline', 'warm', f.lines ? arrive * .9 : 0, dt); fl('exh', 'warm', f.outdoor ? arrive * .32 : 0, dt); fl('intake', 'cool', f.outdoor ? arrive * .3 : 0, dt); fl('return', 'stale', f.return ? arrive * .7 : 0, dt); fl('room', f.filter ? 'fresh' : 'stale', f.filter ? arrive * .34 : 0, dt); fl('fresh', 'fresh', f.fresh ? arrive * .9 : 0, dt); fl('exhaust', 'stale', f.exhaust ? arrive * .7 * f.exhaust : 0, dt); fl('signal', 'sig', f.signal ? arrive : 0, dt); fl('signal2', 'sig', f.signal ? arrive * clamp(since - 2.4, 0, 1) : 0, dt); fl('hot', 'warm', f.hi === 'water' ? arrive * .7 : 0, dt);
    sys.flow.m.uniforms.uT.value = air;
    /* filter slides out, is seen, slides home */
    const cyc = (s) => { const t = s % 8; return t < 1 ? 0 : t < 3 ? ease((t - 1) / 2) : t < 6 ? 1 : 1 - ease((t - 6) / 2); }; slide = damp(slide, f.filter ? .1 + .34 * cyc(since) : 0, 6, dt); sys.media.position.x = sys.mediaHome + slide; sys.grille.position.x = sys.mediaHome + .008 + slide * 1.75; fslide = damp(fslide, f.service ? cyc(since) : 0, 5, dt); sys.fur.filter.position.z = fslide * .82;
    deg = damp(deg, f.signal ? (since < 2 ? 76 : 70) : 70, .8, dt); sys.th.draw(deg, 'cool', f.signal ? .5 + .5 * Math.sin(clock * 5) : 0); sys.th.halo.material.opacity = damp(sys.th.halo.material.opacity, f.signal ? .5 + .4 * Math.sin(clock * 5) : 0, 6, dt);
    sys.lamp[0].intensity = damp(sys.lamp[0].intensity, 5.5 * st.bs, 4, dt); sys.lamp[1].intensity = 7 * st.out * power * (st.sky > .5 ? 1 : .5); sys.lamp[2].intensity = 5 * st.f1 * power; sys.attic.intensity = 4 * Math.max(st.at, .25) * (view.in ? 1 : 0); sys.sun.intensity = 1.0 * st.sky; scene.environmentIntensity = .62 * (.35 + .65 * st.sky);
    { const c = f.lamp ? arrive : 0; lampA = damp(lampA, c, 2.5, dt); if (f.lamp) S.uLampP.value[1].set(...f.lamp, 1.1); S.uLampC.value[1].setRGB(.2, .62, 1.5).multiplyScalar(lampA * (.85 + .15 * Math.sin(clock * 2))); }
    S.uLampP.value[0].set(...at(3.3, 4.1, -1.8), 2.2); S.uLampC.value[0].setRGB(2.4, .7, .12).multiplyScalar(heat * .28 * (.94 + .06 * Math.sin(clock * 13)));
  }
  function draw(dt, show = true) {
    clock += dt; since += dt; if (!calm) air += dt; if (!view) return; power = Math.min(1, power + dt * .36);
    for (const k in st) if (goal[k] !== undefined) st[k] = damp(st[k], goal[k], k === 'cut' || k === 'wing' || k === 'east' || k === 'pavl' || k === 'pavr' ? 1.7 : 2.4, dt); for (const k of ['cut', 'right', 'back', 'left', 'wing', 'top', 'east', 'pavl', 'pavr']) if (Math.abs(st[k] - goal[k]) < .004) st[k] = goal[k];
    const v = view, up = v.up || [-14, 34]; let fov = cur.fov;
    if (flight) {
      flight.t = clamp(flight.t + dt / flight.T, 0, 1); const e = clamp(flight.ride ? mix(flight.t, ease(flight.t), .6) : ease(flight.t), 0, 1), n = flight.c.points.length - 1; flight.c.getPointAt(e, P); if (flight.ride) { flight.c.getPointAt(Math.min(1, e + .06), T); if (e < .1) T.lerp(flight.ta, 1 - ease(e / .1)); if (e > .74) T.lerp(flight.b.t, ease(clamp((e - .74) / .12, 0, 1))); } else { let l = e * flight.all, i = 1; while (i < flight.cuts.length - 1 && flight.cuts[i] < l) i++; const u = (i - 1 + (l - flight.cuts[i - 1]) / Math.max(1e-5, flight.cuts[i] - flight.cuts[i - 1])) / (flight.cuts.length - 1); flight.d.getPoint(clamp(n > 1 ? u : e, 0, 1), T); } if (push.on) { const k = flight.t * flight.T * (1 - flight.t) ** 6; P.addScaledVector(push.go, k); T.addScaledVector(push.gt, k); } if (flight.t > dt / flight.T * 1.5) { push.p.subVectors(P, path).divideScalar(Math.max(dt, 1e-3)); push.t.subVectors(T, gaze).divideScalar(Math.max(dt, 1e-3)); } path.copy(P); gaze.copy(T); fov = mix(flight.fa.fov, flight.bf, e); if (flight.ride) fov = mix(fov, 78, Math.sin(Math.PI * e) ** .4); const w = resolve(name); cur.sx = mix(flight.fa.sx, w.sx, e); cur.sy = mix(flight.fa.sy, w.sy, e);
      if (flight.t >= 1) { const f = flight; flight = null; if (view.turn && !calm) lap = { a: 0, t: -.9, T: view.turn, done: () => {} }; Object.assign(cur, f.b, { sx: cur.sx, sy: cur.sy }); cur.t = f.b.t.clone(); swing = rest = 0; f.done(true); }
    }
    if (!flight) {
      const w = resolve(name), near = v.in && !v.open; for (const k of ['r', 'fov', 'sx', 'sy']) cur[k] = damp(cur[k], w[k], 3.2, dt); cur.pan = w.pan;
      if (v.path) { const d = gGoal - g; g = calm || Math.abs(d) < 1e-5 ? gGoal : damp(g, gGoal, 4.2, dt); Object.assign(cur, { az: w.az, el: w.el, r: w.r, fov: w.fov }); cur.t.copy(w.t); if (Math.abs(d) > .004 && !drag) { user.az = damp(user.az, 0, 3, dt); user.el = damp(user.el, 0, 3, dt); user.z = damp(user.z, 1, 3, dt); } }
      if (!drag) { user.az += user.vaz; user.el += user.vel; const k = Math.exp(-5 * dt); user.vaz *= k; user.vel *= k; } user.idle += dt;
      user.el = v.in ? clamp(user.el, up[0] * D, up[1] * D) : clamp(cur.el + user.el, Math.min((v.low ?? 1.2) * D, v.path ? cur.el : 9), 72 * D) - cur.el;
      if (lap) { lap.t += dt; rest = 0; if (lap.t > 0) { const u = Math.min(1, lap.t / lap.T), k = 2 * LAP * (1 - LAP); turned = u < LAP ? u * u / k : u > 1 - LAP ? 1 - (1 - u) ** 2 / k : (u - LAP / 2) / (1 - LAP); lap.a = turned * Math.PI * 2; if (u >= 1) { const l = lap; lap = null; l.done(true); } } }
      if (v.spin && !lap && !calm && user.idle > 1.2) cur.az += v.spin * D * dt * Math.min(1, (user.idle - 1.2) * .5) * ease(Math.min(1, rest / 3));
      rest += dt; swing = v.drift && !calm ? Math.sin(rest * .28) * ease(Math.min(1, rest / 6)) * v.drift * D : 0;
      fov = spot({ ...cur, az: cur.az + user.az + swing + (lap ? lap.a : 0), el: cur.el + user.el, r: near ? cur.r : cur.r * user.z }, P, T); if (near) fov = clamp(fov * user.z ** .8, 14, 92); gaze.copy(T);
    }
    /* walls: a whole-house view opens every side that faces the camera; on the way into a room the front closes behind it */
    { const x = P.x, z = P.z + 3.8, l = Math.hypot(x, z) || 1, f = (d, was) => (d / l > (was ? .2 : .3) ? 1 : 0); if (v.open) { goal.cut = f(z, goal.cut); goal.right = f(x, goal.right); goal.back = f(-z, goal.back); goal.left = f(-x, goal.left); goal.wing = -x / l > (goal.wing ? .76 : .84) ? 1 : 0; const up1 = (P.y - 3) / P.distanceTo(T); goal.top = up1 > (goal.top ? .36 : .44) ? 1 : 0; } else { goal.right = goal.back = goal.left = goal.wing = goal.top = 0; if (v.in) goal.cut = flight?.out && !(flight.t > .5 && P.z < .2) ? 1 : 0; } }
    sway.x = damp(sway.x, sway.tx, 2.5, dt); sway.y = damp(sway.y, sway.ty, 2.5, dt); if (!calm && !drag) { const r = P.distanceTo(T); tmp.copy(P).sub(T).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -sway.x * .035); tmp.y += sway.y * r * .02; P.copy(T).add(tmp); }
    if (!v.in && P.y < .5 && !flight) P.y = .5; const intro = 1 - power; if (intro > 0 && !calm) { tmp.copy(P).sub(T).multiplyScalar(1 + ease(intro) * .34); P.copy(T).add(tmp); } yard.gate(calm ? 1 : ease(clamp(power * 1.9 - .06, 0, 1))); // the first look comes in through the gates
    camera.position.copy(P); camera.lookAt(T); camera.fov = fov; camera.aspect = frame.w / frame.h; camera.setViewOffset(frame.w, frame.h, -cur.sx * frame.w, cur.sy * frame.h, frame.w, frame.h); camera.updateMatrixWorld();
    S.uCut.value = st.cut; S.uSide.value.set(st.right, st.back, st.left); S.uWing.value = st.wing; S.uTop.value = st.top; S.uPart.value.set(st.east, st.pavl, st.pavr); S.uNight.value = st.night; S.uTime.value = clock; S.uEye.value.copy(P); S.uBubble.value = damp(S.uBubble.value, flight ? (flight.ride ? .8 : Math.min(1.15, P.distanceTo(T) * .4)) : Math.min(.3, P.distanceTo(T) * .25), 5, dt); const on1 = clamp(power * 1.6 - .25, 0, 1), fl1 = (k, d) => { const t = clamp(on1 * 2.4 - d, 0, 1); return t < .5 && t > 0 ? .25 + .35 * (Math.sin(clock * 60) > .1) : t; };
    Object.assign(house.mix, { sky: st.sky * (.45 + .55 * power), out: st.out * fl1(0, .1), f1: st.f1 * fl1(0, .55), f2: st.f2 * fl1(0, 1.0), bs: st.bs, at: st.at }); house.apply(); house.ghost(house.groups, st.ghost); cars.ghost.value = st.ghost; cars.power.value = house.mix.out * (.4 + .6 * (house.mix.f1 + house.mix.f2) / 2); animate(dt); yard.tick();
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (jump) { last.copy(vp); jump = false; }
    if (show) reflect(dt);
    if (!show) { /* time passes, nothing is drawn */ } else if (fx && !plain) { const u = fx.fin.uniforms; u.inv.value.copy(vp).invert(); u.prev.value.copy(last); u.time.value = clock % 97; u.blur.value = calm ? 0 : clamp(.5 * .0167 / Math.max(dt, .004), .1, .8); u.focus.value.set(P.distanceTo(T), st.focus); fx.render(scene, camera); } else { renderer.setRenderTarget(null); renderer.render(scene, camera); } last.copy(vp); listeners.forEach((f) => f.frame?.(dt));
  }
  /* the forecourt mirrors the house: the scene drawn once more from below the ground, at half size, while the camera is outside */
  const mir = { cam: new THREE.PerspectiveCamera(), plane: new THREE.Plane(), v: new THREE.Vector4(), q: new THREE.Vector4(), on: 0, k: q.lite ? .4 : .55, rt: new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }) }, G = yard.glass; mir.cam.matrixAutoUpdate = true; G.uMirror.value = mir.rt.texture;
  const reflect = (dt) => {
    const want = !plain && !view.in && !view.open && st.cut < .3 && P.y > .15; mir.on = jump ? +want : damp(mir.on, want ? 1 : 0, 4, dt); G.uMirOn.value = mir.on > .99 ? 1 : mir.on < .01 ? 0 : mir.on; if (!G.uMirOn.value) return;
    const w = Math.max(2, Math.round(frame.w * dpr * mir.k)), h = Math.max(2, Math.round(frame.h * dpr * mir.k)); if (mir.rt.width !== w || mir.rt.height !== h) mir.rt.setSize(w, h);
    const c = mir.cam, M = c.projectionMatrix.copy(camera.projectionMatrix), e = M.elements; c.up.set(0, -1, 0); c.position.set(P.x, -P.y, P.z); c.lookAt(T.x, -T.y, T.z); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); e[8] *= -1;
    G.uMirM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(M).multiply(c.matrixWorldInverse);
    mir.plane.setComponents(0, 1, 0, -.012).applyMatrix4(c.matrixWorldInverse); const { v, q: o } = mir; v.set(mir.plane.normal.x, mir.plane.normal.y, mir.plane.normal.z, mir.plane.constant); o.set((Math.sign(v.x) + e[8]) / e[0], (Math.sign(v.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v.multiplyScalar(2 / v.dot(o)); e[2] = v.x; e[6] = v.y; e[10] = v.z + 1; e[14] = v.w; c.projectionMatrixInverse.copy(M).invert();
    const off = [yard.lawn, yard.soil, yard.grass, yard.spring.userData.disc, sys.root], was = off.map((x) => x.visible); off.forEach((x) => { x.visible = false; }); renderer.setRenderTarget(mir.rt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(null); off.forEach((x, i) => { x.visible = was[i]; });
  };
  /* ---- loop, size, thrift ---- */
  let paused = false, raf = 0, t0 = 0, dpr = q.dpr, sum = 0, n = 0, lost = false, gone = false; const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; Object.assign(frame, { w, h, tall: w / h < .95 }); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); fx?.size(Math.round(w * dpr), Math.round(h * dpr)); if (view && !flight) { const b = resolve(name); for (const k of ['r', 'fov', 'sx', 'sy', 'pan']) cur[k] = b[k]; } jump = true; };
  /* keep it smooth: fewer pixels first, then no lens effects or grass, and stills when even that is too much */
  let plain = false, settled = 0;
  let stuck = 0, seen = 0, looked = false;
  /* Some graphics drivers accept everything and still draw nothing. Look at a few points after three seconds to be sure. */
  const blank = () => { const g = renderer.getContext(), px = new Uint8Array(4), w = g.drawingBufferWidth, h = g.drawingBufferHeight; let lo = 255, hi = 0; renderer.setRenderTarget(null); for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) { g.readPixels(w * i / 6 | 0, h * j / 6 | 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); const v = px[0] + px[1] + px[2]; lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo < 4; };
  const pace = (ms) => { if (ms > 1500) { if (++stuck > 3) tooSlow?.(); return; } stuck = 0; if (++settled < 8) return; sum += ms; const m = sum / ++n; if (n < (m > 45 ? 14 : 45)) return; sum = n = 0; if (m < 22) return; if (dpr > .85) { dpr = Math.max(.8, dpr * (m > 40 ? .68 : .84)); settled = 0; size(); } else if (m > 28 && !plain) { plain = true; settled = 0; yard.grass.visible = false; } else if (m > 140) tooSlow?.(); }, loop = (t) => { raf = requestAnimationFrame(loop); const ms = t - t0; t0 = t; draw(clamp(ms / 1000, 0, .05)); seen += Math.min(ms, 400); if (!looked && seen > 3200 && (looked = true) && blank()) { console.warn('The 3D picture stayed empty.'); failed?.(); return; } pace(ms); }, run = () => { cancelAnimationFrame(raf); settled = 0; if (!document.hidden && !lost && !paused) { t0 = performance.now(); raf = requestAnimationFrame(loop); } };
  new ResizeObserver(size).observe(canvas); size(); document.addEventListener('visibilitychange', run); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = gone = true; cancelAnimationFrame(raf); setTimeout(() => gone && failed?.(), 2500); }); /* a phone short of memory takes the 3D away */ canvas.addEventListener('webglcontextrestored', () => { lost = gone = false; size(); run(); });
  go('home', { instant: false }); Object.assign(st, goal); await renderer.compileAsync(scene, camera);
  /* first look: on the front page the house comes on light by light */
  const begin = (k) => { flight = null; name = ''; go(k); Object.assign(st, goal); power = calm || k !== 'home' ? 1 : 0; jump = true; };
  const pr = new THREE.Vector3(), project = (p, out) => { pr.set(...p).project(camera); out.x = (pr.x * .5 + .5) * frame.w; out.y = (.5 - pr.y * .5) * frame.h; out.on = pr.z < 1; return out; };
  return { scene, go, begin, glide: (v, now) => { gGoal = clamp(v, 0, 1); if (now) g = gGoal; }, get grab() { return grab; }, set grab(v) { grab = v; }, pause: (v) => { if (v === paused) return; paused = v; run(); }, start: run, stop: () => { cancelAnimationFrame(raf); lost = true; }, draw, project, nudge, zoom: (k) => { wake(); if (!flight) zoom(k); }, get view() { return name; }, get flying() { return !!flight; }, get turning() { return lap ? Math.max(turned, .001) : 0; }, get held() { return !!drag && touch.size > 0; }, get dragged() { return dragged > 6; }, turn: () => (flight ? Promise.resolve(false) : turn()), space: (o) => Object.assign(free, o), get power() { return power; }, get since() { return since; }, listen: (f) => (listeners.add(f), () => listeners.delete(f)), frame, camera, renderer, quality: q, settle: (k) => { go(k, { instant: true }); power = 1; Object.assign(st, goal); for (let i = 0; i < 40; i++) { clock += .05; since += .05; air += calm ? 0 : .05; animate(.05); } jump = true; }, step: (n, dt = 1 / 30) => { for (let i = 1; i <= n; i++) draw(dt, i > n - 2); }, state: st };
}
