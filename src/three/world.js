import * as THREE from 'three';
import { createHouse } from './house.js';
import { createYard } from './yard.js';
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
  lamp(0xfff4e4, 5, 9, 1.6, [0, 8, 2]); lamp(0xdcebff, 3.4, 1.6, 8, [-9, 3, 4]); lamp(0x4f90ff, 3.4, 2, 9, [9, 3, -4]); lamp(0xffd9ae, 1.5, 6, 3, [5, 1, 9]);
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

export async function createWorld(canvas, { base, calm = false, progress, tooSlow } = {}) {
  const q = quality(), renderer = new THREE.WebGLRenderer({ canvas, antialias: q.lite, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18; renderer.setClearColor(0x05080f, 1);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .05, 220), house = await createHouse(base, q.small, progress), yard = createYard(house, q.lite), sys = createSystem(q.lite); scene.environment = studio(renderer); scene.environmentIntensity = .75; scene.add(yard.root, house.root, sys.root); sys.root.updateMatrixWorld(true);
  const fx = q.lite ? null : lens(renderer), S = house.shared;
  /* one reflection of the living room serves every polished surface indoors */
  { const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(.1, 60, rt), blank = new THREE.WebGLCubeRenderTarget(2); S.uRoom.value = blank.texture; cc.position.set(3.0, 1.75, -3.4); S.uBubble.value = 0; sys.root.visible = false; yard.root.visible = false; const e = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; cc.update(renderer, scene); renderer.toneMapping = e; sys.root.visible = yard.root.visible = true; S.uRoom.value = rt.texture; }

  /* ---- camera: an orbit you can hold, joined by flights between places ---- */
  const free = { l: 0, r: 0, t: 0, b: 0 }, frame = { w: 1, h: 1, tall: false }, cur = { t: new THREE.Vector3(), az: 0, el: 0, r: 20, fov: 32, sx: 0, sy: 0 }, user = { az: 0, el: 0, z: 1, vaz: 0, vel: 0, idle: 9 }, sway = { x: 0, y: 0, tx: 0, ty: 0 };
  const st = { cut: 0, night: 0, ghost: 0, sky: 1, out: 1, f1: 1, f2: 1, bs: 1, at: 1, focus: 0, amb: 1 }, goal = { ...st }; let view = null, name = '', flight = null, clock = 0, since = 0, on = {}, listeners = new Set(), power = calm ? 1 : 0;
  const P = new THREE.Vector3(), T = new THREE.Vector3(), tmp = new THREE.Vector3(), spot = (o, out = new THREE.Vector3()) => out.set(Math.sin(o.az) * Math.cos(o.el), Math.sin(o.el), Math.cos(o.az) * Math.cos(o.el)).multiplyScalar(o.r).add(o.t);
  /* the subject sits in the middle of whatever the panels leave free, and backs off when that space is narrow */
  const resolve = (k) => {
    const v = VIEWS[k], W = Math.max(120, frame.w - free.l - free.r), H = Math.max(120, frame.h - free.t - free.b), k1 = Math.max(.92, frame.h / W, .82 * frame.h / H);
    return { t: new THREE.Vector3(...v.t), az: v.az * D, el: v.el * D, r: v.r * Math.pow(k1, v.fit ?? .5), fov: v.fov || 30, sx: (free.l - free.r) / 2 / frame.w * (v.lean ?? 1), sy: (free.b - free.t) / 2 / frame.h };
  };
  let carry = false; // warm air followed from the furnace into the room
  const set = (k) => { carry = !!RIDES[`${name}>${k}`]; view = VIEWS[k]; name = k; since = 0; Object.assign(goal, { cut: 0, night: 0, ghost: 0, sky: 1, out: 1, f1: 1, f2: 1, bs: 1, at: 1, focus: 0, amb: 1 }, view.state); listeners.forEach((f) => f(k)); };
  const path = new THREE.Vector3(), gaze = new THREE.Vector3(), push = { on: false, p: new THREE.Vector3(), t: new THREE.Vector3() }; let rest = 0, swing = 0; // idle drift starts from standstill each time the camera lands
  const hold = () => { cur.az += user.az + swing; swing = rest = 0; cur.el += user.el; cur.r *= user.z; user.az = user.el = user.vaz = user.vel = 0; user.z = 1; };
  function go(k, { instant = calm } = {}) {
    if (!VIEWS[k]) return Promise.resolve(); hold(); push.on = !!flight; push.go = push.p.clone(); push.gt = push.t.clone(); if (flight) { cur.t = gaze.clone(); P.copy(path); } else spot(cur, P); /* mid-flight, carry on from here */ const from = name, a = P.clone(), ta = cur.t.clone(), fa = { fov: cur.fov, sx: cur.sx, sy: cur.sy }; set(k); const b = resolve(k);
    if (flight) flight.done(false); if (instant || !from) { Object.assign(cur, b); cur.t = b.t.clone(); flight = null; if (instant) { Object.assign(st, goal); jump = true; } return Promise.resolve(true); }
    const rd = RIDES[`${from}>${k}`]; if (rd && !calm) { const end = spot(b), c = new THREE.CatmullRomCurve3([a, ...rd.path.map((p) => new THREE.Vector3(...p)), end], false, 'centripetal'); c.arcLengthDivisions = 400; return new Promise((res) => { flight = { ride: true, c, ta, fa, b, t: 0, T: rd.time, done: res }; }); }
    const end = spot(b), via = LINKS[`${from}>${k}`] || auto(from, k, a, end), pts = [a, ...via.map((v) => new THREE.Vector3(...v.p)), end], tg = [ta, ...via.map((v) => new THREE.Vector3(...v.t)), b.t], c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), d = new THREE.CatmullRomCurve3(tg, false, 'centripetal'), L = c.getLength() + d.getLength() * .35;
    c.arcLengthDivisions = d.arcLengthDivisions = 80; const cuts = c.getLengths(), all = cuts[cuts.length - 1] || 1; /* tie the gaze to the same way-points as the path */
    return new Promise((res) => { flight = { c, d, fa, b, t: 0, T: clamp(2 + L * .135, 2.5, 6), all, cuts, done: res }; });
  }
  /* default flight: lift off towards the open front so no wall is crossed */
  function auto(from, k, a, b) { const far = a.distanceTo(b); if (far < 3.2) return []; const A = VIEWS[from], B = VIEWS[k], inA = A.in, inB = B.in; if (!inA && !inB) return []; const m = a.clone().lerp(b, .5), t = new THREE.Vector3(...A.t).lerp(new THREE.Vector3(...B.t), .5); m.z = Math.max(m.z, 2.4 + far * .42); return [{ p: m.toArray(), t: t.toArray() }]; }
  let jump = true;

  /* ---- hands ---- */
  let drag = null, pinch = 0; const touch = new Map(); const wake = () => { user.idle = 0; listeners.forEach((f) => f(null)); };
  canvas.addEventListener('pointerdown', (e) => { touch.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); drag = [e.clientX, e.clientY]; pinch = 0; wake(); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { sway.tx = e.clientX / innerWidth * 2 - 1; sway.ty = e.clientY / innerHeight * 2 - 1; } if (!touch.has(e.pointerId)) return; touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size > 1) { const [a, b] = [...touch.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; } if (!drag || flight) { drag = [e.clientX, e.clientY]; return; } const k = 2.6 / Math.min(frame.w, frame.h) * (view.in ? .55 : 1); user.vaz = -(e.clientX - drag[0]) * k; user.vel = (e.clientY - drag[1]) * k; user.az += user.vaz; user.el += user.vel; drag = [e.clientX, e.clientY]; user.idle = 0; });
  const lift = (e) => { touch.delete(e.pointerId); if (!touch.size) drag = null; pinch = 0; }; canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  const zoom = (k) => { user.z = clamp(user.z * k, (view.zoom || [.55, 1.7])[0], (view.zoom || [.55, 1.7])[1]); user.idle = 0; };
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); wake(); if (!flight) zoom(Math.exp(clamp(e.deltaY, -80, 80) * .0016)); }, { passive: false });
  const nudge = (x, y, z = 1) => { wake(); if (flight) return; user.vaz = x * .03; user.vel = y * .03; user.az += x * .12; user.el += y * .08; zoom(z); };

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
    fl('cold', 'cool', f.lines ? arrive : 0, dt); fl('warmline', 'warm', f.lines ? arrive * .9 : 0, dt); fl('exh', 'warm', f.outdoor ? arrive * .32 : 0, dt); fl('intake', 'cool', f.outdoor ? arrive * .3 : 0, dt); fl('return', 'stale', f.return ? arrive * .7 : 0, dt); fl('room', f.filter ? 'fresh' : 'stale', f.filter ? arrive * .5 : 0, dt); fl('fresh', 'fresh', f.fresh ? arrive * .9 : 0, dt); fl('exhaust', 'stale', f.exhaust ? arrive * .7 : 0, dt); fl('signal', 'sig', f.signal ? arrive : 0, dt); fl('signal2', 'sig', f.signal ? arrive * clamp(since - 2.4, 0, 1) : 0, dt); fl('hot', 'warm', f.hi === 'water' ? arrive * .7 : 0, dt);
    sys.flow.m.uniforms.uT.value = air;
    /* filter slides out, is seen, slides home */
    const cyc = (s) => { const t = s % 8; return t < 1 ? 0 : t < 3 ? ease((t - 1) / 2) : t < 6 ? 1 : 1 - ease((t - 6) / 2); }; slide = damp(slide, f.filter ? .1 + .34 * cyc(since) : 0, 6, dt); sys.media.position.x = sys.mediaHome + slide; sys.grille.position.x = sys.mediaHome + .008 + slide * 1.75; fslide = damp(fslide, f.service ? cyc(since) : 0, 5, dt); sys.fur.filter.position.z = fslide * .82;
    deg = damp(deg, f.signal ? (since < 2 ? 76 : 70) : 70, .8, dt); sys.th.draw(deg, 'cool', f.signal ? .5 + .5 * Math.sin(clock * 5) : 0); sys.th.halo.material.opacity = damp(sys.th.halo.material.opacity, f.signal ? .5 + .4 * Math.sin(clock * 5) : 0, 6, dt);
    sys.lamp[0].intensity = damp(sys.lamp[0].intensity, 5.5 * st.bs, 4, dt); sys.lamp[1].intensity = 7 * st.out * power * (st.sky > .5 ? 1 : .5); sys.lamp[2].intensity = 5 * st.f1 * power; sys.attic.intensity = 4 * Math.max(st.at, .25) * (st.cut > .3 ? 1 : 0); sys.sun.intensity = 1.0 * st.sky; scene.environmentIntensity = .62 * (.35 + .65 * st.sky);
    { const c = f.lamp ? arrive : 0; lampA = damp(lampA, c, 2.5, dt); if (f.lamp) S.uLampP.value[1].set(...f.lamp, 1.1); S.uLampC.value[1].setRGB(.2, .62, 1.5).multiplyScalar(lampA * (.85 + .15 * Math.sin(clock * 2))); }
    S.uLampP.value[0].set(...at(3.3, 4.1, -1.8), 2.2); S.uLampC.value[0].setRGB(2.4, .7, .12).multiplyScalar(heat * .28 * (.94 + .06 * Math.sin(clock * 13)));
  }
  function draw(dt, show = true) {
    clock += dt; since += dt; if (!calm) air += dt; if (!view) return; power = Math.min(1, power + dt * .45);
    for (const k in st) if (goal[k] !== undefined) st[k] = damp(st[k], goal[k], k === 'cut' ? 1.7 : 2.4, dt); if (Math.abs(st.cut - goal.cut) < .004) st.cut = goal.cut;
    const v = view, lim = v.in ? [v.sweep || 38, v.up || [-10, 26]] : [1e9, null];
    if (flight) {
      flight.t = clamp(flight.t + dt / flight.T, 0, 1); const e = clamp(flight.ride ? mix(flight.t, ease(flight.t), .6) : ease(flight.t), 0, 1), n = flight.c.points.length - 1; flight.c.getPointAt(e, P); if (flight.ride) { flight.c.getPointAt(Math.min(1, e + .06), T); if (e < .1) T.lerp(flight.ta, 1 - ease(e / .1)); if (e > .74) T.lerp(flight.b.t, ease(clamp((e - .74) / .12, 0, 1))); } else { let l = e * flight.all, i = 1; while (i < flight.cuts.length - 1 && flight.cuts[i] < l) i++; const u = (i - 1 + (l - flight.cuts[i - 1]) / Math.max(1e-5, flight.cuts[i] - flight.cuts[i - 1])) / (flight.cuts.length - 1); flight.d.getPoint(clamp(n > 1 ? u : e, 0, 1), T); } if (push.on) { const k = flight.t * flight.T * (1 - flight.t) ** 6; P.addScaledVector(push.go, k); T.addScaledVector(push.gt, k); } if (flight.t > dt / flight.T * 1.5) { push.p.subVectors(P, path).divideScalar(Math.max(dt, 1e-3)); push.t.subVectors(T, gaze).divideScalar(Math.max(dt, 1e-3)); } path.copy(P); gaze.copy(T); cur.fov = mix(flight.fa.fov, flight.b.fov, e); if (flight.ride) cur.fov = mix(cur.fov, 78, Math.sin(Math.PI * e) ** .4); const w = resolve(name); cur.sx = mix(flight.fa.sx, w.sx, e); cur.sy = mix(flight.fa.sy, w.sy, e);
      if (flight.t >= 1) { const f = flight; flight = null; Object.assign(cur, f.b, { sx: cur.sx, sy: cur.sy }); cur.t = f.b.t.clone(); swing = rest = 0; f.done(true); }
    }
    if (!flight) {
      const w = resolve(name); for (const k of ['r', 'fov', 'sx', 'sy']) cur[k] = damp(cur[k], w[k], 3.2, dt);
      if (!drag) { user.az += user.vaz; user.el += user.vel; const k = Math.exp(-5 * dt); user.vaz *= k; user.vel *= k; } user.idle += dt;
      if (v.in) { user.az = clamp(user.az, -lim[0] * D, lim[0] * D); user.el = clamp(user.el, lim[1][0] * D, lim[1][1] * D); } else user.el = clamp(cur.el + user.el, (v.low ?? 1.2) * D, 72 * D) - cur.el;
      if (v.spin && !calm && user.idle > 1.2) cur.az += v.spin * D * dt * Math.min(1, (user.idle - 1.2) * .5) * ease(Math.min(1, rest / 3));
      rest += dt; swing = v.drift && !calm ? Math.sin(rest * .28) * ease(Math.min(1, rest / 6)) * v.drift * D : 0; const o = { t: cur.t, az: cur.az + user.az + swing, el: cur.el + user.el, r: cur.r * user.z }; spot(o, P); T.copy(cur.t);
    }
    sway.x = damp(sway.x, sway.tx, 2.5, dt); sway.y = damp(sway.y, sway.ty, 2.5, dt); if (!calm && !drag) { const r = P.distanceTo(T); tmp.copy(P).sub(T).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -sway.x * .035); tmp.y += sway.y * r * .02; P.copy(T).add(tmp); }
    if (!v.in && P.y < .35 && !flight) P.y = .35; const intro = 1 - power; if (intro > 0 && !calm) { tmp.copy(P).sub(T).applyAxisAngle(THREE.Object3D.DEFAULT_UP, intro * intro * -.7).multiplyScalar(1 + ease(intro) * .55); P.copy(T).add(tmp); }
    camera.position.copy(P); camera.lookAt(T); camera.fov = cur.fov; camera.aspect = frame.w / frame.h; camera.setViewOffset(frame.w, frame.h, -cur.sx * frame.w, cur.sy * frame.h, frame.w, frame.h); camera.updateMatrixWorld();
    S.uCut.value = st.cut; S.uNight.value = st.night; S.uTime.value = clock; S.uEye.value.copy(P); S.uBubble.value = damp(S.uBubble.value, flight ? (flight.ride ? .8 : Math.min(1.15, P.distanceTo(T) * .4)) : Math.min(.3, P.distanceTo(T) * .25), 5, dt); const on1 = clamp(power * 1.6 - .25, 0, 1), fl1 = (k, d) => { const t = clamp(on1 * 2.4 - d, 0, 1); return t < .5 && t > 0 ? .25 + .35 * (Math.sin(clock * 60) > .1) : t; };
    Object.assign(house.mix, { sky: st.sky * (.45 + .55 * power), out: st.out * fl1(0, .1), f1: st.f1 * fl1(0, .55), f2: st.f2 * fl1(0, 1.0), bs: st.bs, at: st.at }); house.apply(); house.ghost(['f1', 'f2', 'bs', 'at', 'ext'], st.ghost); animate(dt); yard.tick();
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (jump) { last.copy(vp); jump = false; }
    if (!show) { /* time passes, nothing is drawn */ } else if (fx && !plain) { const u = fx.fin.uniforms; u.inv.value.copy(vp).invert(); u.prev.value.copy(last); u.time.value = clock % 97; u.blur.value = calm ? 0 : clamp(.5 * .0167 / Math.max(dt, .004), .1, .8); u.focus.value.set(P.distanceTo(T), st.focus); fx.render(scene, camera); } else { renderer.setRenderTarget(null); renderer.render(scene, camera); } last.copy(vp); listeners.forEach((f) => f.frame?.(dt));
  }
  /* ---- loop, size, thrift ---- */
  let raf = 0, t0 = 0, dpr = q.dpr, sum = 0, n = 0, lost = false; const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; Object.assign(frame, { w, h, tall: w / h < .95 }); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); fx?.size(Math.round(w * dpr), Math.round(h * dpr)); if (view && !flight) { const b = resolve(name); for (const k of ['r', 'fov', 'sx', 'sy']) cur[k] = b[k]; } jump = true; };
  /* keep it smooth: fewer pixels first, then no lens effects or grass, and stills when even that is too much */
  let plain = false, settled = 0;
  const pace = (ms) => { if (ms > 1500 || ++settled < 8) return; sum += ms; const m = sum / ++n; if (n < (m > 45 ? 14 : 45)) return; sum = n = 0; if (m < 22) return; if (dpr > .85) { dpr = Math.max(.8, dpr * (m > 40 ? .68 : .84)); settled = 0; size(); } else if (m > 28 && !plain) { plain = true; settled = 0; yard.grass.visible = false; } else if (m > 140) tooSlow?.(); }, loop = (t) => { raf = requestAnimationFrame(loop); const ms = t - t0; t0 = t; draw(clamp(ms / 1000, 0, .05)); pace(ms); }, run = () => { cancelAnimationFrame(raf); settled = 0; if (!document.hidden && !lost) { t0 = performance.now(); raf = requestAnimationFrame(loop); } };
  new ResizeObserver(size).observe(canvas); size(); document.addEventListener('visibilitychange', run); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); }); canvas.addEventListener('webglcontextrestored', () => { lost = false; size(); run(); });
  go('home', { instant: false }); Object.assign(st, goal); await renderer.compileAsync(scene, camera);
  /* first look: on the front page the house comes on light by light */
  const begin = (k) => { flight = null; name = ''; go(k); Object.assign(st, goal); power = calm || k !== 'home' ? 1 : 0; jump = true; };
  const pr = new THREE.Vector3(), project = (p, out) => { pr.set(...p).project(camera); out.x = (pr.x * .5 + .5) * frame.w; out.y = (.5 - pr.y * .5) * frame.h; out.on = pr.z < 1; return out; };
  return { go, begin, start: run, stop: () => { cancelAnimationFrame(raf); lost = true; }, draw, project, nudge, zoom: (k) => { wake(); if (!flight) zoom(k); }, get view() { return name; }, get flying() { return !!flight; }, space: (o) => Object.assign(free, o), get power() { return power; }, get since() { return since; }, listen: (f) => (listeners.add(f), () => listeners.delete(f)), frame, camera, renderer, quality: q, settle: (k) => { go(k, { instant: true }); power = 1; Object.assign(st, goal); for (let i = 0; i < 40; i++) { clock += .05; since += .05; air += calm ? 0 : .05; animate(.05); } jump = true; }, step: (n, dt = 1 / 30) => { for (let i = 1; i <= n; i++) draw(dt, i > n - 2); }, state: st };
}
