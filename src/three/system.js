import * as THREE from 'three';
import { box, cyl, ring, pipe, instances, fan, fuse, createMaterials } from './kit.js';
import { serviceUnit } from './models.js';

/* Everything Technicom works on, placed inside the house. House plans are drawn (x, back, up); at() converts. */
export const at = (x, y, z) => [x, z, -y];
const V = (p) => new THREE.Vector3(...p);

/* A set of metals whose edges can light up when the part is picked. */
function finish(extra) {
  const m = createMaterials(), hi = { value: 0 }, tint = { value: new THREE.Color(.16, .55, 1) };
  Object.assign(m, { flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(.35, .9, 3.2) }), hot: new THREE.MeshStandardMaterial({ color: 0x4a3a34, metalness: .7, roughness: .5, emissive: 0xff4a12, emissiveIntensity: 0 }), white: new THREE.MeshStandardMaterial({ color: 0xe9edf2, roughness: .45 }), pvc: new THREE.MeshStandardMaterial({ color: 0xdfe5ea, roughness: .5 }), brass: new THREE.MeshStandardMaterial({ color: 0xb98a4a, metalness: 1, roughness: .3 }), gas: new THREE.MeshStandardMaterial({ color: 0xd9a21c, roughness: .5, metalness: .2 }), board: new THREE.MeshStandardMaterial({ color: 0x0c5a3c, roughness: .6 }), media: new THREE.MeshStandardMaterial({ color: 0xdfe9f3, roughness: 1, side: THREE.DoubleSide }), ...extra });
  const range = { value: new THREE.Vector2(0, 1) }, scan = { value: 0 };
  for (const k of ['panel', 'panelDark', 'steel', 'black', 'fin', 'copper', 'blue', 'white', 'media', 'brass', 'hot']) m[k].onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uHi: hi, uTint: tint, uRange: range, uScan: scan });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 hp = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n hp = instanceMatrix * hp;\n#endif\n vH = (modelMatrix * hp).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHi, uScan; uniform vec3 uTint; uniform vec2 uRange; varying float vH;').replace('#include <opaque_fragment>', `float hk = (vH - uRange.x) / (uRange.y - uRange.x), hs = fract(uScan * .28) * 1.5 - .2, hb = exp(-pow((hk - hs) * 26., 2.)) + .02 * smoothstep(.3, 0., hs - hk) * step(hk, hs);
      vec3 calm = mix(vec3(dot(uTint, vec3(.3, .5, .2))), uTint, .12); // the metal stays grey, only the travelling line is coloured
      outgoingLight += uHi * (calm * (.004 + .11 * pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 3.)) + uTint * hb * .6);\n#include <opaque_fragment>`); };
  return { m, hi, tint, range, scan };
}

/* Upflow gas furnace with its cover off: burners and heat exchanger above, blower below, cooling coil on top. */
function furnace(m) {
  const g = new THREE.Group(), W = .62, D = .78, H = 1.18, wheel = new THREE.Group(), flames = [];
  const side = (x) => box(.02, H, D, m.panel, x, H / 2, 0, .006); g.add(side(-W / 2), side(W / 2), box(W, H, .02, m.panel, 0, H / 2, -D / 2, .006), box(W, .03, D, m.panel, 0, .015, 0), box(W, .025, D, m.panelDark, 0, .56, 0), box(W, .03, .03, m.panel, 0, H, D / 2 - .015), box(W, .035, .03, m.panel, 0, .56, D / 2 - .015), box(W, .04, .03, m.panel, 0, .02, D / 2 - .015));
  /* burner deck */
  g.add(box(W - .08, .05, .1, m.steel, 0, .71, .3), pipe([[-.2, .71, .37], [.12, .71, .37], [.12, .84, .37], [.12, 1.0, .37]], .013, m.gas, .03), box(.1, .09, .08, m.brass, .12, .71, .35, .01), box(.1, .012, .1, m.black, .12, .762, .35));
  for (let i = 0; i < 4; i++) { const x = -.2 + i * .125; g.add(cyl(.021, .13, m.steel, x, .71, .22, 'z', 20)); const f = new THREE.Mesh(new THREE.ConeGeometry(.024, .2, 18, 1, true), m.flame); f.rotation.x = -Math.PI / 2; f.position.set(x, .71, .08); g.add(f); flames.push(f); const k = []; for (let j = 0; j < 4; j++) { const y = .71 + j * .095, a = j % 2 ? .16 : -.3, b = j % 2 ? -.3 : .16; k.push([x, y, a], [x, y, b]); } g.add(pipe(k, .027, m.hot, .045)); }
  g.add(cyl(.085, .09, m.black, -.17, 1.06, .27, 'z', 32), cyl(.045, .07, m.steel, -.17, 1.06, .35, 'z', 24), pipe([[-.17, 1.06, .2], [-.17, 1.06, .1], [-.02, 1.06, .1], [-.02, 1.5, .1]], .03, m.pvc, .05));
  /* controls */
  g.add(box(.2, .16, .012, m.board, .17, .44, .345, .004), box(.05, .05, .03, m.black, .13, .46, .355), box(.03, .02, .02, m.blue, .21, .48, .355)); const led = box(.012, .012, .01, m.led, .24, .4, .354, 0); g.add(led);
  /* blower: scroll housing and squirrel-cage wheel */
  const scroll = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 1.72, r = .15 + .062 * i / 40; scroll[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } scroll.lineTo(.23, -.2); scroll.lineTo(.23, 0); const eye = new THREE.Path(); eye.absarc(0, 0, .112, 0, 7, true); scroll.holes.push(eye);
  for (const z of [-.17, .13]) { const p = new THREE.Mesh(new THREE.ExtrudeGeometry(scroll, { depth: .012, bevelEnabled: false, curveSegments: 40 }), m.steel); p.position.set(-.03, .28, z); g.add(p); }
  const blades = []; for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; blades.push([Math.cos(a) * .118, Math.sin(a) * .118, 0, 0, 0, a + .7]); } wheel.add(instances(new THREE.BoxGeometry(.028, .003, .27), m.steel, blades), cyl(.05, .1, m.black, 0, 0, .03, 'z', 28), cyl(.012, .32, m.steel, 0, 0, 0, 'z', 12)); for (const z of [-.13, .13]) { const r = ring(.118, .006, m.steel); r.rotation.x = 0; r.position.z = z; wheel.add(r); } wheel.position.set(-.03, .28, -.01); g.add(wheel);
  /* cooling coil in its case, then the plenum */
  const cy = H + .02; for (const x of [-W / 2, W / 2]) g.add(box(.02, .52, D, m.panel, x, cy + .26, 0, .006)); g.add(box(W, .52, .02, m.panel, 0, cy + .26, -D / 2, .006), box(W, .025, .03, m.panel, 0, cy + .51, D / 2 - .015), box(W, .05, D, m.black, 0, cy + .03, 0, .01));
  for (const s of [-1, 1]) { const c = new THREE.Group(), f = []; for (let i = 0; i < 44; i++) f.push([0, 0, -.33 + i * .0153]); c.add(instances(new THREE.BoxGeometry(.05, .43, .003), m.fin, f)); for (let i = 0; i < 6; i++) c.add(pipe([[0, -.18 + i * .072, .36], [0, -.18 + i * .072, -.34]], .009, m.copper)); for (let i = 0; i < 5; i++) { const u = new THREE.Mesh(new THREE.TorusGeometry(.036, .009, 8, 16, Math.PI), m.copper); u.position.set(0, -.144 + i * .072, .36); u.rotation.set(0, Math.PI / 2, Math.PI / 2); c.add(u); } c.position.set(s * .125, cy + .26, 0); c.rotation.z = s * .42; g.add(c); }
  /* filter slot at the return */
  const filter = new THREE.Group(), pl = new THREE.PlaneGeometry(.05, .5), pleats = []; for (let i = 0; i < 26; i++) pleats.push([0, 0, -.32 + i * .0256, 0, (i % 2 ? 1 : -1) * .5, 0]); filter.add(instances(pl, m.media, pleats)); for (const y of [-.26, .26]) filter.add(box(.06, .02, .7, m.panelDark, 0, y, 0, .002)); for (const z of [-.34, .34]) filter.add(box(.06, .54, .02, m.panelDark, 0, 0, z, .002)); filter.position.set(-W / 2 - .06, .31, 0); g.add(filter, box(.12, .025, .78, m.steel, -W / 2 - .06, .02, 0), box(.12, .025, .78, m.steel, -W / 2 - .06, .6, 0));
  fuse(wheel); fuse(filter); fuse(g, [wheel, filter, ...flames]);
  return { group: g, filter, tick: (dt, heat, run) => { wheel.rotation.z -= dt * 9 * run; m.hot.emissiveIntensity = heat * 1.5; flames.forEach((f, i) => { f.visible = heat > .02; f.scale.set(1, (.85 + .15 * Math.sin(performance.now() * .021 + i * 2)) * heat, 1); }); } };
}

/* Round-cornered path through points, evenly sampled. */
function route(pts, bend = .18) {
  const v = pts.map(V), c = new THREE.CurvePath(); let from = v[0];
  for (let i = 1; i < v.length; i++) { if (i === v.length - 1) { c.add(new THREE.LineCurve3(from, v[i])); break; } const r = Math.min(bend, v[i].distanceTo(v[i - 1]) * .45, v[i].distanceTo(v[i + 1]) * .45), a = v[i].clone().add(v[i - 1].clone().sub(v[i]).setLength(r)), b = v[i].clone().add(v[i + 1].clone().sub(v[i]).setLength(r)); c.add(new THREE.LineCurve3(from, a)); c.add(new THREE.QuadraticBezierCurve3(a, v[i], b)); from = b; }
  return c;
}
/* Sheet-metal duct: ribs, a sheen, and light that travels with the air. uShow draws it in from its start. */
const ductMat = (len, rect) => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide,
  uniforms: { uT: { value: 0 }, uHi: { value: 0 }, uCol: { value: new THREE.Color(.25, .6, 1) }, uShow: { value: 1 }, uLen: { value: len }, uGlass: { value: 0 }, uAmb: { value: 1 } },
  vertexShader: 'varying vec2 vU; varying vec3 vN; varying vec3 vP; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uT, uHi, uShow, uLen, uGlass, uAmb; uniform vec3 uCol; varying vec2 vU; varying vec3 vN; varying vec3 vP;
    void main(){ if (vU.x > uShow) discard; float s = vU.x * uLen; vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (dot(n, v) < 0.) n = -n;
      float a = fwidth(s) * 1.2, r = abs(fract(s / ${rect ? '1.15' : '.115'} + .5) - .5) * ${rect ? '1.15' : '.115'}, rib = 1. - smoothstep(${rect ? '.012' : '.007'}, ${rect ? '.02' : '.016'} + a, r);
      vec3 h = normalize(v + vec3(-.35, .8, .5)); float sp = pow(max(dot(n, h), 0.), 26.), d = .5 + .5 * dot(n, normalize(vec3(-.3, .75, .6))), fr = pow(1. - max(dot(n, v), 0.), 2.4);
      vec3 c = vec3(.40, .44, .49) * (.16 + .5 * d) * uAmb + sp * .5 * uAmb + rib * vec3(.07, .08, .1) * uAmb; 
      float w = pow(.5 + .5 * sin((s * 1.25 - uT * 2.6) * 6.2831853 * .55), 7.); vec3 g = uCol * (.16 + .95 * w + fr * 1.15 + rib * .25);
      c = mix(c, c * .3 + g, uHi); float al = mix(1., .3 + .5 * fr + .3 * w + rib * .25, uGlass * uHi); float tip = smoothstep(uShow - .03, uShow, vU.x) * step(uShow, .999); c += uCol * tip * 3.;
      gl_FragColor = vec4(c, al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
function duct(pts, r, bend = .22) { const c = route(pts, bend), len = c.getLength(), n = Math.max(24, Math.ceil(len * 14)); const o = new THREE.Mesh(new THREE.TubeGeometry(c, n, r, 20), ductMat(len, false)); o.renderOrder = 3; return { o, c, len }; }
function trunk(a, b, w, h) { const A = V(a), B = V(b), len = A.distanceTo(B), dir = B.clone().sub(A).normalize(), g = new THREE.BoxGeometry(len, h, w, 1, 1, 1), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / len + .5, .5); const o = new THREE.Mesh(g, ductMat(len, true)); o.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir); o.position.copy(A).add(B).multiplyScalar(.5); o.renderOrder = 3; return { o, len }; }

/* All moving air and refrigerant in one draw call: short streaks that follow sampled paths. */
function stream(paths, count) {
  const S = 96, data = new Float32Array(S * paths.length * 4), inst = [], P = new THREE.Vector3();
  paths.forEach((p, k) => { p.len = p.curve.getLength(); for (let i = 0; i < S; i++) { p.curve.getPointAt(i / (S - 1), P); const t = i / (S - 1); data.set([P.x, P.y, P.z, p.radius(t)], (k * S + i) * 4); } });
  const total = paths.reduce((a, p) => a + p.len * (p.weight || 1), 0); paths.forEach((p, k) => { const n = Math.max(6, Math.round(count * p.len * (p.weight || 1) / total)); for (let i = 0; i < n; i++) inst.push(k, (i + Math.random()) / n, Math.random(), Math.random()); });
  const tex = new THREE.DataTexture(data, S, paths.length, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(inst), 4)); g.instanceCount = inst.length / 4;
  const on = paths.map(() => new THREE.Vector4(0, 0, 0, 0)), info = paths.map((p) => new THREE.Vector4(p.len, p.speed || 1, p.size || .012, p.streak || .22));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uP: { value: tex }, uT: { value: 0 }, uOn: { value: on }, uInfo: { value: info } },
    vertexShader: `uniform sampler2D uP; uniform float uT; uniform vec4 uOn[${paths.length}]; uniform vec4 uInfo[${paths.length}]; attribute vec4 aI; varying vec2 vQ; varying vec4 vC;
      vec4 s(float t, float k){ float x = clamp(t, 0., 1.) * ${S - 1}.; int i = int(floor(x)); return mix(texelFetch(uP, ivec2(i, int(k)), 0), texelFetch(uP, ivec2(min(i + 1, ${S - 1}), int(k)), 0), fract(x)); }
      void main(){ int k = int(aI.x + .5); vec4 on = uOn[k], f = uInfo[k]; float t = fract(aI.y + uT * f.y * (.8 + .4 * aI.z) / f.x), dt = f.w * (.6 + .8 * aI.w) / f.x; vec4 a = s(t - dt, aI.x), b = s(t, aI.x);
        float an = aI.z * 6.2831 + t * f.x * 1.3 * (aI.w - .5), rr = sqrt(aI.w); vec3 d = normalize(b.xyz - a.xyz + 1e-5), u = normalize(cross(d, abs(d.y) > .9 ? vec3(1, 0, 0) : vec3(0, 1, 0))), w = cross(d, u); vec3 o = (u * cos(an) + w * sin(an)) * rr;
        vec3 A = a.xyz + o * a.w, B = b.xyz + o * b.w, p = mix(A, B, position.x); vec4 mv = viewMatrix * vec4(p, 1.); vec3 td = (viewMatrix * vec4(B - A, 0.)).xyz; vec2 n = normalize(vec2(-td.y, td.x) + 1e-6); float wd = max(f.z, -mv.z * .0011); mv.xy += n * position.y * wd; vQ = vec2(position.x, position.y);
        float ends = smoothstep(0., .04, t) * smoothstep(1., .82, t); vC = vec4(on.rgb, on.a * ends * min(1., f.z / wd + .25) * smoothstep(.35, 2.1, -mv.z)); gl_Position = on.a < .003 ? vec4(2., 2., 2., 1.) : projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vQ; varying vec4 vC; void main(){ float a = (1. - vQ.y * vQ.y); a *= a * smoothstep(0., .9, vQ.x) * smoothstep(1., .92, vQ.x); gl_FragColor = vec4(vC.rgb * a * vC.a, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.a = min(1., a * vC.a * .9); // on a pale wall the air tints, in the dark it glows
    }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 12; return { o, m, on, paths };
}

function thermostat() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; let was = '';
  const draw = (deg, mode, k) => { const id = `${deg.toFixed(1)}${mode}${k.toFixed(1)}`; if (id === was) return; was = id; const col = mode === 'heat' ? '#ff8a3c' : '#49a6ff'; g.fillStyle = '#05080d'; g.fillRect(0, 0, 512, 512); g.translate(256, 256);
    for (let i = 0; i <= 60; i++) { const a = (135 + i * 4.5) * Math.PI / 180, on = i / 60 <= (deg - 55) / 30, r0 = on ? 176 : 184; g.strokeStyle = on ? col : 'rgba(255,255,255,.2)'; g.lineWidth = on ? 6 : 3; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * 212, Math.sin(a) * 212); g.stroke(); }
    g.fillStyle = '#fff'; g.font = '500 176px Archivo Variable, Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(Math.round(deg), 0, 8); g.fillStyle = col; g.beginPath(); g.arc(0, 128, 9 + 4 * k, 0, 7); g.fill(); g.setTransform(1, 0, 0, 1, 0, 0); t.needsUpdate = true; };
  const G = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x0a0d12, roughness: .25, metalness: .4 }), steel = new THREE.MeshStandardMaterial({ color: 0xb9c2cb, roughness: .28, metalness: 1 });
  const plate = cyl(.105, .008, new THREE.MeshStandardMaterial({ color: 0xe6e9ec, roughness: .5 }), 0, 0, .004, 'z', 64), body = cyl(.074, .034, steel, 0, 0, .022, 'z', 72), face = new THREE.Mesh(new THREE.CircleGeometry(.0685, 72), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.5, 1.5, 1.5) })); face.position.z = .0405;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.0715, .0032, 12, 80), dark); rim.position.z = .039; const halo = new THREE.Mesh(new THREE.RingGeometry(.078, .1, 72), new THREE.MeshBasicMaterial({ color: 0x2f8dff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.z = .01; G.add(plate, body, rim, face, halo); draw(76, 'cool', 0); return { group: G, draw, halo };
}
const register = (m, w, d) => { const g = new THREE.Group(), l = []; g.add(box(w, .014, .03, m.white, 0, 0, d / 2, .004), box(w, .014, .03, m.white, 0, 0, -d / 2, .004), box(.03, .014, d, m.white, w / 2, 0, 0, .004), box(.03, .014, d, m.white, -w / 2, 0, 0, .004), box(w - .02, .004, d - .02, m.void, 0, .012, 0, 0)); const n = Math.round(d / .028); for (let i = 1; i < n; i++) l.push([0, 0, -d / 2 + i * d / n, .7, 0, 0]); g.add(instances(new THREE.BoxGeometry(w - .04, .003, .026), m.white, l)); return g; };

export function createSystem(small) {
  const root = new THREE.Group(), kit = {}, add = (k, extra) => { const f = finish(extra); kit[k] = f; f.group = new THREE.Group(); root.add(f.group); return f; };
  /* outdoor condenser beside the house */
  const ac = add('ac'), unit = serviceUnit(ac.m); unit.group.scale.setScalar(.72); unit.group.rotation.y = -Math.PI / 2; unit.group.position.set(...at(7.55, 2.5, .12)); ac.group.add(unit.group, box(.22, .34, .1, ac.m.panel, 5.76, 1.35, -3.45, .01), box(.05, .12, .05, ac.m.blue, 5.83, 1.35, -3.45, .01), pipe([[5.76, 1.18, -3.45], [5.76, .5, -3.45], [6.2, .28, -3.1], [6.9, .3, -2.9]], .016, ac.m.black, .1));
  const L1 = [at(6.75, 2.32, .37), at(5.86, 2.32, .37), at(5.86, 2.32, .2), at(5.3, 2.32, .2), at(5.3, 2.32, -.32), at(4.05, 2.32, -.32), at(4.05, 4.95, -.32), at(4.05, 4.95, -.92), at(3.72, 4.75, -.92)], L2 = L1.map(([x, y, z], i) => [x - (i > 3 ? .06 : 0), y + (i < 8 ? .06 : .1), z + (i > 5 ? .07 : 0)]);
  ac.group.add(pipe(L1, .016, ac.m.copper, .08), pipe(L2, .03, ac.m.foam, .1));
  /* furnace, coil, plenum, water heater */
  const he = add('heat'), fur = furnace(he.m), F = at(3.3, 4.6, -2.55); fur.group.position.set(...F); he.group.add(fur.group, box(.9, .06, 1.0, he.m.panelDark, F[0], F[1] - .01, F[2], .01));
  he.group.add(pipe([[F[0] - .02, F[1] + 1.5, F[2] + .1], at(3.28, 4.5, -.62), at(4.2, 4.5, -.62), at(4.2, 5.6, -.62), at(5.72, 5.6, -.62), at(5.72, 5.6, .7), at(5.95, 5.6, .7)], .032, he.m.pvc, .07), pipe([[F[0] + .12, F[1] + 1.0, F[2] + .37], at(3.42, 4.23, -.98), at(3.9, 4.23, -.98), at(3.9, 4.23, -.24), at(5.4, 4.23, -.24)], .013, he.m.gas, .04));
  const wh = add('water'), w = at(4.9, 6.2, -2.55); wh.group.add(cyl(.25, 1.42, wh.m.white, w[0], w[1] + .78, w[2], 'y', 48), cyl(.262, .06, wh.m.steel, w[0], w[1] + .05, w[2], 'y', 48), cyl(.255, .05, wh.m.steel, w[0], w[1] + 1.5, w[2], 'y', 48), ring(.252, .008, wh.m.steel, w[0], w[1] + .5, w[2]), ring(.252, .008, wh.m.steel, w[0], w[1] + 1.1, w[2]), box(.16, .2, .06, wh.m.black, w[0], w[1] + .32, w[2] + .25, .01), box(.05, .02, .02, wh.m.led, w[0], w[1] + .36, w[2] + .285, 0), pipe([[w[0] - .1, w[1] + 1.5, w[2]], [w[0] - .1, -.3, w[2]], [w[0] - 1.6, -.3, w[2]]], .012, wh.m.copper, .05), pipe([[w[0] + .1, w[1] + 1.5, w[2]], [w[0] + .1, -.24, w[2]], [w[0] + .1, -.24, w[2] + 2.4]], .012, wh.m.copper, .05), pipe([[w[0], w[1] + 1.5, w[2]], [w[0], -.42, w[2]], at(5.72, 6.2, -.38)], .05, wh.m.steel, .08));
  /* ducts */
  const d = {}, group = new THREE.Group(); root.add(group); const put = (k, x) => { (d[k] ||= []).push(x); group.add(x.o); return x; };
  const zt = -.42; put('trunk', trunk(at(3.3, 4.6, -.86), at(3.3, 4.6, zt - .13), .56, .56)); d.trunk[0].o.geometry.dispose(); { const g = new THREE.CylinderGeometry(.34, .44, .3, 4, 1); g.rotateY(Math.PI / 4); d.trunk[0].o.geometry = g; d.trunk[0].o.quaternion.identity(); d.trunk[0].o.position.set(...at(3.3, 4.6, -.7)); }
  put('trunk', trunk(at(3.62, 4.6, zt), at(.82, 4.6, zt), .46, .24)); put('trunk', trunk(at(1.05, 4.83, zt), at(1.05, 7.2, zt), .4, .24)); put('riser', trunk(at(1.05, 7.05, zt), at(1.05, 7.05, 6.36), .3, .44));
  put('base', duct([at(.82, 4.6, zt), at(-3.1, 4.6, zt), at(-3.1, 3.5, zt), at(-3.1, 3.5, -.2)], .12));
  const zj = 3.29; put('living', duct([at(1.05, 6.9, zj), at(1.05, 3.6, zj), at(3.2, 3.6, zj), at(3.2, 3.6, 3.12)], .115, .2)); put('kitchen', duct([at(.85, 5.6, zj), at(-3.55, 5.6, zj), at(-3.55, 2.5, zj), at(-3.55, 2.5, 3.12)], .115, .2));
  const za = 6.62; put('attic', duct([at(1.05, 7.0, 6.38), at(1.05, 6.5, 6.6), at(1.05, 5.3, za)], .2, .3)); put('attic', trunk(at(-4.05, 5.1, za), at(4.35, 5.1, za), .42, .34));
  put('master', duct([at(3.2, 5.0, za), at(3.2, 3.3, za), at(3.2, 3.3, 6.08)], .13, .3)); put('bath', duct([at(-.65, 5.0, za), at(-.65, 2.6, za), at(-.65, 2.6, 6.08)], .1, .26)); put('bed', duct([at(-3.85, 5.0, za), at(-3.85, 3.3, za), at(-3.85, 3.3, 6.08)], .13, .3));
  put('return', duct([at(.7, 5.55, .95), at(.7, 5.55, -.72), at(2.52, 5.55, -.72), at(2.52, 4.6, -.72), at(2.52, 4.6, -2.24), at(2.9, 4.6, -2.24)], .16, .2));
  put('fresh', duct([at(6.42, 2.0, 7.0), at(4.95, 2.0, 7.0)], .1)); put('fresh', duct([at(4.05, 2.0, 6.75), at(3.75, 2.0, 6.75), at(3.75, 4.95, 6.75)], .1, .2)); put('exhaust', duct([at(.05, 1.3, 6.1), at(.05, 1.3, 6.62), at(.05, .42, 6.62), at(.05, .42, 10.1)], .075, .2));
  /* fresh-air unit, hoods, registers, return grille with its filter */
  const ve = add('vent'), vm = ve.m; ve.group.add(box(.92, .46, .62, vm.panel, 4.5, 6.86, -2.0, .025), box(.5, .02, .3, vm.panelDark, 4.5, 7.1, -2.0), box(.16, .1, .012, vm.black, 4.3, 6.9, -1.685, .004), box(.03, .012, .01, vm.led, 4.33, 6.92, -1.678, 0), cyl(.012, 1.78, vm.steel, 4.12, 7.96, -2.0), cyl(.012, 1.78, vm.steel, 4.88, 7.96, -2.0)); for (const x of [4.2, 4.8]) ve.group.add(box(.04, .2, .5, vm.black, x, 6.54, -2.0, .004));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.1, .15, .16, 4, 1, true), vm.panelDark); cap.rotation.set(0, Math.PI / 4, -.9); cap.position.set(6.48, 7.02, -2.0); ve.group.add(cap, cyl(.09, .4, vm.panelDark, .05, 10.15, -.42), cyl(.15, .03, vm.panelDark, .05, 10.42, -.42));
  const vents = { living: at(3.2, 3.6, 3.092), kitchen: at(-3.55, 2.5, 3.092), master: at(3.2, 3.3, 6.042), bath: at(-.65, 2.6, 6.042), bed: at(-3.85, 3.3, 6.042), base: at(-3.1, 3.5, -.16) }; for (const [k, p] of Object.entries(vents)) { const r = register(vm, k === 'bath' ? .36 : .62, k === 'bath' ? .2 : .24); r.position.set(...p); ve.group.add(r); } { const r = register(vm, .3, .3); r.position.set(...at(.05, 1.3, 6.042)); ve.group.add(r); }
  const fi = add('filter'), fm = fi.m, G = at(.775, 5.55, .95), grille = new THREE.Group(), lou = []; for (let i = 0; i < 22; i++) lou.push([0, -.36 + i * .0343, 0, 0, 0, .6]); grille.add(instances(new THREE.BoxGeometry(.03, .004, .68), fm.white, lou), box(.022, .05, .8, fm.white, 0, .42, 0, .004), box(.022, .05, .8, fm.white, 0, -.42, 0, .004), box(.022, .86, .05, fm.white, 0, 0, .39, .004), box(.022, .86, .05, fm.white, 0, 0, -.39, .004)); grille.position.set(G[0] + .008, G[1], G[2]);
  const media = new THREE.Group(), pl = []; for (let i = 0; i < 30; i++) pl.push([0, 0, -.335 + i * .0231, 0, Math.PI / 2 + (i % 2 ? 1 : -1) * .95, 0]); media.add(instances(new THREE.PlaneGeometry(.04, .76), fm.media, pl)); for (const y of [-.39, .39]) media.add(box(.05, .025, .74, fm.blue, 0, y, 0, .002)); for (const z of [-.36, .36]) media.add(box(.05, .8, .025, fm.blue, 0, 0, z, .002)); for (const z of [-.17, 0, .17]) media.add(box(.004, .76, .006, fm.steel, .024, 0, z, 0)); media.position.set(...G); const well = box(.01, .8, .74, fm.void, G[0] - .008, G[1], G[2], 0); fi.group.add(grille, media, well);
  const th = thermostat(); th.group.position.set(...at(.762, 4.35, 1.88)); th.group.rotation.y = Math.PI / 2; root.add(th.group);

  kit.ac.range.value.set(.1, 1.45); kit.heat.range.value.set(-2.55, -.7); kit.water.range.value.set(-2.55, -.9); kit.vent.range.value.set(6.5, 7.2); kit.filter.range.value.set(.5, 1.4);

  fuse(ac.group, [unit.group]); fuse(he.group, [fur.group]); fuse(wh.group); fuse(ve.group); fuse(grille); fuse(media);

  /* flow */
  const near = (r) => () => r, P = [], path = (id, pts, o = {}) => P.push({ id, curve: route(pts, o.bend || .2), radius: o.radius || near(.07), ...o });
  const plume = (id, [x, y, z], drop, reach, n = 9) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + .5, X = Math.cos(a) * reach, Z = Math.sin(a) * reach * .8; const c = new THREE.CatmullRomCurve3([[x + X * .04, y - .02, z + Z * .04], [x + X * .3, y - drop * .22, z + Z * .3], [x + X * .72, y - drop * .62, z + Z * .72], [x + X * 1.05, y - drop * .9, z + Z * 1.05], [x + X * .8, y - drop * .96, z + Z * 1.3]].map(V)); P.push({ id, curve: c, radius: (t) => .05 + t * .5, speed: .5, size: .0065, streak: .55, weight: 1 }); } };
  path('cold', [...L2].reverse(), { radius: near(.004), speed: 1.2, size: .016, streak: .3, weight: 1.5, bend: .1 }); path('warmline', L1, { radius: near(.002), speed: 1.2, size: .012, streak: .3, weight: 1.5, bend: .08 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; P.push({ id: 'exh', curve: new THREE.CatmullRomCurve3([[7.55 + Math.cos(a) * .2, 1.3, -2.5 + Math.sin(a) * .2], [7.55 + Math.cos(a) * .3, 1.9, -2.5 + Math.sin(a) * .3], [7.55 + Math.cos(a + .5) * .55, 2.7, -2.5 + Math.sin(a + .5) * .55]].map(V)), radius: (t) => .06 + t * .2, speed: .9, size: .009, streak: .3, weight: 2 }); const s = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [.7, -.7]][i]; P.push({ id: 'intake', curve: new THREE.CatmullRomCurve3([[7.55 + s[0] * 1.6, .5 + i * .1, -2.5 + s[1] * 1.6], [7.55 + s[0] * .9, .65, -2.5 + s[1] * .9], [7.55 + s[0] * .5, .8, -2.5 + s[1] * .5]].map(V)), radius: (t) => .32 * (1 - t * .6), speed: .8, size: .008, streak: .25, weight: 2 }); }
  path('air', [at(2.95, 4.6, -2.24), at(3.3, 4.6, -2.2), at(3.3, 4.6, zt), at(1.05, 4.6, zt), at(1.05, 7.05, zt), at(1.05, 7.05, 6.4), at(1.05, 5.1, za)], { radius: near(.12), speed: 1.7, weight: 2.6, streak: .34 });
  path('base', [at(3.3, 4.6, zt), at(-3.1, 4.6, zt), at(-3.1, 3.5, zt), at(-3.1, 3.5, -.2)], { speed: 1.4, streak: .3 }); path('living', [at(1.05, 7.05, zj), at(1.05, 3.6, zj), at(3.2, 3.6, zj), at(3.2, 3.6, 3.1)], { speed: 1.4, streak: .3 }); path('kitchen', [at(1.05, 5.6, zj), at(-3.55, 5.6, zj), at(-3.55, 2.5, zj), at(-3.55, 2.5, 3.1)], { speed: 1.4, streak: .3 });
  path('master', [at(1.05, 5.1, za), at(3.2, 5.1, za), at(3.2, 3.3, za), at(3.2, 3.3, 6.05)], { speed: 1.4, streak: .3 }); path('bath', [at(1.05, 5.1, za), at(-.65, 5.1, za), at(-.65, 2.6, za), at(-.65, 2.6, 6.05)], { speed: 1.4, streak: .3 }); path('bed', [at(1.05, 5.1, za), at(-3.85, 5.1, za), at(-3.85, 3.3, za), at(-3.85, 3.3, 6.05)], { speed: 1.4, streak: .3 });
  plume('living+', vents.living, 2.4, 1.5); plume('kitchen+', vents.kitchen, 2.2, 1.4); plume('master+', vents.master, 2.1, 1.5); plume('bath+', vents.bath, 2.1, .8, 6); plume('bed+', vents.bed, 2.1, 1.3); plume('base+', vents.base, 2.1, 1.4);
  for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 2; P.push({ id: 'room', curve: new THREE.CatmullRomCurve3([[3.3 + (i % 3) * .3, .8 + (i % 4) * .4, -5.0 + a * 1.4], [2.1, .9 + (i % 4) * .22, -5.4 + a * .7], [1.25, .95 + a * .12, -5.55 + a * .28], [.72, .95 + a * .1, -5.55 + a * .24]].map(V)), radius: (t) => .24 * (1 - t) + .06, speed: .7, size: .005, streak: .34, weight: 2.4 }); }
  path('return', [at(.7, 5.55, .95), at(.7, 5.55, -.72), at(2.52, 5.55, -.72), at(2.52, 4.6, -.72), at(2.52, 4.6, -2.24), at(3.1, 4.6, -2.24)], { radius: near(.1), speed: 1.4, streak: .3 });
  path('fresh', [at(7.9, 2.0, 7.4), at(6.7, 2.0, 7.0), at(4.5, 2.0, 6.86), at(3.75, 2.0, 6.75), at(3.75, 5.1, 6.7), at(1.2, 5.1, za)], { radius: near(.07), speed: 1.3, streak: .32, weight: 2 }); path('exhaust', [at(.05, 1.3, 4.9), at(.05, 1.3, 6.1), at(.05, 1.3, 6.62), at(.05, .42, 6.62), at(.05, .42, 10.8), at(.05, .3, 12.0)], { radius: near(.05), speed: 1.2, streak: .3, weight: 1.6 });
  path('signal', [at(.79, 4.35, 1.8), at(.79, 4.35, .5), at(.79, 4.35, -.3), at(3.3, 4.35, -.3), at(3.4, 4.3, -1.9)], { radius: near(.002), speed: 1.1, size: .0035, streak: .2, weight: 1.6, bend: .12 }); path('signal2', [at(3.4, 4.3, -1.9), at(3.9, 3.6, -.28), at(5.4, 2.5, -.28), at(5.7, 2.5, .5), at(7.0, 2.5, .6)], { radius: near(.002), speed: 1.1, size: .0035, streak: .2, weight: 1.6, bend: .12 });
  path('hot', [at(4.8, 6.2, -1.0), at(4.8, 6.2, -.3), at(3.3, 6.2, -.3)], { radius: near(.004), speed: .8, size: .014, streak: .25, bend: .05 });
  const flow = stream(P, small ? 1500 : 3600); root.add(flow.o);
  const setFlow = (id, r, g, b, a) => P.forEach((p, i) => { if (p.id === id) flow.on[i].set(r, g, b, a); });

  const lamp = [new THREE.PointLight(0xfff6ec, 0, 9, 1.5), new THREE.PointLight(0xcfe3ff, 0, 9, 1.5), new THREE.PointLight(0xfff3e4, 0, 10, 1.4)]; lamp[0].position.set(...at(2.7, 2.6, -.6)); lamp[1].position.set(...at(8.9, .7, 2.6)); lamp[2].position.set(...at(2.6, 3.2, 2.7)); const attic = new THREE.PointLight(0xfff2e2, 0, 9, 1.4); attic.position.set(...at(3.0, .6, 8.2));
  const sun = new THREE.DirectionalLight(0xb9c9e6, 1.1); sun.position.set(-6, 9, 9); root.add(...lamp, attic, sun);
  return { root, kit, unit, fur, ducts: d, flow, setFlow, th, media, grille, mediaHome: G[0], lamp, attic, sun };
}
