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

/* One canvas, one scene. Renders only while visible, stops on context loss. */
export function createStage(canvas, { fog = [9, 24], floor = true } = {}) {
  const q = quality();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(q.dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 60);
  const env = environment(renderer); scene.environment = env; scene.environmentIntensity = .8;
  if (fog) scene.fog = new THREE.Fog(0x050a12, ...fog);
  const key = new THREE.DirectionalLight(0xf2f7ff, 2.6); key.position.set(-4, 8, 6); key.castShadow = true;
  key.shadow.mapSize.setScalar(q.shadow); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -3, far: 24 });
  const rim = new THREE.SpotLight(0x3f8bff, 160, 30, .7, .8); rim.position.set(6, 5, -6); rim.target.position.set(0, 1, 0);
  scene.add(key, rim, rim.target);
  if (floor) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(26, 64), new THREE.MeshStandardMaterial({ color: 0x0a121d, roughness: .42, metalness: .5 }));
    f.rotation.x = -Math.PI / 2; f.position.y = -.22; f.receiveShadow = true; scene.add(f);
  }
  let visible = true, raf = 0, last = 0, lost = false; const subs = new Set();
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); draw(0);
  };
  const draw = (dt) => { if (lost) return; subs.forEach((f) => f(dt)); renderer.render(scene, camera); };
  const loop = (t) => { raf = requestAnimationFrame(loop); const dt = Math.min((t - last) / 1000, .05); last = t; draw(dt); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sync = () => { cancelAnimationFrame(raf); if (visible && !document.hidden && !still && !lost) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { rootMargin: '80px' }); io.observe(canvas);
  const ro = new ResizeObserver(size); ro.observe(canvas);
  document.addEventListener('visibilitychange', sync);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; sync(); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; size(); sync(); });
  return { renderer, scene, camera, key, rim, q, still, materials: createMaterials(), draw, onFrame: (f) => (subs.add(f), () => subs.delete(f)) };
}
