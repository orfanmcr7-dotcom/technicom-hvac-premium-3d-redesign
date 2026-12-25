import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/* Small procedural textures: brushed grain for metal, soft dot for glow. */
function canvasTex(w, h, draw, srgb = false) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const grain = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    const v = 120 + Math.random() * 90 | 0;
    g.fillStyle = `rgba(${v},${v},${v},.22)`;
    g.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 120, 1);
  }
});

export function createMaterials() {
  const r = grain();
  const std = (o) => new THREE.MeshStandardMaterial(o);
  return {
    panel: std({ color: 0xccd5df, metalness: .72, roughness: .5, roughnessMap: r }),
    panelDark: std({ color: 0x2a3a4d, metalness: .6, roughness: .5, roughnessMap: r }),
    steel: std({ color: 0xaeb8c2, metalness: 1, roughness: .42, roughnessMap: r }),
    black: std({ color: 0x0b1016, metalness: .5, roughness: .55 }),
    void: std({ color: 0x04070a, metalness: 0, roughness: 1 }),
    fin: std({ color: 0x93a1af, metalness: .8, roughness: .42 }),
    copper: std({ color: 0xc9713d, metalness: 1, roughness: .28 }),
    blue: std({ color: 0x1457c8, metalness: .45, roughness: .4 }),
    foam: std({ color: 0x10151b, metalness: 0, roughness: .95 }),
    glass: std({ color: 0x9cc8ff, metalness: .1, roughness: .05, transparent: true, opacity: .22 }),
    led: std({ color: 0x0a1a30, emissive: 0x3f9bff, emissiveIntensity: 2.4 }),
  };
}

export const box = (w, h, d, m, x = 0, y = 0, z = 0, r = .02) => {
  const k = Math.min(r, w / 2.1, h / 2.1, d / 2.1);
  const o = new THREE.Mesh(k > .004 ? new RoundedBoxGeometry(w, h, d, 2, k) : new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
  return o;
};
export const cyl = (rad, len, m, x = 0, y = 0, z = 0, axis = 'y', seg = 40, r2 = rad) => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, rad, len, seg), m);
  if (axis === 'x') o.rotation.z = Math.PI / 2;
  if (axis === 'z') o.rotation.x = Math.PI / 2;
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
  return o;
};
export const ring = (R, t, m, x = 0, y = 0, z = 0, seg = 56) => {
  const o = new THREE.Mesh(new THREE.TorusGeometry(R, t, 8, seg), m);
  o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = true;
  return o;
};
/* Pipe run through points with genuine radiused elbows. */
export function pipe(pts, rad, m, bend = .12) {
  const v = pts.map((p) => new THREE.Vector3(...p));
  const path = new THREE.CurvePath();
  let from = v[0];
  for (let i = 1; i < v.length; i++) {
    if (i === v.length - 1) { path.add(new THREE.LineCurve3(from, v[i])); break; }
    const a = v[i].clone().add(v[i - 1].clone().sub(v[i]).setLength(bend));
    const b = v[i].clone().add(v[i + 1].clone().sub(v[i]).setLength(bend));
    path.add(new THREE.LineCurve3(from, a));
    path.add(new THREE.QuadraticBezierCurve3(a, v[i], b));
    from = b;
  }
  const o = new THREE.Mesh(new THREE.TubeGeometry(path, v.length * 18, rad, 14), m);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export function instances(geo, m, list) {
  const o = new THREE.InstancedMesh(geo, m, list.length);
  const d = new THREE.Object3D();
  list.forEach((p, i) => {
    d.position.set(p[0], p[1], p[2]); d.rotation.set(p[3] || 0, p[4] || 0, p[5] || 0);
    d.updateMatrix(); o.setMatrixAt(i, d.matrix);
  });
  o.castShadow = o.receiveShadow = true;
  return o;
}
/* Axial fan: hub plus pitched, swept blades. Spins about Y. */
export function fan(R, m, n = 5, blade = m.panelDark) {
  const g = new THREE.Group();
  const N = 10, M = 6, pos = [], idx = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const t = i / N, s = j / M - .5, r = R * (.2 + .76 * t);
    const chord = (.62 + .3 * t) * (1 - .25 * t), a = s * chord + t * t * .38;
    pos.push(Math.cos(a) * r, -s * R * (.34 - .16 * t) + Math.cos(s * 3) * .015, Math.sin(a) * r);
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * (M + 1) + j, b = a + M + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = blade.clone(); mat.side = THREE.DoubleSide; mat.roughnessMap = null; mat.roughness = .38;
  for (let i = 0; i < n; i++) {
    const b = new THREE.Mesh(geo, mat); b.rotation.y = i / n * Math.PI * 2; b.castShadow = true; g.add(b);
  }
  g.add(cyl(R * .22, R * .2, m.black, 0, 0, 0, 'y', 32), cyl(R * .2, R * .05, m.steel, 0, R * .12, 0, 'y', 32, R * .12));
  return g;
}
/* Wire fan guard: concentric rings and radial spokes. */
export function guard(R, m, rings = 11) {
  const g = new THREE.Group();
  for (let i = 1; i <= rings; i++) {
    const t = i / rings; g.add(ring(R * t, .0075, m, 0, (1 - t * t) * R * .1, 0));
  }
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.TorusGeometry(R * 5.05, .012, 6, 24, .4), m);
    s.rotation.z = Math.PI / 2 - .2; s.position.y = R * .1 - R * 5.05;
    const h = new THREE.Group(); h.rotation.y = i * Math.PI / 4; h.add(s); g.add(h);
  }
  return g;
}

/* Everything under a group that never moves on its own becomes one mesh per material. keep: what does move, and stays as it is. */
export function fuse(root, keep = []) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), sets = new Map(), gone = [], M = new THREE.Matrix4(), I = new THREE.Matrix4(), P = new THREE.Vector3(), N = new THREE.Matrix3();
  const visit = (o) => { for (const c of o.children) { if (keep.includes(c)) continue; if (c.isMesh && !c.geometry.isInstancedBufferGeometry) { const k = c.material; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(c); gone.push(c); } visit(c); } }; visit(root);
  for (const [mat, list] of sets) {
    const pos = [], nor = [], uv = [], ix = [];
    for (const o of list) {
      const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, times = o.isInstancedMesh ? o.count : 1;
      for (let t = 0; t < times; t++) {
        M.multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(t, I); M.multiply(I); } N.getNormalMatrix(M); const at = pos.length / 3, flip = M.determinant() < 0;
        for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i).applyMatrix4(M); pos.push(P.x, P.y, P.z); P.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); nor.push(P.x, P.y, P.z); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
        const count = g.index ? g.index.count : p.count, v = (i) => at + (g.index ? g.index.getX(i) : i); for (let i = 0; i < count; i += 3) ix.push(v(i), v(i + (flip ? 2 : 1)), v(i + (flip ? 1 : 2)));
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, mat); m.renderOrder = list[0].renderOrder; root.add(m);
  }
  const used = new Set(); for (const o of gone) { o.removeFromParent(); used.add(o.geometry); } used.forEach((g) => g.dispose()); return root;
}
