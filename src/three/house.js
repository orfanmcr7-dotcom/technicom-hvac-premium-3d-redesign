import * as THREE from 'three';
import GLASS from './glass.json';
import LM from './light.json';

/* The house: compact geometry, baked light in three mixable channels per zone, and one shader that
   draws every surface pattern, opens the front, and lets walls turn to glass. */
const ATLAS = { ext: 'ext', front: 'ext', yard: 'ext', f1: 'in1', f1f: 'in1', bs: 'in1', f2: 'in2', f2f: 'in2', at: 'in2' };

/* name: [albedo, pattern, reflectance at normal incidence, blur of the reflection] */
const SURFACE = {
  siding: [[.76, .77, .77], 1, 0, 0], trim: [[.80, .80, .79], 0, 0, 0], timber: [[.30, .165, .08], 7, .02, 4], shingle: [[.07, .078, .092], 2, 0, 0], metal: [[.05, .058, .07], 0, .05, 3], stone: [[.33, .32, .31], 6, 0, 0], conc: [[.36, .365, .37], 9, 0, 0],
  black: [[.018, .02, .024], 0, .04, 2], door: [[.03, .075, .17], 0, .04, 2.5], gdoor: [[.36, .385, .41], 0, .02, 4], wall: [[.78, .745, .69], 0, 0, 0], wallb: [[.40, .49, .58], 0, 0, 0], ceil: [[.86, .85, .82], 0, 0, 0], floor: [[.36, .23, .135], 3, .035, 2.2], oak: [[.42, .27, .155], 7, .03, 3.4],
  sofa: [[.40, .41, .43], 8, 0, 0], cush: [[.07, .16, .36], 8, 0, 0], cream: [[.78, .74, .67], 8, 0, 0], rug: [[.52, .51, .50], 11, 0, 0], cab: [[.085, .125, .19], 0, .03, 3.4], quartz: [[.80, .80, .80], 12, .04, 1.4], steelp: [[.46, .48, .51], 13, .28, 3], tile: [[.72, .76, .78], 4, .045, 1.2], tilef: [[.22, .25, .28], 5, .045, 1.8],
  ply: [[.50, .38, .25], 7, 0, 0], paper: [[.80, .78, .73], 0, 0, 0],
  white: [[.85, .85, .85], 0, .04, 1.6], leaf: [[.05, .14, .055], 0, .02, 3], brass: [[.55, .38, .17], 0, .35, 2.6], block: [[.55, .56, .57], 14, 0, 0], slab: [[.30, .31, .32], 9, .02, 3.4], insul: [[.70, .43, .42], 10, 0, 0], rafter: [[.42, .30, .18], 7, 0, 0], kraft: [[.42, .30, .18], 0, 0, 0], ember: [[.02, .02, .02], 0, 0, 0], mirror: [[.05, .06, .07], 0, .8, 0],
};
const EMIT = { shade: [[1, .62, .32], 2.2], strip: [[1, .80, .58], 5], glow: [[1, .68, .36], 5.5], fire: [[1, .36, .07], 5], dim: [[1, .70, .42], .95] };

/* Sky at blue hour with a tree line and a few distant lights. Shared by the dome and by reflections. */
export const SKY = /* glsl */`
  float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
  float n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.), f * f * (3. - 2. * f)); }
  vec3 skyCol(vec3 d, float night){
    float y = d.y; vec3 c = mix(vec3(.20, .165, .17), vec3(.088, .118, .205), smoothstep(-.02, .1, y)); c = mix(c, vec3(.022, .052, .128), smoothstep(.06, .36, y)); c = mix(c, vec3(.005, .013, .04), smoothstep(.3, .95, y));
    c = mix(c, vec3(.004, .007, .014), smoothstep(.02, -.12, y));
    return c * mix(1., .16, night);
  }`;
export const HASH = /* glsl */`
  float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ return n2(p) * .55 + n2(p * 2.1 + 7.) * .28 + n2(p * 4.3 + 3.) * .17; }`;
/* Shared visibility: front opens in a sweep, and nothing blocks the lens as it flies through a wall. */
export const OPEN = /* glsl */`
  uniform float uCut, uBubble, uTime; uniform vec3 uEye; uniform vec3 uGlow;
  float gone(vec3 p, float front, out float edge){
    edge = 0.; float q = distance(p, uEye); if ((front < .5 || uCut < .001) && q > uBubble * 1.4 + .1) return 0.;
    float n = fbm(p.xy * 1.7 + p.zz);
    if (front > .5 && uCut > .001) { float k = uCut * 1.5 - ((6.5 - p.x) / 13. * .55 + (p.y + 3.) / 13. * .4) - n * .16; if (k > 0.) return 1.; edge = smoothstep(-.045, 0., k) * step(uCut, .985); }
    float b = q - uBubble * (.8 + n * .5); if (b < 0.) return 1.; edge = max(edge, smoothstep(.09, 0., b) * step(.7, uBubble) * .6);
    return 0.;
  }`;
const FRAG = /* glsl */`
  uniform sampler2D uLM; uniform vec3 uL0, uL1, uL2, uAlb; uniform float uSpec, uLod, uGhost, uNight, uFront, uIn, uTexel, uDim; uniform samplerCube uRoom; uniform vec4 uLampP[2]; uniform vec3 uLampC[2];
  varying vec3 vP; varying vec3 vN; varying vec2 vU;
  ${HASH} ${SKY} ${OPEN}
  float ln(float x, float w){ float a = fwidth(x) * .75; float d = abs(fract(x + .5) - .5); return (1. - smoothstep(w - a, w + a, d)) * clamp(w * 2.4 / max(a, 1e-4), 0., 1.); }
  vec3 surface(vec3 p, vec3 n){
    vec2 q = abs(n.y) > .7 ? p.xz : abs(n.x) > .7 ? p.zy : p.xy; vec3 c = uAlb;
    #if KIND == 1
      if (abs(n.y) < .5) { float u = q.x / .42; float f = fract(u), a = fwidth(u); c *= 1. - .34 * ln(u, .012) - .2 * ln(u - .125, .014); c *= 1. + .05 * smoothstep(0., a, f) * smoothstep(.125 + a, .125, f); c *= .96 + .07 * n2(vec2(q.x * 9., q.y * .8)); }
    #elif KIND == 2
      vec2 s = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y / .62); float r = floor(s.y / .17), u = s.x / .34 + h1(r) * 3.; float k = floor(u); c *= .62 + .75 * h2(vec2(k, r)) + .25 * n2(s * 22.); float v = fract(s.y / .17), a = fwidth(s.y / .17); c *= mix(1., mix(.35, 1.12, smoothstep(0., .22 + a, v)), clamp(1.4 - a * 2., 0., 1.)); c *= 1. - .45 * ln(u, .025);
    #elif KIND == 3
      vec2 s = q.yx / vec2(1.9, .165); float r = floor(s.y); s.x += h1(r) * 5.; float k = h2(vec2(floor(s.x), r)); c *= .72 + .5 * k; c *= .86 + .26 * n2(vec2(q.y * 3. + k * 40., q.x * 60.)); c *= 1. - .6 * ln(s.y, .012) - .5 * ln(s.x, .0012);
    #elif KIND == 4
      vec2 s = q / vec2(.2, .1); s.x += .5 * mod(floor(s.y), 2.); c *= .93 + .1 * h2(floor(s)); c = mix(c, uAlb * .62, max(ln(s.x, .015), ln(s.y, .03)));
    #elif KIND == 5
      vec2 s = q / vec2(.6, .3); s.x += .5 * mod(floor(s.y), 2.); c *= .8 + .3 * h2(floor(s)) + .16 * (fbm(q * 5.) - .5); c = mix(c, uAlb * 1.7, .5 * max(ln(s.x, .005), ln(s.y, .01)));
    #elif KIND == 6
      float r = floor(q.y / .115), u = q.x / (.34 + .3 * h1(r * 3.1)) + h1(r) * 4.; float k = h2(vec2(floor(u), r)); c *= .58 + .8 * k; c = mix(c, c * vec3(1.12, .98, .84), step(.6, fract(k * 7.))); c *= .78 + .4 * fbm(q * 14. + k * 9.); c *= 1. - .7 * ln(q.y / .115, .045) - .6 * ln(u, .014);
    #elif KIND == 7
      vec3 g = abs(n.y) > .7 ? vec3(p.x, p.z, 0.) : p.yxz; float e = n2(vec2(g.x * 1.6 + g.y * 26., g.y * 34. + g.z * 34.)); c *= .74 + .42 * e + .16 * n2(vec2(g.x * 5., (g.y + g.z) * 110.)) - .06;
    #elif KIND == 8
      float w = n2(q * 190.) * .5 + n2(q * vec2(60., 90.)) * .5; c *= .86 + .28 * w * clamp(1. - fwidth(q.x) * 40., 0., 1.) + .06 * fbm(q * 4.);
    #elif KIND == 9
      c *= .8 + .32 * fbm(q * 2.2) + .12 * n2(q * 60.); c *= 1. - .3 * ln(q.x / 2.6, .003) - .3 * ln(q.y / 2.6, .003);
    #elif KIND == 10
      c *= .55 + .8 * fbm(p.xz * 8.) + .2 * n2(p.xz * 40.);
    #elif KIND == 11
      vec2 s = q * vec2(1., 1.); c *= .84 + .2 * n2(s * 130.); vec2 d = abs(fract(s * .9 + .5) - .5); c *= 1. - .16 * smoothstep(.03, .0, abs(d.x + d.y - .3)) - .16 * smoothstep(.02, .0, abs(d.x + d.y - .42));
    #elif KIND == 12
      float v = abs(fbm(q * 2.3 + fbm(q * 5.) * 1.4) - .5); c *= 1. - .22 * smoothstep(.045, 0., v);
    #elif KIND == 13
      c *= .94 + .12 * n2(vec2(q.x * 260., q.y * 1.2));
    #elif KIND == 14
      vec2 s = q / vec2(.4, .2); s.x += .5 * mod(floor(s.y), 2.); c *= .95 + .08 * h2(floor(s)); c *= 1. - .16 * max(ln(s.x, .012), ln(s.y, .024));
    #endif
    return c;
  }
  void main(){
    float e; vec3 n = normalize(gl_FrontFacing ? vN : -vN); float front = max(uFront, step(.02, vP.z) * step(vP.y, .2));
    if (gone(vP, front, e) > .5) discard;
    #ifdef PRE
      gl_FragColor = vec4(0.); return;
    #endif
    vec2 du = vU * uTexel, dx = dFdx(du), dy = dFdy(du); float lod = clamp(.5 * log2(max(dot(dx, dx), dot(dy, dy))), 0., 2.2);
    vec3 t = textureLod(uLM, vU, lod).rgb; t *= t;
    vec3 L = t.r * uL0 + t.g * uL1 + t.b * uL2;
    for (int i = 0; i < 2; i++) { vec3 d = uLampP[i].xyz - vP; float r = length(d); L += uLampC[i] * max(0., dot(n, d / r) * .6 + .4) / (1. + r * r * uLampP[i].w); }
    #ifdef EMIT
      vec3 c = uAlb * uIn;
    #else
      vec3 V = normalize(cameraPosition - vP), alb = surface(vP, n); vec3 c = alb * L;
      if (uSpec > 0.) { vec3 R = reflect(-V, n); float f = uSpec + (1. - uSpec) * pow(1. - max(dot(n, V), 0.), 5.) * (uLod > 3. ? .35 : .75); vec3 env = uIn > 0. ? textureLod(uRoom, R, uLod).rgb * clamp(dot(L, vec3(.6)), .0, 1.) : skyCol(R, uNight) * (R.y < 0. ? .3 : 1.); c = mix(c, env, f); }
      if (uFront < .5 && n.z > .9 && vP.z > -.215 && vP.z < .02 && vP.x > -5.8) c = mix(c, vec3(.05, .066, .092) * (1. - .5 * uGhost), uCut);
    #endif
    c *= uDim; c += uGlow * e * 3.;
    float a = 1.;
    if (uGhost > .002) { float fr = pow(1. - abs(dot(n, normalize(cameraPosition - vP))), 2.); a = mix(1., .2 + .25 * fr, uGhost); c = mix(c, c * .55 + vec3(.012, .035, .075) + vec3(.05, .14, .3) * fr, uGhost); }
    gl_FragColor = vec4(c, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const VERT = /* glsl */`varying vec3 vP; varying vec3 vN; varying vec2 vU; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normal; vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;

const bitmap = async (url) => createImageBitmap(await (await fetch(url)).blob());
/* Three grayscale files become one texture, a light group per channel, with no colour bleed between them. */
async function lightmap(base, name, small) {
  const [a, b, c] = await Promise.all([0, 1, 2].map((i) => bitmap(`${base}${name}-${i}${small ? 's' : ''}.webp`))), n = a.width;
  const mk = () => { const k = document.createElement('canvas'); k.width = k.height = n; return [k, k.getContext('2d')]; }, [out, g] = mk(), [tmp, t] = mk();
  [a, b, c].forEach((im, i) => { t.globalCompositeOperation = 'copy'; t.drawImage(im, 0, 0); t.globalCompositeOperation = 'multiply'; t.fillStyle = ['#f00', '#0f0', '#00f'][i]; t.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter'; g.drawImage(tmp, 0, 0); im.close(); });
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, n - 4, 4, 4); // the texel shared by faces no light reaches
  const x = new THREE.CanvasTexture(out); x.colorSpace = THREE.NoColorSpace; x.anisotropy = 1; tmp.width = 0; return x;
}
async function geometry(url) {
  const s = (await fetch(url)).body.pipeThrough(new DecompressionStream('gzip')), buf = await new Response(s).arrayBuffer(), hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  let o = 4 + hl; const take = (T, n) => { const v = new T(buf.slice(o, o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return v; }, sum = (v) => { for (let i = 1; i < v.length; i++) v[i] += v[i - 1]; return v; };
  return head.p.map(([group, mat, nv, ni]) => {
    const p = [0, 1, 2].map(() => sum(take(Int16Array, nv))), u = [0, 1].map(() => sum(new Uint16Array(take(Int16Array, nv).buffer))), ix = sum(new Uint16Array(take(Int16Array, ni).buffer)), n = [0, 1, 2, 3].map(() => take(Int8Array, nv));
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), U = new Uint16Array(nv * 2); for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = p[k][i] * head.s; N[i * 3 + k] = n[k][i]; } U[i * 2] = u[0][i]; U[i * 2 + 1] = u[1][i]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return { group, mat, g };
  });
}

export async function createHouse(base, small, progress) {
  let done = 0; const step = (p) => p.then((v) => { progress?.(++done / 5); return v; });
  const [parts, ...maps] = await Promise.all([step(geometry(`${base}house.bin`)), ...['ext', 'in1', 'in2', 'ground'].map((k) => step(lightmap(base, k, small)))]);
  const tex = { ext: maps[0], in1: maps[1], in2: maps[2], ground: maps[3] }, V3 = () => new THREE.Vector3();
  const shared = { uCut: { value: 0 }, uBubble: { value: .3 }, uTime: { value: 0 }, uEye: { value: V3() }, uGlow: { value: new THREE.Color(.10, .42, 1) }, uNight: { value: 0 }, uRoom: { value: null }, uLampP: { value: [new THREE.Vector4(0, -50, 0, 1), new THREE.Vector4(0, -50, 0, 1)] }, uLampC: { value: [new THREE.Color(0, 0, 0), new THREE.Color(0, 0, 0)] } };
  const light = Object.fromEntries(Object.keys(LM).map((k) => [k, [0, 1, 2].map(() => ({ value: new THREE.Color() }))]));
  const zone = {}; // per group: ghost and dim
  const root = new THREE.Group(), pre = [], solid = [];
  for (const { group, mat, g } of parts) {
    const z = zone[group] ||= { ghost: { value: 0 }, dim: { value: 1 }, meshes: [], pres: [] }, a = ATLAS[group], em = EMIT[mat], [alb, kind, spec, lod] = em ? [em[0], 0, 0, 0] : SURFACE[mat];
    const uniforms = { ...shared, uLM: { value: tex[a] }, uL0: light[a][0], uL1: light[a][1], uL2: light[a][2], uTexel: { value: tex[a].image.width }, uAlb: { value: new THREE.Color(...alb) }, uSpec: { value: spec }, uLod: { value: lod }, uGhost: z.ghost, uDim: z.dim, uFront: { value: ['front', 'f1f', 'f2f', 'yard'].includes(group) ? 1 : 0 }, uIn: em ? { value: em[1] } : { value: a === 'ext' ? 0 : 1 } };
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, defines: em ? { KIND: 0, EMIT: 1 } : { KIND: kind }, side: mat === 'leaf' ? THREE.DoubleSide : THREE.FrontSide });
    if (em) m.userData.lamp = [uniforms.uIn, em[1], group];
    const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; o.renderOrder = 6; root.add(o); z.meshes.push(o); solid.push(o);
    const pm = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, defines: { KIND: 0, PRE: 1 }, colorWrite: false, transparent: true }), q = new THREE.Mesh(g, pm); q.matrixAutoUpdate = false; q.renderOrder = 5; q.visible = false; root.add(q); z.pres.push(q); pre.push(q);
  }
  /* window panes: only what they add, a cool reflection of the sky */
  const paneMat = (front) => new THREE.ShaderMaterial({ uniforms: { ...shared, uFront: { value: front } }, vertexShader: VERT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    fragmentShader: `uniform float uFront, uNight; varying vec3 vP; varying vec3 vN; ${HASH} ${SKY} ${OPEN} void main(){ float e; if (gone(vP, uFront, e) > .5) discard; vec3 V = normalize(cameraPosition - vP), n = normalize(vN); n *= sign(dot(n, V)); float f = .045 + .8 * pow(1. - max(dot(n, V), 0.), 5.); vec3 R = reflect(-V, n); vec3 c = skyCol(vec3(R.x, abs(R.y), R.z), uNight) * f * 1.6 + vec3(.0015, .003, .006); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const pm = [paneMat(0), paneMat(1)];
  for (const [ax, [a0, a1, z0, z1], t] of GLASS) { const p = new THREE.Mesh(new THREE.PlaneGeometry(a1 - a0, z1 - z0), pm[ax === 'x' && t < .5 ? 1 : 0]); if (ax === 'x') p.position.set((a0 + a1) / 2, (z0 + z1) / 2, -t); else { p.position.set(t, (z0 + z1) / 2, -(a0 + a1) / 2); p.rotation.y = Math.PI / 2; } p.renderOrder = 8; p.updateMatrixWorld(); const n = p.geometry; n.applyMatrix4(p.matrixWorld); p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); p.updateMatrix(); root.add(p); }

  /* mix: how strongly each light group burns, 0..1 */
  const mix = { sky: 1, out: 1, f1: 1, f2: 1, bs: 1, at: 1 }, GAIN = 1.5, AT = .62, lum = (c) => c[0] * .2126 + c[1] * .7152 + c[2] * .0722;
  /* lamp light indoors sits closer to white than the bulbs that were baked */
  const tone = (k, i) => (k.startsWith('in') && i < 2 ? LM[k].color[i].map((c) => c + (1 - c) * .42) : LM[k].color[i]);
  const apply = () => {
    const w = (mix.f1 + mix.f2) / 2, set = (k, i, v) => light[k][i].value.setRGB(...tone(k, i)).multiplyScalar(LM[k].range[i] * v * GAIN / lum(tone(k, i)));
    set('ext', 0, mix.sky); set('ext', 1, mix.out); set('ext', 2, w); set('ground', 0, mix.sky); set('ground', 1, mix.out); set('ground', 2, w); set('in1', 0, mix.f1); set('in1', 1, mix.bs); set('in1', 2, mix.sky); set('in2', 0, mix.f2); set('in2', 1, mix.at * AT); set('in2', 2, mix.sky);
    for (const o of solid) { const l = o.material.userData.lamp; if (l) l[0].value = l[1] * (l[2] === 'bs' ? mix.bs : l[2][1] === '2' ? mix.f2 : l[2] === 'at' ? mix.at : l[2][1] === '1' ? mix.f1 : mix.out); }
  };
  const ghost = (names, v) => { for (const k of names) { const z = zone[k]; if (!z) continue; const on = v > .002, was = z.ghost.value > .002; z.ghost.value = v; if (on !== was) { z.meshes.forEach((m) => { m.material.transparent = on; m.material.depthWrite = !on; m.material.needsUpdate = false; }); z.pres.forEach((p) => { p.visible = on; }); } } };
  apply();
  return { root, shared, zone, mix, apply, ghost, tex, light, groups: Object.keys(zone) };
}
