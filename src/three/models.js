import * as THREE from 'three';
import { box, cyl, ring, pipe, instances, fan, guard } from './kit.js';

const bolt = new THREE.CylinderGeometry(.016, .016, .014, 6);

/* Every model returns { group, tick(dt), explode(0..1) }. No brand marks: only real equipment. */

/* Packaged rooftop unit */
export function rooftopUnit(m) {
  const g = new THREE.Group(), fans = [];
  const W = 4.6, H = 1.65, D = 2.1, z = D / 2;
  g.add(box(W + .1, .14, D + .1, m.black, 0, .07, 0), box(W - .5, .22, D - .4, m.panelDark, 0, -.1, 0));
  g.add(box(W - .06, H - .06, D - .06, m.void, 0, .14 + H / 2, 0));
  const cy = .14 + H / 2;
  // cabinet doors, front and back
  for (const s of [1, -1]) {
    [[-1.88, .74], [-1.1, .76], [-.32, .74]].forEach(([x, w]) => {
      g.add(box(w, H - .1, .05, m.panel, x, cy, s * z, .02));
      g.add(box(w - .16, H - .3, .02, m.panel, x, cy, s * (z + .03), .009));
      g.add(box(.05, .2, .05, m.black, x + w / 2 - .12, cy, s * (z + .055)));
    });
    // condenser coil: dense vertical fins behind a guard
    const fins = [], bars = [];
    for (let i = 0; i < 120; i++) fins.push([.14 + i * .0176, cy, s * (z - .05)]);
    for (let i = 0; i < 13; i++) bars.push([1.19, .27 + i * .116, s * (z + .012)]);
    g.add(instances(new THREE.BoxGeometry(.005, H - .14, .07), m.fin, fins));
    g.add(instances(new THREE.BoxGeometry(2.14, .012, .012), m.steel, bars));
    for (const x of [.1, 1.19, 2.27]) g.add(box(.06, H, .08, m.panel, x, cy, s * z));
  }
  // left end: economiser hood and louvres
  g.add(box(.05, H - .1, D - .08, m.panel, -W / 2, cy, 0));
  const lv = [];
  for (let i = 0; i < 6; i++) lv.push([-W / 2 - .06, .98 + i * .1, 0, 0, 0, .7]);
  g.add(box(.03, .8, 1.56, m.void, -W / 2 - .02, 1.2, 0));
  g.add(instances(new THREE.BoxGeometry(.13, .012, 1.5), m.steel, lv));
  const hood = box(.62, .03, 1.7, m.panel, -W / 2 - .27, 1.6, 0, .01); hood.rotation.z = .42; g.add(hood);
  for (const s of [1, -1]) {
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(-.55, -.26); tri.lineTo(-.55, -.42); tri.lineTo(0, -1.1);
    const e = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: .02, bevelEnabled: false }), m.panel);
    e.position.set(-W / 2, 1.71, s * .84); e.castShadow = true; g.add(e);
  }
  // right end coil
  const ef = [];
  for (let i = 0; i < 100; i++) ef.push([W / 2 - .05, cy, -.95 + i * .0192]);
  g.add(instances(new THREE.BoxGeometry(.07, H - .14, .005), m.fin, ef));
  for (const s of [-1, 0, 1]) g.add(box(.08, H, .06, m.panel, W / 2, cy, s * (z - .02)));
  // roof
  const top = .14 + H;
  g.add(box(W + .08, .07, D + .1, m.panel, 0, top + .02, 0));
  for (const x of [-1.5, -.7]) g.add(box(.03, .03, D + .06, m.steel, x, top + .065, 0));
  // fan deck
  for (const x of [.68, 1.72]) {
    g.add(cyl(.5, .2, m.panelDark, x, top + .13, 0, 'y', 64), cyl(.47, .02, m.void, x, top + .225, 0, 'y', 64));
    g.add(ring(.5, .025, m.steel, x, top + .24, 0));
    const f = fan(.45, m, 5, m.steel); f.position.set(x, top + .28, 0); g.add(f); fans.push(f);
    const q = guard(.5, m.black); q.position.set(x, top + .36, 0); g.add(q);
    g.add(instances(new THREE.CylinderGeometry(.012, .012, .14, 8), m.black,
      [0, 1, 2, 3].map((i) => [x + Math.cos(i * 1.571 + .785) * .5, top + .3, Math.sin(i * 1.571 + .785) * .5])));
  }
  // flue, disconnect and services
  g.add(cyl(.1, .34, m.steel, -1.2, top + .2, -.5), cyl(.17, .05, m.steel, -1.2, top + .42, -.5, 'y', 32, .06));
  g.add(box(.3, .44, .13, m.panelDark, -1.1, 1.1, z + .1), box(.07, .16, .05, m.blue, -1.03, 1.12, z + .19));
  g.add(box(.05, .012, .012, m.led, -1.17, 1.22, z + .17, 0));
  g.add(pipe([[-1.1, .9, z + .1], [-1.1, -.26, z + .1]], .035, m.steel), cyl(.09, .05, m.black, -1.1, -.2, z + .1));
  g.add(pipe([[-.3, .55, z], [-.3, .55, z + .3], [-.3, 0, z + .3], [-2.7, 0, z + .3], [-2.7, -.3, z + .3]], .05, m.black), cyl(.12, .05, m.black, -2.7, -.2, z + .3));
  g.add(pipe([[2.1, .5, z], [2.1, .5, z + .22], [2.1, .06, z + .22], [3.05, .06, z + .22], [3.05, -.3, z + .22]], .045, m.foam));
  g.add(pipe([[1.85, .62, z], [1.85, .62, z + .38], [1.85, .04, z + .38], [3.05, .04, z + .38], [3.05, -.3, z + .38]], .024, m.copper), box(.3, .06, .42, m.black, 3.05, -.2, z + .3, .01));
  const b = [];
  for (const s of [1, -1]) for (let i = 0; i < 12; i++) b.push([-2.2 + i * .2, .2, s * (z + .032), 1.571], [-2.2 + i * .2, top - .1, s * (z + .032), 1.571]);
  g.add(instances(bolt, m.steel, b));
  return { group: g, tick: (dt) => fans.forEach((f, i) => { f.rotation.y -= dt * (7 + i); }), explode() {} };
}

/* Parallel compressor rack for commercial refrigeration */
export function refrigerationRack(m) {
  const g = new THREE.Group();
  const L = 4, X = [-1.9, 1.9];
  for (const x of X) for (const z of [-.6, .6]) g.add(box(.09, 2.5, .09, m.panelDark, x, 1.25, z));
  for (const y of [.06, .72, 2.46]) for (const z of [-.6, .6]) g.add(box(L - .1, .09, .09, m.panelDark, 0, y, z));
  for (const y of [.06, .72, 2.46]) for (const x of X) g.add(box(.09, .09, 1.2, m.panelDark, x, y, 0));
  g.add(cyl(.27, 2.9, m.blue, -.2, .38, 0, 'x', 48));
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(.27, 32, 20), m.blue); c.scale.x = .5; c.position.set(-.2 + s * 1.45, .38, 0); c.castShadow = true; g.add(c);
    g.add(box(.08, .2, .5, m.black, -.2 + s * .9, .16, 0), cyl(.275, .03, m.steel, -.2 + s * 1.1, .38, 0, 'x', 48));
  }
  g.add(cyl(.09, .015, m.steel, .3, .38, .275, 'z'), cyl(.07, .02, m.glass, .3, .38, .28, 'z'));
  [-1.25, -.05, 1.15].forEach((x) => {   // semi-hermetic compressors
    g.add(box(.96, .05, .7, m.black, x, .8, 0));
    g.add(cyl(.235, .56, m.panelDark, x - .18, 1.09, 0, 'x', 48), cyl(.25, .04, m.steel, x + .1, 1.09, 0, 'x', 48), cyl(.215, .07, m.panelDark, x - .48, 1.09, 0, 'x', 48));
    const rib = []; for (let i = 0; i < 7; i++) rib.push([x - .4 + i * .07, 1.09, 0, 0, 0, 1.571]);
    g.add(instances(new THREE.CylinderGeometry(.25, .25, .014, 40), m.panelDark, rib));
    g.add(box(.38, .44, .44, m.panelDark, x + .28, 1.07, 0, .06));
    for (const s of [-1, 1]) {
      const h = new THREE.Group(); h.position.set(x + .28, 1.3, 0); h.rotation.x = s * .62;
      h.add(box(.34, .2, .22, m.panelDark, 0, .08, 0, .03), box(.36, .06, .24, m.steel, 0, .2, 0, .02));
      h.add(instances(bolt, m.black, [-.13, 0, .13].flatMap((a) => [[a, .235, .08], [a, .235, -.08]]))); g.add(h);
    }
    g.add(box(.26, .2, .16, m.black, x - .22, 1.36, 0), cyl(.05, .02, m.glass, x + .28, .96, .23, 'z'), ring(.055, .012, m.steel, 0, 0, 0));
    g.children[g.children.length - 1].position.set(x + .28, .96, .23); g.children[g.children.length - 1].rotation.x = 0;
    g.add(pipe([[x + .1, 1.42, .1], [x + .1, 1.86, .1], [x + .1, 1.86, .42]], .035, m.copper, .09));
    g.add(pipe([[x - .38, 1.2, -.12], [x - .38, 2.14, -.12], [x - .38, 2.14, -.4]], .055, m.foam, .12));
    g.add(cyl(.045, .1, m.steel, x + .1, 1.62, .1), box(.03, .03, .16, m.blue, x + .1, 1.62, .2));
  });
  g.add(cyl(.06, 3.5, m.copper, 0, 1.86, .44, 'x'), cyl(.1, 3.5, m.foam, 0, 2.14, -.42, 'x'));
  g.add(pipe([[1.7, 1.86, .44], [2.4, 1.86, .44], [2.4, 3, .44]], .06, m.copper, .16));
  g.add(pipe([[1.7, 2.14, -.42], [2.65, 2.14, -.42], [2.65, 3, -.42]], .1, m.foam, .24));
  g.add(pipe([[1.1, .38, 0], [2.15, .38, 0], [2.15, 3, 0]], .035, m.copper, .1));
  g.add(box(.3, 1.45, 1, m.panel, -2.1, 1.7, 0), box(.02, 1.3, .86, m.panel, -2.26, 1.7, 0, .008));
  g.add(box(.02, .24, .36, m.black, -2.275, 2.05, 0), box(.012, .17, .28, m.led, -2.285, 2.05, 0, 0));
  g.add(box(.05, .16, .04, m.black, -2.28, 1.6, .34));
  for (let i = 0; i < 3; i++) {
    const y = 2.2, x = .55 + i * .3;
    g.add(cyl(.095, .05, m.steel, x, y, .63, 'z'), cyl(.082, .012, m.panel, x, y, .656, 'z'));
    const n = box(.008, .07, .008, m.black, 0, .03, 0, 0), h = new THREE.Group(); h.position.set(x, y, .668); h.rotation.z = .9 - i * .7; h.add(n); g.add(h);
  }
  g.add(box(1, .06, .04, m.panelDark, .85, 2.05, .6), box(1, .06, .04, m.panelDark, .85, 2.36, .6));
  return { group: g, tick() {}, explode() {} };
}

/* Condensing unit opened up layer by layer for maintenance */
export function serviceUnit(m) {
  const g = new THREE.Group(), S = 1.5, h = S / 2, layers = [];
  const add = (lift, ...o) => { const k = new THREE.Group(); k.add(...o); g.add(k); layers.push([k, lift]); return k; };
  add(0, box(S + .1, .12, S + .1, m.panelDark, 0, .06, 0),
    cyl(.24, .62, m.blue, .22, .5, .12), cyl(.24, .1, m.blue, .22, .84, .12, 'y', 40, .12), ring(.245, .012, m.steel, .22, .42, .12),
    cyl(.13, .5, m.steel, -.32, .4, -.25), pipe([[.22, .85, .12], [.22, 1.1, .12], [-.32, 1.1, -.25], [-.32, .62, -.25]], .026, m.copper, .1),
    pipe([[-.4, .3, -.25], [-.52, .3, -.25], [-.52, .3, .5], [-.52, .24, 1.3]], .026, m.copper, .08),
    pipe([[.42, .5, .2], [.42, .5, .55], [-.3, .4, .55], [-.3, .3, 1.3]], .045, m.foam, .1));
  const fins = [], tubes = new THREE.Group();
  for (let i = 0; i < 46; i++) { const a = -h + .1 + i * .0289; fins.push([a, .82, -h + .1], [-h + .1, .82, a, 0, 1.571], [h - .1, .82, a, 0, 1.571]); }
  for (let i = 0; i < 12; i++) tubes.add(pipe([[-h + .07, .24 + i * .105, h - .08], [-h + .07, .24 + i * .105, -h + .07], [h - .07, .24 + i * .105, -h + .07], [h - .07, .24 + i * .105, h - .08]], .021, m.copper, .1));
  add(.55, instances(new THREE.BoxGeometry(.011, 1.3, .06), m.fin, fins), tubes);
  const lou = [];
  for (let i = 0; i < 17; i++) { const y = .24 + i * .074; lou.push([0, y, h, .6], [0, y, -h, -.6], [h, y, 0, 0, 1.571, 0], [-h, y, 0, 0, 1.571, 0]); }
  const cage = [instances(new THREE.BoxGeometry(S - .1, .012, .05), m.panel, lou)];
  for (const x of [-h, h]) for (const z of [-h, h]) cage.push(box(.1, 1.4, .1, m.panel, x, .82, z));
  add(1.2, ...cage);
  const f = fan(.58, m, 4, m.steel); f.position.y = 1.44;
  add(1.75, f, cyl(.14, .26, m.black, 0, 1.6, 0), ring(.14, .012, m.steel, 0, 1.68, 0));
  const lid = guard(.62, m.black, 13); lid.position.y = 1.62;
  const sh = new THREE.Shape(); const q = h + .05;
  sh.moveTo(-q, -q); sh.lineTo(q, -q); sh.lineTo(q, q); sh.lineTo(-q, q); sh.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, .62, 0, Math.PI * 2, true); sh.holes.push(hole);
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .06, bevelSize: .015, bevelThickness: .015, bevelSegments: 2, curveSegments: 48 }), m.panel);
  plate.rotation.x = -Math.PI / 2; plate.position.y = 1.54; plate.castShadow = true;
  add(2.2, lid, plate, ring(.62, .022, m.steel, 0, 1.62, 0));
  return { group: g, tick: (dt) => { f.rotation.y -= dt * 4; }, explode: (t) => layers.forEach(([k, l]) => { k.position.y = l * t; }) };
}
