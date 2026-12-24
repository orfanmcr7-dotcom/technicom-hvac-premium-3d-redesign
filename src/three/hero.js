import * as THREE from 'three';
import gsap from 'gsap';
import { createStage } from './stage.js';
import { rooftopUnit } from './models.js';
import { rooftop } from './roof.js';

const V = (a) => new THREE.Vector3(...a), ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
/* Camera script: scroll progress, position, look-at, and how far the picture sits right / up. */
const WIDE = [
  [0, [6.1, 2.25, 8.9], [0, .95, 0], .21, .01], [.07, [6, 2.3, 8.7], [0, .95, 0], .21, .01],
  [.25, [3.3, 3.45, 2.7], [1.35, 1.95, .05], .1, .06], [.4, [2.3, 3.25, 2.9], [1.15, 1.98, 0], .1, .06],
  [.5, [4.5, 1.15, 3.5], [1.9, .62, .9], .06, .08], [.65, [4.1, .8, 3.9], [1.7, .6, .9], .06, .08],
  [.76, [-2.9, 1.7, 4.5], [-1.35, 1.05, .8], .12, .06], [.9, [-3.7, 1.75, 4.6], [-1.4, 1.05, .7], .12, .06],
  [1, [-6.4, 3.3, 9.5], [-.2, .9, 0], 0, 0],
];
const TALL = [
  [0, [4.6, 2.6, 14.6], [0, .9, 0], 0, .2], [.07, [4.6, 2.6, 14.2], [0, .9, 0], 0, .2],
  [.25, [3.6, 4.2, 4.6], [1.2, 1.9, 0], 0, .08], [.4, [2.4, 4.2, 4.6], [1.2, 1.9, 0], 0, .08],
  [.5, [5, 1.5, 5.6], [1.8, .7, .9], 0, .1], [.65, [4.4, 1.2, 5.8], [1.7, .7, .9], 0, .1],
  [.76, [-3.2, 2.1, 6.2], [-1.3, 1.05, .8], 0, .08], [.9, [-4.2, 2.1, 6.2], [-1.35, 1.05, .8], 0, .08],
  [1, [-8, 4.6, 14], [0, .9, 0], 0, .05],
];

export async function initHero(canvas, state) {
  const stage = createStage(canvas, { fog: [15, 60], floor: false }), { camera, scene, q, key, rim } = stage;
  const unit = rooftopUnit(stage.materials), roof = rooftop(stage, unit, q.small);
  scene.add(unit.group);
  const fill = new THREE.PointLight(0x9cc6ff, 0, 9, 1.6); fill.position.set(3.2, 1.6, 4.2); scene.add(fill);
  const pos = V([0, 0, 0]), tgt = V([0, 0, 0]), a = V([0, 0, 0]), b = V([0, 0, 0]);
  const live = { mx: 0, my: 0 };
  Object.assign(state, { intro: 0, light: 0 });
  stage.onFrame((dt) => {
    const keys = stage.frame.w / stage.frame.h < .95 ? TALL : WIDE, p = Math.min(Math.max(state.p, 0), 1);
    let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
    const A = keys[i], B = keys[i + 1], t = ease(Math.min(1, (p - A[0]) / (B[0] - A[0])));
    pos.copy(a.set(...A[1])).lerp(b.set(...B[1]), t); tgt.copy(a.set(...A[2])).lerp(b.set(...B[2]), t);
    const k = 1 - Math.pow(.002, dt); live.mx += (state.mx - live.mx) * k; live.my += (state.my - live.my) * k;
    const away = 1 - state.intro, near = pos.distanceTo(tgt) / 9;
    a.copy(pos).sub(tgt).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -away * 1.15 + live.mx * .09).multiplyScalar(1 + away * .5); a.y += live.my * .5 * near + away * 1.4;
    camera.position.copy(tgt).add(a); camera.lookAt(tgt);
    stage.shift(A[3] + (B[3] - A[3]) * t, A[4] + (B[4] - A[4]) * t);
    const rest = Math.max(0, 1 - p * 9); state.clock = (state.clock || 0) + dt;
    unit.group.rotation.y = -away * .5 + Math.sin(state.clock * .22) * .13 * rest * state.intro + live.mx * .05;
    key.intensity = 2.9 * state.light; rim.intensity = 210 * Math.min(1, state.light * 2.2); fill.intensity = 14 * state.light; scene.environmentIntensity = .04 + .86 * state.light;
    roof.towers.material.uniforms.power.value = .25 + .75 * state.light;
    unit.tick(dt * (.25 + .75 * state.intro)); roof.tick(dt);
  });
  await stage.ready();
  return {
    stage,
    play: () => gsap.timeline().to(state, { light: 1, duration: 2.6, ease: 'power2.inOut' }, 0).to(state, { intro: 1, duration: 3.6, ease: 'power3.out' }, .1),
  };
}
