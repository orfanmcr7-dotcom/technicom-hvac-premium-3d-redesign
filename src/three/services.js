import * as THREE from 'three';
import { createStage } from './stage.js';
import { grab } from './grab.js';
import * as M from './models.js';

const GAP = 12, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/* Three units on one long dark floor; scrolling tracks the camera from one to the next. */
export async function initServices(canvas, state) {
  const stage = createStage(canvas, { fog: [13, 34], glow: 1.2 }), { camera, scene, key, rim, materials } = stage, hand = grab(canvas);
  const set = [['rooftopUnit', 1, .62], ['refrigerationRack', 1, .5], ['serviceUnit', 1.5, .6]].map(([n, s, yaw], i) => {
    const o = M[n](materials), g = new THREE.Group(); o.group.scale.setScalar(s); g.add(o.group); g.position.x = i * GAP; g.userData.yaw = yaw; scene.add(g);
    return { ...o, holder: g };
  });
  const deck = scene.children.find((c) => c.geometry?.type === 'CircleGeometry'); deck.scale.set(3, 1.6, 1);
  let spin = 0, last = 0;
  stage.onFrame((dt) => {
    hand.tick(dt); spin += dt * .1;
    const p = state.p, f = ss(.26, .4, p) + ss(.6, .74, p), i = Math.round(f), x = f * GAP, open = ss(.78, .96, p), mid = Math.sin((f % 1) * Math.PI);
    if (i !== last) { hand.yaw = 0; hand.v = 0; last = i; }
    const tall = stage.frame.w / stage.frame.h < .95;
    set.forEach((o, k) => { o.holder.visible = Math.abs(k - f) < .98; if (o.holder.visible) { o.holder.rotation.y = o.holder.userData.yaw + (k - f) * 1.5 + Math.sin(spin + k) * .22 + (k === i ? hand.yaw : 0); o.tick(dt); } });
    set[2].explode(open);
    const d = (tall ? 12.9 : 9.2) + mid * 2.4 + open * (tall ? 5.4 : 4.4) - hand.zoom * .55, ty = 1.05 + open * 1.7;
    camera.position.set(x + 1.1, 2.1 + open * 1.5 + mid * .5, d); camera.lookAt(x, ty, 0);
    stage.shift(tall ? 0 : .17, tall ? .15 : .02 - open * .06);
    key.position.set(x - 5.5, 7.5, 4); key.target.position.set(x, 0, 0); key.target.updateMatrixWorld(); rim.position.set(x + 6, 5, -6); rim.target.position.set(x, 1, 0); rim.target.updateMatrixWorld(); deck.position.x = x;
  });
  await stage.ready(); return stage;
}

/* One unit for a service page: turns with scroll and drag; the service unit opens up. */
export async function initProduct(canvas, name, state) {
  const stage = createStage(canvas, { fog: [14, 34], glow: 1.2 }), { camera, scene } = stage, hand = grab(canvas), o = M[name](stage.materials);
  const svc = name === 'serviceUnit', rack = name === 'refrigerationRack', g = new THREE.Group(); if (svc) o.group.scale.setScalar(1.35); g.add(o.group); scene.add(g);
  let clock = 0, inn = 0, open = 0;
  stage.onFrame((dt) => {
    hand.tick(dt); clock += dt; inn += (1 - inn) * (1 - Math.pow(.12, dt)); if (svc) { open += (Math.min(1, .5 + state.p * .8) * ss(.6, 2.4, clock) - open) * (1 - Math.pow(.03, dt)); o.explode(open); }
    const tall = stage.frame.w / stage.frame.h < 1.15, base = rack ? .5 : .6;
    g.rotation.y = base + (1 - inn) * -1.6 + Math.sin(clock * .2) * .16 + state.p * 1.3 + hand.yaw; o.tick(dt);
    const slim = tall ? 0 : Math.max(0, 1.75 - stage.frame.w / stage.frame.h);
    const d = (tall ? 11.6 : 10 + slim * 7) + (1 - inn) * 3 + open * 2.6 - hand.zoom * .6;
    camera.position.set(1, 2.2 + open * .9, d); camera.lookAt(0, 1 + open * 1.35, 0); stage.shift(tall ? 0 : .19 + slim * .12, tall ? -.03 : .07);
  });
  await stage.ready(); return stage;
}
