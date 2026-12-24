import * as THREE from 'three';
import { createMaterials } from './kit.js';

export const quality = () => {
  const small = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  const weak = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
  return { small, dpr: Math.min(devicePixelRatio, small || weak ? 1.5 : 2), shadow: small || weak ? 1024 : 2048 };
};

/* Studio light rig baked into a reflection map: long softboxes in a dark room. */
function environment(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x03060b);
  const lamp = (c, i, w, h, p) => {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    l.position.set(...p); l.lookAt(0, 0, 0); s.add(l);
  };
  lamp(0xffffff, 7, 9, 1.6, [0, 8, 2]); lamp(0xdcebff, 5, 1.6, 8, [-9, 3, 4]);
  lamp(0x2f7dff, 7, 2, 9, [9, 3, -4]); lamp(0x9cc4ff, 2.2, 12, 1, [0, 2, -9]); lamp(0xffffff, 1.6, 6, 3, [5, 3, 9]);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose();
  return t;
}

/* Floor fades out before its edge, so there is never a horizon line. */
function falloff() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 20, 128, 128, 74);
  r.addColorStop(0, '#fff'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
}

/* One canvas, one scene. Renders only while visible, stops on context loss. */
export function createStage(canvas, { fog = [9, 24], floor = true, glow = .8 } = {}) {
  const q = quality();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(q.dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 260);
  const env = environment(renderer); scene.environment = env; scene.environmentIntensity = glow;
  if (fog) scene.fog = new THREE.Fog(0x07101f, ...fog);
  const key = new THREE.DirectionalLight(0xf2f7ff, 3); key.position.set(-5.5, 7.5, 4); key.castShadow = true;
  key.shadow.mapSize.setScalar(q.shadow); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -3, far: 24 });
  const rim = new THREE.SpotLight(0x3f8bff, 160, 30, .7, .8); rim.position.set(6, 5, -6); rim.target.position.set(0, 1, 0);
  scene.add(key, rim, rim.target);
  if (floor) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(26, 64), new THREE.MeshStandardMaterial({ color: 0x0c1624, roughness: .42, metalness: .5, transparent: true, alphaMap: falloff() }));
    f.rotation.x = -Math.PI / 2; f.position.y = -.22; f.receiveShadow = true; scene.add(f);
  }
  let visible = true, raf = 0, last = 0, lost = false; const subs = new Set();
  /* Slide the picture sideways or up without moving the camera, to leave room for copy. */
  const frame = { x: 0, y: 0, w: 1, h: 1 };
  const shift = (x, y) => { frame.x = x; frame.y = y; camera.setViewOffset(frame.w, frame.h, -x * frame.w, y * frame.h, frame.w, frame.h); };
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < .7 ? 46 : 32; frame.w = w; frame.h = h; shift(frame.x, frame.y); draw(0);
  };
  const draw = (dt) => { if (lost) return; subs.forEach((f) => f(dt)); renderer.render(scene, camera); };
  const loop = (t) => { raf = requestAnimationFrame(loop); const ms = t - last, dt = Math.min(ms / 1000, .05); last = t; draw(dt); pace(ms); };
  /* If a device cannot hold a smooth frame rate, trade resolution for speed. */
  let sum = 0, n = 0, dpr = q.dpr;
  const pace = (ms) => {
    if (ms > 250 || dpr <= 1) return; sum += ms; if (++n < 50) return;
    if (sum / n > 25) { dpr = Math.max(1, dpr * .78); renderer.setPixelRatio(dpr); size(); } sum = n = 0;
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sync = () => { cancelAnimationFrame(raf); if (visible && !document.hidden && !still && !lost) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { rootMargin: '80px' }); io.observe(canvas);
  const ro = new ResizeObserver(size); ro.observe(canvas);
  document.addEventListener('visibilitychange', sync);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; sync(); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; size(); sync(); });
  return { renderer, scene, camera, key, rim, q, still, materials: createMaterials(), draw, shift, frame, ready: () => renderer.compileAsync(scene, camera), onFrame: (f) => (subs.add(f), () => subs.delete(f)) };
}
