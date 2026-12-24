import * as THREE from 'three';
import { SKY, HASH } from './house.js';

const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/* A leafy twig, painted once and scattered as cards. */
function twig() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 46, v = 150 + r() * 105 | 0; g.save(); g.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); g.rotate(r() * 6.28); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(0, -8, 13, 0); g.quadraticCurveTo(0, 8, -13, 0); g.fill(); g.restore(); }
  return new THREE.CanvasTexture(c);
}

export function createYard(house, small) {
  const root = new THREE.Group(), { uCut, uNight, uTime, uEye, uBubble } = house.shared, [g0, g1, g2] = house.light.ground, lm = { value: house.tex.ground }, open = { uCut, uNight, uTime, uEye, uBubble };
  const LIT = `uniform sampler2D uG; uniform vec3 uL0, uL1, uL2; vec3 lit(vec2 p){ vec3 t = texture2D(uG, vec2(p.x, -p.y) / 48. + .5).rgb; t *= t; float r = length(p); return t.r * uL0 * smoothstep(34., 12., r) + t.g * uL1 + t.b * uL2; }`, U = { ...open, uG: lm, uL0: g0, uL1: g1, uL2: g2 };

  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...open }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); }',
    fragmentShader: `varying vec3 vD; uniform float uNight, uTime, uCut; ${HASH} ${SKY}
      void main(){ vec3 d = normalize(vD); vec3 c = skyCol(d, uNight); float a = atan(d.x, d.z) * 9.;
        float t1 = .012 + .034 * n1(a * 1.3 + 40.) + .014 * n1(a * 7.) + .005 * n1(a * 31.), t2 = .002 + .022 * n1(a * 2.1) + .009 * n1(a * 13.) + .004 * n1(a * 47.);
        float w = fwidth(d.y) + .0006; float dim = mix(1., .16, uNight); c = mix(c, vec3(.021, .027, .043) * dim, smoothstep(t1 + w, t1 - w, d.y)); c = mix(c, vec3(.0085, .012, .02) * dim, smoothstep(t2 + w, t2 - w, d.y));
        vec2 k = vec2(floor(a * 10.), floor(d.y * 260.)); float on = step(.985, h2(k)) * step(d.y, t2 * .7) * step(.0, d.y); vec2 f = fract(vec2(a * 10., d.y * 260.)) - .5; c += on * vec3(1., .66, .34) * .16 * smoothstep(.36, .1, length(f)) * dim;
        vec2 sp = vec2(a * 9., d.y * 90.); float st = step(.9965, h2(floor(sp))) * smoothstep(.2, .6, d.y); c += st * smoothstep(.22, .0, length(fract(sp) - .5)) * vec3(.5, .6, .8) * .5;
        c = mix(c, vec3(.003, .0055, .011), smoothstep(.0, -.05, d.y)); gl_FragColor = vec4(c, 1.); ${OUT} }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; root.add(sky);

  /* lawn: opens in front with the house, and never fills the basement */
  const yardOpen = `float k = uCut * 1.45 - (length(p - vec2(0., 1.)) / 40. + n2(p * .5) * .12); if (p.y > .012 && k > 0. && uCut > .001) discard; if (p.x > -5.7 && p.x < 5.7 && p.y < .012 && p.y > -7.6) discard;`;
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(80, 64), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; uniform float uCut, uNight; ${HASH} ${SKY} ${LIT} void main(){ vec2 p = vP.xz; ${yardOpen} float far = fwidth(p.x) + fwidth(p.y); vec3 a = vec3(.045, .075, .028) * (.62 + .8 * fbm(p * .55)) * mix(1., .55 + .9 * n2(p * 26.), clamp(1. - far * 9., 0., 1.)); vec3 c = a * lit(p) * 1.25; float r = length(p); c = mix(c, vec3(.0085, .012, .02) * mix(1., .16, uNight), smoothstep(14., 46., r)); c = mix(c, vec3(.003, .0055, .011), uCut * smoothstep(12., 30., r)); gl_FragColor = vec4(c, 1.); ${OUT} }` }));
  lawn.rotation.x = -Math.PI / 2; root.add(lawn);

  /* the cut through the ground: topsoil, clay, stones */
  const soil = new THREE.Mesh(new THREE.PlaneGeometry(60, 9), new THREE.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; uniform float uCut; ${HASH} void main(){ vec2 p = vP.xy; if (p.x > -5.7 && p.x < 5.7 && p.y > -2.67) discard; float d = -p.y, w = fbm(p * vec2(.7, 1.4)) * .5; vec3 c = mix(vec3(.030, .021, .015), vec3(.052, .034, .024), smoothstep(.25, .5, d + w * .5)); c = mix(c, vec3(.040, .032, .029), smoothstep(1.5, 1.9, d + w)); c = mix(c, vec3(.024, .025, .03), smoothstep(2.9, 3.4, d + w)); c *= .6 + .8 * fbm(p * 5.);
        vec2 q = p * 2.6, i = floor(q); float k = h2(i), r = .12 + .22 * h2(i + 9.); float s = smoothstep(r, r - .06, length((fract(q) - .5 - (vec2(h2(i + 3.), h2(i + 5.)) - .5) * .4) * vec2(1., 1.5))) * step(.78, k) * step(.4, d); c = mix(c, vec3(.075, .072, .07) * (.6 + .6 * k), s); c = mix(vec3(.03, .055, .02), c, smoothstep(.0, .07, d));
        float e = smoothstep(17., 8., abs(p.x + 1.)) * smoothstep(4.4, 2.6, d); gl_FragColor = vec4(c * 1.25, e * smoothstep(.25, .8, uCut)); ${OUT} }` }));
  soil.position.set(0, -4.5, .0); soil.visible = false; root.add(soil);

  /* grass: tufts that take their light from the same baked ground map */
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, blade = [], bi = []; for (let i = 0; i < 4; i++) { const a = rnd() * 6.28, r = rnd() * .06, x = Math.cos(a * 3) * r, z = Math.sin(a * 3) * r, w = .007, l = .03 + rnd() * .05, h = .07 + rnd() * .07; blade.push(x - Math.cos(a) * w, 0, z - Math.sin(a) * w, x + Math.cos(a) * w, 0, z + Math.sin(a) * w, x + Math.sin(a) * l, h, z + Math.cos(a) * l); bi.push(i * 3, i * 3 + 1, i * 3 + 2); }
  const N = small ? 9000 : 46000, off = []; while (off.length < N * 3) { const a = rnd() * 6.283, r = 3 + Math.pow(rnd(), .8) * 15, x = Math.cos(a) * r + (rnd() < .6 ? 2 : -2), z = Math.sin(a) * r * .9 + 4; if ((x > -11.7 && x < 5.9 && z < .1 && z > -7.8) || (x > -11.5 && x < -5.75 && z > -1.4 && z < 9.6) || (x > -5.8 && x < 1 && z > -.2 && z < 3.8) || (x > 6.7 && x < 8.4 && z > -3.4 && z < -1.6) || (x > .8 && x < 5.6 && z < .7 && z > -.1)) continue; off.push(x, z, rnd()); }
  const gg = new THREE.InstancedBufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(blade, 3)); gg.setIndex(bi); gg.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(off), 3)); gg.instanceCount = N;
  const grass = new THREE.Mesh(gg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute vec3 aO; varying vec3 vC; uniform float uCut, uTime; ${HASH} ${LIT} void main(){ float an = aO.z * 40.; mat2 R = mat2(cos(an), sin(an), -sin(an), cos(an)); vec2 b = R * position.xz; vec2 p = aO.xy; float d = distance(p, cameraPosition.xz), k = (.7 + .7 * aO.z) * (1. + smoothstep(8., 26., d)); float t = position.y / .11; b += t * t * .018 * vec2(sin(uTime * 1.3 + p.x * .8 + p.y), cos(uTime + p.y * .7)); vec3 w = vec3(p.x + b.x * k, position.y * k, p.y + b.y * k); float cut = step(.01, p.y) * step(.001, uCut) * step(length(p - vec2(0., 1.)) / 40. + n2(p * .5) * .12, uCut * 1.45); vC = vec3(.055, .095, .032) * (.6 + .8 * aO.z) * (.35 + 1.1 * t) * lit(p) * 1.35; gl_Position = cut > .5 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(w, 1.); }`, fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.); ${OUT} }` }));
  grass.frustumCulled = false; root.add(grass);

  /* foliage */
  const cards = []; const card = (x, y, z, sz, shade, front) => cards.push([x, y, z, sz, shade, front]);
  const bush = (x0, x1, z0, z1, h, n, front) => { for (let i = 0; i < n * (small ? .45 : 1); i++) { const u = rnd(), v = rnd(), t = Math.pow(rnd(), .55), lump = .8 + .28 * Math.sin((x0 + (x1 - x0) * u) * 5.2 + z0) * Math.cos((z0 + (z1 - z0) * v) * 5); card(x0 + (x1 - x0) * u, .06 + t * h * lump, z0 + (z1 - z0) * v, .2 + rnd() * .12, .3 + .75 * t, front); } };
  bush(1.1, 5.35, .78, 1.5, .62, 900, 1); bush(-5.55, -1.5, 2.42, 2.95, .46, 620, 1); bush(6.0, 6.55, -7.4, -4.0, .85, 520, 0); bush(-12.4, -11.75, -7.2, -1.8, .8, 420, 0); bush(1.2, 5.4, -8.6, -8.0, .7, 420, 0);
  const trunks = new THREE.Group(), bark = new THREE.MeshBasicMaterial({ color: new THREE.Color(.0085, .0095, .012) }); root.add(trunks);
  for (const [x, z, h, r, n] of [[-14.5, -8, 9.5, 3.0, 620], [12.5, -11, 10.5, 3.4, 700], [-7, -17, 12, 4.0, 700], [4, -18, 11, 3.8, 620], [19, -4, 9, 3.0, 520], [-21, -14, 11, 3.8, 520], [22, -19, 12, 4.2, 520], [-19, 5, 8.5, 2.7, 460], [12, 13, 7.5, 2.4, 0]]) { if (!n) continue; const t = new THREE.Mesh(new THREE.CylinderGeometry(.07, .2, h * .62, 9), bark); t.position.set(x, h * .31, z); trunks.add(t);
    const blobs = Array.from({ length: 17 }, () => { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r * .8, y = h * .66 + (rnd() - .42) * r * 1.25; return [x + Math.cos(a) * d, y, z + Math.sin(a) * d, r * (.28 + rnd() * .22)]; });
    for (let i = 0; i < 5; i++) { const b = blobs[i], c = new THREE.Mesh(new THREE.CylinderGeometry(.025, .07, 1, 6), bark), A = new THREE.Vector3(x, h * .42 + i * .25, z), B = new THREE.Vector3(b[0], b[1], b[2]); c.position.copy(A).lerp(B, .5); c.scale.y = A.distanceTo(B); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); trunks.add(c); }
    for (let i = 0; i < n * (small ? .4 : 1); i++) { const b = blobs[i % blobs.length], a = rnd() * 6.283, q = rnd() * 2 - 1, k = Math.sqrt(1 - q * q), d = b[3] * (.55 + .5 * rnd()); card(b[0] + Math.cos(a) * k * d, b[1] + q * d * .85, b[2] + Math.sin(a) * k * d, (small ? .85 : .62) + rnd() * .3, .3 + .4 * (q * .5 + .5) + .3 * rnd(), 0); } }
  const lg = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); lg.index = pl.index; lg.setAttribute('position', pl.attributes.position); lg.setAttribute('uv', pl.attributes.uv); lg.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(cards.flatMap((c) => c.slice(0, 4))), 4)); lg.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(cards.flatMap((c) => [c[4], c[5], rnd()])), 3)); lg.instanceCount = cards.length;
  const leaves = new THREE.Mesh(lg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { ...U, uMap: { value: twig() } }, vertexShader: `attribute vec4 aA; attribute vec3 aB; varying vec2 vU; varying vec3 vC; uniform float uCut, uTime, uNight; ${LIT} void main(){ float a = aB.z * 6.283, b = fract(aB.z * 17.) * 2. - 1., c = fract(aB.z * 91.) * 6.283; vec3 n = normalize(vec3(cos(a), b, sin(a))), u = normalize(cross(n, vec3(.01, 1., .02))), v = cross(n, u); float w = sin(uTime * .9 + aA.x + aA.z * .7) * .025 * aA.y * .3; vec2 q = mat2(cos(c), sin(c), -sin(c), cos(c)) * position.xy * aA.w; vec3 p = aA.xyz + u * q.x + v * q.y + vec3(w, 0., w * .6); vU = uv;
      float high = smoothstep(1.2, 5., aA.y); vec3 L = lit(aA.xz) * mix(1.15, .55, high) + uL0 * mix(.05, .16, high) * (.5 + .5 * n.y); vC = vec3(.035, .062, .026) * aB.x * L * 1.5 * mix(1., .55, high * .5); gl_Position = aB.y > .5 && uCut > .12 + .3 * aB.z ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vU; varying vec3 vC; void main(){ vec4 t = texture2D(uMap, vU); float a = (t.a - .5) / max(fwidth(t.a), 1e-4) + .5; if (a < .05) discard; gl_FragColor = vec4(vC * (.55 + .6 * t.r), clamp(a, 0., 1.)); ${OUT} }` }));
  leaves.frustumCulled = false; root.add(leaves);
  return { root, soil, grass, tick: () => { soil.visible = uCut.value > .2; } };
}
