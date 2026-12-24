import * as THREE from 'three';
import GLASS from './glass.json';
import LM from './light.json';

/* The house: compact geometry, baked light in three mixable channels per zone, and one shader that
   draws every surface pattern, opens the front, and lets walls turn to glass. */
const ATLAS = { ext: 'ext', front: 'ext', yard: 'ext', f1: 'in1', f1f: 'in1', bs: 'in1', f2: 'in2', f2f: 'in2', at: 'in2' };

/* name: [albedo, pattern, reflectance at normal incidence, blur of the reflection] */
const SURFACE = {
  siding: [[.76, .77, .77], 1, 0, 0], trim: [[.80, .80, .79], 0, 0, 0], timber: [[.30, .165, .08], 7, .02, 4], shingle: [[.07, .078, .092], 2, 0, 0], metal: [[.05, .058, .07], 0, .05, 3], stone: [[.33, .32, .31], 6, 0, 0], conc: [[.36, .365, .37], 9, 0, 0],
  black: [[.018, .02, .024], 0, .04, 2], door: [[.03, .075, .17], 0, .04, 2.5], gdoor: [[.36, .385, .41], 0, .02, 4], wall: [[.76, .72, .66], 15, 0, 0], wallb: [[.40, .49, .58], 0, 0, 0], ceil: [[.86, .85, .82], 0, 0, 0], floor: [[.36, .23, .135], 3, .035, 2.2], oak: [[.42, .27, .155], 7, .03, 3.4],
  sofa: [[.40, .41, .43], 8, 0, 0], cush: [[.07, .16, .36], 8, 0, 0], cream: [[.66, .62, .555], 8, 0, 0], rug: [[.52, .51, .50], 11, 0, 0], cab: [[.085, .125, .19], 0, .03, 3.4], quartz: [[.60, .605, .61], 12, .04, 1.4], steelp: [[.46, .48, .51], 13, .28, 3], tile: [[.72, .76, .78], 4, .045, 1.2], tilef: [[.22, .25, .28], 5, .045, 1.8],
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
  uniform float uCut, uBubble, uTime; uniform vec3 uEye, uSide; uniform vec3 uGlow;
  /* right, back and left walls open too, whichever face the camera; roof slopes and the garage go with their side */
  float sides(vec3 p, out float edge){
    edge = 0.; if (uSide.x + uSide.y + uSide.z < .001 || p.z > .15) return 0.; float b = step(p.y, -.03) + step(.37, p.y), h = (p.y + 3.) / 13. * .5, n = fbm(p.zy * 1.7 + p.xx) * .16; vec3 k = vec3(-9.);
    if (p.x > 5.49 && p.x < 5.99 && b > .5) k.x = uSide.x * 1.5 - (-p.z / 7.6 * .4 + h) - n;
    if (p.x < -5.49 && ((p.x > -5.99 && b > .5) || (p.x < -5.71 && p.y > .15 && !(p.x > -6.12 && p.y > 5.7)))) k.z = uSide.z * 1.5 - (-p.z / 7.6 * .4 + h) - n;
    if (abs(p.x) < 6.12 && ((p.z < -7.41 && p.z > -8.2 && b > .5) || (p.z < -3.86 && p.y > 6.32 && p.y > 12.33 + p.z * .8 - .24))) k.y = uSide.y * 1.5 - ((p.x + 6.) / 12. * .4 + h) - n;
    float m = max(k.x, max(k.y, k.z)); if (m > 0.) return 1.; edge = smoothstep(-.045, 0., m); return 0.;
  }
  float gone(vec3 p, float front, out float edge){
    if (sides(p, edge) > .5) return 1.; float q = distance(p, uEye); if ((front < .5 || uCut < .001) && q > uBubble * 1.4 + .1) return 0.;
    float n = fbm(p.xy * 1.7 + p.zz);
    if (front > .5 && uCut > .001) { float k = uCut * 1.5 - ((6.5 - p.x) / 13. * .55 + (p.y + 3.) / 13. * .4) - n * .16; if (k > 0.) return 1.; edge = max(edge, smoothstep(-.045, 0., k) * step(uCut, .985)); }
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
      if (n.y < -.2) { if (p.z < 0. && p.z > -7.6 && abs(p.x) < 5.6) { c = vec3(.50, .38, .25) * (.78 + .42 * n2(vec2(p.x * 1.6, p.z * 34.)) + .1 * n2(vec2(p.x * 5., p.z * 110.))); c *= 1. - .5 * ln(p.x / 2.4, .002); } else c = vec3(.62, .62, .61) * (1. - .3 * ln(p.x / .3, .03)); return c; }
      vec2 s = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y / .62); float r = floor(s.y / .17), u = s.x / .34 + h1(r) * 3.; float k = floor(u); c *= .62 + .75 * h2(vec2(k, r)) + .25 * n2(s * 22.); float v = fract(s.y / .17), a = fwidth(s.y / .17); c *= mix(1., mix(.35, 1.12, smoothstep(0., .22 + a, v)), clamp(1.4 - a * 2., 0., 1.)); c *= 1. - .45 * ln(u, .025);
    #elif KIND == 3
      vec2 s = q.yx / vec2(1.9, .165); float r = floor(s.y); s.x += h1(r) * 5.; float k = h2(vec2(floor(s.x), r)); c *= .72 + .5 * k; c *= .86 + .26 * n2(vec2(q.y * 3. + k * 40., q.x * 60.)); c *= 1. - .6 * ln(s.y, .012) - .5 * ln(s.x, .0012);
    #elif KIND == 4
      if (n.y > .7 && p.y > 4.7) return vec3(.8); if (n.y > .7 && p.y > 3.95 && p.x < -1.15) { vec2 b = min(q - vec2(-1.79, -3.32), vec2(-1.21, -1.83) - q); return mix(vec3(.30, .34, .36), vec3(.16, .30, .37) + .05 * n2(q * 9. + uTime * .4), smoothstep(.0, .09, min(b.x, b.y))); } // water in the bath
      vec2 s = q / vec2(.2, .1); s.x += .5 * mod(floor(s.y), 2.); c *= .93 + .1 * h2(floor(s)); c = mix(c, uAlb * .62, max(ln(s.x, .015), ln(s.y, .03)));
    #elif KIND == 5
      vec2 s = q / vec2(.6, .3); s.x += .5 * mod(floor(s.y), 2.); c *= .8 + .3 * h2(floor(s)) + .16 * (fbm(q * 5.) - .5); c = mix(c, uAlb * 1.7, .5 * max(ln(s.x, .005), ln(s.y, .01)));
    #elif KIND == 6
      if (n.y > .7 && p.x < -5.7) return vec3(.30) * (.8 + .32 * fbm(q * 2.2)) * (1. - .3 * ln(q.x / 2.6, .003) - .3 * ln(q.y / 2.6, .003));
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
    #elif KIND == 15
      if (abs(n.y) < .3) { // painted walls: skirting, a fine cornice, and flat panel mouldings on the long walls
        float up = p.y > 3.45 ? p.y - 3.5 : p.y - .4, u = abs(n.x) > .7 ? p.z : p.x, a = fwidth(p.y) + .001; bool deep = p.y > 3.5 && n.z > .7 && p.z < -7.3 && p.x > .7, study = p.y > 3.5 && n.x > .7 && p.x < -5.4;
        if (deep || study) c = vec3(.105, .155, .23); c *= .97 + .05 * n2(q * 90.) * clamp(1. - fwidth(q.x) * 30., 0., 1.);
        if (deep || (abs(n.x) > .7 && !study)) { float w = 1.18, g = fract(u / w), f = min(g, 1. - g) * w, y0 = up - .30, y1 = 2.36 - up, d = min(f - .09, min(y0, y1)), b = smoothstep(-a, a, d) * smoothstep(.028 + a, .028 - a, d); c *= 1. + b * (.16 * sign(y1 - y0) * step(min(y0, y1), f - .09) + .10 * step(f - .09, min(y0, y1)) * sign(g - .5)); c *= 1. - .16 * smoothstep(.05, .0, abs(d - .034)) * step(.03, d); }
        float s = smoothstep(.135 + a, .135 - a, up); c = mix(c, vec3(.83, .82, .80), s); c *= 1. - .42 * smoothstep(.012 + a, .0, abs(up - .137)) - .22 * smoothstep(.02, 0., up); float k = smoothstep(2.60 - a, 2.60 + a, up); c = mix(c, vec3(.84, .83, .81), k); c *= 1. - .25 * smoothstep(.01 + a, 0., abs(up - 2.597));
      }
    #elif KIND == 14
      vec2 s = q / vec2(.4, .2); s.x += .5 * mod(floor(s.y), 2.); c *= .95 + .08 * h2(floor(s)); c *= 1. - .16 * max(ln(s.x, .012), ln(s.y, .024));
    #endif
    return c;
  }
  void main(){
    float e; vec3 n = normalize(gl_FrontFacing ? vN : -vN); float front = max(uFront, step(.02, vP.z) * step(vP.y, .2));
    #if KIND == 2
      if (uFront > .5 && ((vP.z < -.02 && vP.y < 6.25 - vP.z * .8 - (abs(vN.x) > .3 ? -.01 : .05)) || (vP.z > -.12 && vP.z < .43 && vP.x > 1. && vP.x < 5.4 && vP.y < 6.1))) discard; // roof that runs on inside the rooms
    #endif
    if (gone(vP, front, e) > .5) discard;
    #ifdef PRE
      gl_FragColor = vec4(0.); return;
    #endif
    vec2 uv = vU;
    #if KIND == 15
      if (uFront < .5 && vP.y > 5.76 && vP.z < -.1 && vP.z > -3.5 && vP.x > .55 && vP.x < .66) { vec3 px = dFdx(vP), py = dFdy(vP); float det = px.z * py.y - py.z * px.y, d = 5.74 - vP.y; if (abs(det) > 1e-9) uv += (-d * py.z * dFdx(vU) + d * px.z * dFdy(vU)) / det; } // a corner of roof shaded this strip in the bake
    #endif
    vec2 du = vU * uTexel, dx = dFdx(du), dy = dFdy(du); float lod = clamp(.5 * log2(max(dot(dx, dx), dot(dy, dy))), 0., 2.2);
    vec3 t = textureLod(uLM, uv, lod).rgb; t *= t;
    vec3 L = t.r * uL0 + t.g * uL1 + t.b * uL2;
    for (int i = 0; i < 2; i++) { vec3 d = uLampP[i].xyz - vP; float r = length(d); L += uLampC[i] * max(0., dot(n, d / r) * .6 + .4) / (1. + r * r * uLampP[i].w); }
    #if KIND == 0 || KIND == 7 || KIND == 10
      if (uIn > 0. && vP.y > 6.1 && n.y > .7) L = max(L, uL1 * .16); // attic floor
    #endif
    #if KIND == 14
      if (uFront > .5) L = vec3(dot(L, vec3(.4))) * vec3(1., .97, .93); // the basement's front wall follows the room's own lamps
    #endif
    if (uSide.z > 0. && vP.x < -5.72 && vP.y < .2 && vP.z < -1.2 && uFront < .5) L += uSide.z * vec3(.10, .13, .2) * smoothstep(-12.5, -9., vP.x);
    #ifdef EMIT
      vec3 c = uAlb * uIn;
    #else
      vec3 V = normalize(cameraPosition - vP), alb = surface(vP, n); vec3 c = alb * L;
      if (uSpec > 0.) { vec3 R = reflect(-V, n); float f = uSpec + (1. - uSpec) * pow(1. - max(dot(n, V), 0.), 5.) * (uLod > 3. ? .35 : .75); vec3 env = uIn > 0. ? textureLod(uRoom, R, uLod).rgb * clamp(dot(L, vec3(.6)), .0, 1.) : skyCol(R, uNight) * (R.y < 0. ? .3 : 1.); c = mix(c, env, f); }
      if (uFront < .5 && n.z > .9 && vP.z > -.215 && vP.z < .02 && vP.x > -5.8) c = mix(c, vec3(.05, .066, .092) * (1. - .5 * uGhost), uCut);
    #endif
    #if !defined(EMIT) && !defined(THIN)
      /* from inside a room, hairline joints and the narrow returns of the bay take the wall's colour and usual light */
      bool home = uCut + uSide.x + uSide.y + uSide.z < .02 && abs(uEye.x) < 5.6 && uEye.z > -7.5 && uEye.z < .45; vec3 usual = (vP.y < 0. ? uL1 : uIn > 0. ? uL0 : uL2) * .25;
      if (!gl_FrontFacing) c = home && vP.y < 6.1 ? uAlb * usual : vec3(.05, .066, .092) * (1. - .5 * uGhost); // otherwise: looking into cut material
      else if (home && uFront > .5 && vP.z < .02 && vP.z > -.21 && ((vP.x > .885 && vP.x < 1.075) || (vP.x > 5.325 && vP.x < 5.46)) && vP.y > .41 && vP.y < 6.04 && abs(vP.y - 3.3) > .2) c = vec3(.78, .66, .53) * dot(usual, vec3(.33)) * (uIn > 0. ? .8 : 1.1);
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

/* Some triangles of a part, moved or mirrored: the same baked light, so nothing extra to download. */
function borrow(g, keep, move, flip = false) {
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, ix = g.index, P = [], N = [], U = [], v = [0, 1, 2].map(() => new THREE.Vector3());
  for (let i = 0; i < ix.count; i += 3) { const t = [0, 1, 2].map((k) => ix.getX(i + k)); if (!t.every((j, k) => keep(v[k].fromBufferAttribute(p, j)))) continue; for (const j of flip ? [t[0], t[2], t[1]] : t) { v[0].fromBufferAttribute(p, j); v[1].fromBufferAttribute(n, j); move(v[0], v[1]); P.push(...v[0]); N.push(...v[1]); U.push(u.getX(j), u.getY(j)); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.setIndex(Array.from({ length: P.length / 3 }, (_, i) => i)); return o;
}
/* Seen from inside, the front roof slope has rafters like the back one, and the long walls carry pictures. */
function furnish(parts) {
  const add = [], of = (group, mat) => parts.filter((p) => p.group === group && p.mat === mat);
  for (const { g, mat } of [...of('at', 'rafter'), ...of('at', 'ply')]) add.push({ group: 'front', atlas: 'at', mat, g: borrow(g, (v) => v.z < -3.79 && v.y > 12.33 + v.z * .8 - (mat === 'ply' ? .06 : .26) && v.y > 6.1 && Math.abs(v.x) < 5.6, (p, n) => { p.z = -7.6 - p.z; n.z = -n.z; }, true) });
  /* picture frames, and the one print whose colours overlap: flat rectangles just proud of the baked ones */
  const rect = (group, mat, x, y0, y1, z0, z1, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x, y0, z0, x, y0, z1, x, y1, z1, x, y1, z0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([...uv, ...uv, ...uv, ...uv], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); add.push({ group, mat, g }); };
  rect('f1', 'black', .7915, 1.45, 2.35, -3.05, -3.95, [0, 0]); rect('f2', 'black', .7915, 4.5, 5.3, -2.5, -3.9, [0, 0]);
  { const { g } = of('f2', 'paper')[0], p = g.attributes.position, u = g.attributes.uv, uv = [0, 0]; let n = 0; for (let i = 0; i < p.count; i++) if (p.getX(i) > .793 && p.getX(i) < .8) { uv[0] += u.getX(i); uv[1] += u.getY(i); n++; } uv[0] /= n; uv[1] /= n; [['cream', .08, .46, .2, .8], ['wallb', .36, .9, .14, .55], ['oak', .62, .8, .42, .84]].forEach(([mat, a, b, c, d], i) => rect('f2', mat, .804 + i * .0015, 4.5 + .8 * c, 4.5 + .8 * d, -2.5 - 1.4 * a, -2.5 - 1.4 * b, uv)); }
  const hang = (group, box, to, into = group, atlas) => { for (const { mat, g } of [...parts, ...add].filter((p) => p.group === group && !p.moved)) { const o = borrow(g, (v) => v.x > .755 && v.x < .81 && v.y > box[0] && v.y < box[1] && v.z < -box[2] && v.z > -box[3], (p) => { p.x += to[0] - .76; p.y += to[1]; p.z += to[2]; }); if (o.index.count) add.push({ group: into, atlas, mat, g: o, moved: true }); } };
  hang('f2', [4.4, 5.4, 2.4, 4.0], [-5.53, -3.05, .1], 'f1', 'f2'); hang('f1', [1.4, 2.4, 3.0, 4.0], [-5.53, 3.12, -2.35], 'f2', 'f1'); hang('f1', [1.4, 2.4, 3.0, 4.0], [-5.50, -2.95, .1], 'bs', 'f1');
  /* the depth of a floor, seen when a side wall is open: faces inward, so it draws as cut material */
  const rim = (x0, x1, z0, z1, y0, y1) => { const P = [], q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), v = (x, y, z) => [x, y, z]; q(v(x1, y0, z0), v(x1, y0, z1), v(x1, y1, z1), v(x1, y1, z0)); q(v(x0, y0, z1), v(x0, y0, z0), v(x0, y1, z0), v(x0, y1, z1)); q(v(x0, y0, z0), v(x1, y0, z0), v(x1, y1, z0), v(x0, y1, z0)); q(v(x1, y0, z1), v(x0, y0, z1), v(x0, y1, z1), v(x1, y1, z1)); const g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(.57), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(Array.from({ length: n }, (_, i) => i)); return g; };
  add.push({ group: 'f2', mat: 'block', g: rim(-5.485, 5.485, -7.405, -.121, 3.12, 3.47) }, { group: 'f1', mat: 'block', g: rim(-5.485, 5.485, -7.405, -.181, -.12, -.01) });
  return [...parts, ...add];
}

export async function createHouse(base, small, progress) {
  let done = 0; const step = (p) => p.then((v) => { progress?.(++done / 5); return v; });
  const [parts, ...maps] = await Promise.all([step(geometry(`${base}house.bin`)), ...['ext', 'in1', 'in2', 'ground'].map((k) => step(lightmap(base, k, small)))]);
  const tex = { ext: maps[0], in1: maps[1], in2: maps[2], ground: maps[3] }, V3 = () => new THREE.Vector3();
  const shared = { uCut: { value: 0 }, uSide: { value: V3() }, uBubble: { value: .3 }, uTime: { value: 0 }, uEye: { value: V3() }, uGlow: { value: new THREE.Color(.10, .42, 1) }, uNight: { value: 0 }, uRoom: { value: null }, uLampP: { value: [new THREE.Vector4(0, -50, 0, 1), new THREE.Vector4(0, -50, 0, 1)] }, uLampC: { value: [new THREE.Color(0, 0, 0), new THREE.Color(0, 0, 0)] } };
  const light = Object.fromEntries(Object.keys(LM).map((k) => [k, [0, 1, 2].map(() => ({ value: new THREE.Color() }))]));
  const zone = {}; // per group: ghost and dim
  const root = new THREE.Group(), pre = [], solid = [];
  for (const { group, mat, g, atlas } of furnish(parts)) {
    const z = zone[group] ||= { ghost: { value: 0 }, dim: { value: 1 }, meshes: [], pres: [] }, a = ATLAS[atlas || group], em = EMIT[mat], [alb, kind, spec, lod] = em ? [em[0], 0, 0, 0] : SURFACE[mat];
    const uniforms = { ...shared, uLM: { value: tex[a] }, uL0: light[a][0], uL1: light[a][1], uL2: light[a][2], uTexel: { value: tex[a].image.width }, uAlb: { value: new THREE.Color(...alb) }, uSpec: { value: spec }, uLod: { value: lod }, uGhost: z.ghost, uDim: z.dim, uFront: { value: ['front', 'f1f', 'f2f', 'yard'].includes(group) ? 1 : 0 }, uIn: em ? { value: em[1] } : { value: a === 'ext' ? 0 : 1 } };
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, defines: em ? { KIND: 0, EMIT: 1 } : mat === 'leaf' ? { KIND: kind, THIN: 1 } : { KIND: kind }, side: em ? THREE.FrontSide : THREE.DoubleSide });
    if (em) m.userData.lamp = [uniforms.uIn, em[1], group];
    const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; o.renderOrder = 6; root.add(o); z.meshes.push(o); solid.push(o);
    const pm = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, defines: { KIND: kind === 2 ? 2 : 0, PRE: 1 }, side: em ? THREE.FrontSide : THREE.DoubleSide, colorWrite: false, transparent: true }), q = new THREE.Mesh(g, pm); q.matrixAutoUpdate = false; q.renderOrder = 5; q.visible = false; root.add(q); z.pres.push(q); pre.push(q);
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
