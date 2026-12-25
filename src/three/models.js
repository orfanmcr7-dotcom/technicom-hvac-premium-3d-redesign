import * as THREE from 'three';
import { box, cyl, ring, pipe, instances, fan, guard, fuse } from './kit.js';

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
  fuse(f); layers.forEach(([k]) => fuse(k, [f]));
  return { group: g, tick: (dt) => { f.rotation.y -= dt * 4; }, explode: (t) => layers.forEach(([k, l]) => { k.position.y = l * t; }) };
}
