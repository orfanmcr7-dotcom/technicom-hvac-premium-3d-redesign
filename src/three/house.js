import * as THREE from 'three';
import GLASS from './glass.json';
import LM from './light.json';

/* The house: compact geometry, baked light in three mixable channels per zone, and one shader that
   draws every surface pattern, opens the outside walls, and lets walls turn to glass.
   A group whose name ends in _f _r _b _l is an outside wall: front, right, back, left. ea is the east wing, pv and pi the west
   pavilion with its rooms; the east pavilion is the same geometry, mirrored. */
const WHO = { f: 1, r: 2, b: 3, l: 4 }, PART = { ea: 5, pv: 6, pi: 6, ev: 7, ei: 7 }, who = (group) => PART[group] || (group.includes('_') ? WHO[group.split('_')[1]] : 0), zoneOf = (group) => group.split('_')[0];
const ATLAS = { ext: 'ext', x: 'ext', gd: 'ext', pv: 'pav', pi: 'pav', ev: 'pav', ei: 'pav', ea: 'pav', f1: 'in1', bs: 'in1', f2: 'in2', at: 'in2', w1: 'in3', w2: 'in3' }, MAPS = ['ext', 'pav', 'in1', 'in2', 'in3', 'ground'];

/* where the reflection of the forecourt is taken from */
export const COURT = [0, 1.4, 9.5];

/* name: [albedo, pattern, reflectance at normal incidence, blur of the reflection] */
const SURFACE = {
  stucco: [[.80, .80, .80], 16, 0, 0], stone: [[.80, .80, .795], 22, 0, 0], rust: [[.77, .77, .765], 23, 0, 0], flute: [[.82, .82, .815], 24, 0, 0], dent: [[.80, .80, .795], 25, 0, 0], balu: [[.80, .80, .795], 26, 0, 0], slate: [[.040, .042, .047], 27, .03, 3], trim: [[.82, .82, .82], 0, 0, 0], marble: [[.030, .030, .032], 17, .045, 2], slat: [[.030, .030, .032], 1, .02, 3], metal: [[.022, .022, .024], 0, .04, 3], podium: [[.60, .60, .60], 19, .03, 3], soffit: [[.030, .030, .032], 0, .02, 3], roof: [[.085, .087, .095], 9, 0, 0],
  black: [[.018, .018, .02], 0, .04, 2], door: [[.018, .018, .02], 0, .05, 1.6], wall: [[.80, .80, .795], 15, 0, 0], wallb: [[.055, .055, .058], 0, .01, 4], ceil: [[.86, .86, .855], 0, 0, 0], floor: [[.70, .70, .695], 20, .045, 1.6], floorb: [[.050, .050, .052], 3, .04, 2.2], epoxy: [[.085, .085, .09], 21, .06, 1.2], ebony: [[.032, .032, .034], 7, .035, 3],
  sofa: [[.62, .62, .615], 8, 0, 0], noir: [[.030, .030, .032], 8, 0, 0], ivory: [[.76, .76, .75], 8, 0, 0], rug: [[.62, .62, .615], 11, 0, 0], cab: [[.028, .028, .031], 0, .04, 2.8], quartz: [[.80, .80, .795], 12, .04, 1.4], steelp: [[.48, .485, .495], 13, .28, 3], tile: [[.77, .77, .765], 4, .045, 1.2], tilef: [[.052, .052, .055], 5, .045, 1.8],
  ply: [[.72, .72, .715], 2, 0, 0], paper: [[.82, .82, .815], 0, 0, 0], carton: [[.50, .50, .50], 0, 0, 0],
  white: [[.85, .85, .85], 0, .04, 1.6], leaf: [[.042, .062, .045], 0, .02, 3], chrome: [[.42, .42, .43], 0, .42, 2.4], block: [[.55, .55, .55], 14, 0, 0], slab: [[.30, .30, .305], 9, .02, 3.4], insul: [[.60, .60, .60], 10, 0, 0], rafter: [[.034, .034, .036], 7, 0, 0], ember: [[.02, .02, .02], 0, 0, 0], mirror: [[.05, .05, .055], 0, .8, 0],
};
const EMIT = { shade: [[1, .90, .77], 1.7], strip: [[1, .955, .89], 4.6], glow: [[1, .93, .83], 5], fire: [[1, .78, .54], 4.6], dim: [[1, .93, .84], .95] };

/* Sky at blue hour with a tree line and a few distant lights. Shared by the dome and by reflections. */
export const SKY = /* glsl */`
  float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
  float n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.), f * f * (3. - 2. * f)); }
  vec3 skyCol(vec3 d, float night){
    float y = d.y; vec3 c = mix(vec3(.165, .168, .18), vec3(.082, .098, .142), smoothstep(-.02, .1, y)); c = mix(c, vec3(.024, .040, .080), smoothstep(.06, .36, y)); c = mix(c, vec3(.006, .011, .026), smoothstep(.3, .95, y));
    c = mix(c, vec3(.004, .007, .014), smoothstep(.02, -.12, y));
    return c * mix(1., .16, night);
  }`;
export const HASH = /* glsl */`
  float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ return n2(p) * .55 + n2(p * 2.1 + 7.) * .28 + n2(p * 4.3 + 3.) * .17; }`;
/* Shared visibility: outside walls open in a sweep, the wing steps aside when it stands in front of the tower,
   the roof lifts for a look from above, and nothing blocks the lens as it flies through a wall. */
export const OPEN = /* glsl */`
  uniform float uCut, uBubble, uTime, uWing, uTop; uniform vec3 uPart; uniform vec3 uEye, uSide; uniform vec3 uGlow;
  float gone(vec3 p, float who, out float edge){
    edge = 0.; float n = fbm(p.xy * 1.7 + p.zz), h = (p.y + 3.) / 15., k = -9.;
    float open = who > 6.5 ? uPart.z : who > 5.5 ? uPart.y : who > 4.5 ? uPart.x : who > 3.5 ? uSide.z : who > 2.5 ? uSide.y : who > 1.5 ? uSide.x : who > .5 ? uCut : 0.;
    if (open <= 0.) k = -9.;
    else if (who > 5.5) k = open * 1.62 - ((abs(p.x) - 17.) / 9.5 * .35 + (p.z + 9.) / 18. * .3 + h * .4) - n * .16;
    else if (who > 4.5) k = open * 1.62 - ((p.x - 5.7) / 21. * .6 + h * .45) - n * .16;
    else if (who > .5) { if (who < 1.5) k = open * 1.62 - ((7. - p.x) / 37. * .6 + h * .4) - n * .16; else if (who < 2.5) k = open * 1.5 - (-p.z / 9. * .4 + h * .5) - n * .16; else if (who < 3.5) k = open * 1.6 - ((p.x + 30.) / 37. * .5 + h * .45) - n * .16; else k = open * 1.5 - ((2. - p.z) / 11. * .4 + h * .5) - n * .16; }
    /* the west wing: everything beside the central block but the portico, its roof slope and its eaves */
    if (uWing > 0. && who < 4.5 && p.x < -5.455 && p.y > .13 && p.z < 2.6 && (p.x < -5.71 || p.z < -.02) && !(p.x < -5.71 && p.y < .16) && !(p.x > -7.25 && ((p.z > -.05 && (p.y < .36 || p.y > 6.05)) || p.y > 9.05))) k = max(k, uWing * 1.6 - ((p.x + 17.5) / 12. * .5 + h * .45) - n * .16);
    if (uTop > 0. && who < .5 && (p.y > 9.05 || (p.x < -5.7 && p.y > 6.235 && p.y < 7.9 && (p.x < -7.25 || p.y < 6.54)))) k = max(k, uTop * 1.6 - ((p.x + 30.) / 37. * .7 - p.z * .02 + .2) - n * .2);
    if (k > 0.) return 1.; edge = smoothstep(-.045, 0., k);
    float q = distance(p, uEye); if (q < uBubble * 1.4 + .1) { float b = q - uBubble * (.8 + n * .5); if (b < 0.) return 1.; edge = max(edge, smoothstep(.09, 0., b) * step(.7, uBubble) * .6); }
    return 0.;
  }`;
const FRAG = /* glsl */`
  uniform sampler2D uLM; uniform vec3 uL0, uL1, uL2; uniform float uGhost, uNight, uTexel, uPow; flat varying vec4 vA, vB;
  #define uAlb vA.rgb
  #define uSpec vA.a
  #define uWho vB.x
  #define uLod vB.y
  #define uIn vB.z
  uniform samplerCube uRoom; uniform vec4 uLampP[2]; uniform vec3 uLampC[2];
  varying vec3 vP; varying vec3 vN; varying vec2 vU;
  ${HASH} ${SKY} ${OPEN}
  float ln(float x, float w){ float a = fwidth(x) * .75; float d = abs(fract(x + .5) - .5); return (1. - smoothstep(w - a, w + a, d)) * clamp(w * 2.4 / max(a, 1e-4), 0., 1.); }
  vec3 surface(vec3 p, vec3 n){
    vec2 q = abs(n.y) > .7 ? p.xz : abs(n.x) > .7 ? p.zy : p.xy; vec3 c = uAlb;
    #if KIND == 1
      if (abs(n.y) < .5) { float u = q.x / .11, f = fract(u), a = fwidth(u), m = clamp(1.6 - a * 2.2, 0., 1.); c *= mix(1., mix(.25, 1.35 + .5 * h2(vec2(floor(u), 3.)), smoothstep(.0, .12 + a, f) * smoothstep(.0, .12 + a, .82 - f)), m); c *= .9 + .2 * n2(vec2(q.x * 60., q.y * 2.)); } // upright black battens
    #elif KIND == 2
      c *= .94 + .1 * fbm(q * vec2(2., 6.)); c *= 1. - .3 * ln(q.x / 1.22, .002) - .3 * ln(q.y / 2.44, .001);
    #elif KIND == 3
      vec2 s = q.yx / vec2(1.9, .165); float r = floor(s.y); s.x += h1(r) * 5.; float k = h2(vec2(floor(s.x), r)); c *= .72 + .5 * k; c *= .86 + .26 * n2(vec2(q.y * 3. + k * 40., q.x * 60.)); c *= 1. - .6 * ln(s.y, .012) - .5 * ln(s.x, .0012);
    #elif KIND == 4
      if (n.y > .7 && p.y > 4.7) return vec3(.8); if (n.y > .7 && p.y > 3.95 && p.x < -1.15) { vec4 w = vec4(-1.79, -3.32, -1.21, -1.83); vec2 b = min(q - w.xy, w.zw - q); return mix(vec3(.34, .345, .35), vec3(.20, .27, .29) + .05 * n2(q * 9. + uTime * .4), smoothstep(.0, .09, min(b.x, b.y))); } // water in the bath
      vec2 s = q / vec2(.2, .1); s.x += .5 * mod(floor(s.y), 2.); c *= .93 + .1 * h2(floor(s)); c = mix(c, uAlb * .62, max(ln(s.x, .015), ln(s.y, .03)));
    #elif KIND == 5
      vec2 s = q / vec2(.6, .3); s.x += .5 * mod(floor(s.y), 2.); c *= .8 + .3 * h2(floor(s)) + .16 * (fbm(q * 5.) - .5); c = mix(c, uAlb * 1.7, .5 * max(ln(s.x, .005), ln(s.y, .01)));
    #elif KIND == 16
      c *= .955 + .06 * fbm(q * 1.3) + .03 * n2(q * 34.) * clamp(1. - fwidth(q.x) * 14., 0., 1.);
    #elif KIND == 17
      { vec2 s = q / (abs(n.y) > .7 ? vec2(1.2) : vec2(1.45, .74)); s.x += .5 * mod(floor(s.y), 2.) * step(abs(n.y), .7); vec2 id = floor(s), o = q + 7. * vec2(h2(id), h2(id + 4.)); float v = abs(fbm(o * .9 + fbm(o * 2.2) * 1.9) - .5), w = abs(fbm(o * 2.1 + 9. + fbm(o * 3.) * 1.2) - .5); c *= .75 + .6 * fbm(o * 3.); c += vec3(.15) * smoothstep(.014, 0., v) + vec3(.045) * smoothstep(.012, 0., w); c *= 1. - .75 * max(ln(s.x, .004), ln(s.y, .008)); }
    #elif KIND == 19
      { vec2 s = q / vec2(1.2, .8); c *= .86 + .14 * h2(floor(s)) + .1 * (fbm(q * 3.) - .5); c *= 1. - .5 * max(ln(s.x, .005), ln(s.y, .0075)); }
    #elif KIND == 20
      { vec2 s = q / 1.2, id = floor(s), o = q + 9. * vec2(h2(id), h2(id + 2.)); float v = abs(fbm(o * .8 + fbm(o * 1.9) * 1.7) - .5), w = abs(fbm(o * 1.7 + 5. + fbm(o * 3.1)) - .5); c *= .95 + .08 * fbm(o * 2.); c *= 1. - .34 * smoothstep(.030, 0., v) - .16 * smoothstep(.022, 0., w); c *= 1. - .35 * max(ln(s.x, .0022), ln(s.y, .0022)); }
    #elif KIND == 21
      c *= .85 + .3 * fbm(q * 1.4);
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
      if (abs(n.y) < .3) { // white walls on a shadow line; the wall behind the big bed and the study wall are black battens
        float up = p.y > 3.45 ? p.y - 3.505 : p.x < -5.8 && p.x > -16.5 ? p.y - .125 : p.y - .4, u = abs(n.x) > .7 ? p.z : p.x, a = fwidth(p.y) + .001; bool deep = p.y > 3.5 && n.z > .7 && p.z < -7.3 && p.x > .7 && p.x < 5.6, study = p.y > 3.5 && n.x > .7 && p.x < -5.4 && p.x > -5.6;
        if (deep || study) { float g = u / .16, f = fract(g), b = fwidth(g); c = vec3(.045, .045, .047) * mix(1., mix(.35, 1.2, smoothstep(0., .1 + b, f) * smoothstep(0., .1 + b, .9 - f)), clamp(1.5 - b * 2., 0., 1.)); }
        else { c *= .975 + .04 * n2(q * 90.) * clamp(1. - fwidth(q.x) * 30., 0., 1.); c = mix(c, vec3(.03), smoothstep(.115 + a, .115 - a, up) * smoothstep(.098 - a, .098 + a, up) * .85); }
        c *= 1. - .25 * smoothstep(.03, 0., up);
      }
    #elif KIND == 22
      { vec2 s = q / vec2(1.35, .56); s.x += .5 * mod(floor(s.y), 2.); c *= .965 + .05 * h2(floor(s)) + .05 * (fbm(q * 1.6) - .5) + .03 * (n2(q * 40.) - .5) * clamp(1. - fwidth(q.x) * 16., 0., 1.); c *= 1. - .16 * max(ln(s.x, .0035), ln(s.y, .008)) * step(abs(n.y), .7); }
    #elif KIND == 23
      { vec2 s = q / vec2(1.05, .42); s.y += .16; s.x += .5 * mod(floor(s.y), 2.); c *= .95 + .08 * h2(floor(s)) + .06 * (fbm(q * 3.) - .5); if (abs(n.y) < .5) { float a = fwidth(s.y), m = clamp(1.4 - a * 2.5, 0., 1.), v = fract(s.y); c *= 1. - .62 * max(ln(s.x, .010), ln(s.y, .030)); c *= 1. + .16 * m * smoothstep(.06 + a, .03, v) * smoothstep(.025, .035, v); } } // deep joints, a lit upper edge
    #elif KIND == 24
      if (abs(n.y) < .5) { float u = atan(n.z, n.x) * 24. / 6.2832, a = fwidth(u), f = abs(fract(u) - .5) * 2., m = clamp(1.5 - a * 1.6, 0., 1.); c *= mix(.86, mix(.50, 1.02, smoothstep(.05, .92, f)), m); }
    #elif KIND == 25
      if (abs(n.y) < .5) { float u = q.x / .19, a = fwidth(u), f = fract(u); c *= mix(.68, mix(.30, 1., smoothstep(0., .06 + a, f) * smoothstep(0., .06 + a, .60 - f)), clamp(1.5 - a * 2., 0., 1.)); }
    #elif KIND == 26
      { float u = fract(q.x / .235) - .5, a = fwidth(q.x / .235); c *= mix(.62, .55 + .5 * sqrt(max(0., 1. - pow(abs(u) / .36, 2.))), clamp(1.6 - a * 2.2, 0., 1.)); }
    #elif KIND == 27
      { vec2 s = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y / max(.35, length(n.xz))) / vec2(.34, .20); s.x += .5 * mod(floor(s.y), 2.); float a = fwidth(s.y), m = clamp(1.5 - a * 1.6, 0., 1.), k = h2(floor(s)); c *= mix(1., (.62 + .8 * k) * (1. - .65 * max(ln(s.x, .02), smoothstep(.16 + a, .0, fract(s.y)))), m); }
    #elif KIND == 14
      vec2 s = q / vec2(.4, .2); s.x += .5 * mod(floor(s.y), 2.); c *= .95 + .08 * h2(floor(s)); c *= 1. - .16 * max(ln(s.x, .012), ln(s.y, .024));
    #endif
    return c;
  }
  void main(){
    float e; vec3 n = normalize(gl_FrontFacing ? vN : -vN);
    if (gone(vP, uWho, e) > .5) discard;
    #ifdef CUTOUT
      { vec2 q = vec2(abs(vN.x) > .7 ? vP.z : vP.x, 0.); float a = fwidth(q.x / .235); float y0 = vP.y > 6.9 ? 7.03 : 3.53, v = clamp((vP.y - y0) / .61, 0., 1.), u = abs(fract(q.x / .235) - .5), r = .17 + .15 * exp(-pow((v - .30) / .17, 2.)) + .16 * (smoothstep(.12, .05, v) + smoothstep(.88, .95, v)) - .05 * smoothstep(.6, .8, v); if (a < .8 && u > r) discard; } // turned balusters with air between them
    #endif
    #ifdef PRE
      gl_FragColor = vec4(0.); return;
    #endif
    vec2 uv = vU;
    vec2 du = vU * uTexel, dx = dFdx(du), dy = dFdy(du); float lod = clamp(.5 * log2(max(dot(dx, dx), dot(dy, dy))), 0., 2.2);
    vec3 t = textureLod(uLM, uv, lod).rgb; t *= t;
    vec3 L = t.r * uL0 + t.g * uL1 + t.b * uL2;
    if (vB.w > .5) L = max(L, uL0 * .34 + uL1 * .05); // flat roofs lie in moonlight
    for (int i = 0; i < 2; i++) { vec3 d = uLampP[i].xyz - vP; float r = length(d); L += uLampC[i] * max(0., dot(n, d / r) * .6 + .4) / (1. + r * r * uLampP[i].w); }
    #if KIND == 0 || KIND == 7 || KIND == 10
      if (uIn > 0. && vP.x > -5.6 && vP.y > 6.1 && n.y > .7) L = max(L, uL1 * .16); // attic floor
    #endif
    #if KIND == 14
      if (uWho > .5 && uWho < 1.5) L = vec3(dot(L, vec3(.4))); // the basement's front wall follows the room's own lamps
    #endif
    #ifdef EMIT
      vec3 c = uAlb * uIn * uPow;
    #else
      vec3 V = normalize(cameraPosition - vP), alb = surface(vP, n); vec3 c = alb * L;
      if (uSpec > 0.) { vec3 R = reflect(-V, n); float f = uSpec + (1. - uSpec) * pow(1. - max(dot(n, V), 0.), 5.) * (uLod > 3. ? .35 : .75); vec3 env = uIn > 0. ? textureLod(uRoom, R, uLod).rgb * clamp(dot(L, vec3(.6)), .0, 1.) : skyCol(R, uNight) * (R.y < 0. ? .3 : 1.); c = mix(c, env, f); }
      if (uWho < .5 && n.z > .9 && vP.z > -.215 && vP.z < .02 && vP.x > -5.8) c = mix(c, vec3(.060, .063, .070) * (1. - .5 * uGhost), uCut);
    #endif
    #if !defined(EMIT) && !defined(THIN)
      /* from inside a room, hairline joints and the narrow returns of the bay take the wall's colour and usual light */
      bool home = uCut + uSide.x + uSide.y + uSide.z < .02 && abs(uEye.x) < 5.6 && uEye.z > -7.5 && uEye.z < .45; vec3 usual = (vP.y < 0. ? uL1 : uIn > 0. ? uL0 : uL2) * .25;
      if (!gl_FrontFacing) c = home && vP.y < 6.1 ? uAlb * usual : vec3(.060, .063, .070) * (1. - .5 * uGhost); // otherwise: looking into cut material
      else if (home && uWho > .5 && uWho < 1.5 && vP.z < .02 && vP.z > -.21 && ((vP.x > .885 && vP.x < 1.075) || (vP.x > 5.325 && vP.x < 5.46)) && vP.y > .41 && vP.y < 6.04 && abs(vP.y - 3.3) > .2) c = vec3(.78, .775, .77) * dot(usual, vec3(.33)) * (uIn > 0. ? .8 : 1.1);
    #endif
    if (uWing > 0. && vP.x < -5.72 && vP.y < .17) { if (uGhost > .3 && uWing > .5) discard; c *= 1. - .9 * uWing; } // only its footprint stays
    c += uGlow * e * 3.;
    float a = 1.;
    if (uGhost > .002) { float fr = pow(1. - abs(dot(n, normalize(cameraPosition - vP))), 2.); a = mix(1., .2 + .25 * fr, uGhost); c = mix(c, c * .55 + vec3(.012, .035, .075) + vec3(.05, .14, .3) * fr, uGhost); }
    gl_FragColor = vec4(c, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const PANE = /* glsl */`varying vec3 vP; varying vec3 vN; varying vec2 vU; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vU = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;

const VERT = PANE.replace('varying vec3 vP;', 'varying vec3 vP; attribute vec4 aA, aB; flat varying vec4 vA, vB;').replace('vU = uv;', 'vU = uv; vA = aA * aA; vB = aB * vec4(1., .1, .02, 1.);');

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

/* several geometries with their surface values as one */
function weld(list) {
  let nv = 0, ni = 0; for (const { g } of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), U = new Uint16Array(nv * 2), A = new Uint8Array(nv * 4), B = new Uint8Array(nv * 4), X = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, x = 0;
  for (const { g, A: a, B: b } of list) { const n = g.attributes.position.count; P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); U.set(g.attributes.uv.array, v * 2); for (let i = v; i < v + n; i++) { A.set(a, i * 4); B.set(b, i * 4); } const ix = g.index.array; for (let i = 0; i < ix.length; i++) X[x + i] = ix[i] + v; v += n; x += ix.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setAttribute('aA', new THREE.BufferAttribute(A, 4, true)); g.setAttribute('aB', new THREE.BufferAttribute(B, 4, false)); g.setIndex(new THREE.BufferAttribute(X, 1)); return g;
}
/* the triangles of a geometry that lie inside a box, taken out as a geometry of their own; the rest stays */
function cut(g, [x0, x1, y0, y1, z0, z1]) {
  const p = g.attributes.position, ix = g.index.array, inside = (i) => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); return x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1; }, a = [], b = []; for (let i = 0; i < ix.length; i += 3) (inside(ix[i]) && inside(ix[i + 1]) && inside(ix[i + 2]) ? a : b).push(ix[i], ix[i + 1], ix[i + 2]);
  const take = (list) => { const to = new Map(), from = [], X = list.map((i) => { if (!to.has(i)) { to.set(i, from.length); from.push(i); } return to.get(i); }), o = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const s = g.attributes[k], v = new s.array.constructor(from.length * n); from.forEach((i, j) => { for (let c = 0; c < n; c++) v[j * n + c] = s.array[i * n + c]; }); o.setAttribute(k, new THREE.BufferAttribute(v, n, s.normalized)); } o.setIndex(X); return o; };
  return a.length ? [take(a), take(b)] : [null, g];
}
/* the two leaves of the front door and the posts they hang from */
const LEAF = [[-.95, -.385, -.93], [-.392, .15, .13]];
function furnish(parts) {
  /* the depth of a floor, seen when a side wall is open: faces inward, so it draws as cut material */
  const rim = (x0, x1, z0, z1, y0, y1) => { const P = [], q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d), v = (x, y, z) => [x, y, z]; q(v(x1, y0, z0), v(x1, y0, z1), v(x1, y1, z1), v(x1, y1, z0)); q(v(x0, y0, z1), v(x0, y0, z0), v(x0, y1, z0), v(x0, y1, z1)); q(v(x0, y0, z0), v(x1, y0, z0), v(x1, y1, z0), v(x0, y1, z0)); q(v(x1, y0, z1), v(x0, y0, z1), v(x0, y1, z1), v(x1, y1, z1)); const g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(n * 3).fill(73), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(n * 2), 2, true)); g.setIndex(Array.from({ length: n }, (_, i) => i)); return g; };
  const leaves = []; for (const p of parts) if (p.group === 'x_f' && ['door', 'chrome', 'black'].includes(p.mat)) { const [slab, rest] = cut(p.g, [-.95, .15, .39, 2.95, -.075, -.015]); if (slab && p.mat === 'door') { p.g = rest; LEAF.forEach(([, , x], leaf) => { const a = slab.clone(), q = a.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, x + (q.getX(i) - x) / 2); leaves.push({ ...p, g: a, leaf }); }); } LEAF.forEach(([x0, x1], leaf) => { const [a, b] = cut(p.g, [x0, x1, .39, 2.95, -.075, .075]); if (a) { leaves.push({ ...p, g: a, leaf }); p.g = b; } }); }
  return [...parts, ...leaves, { group: 'f2', mat: 'block', g: rim(-5.485, 5.485, -7.405, -.121, 3.12, 3.47) }, { group: 'f1', mat: 'block', g: rim(-5.485, 5.485, -7.405, -.181, -.12, -.01) }];
}

export async function createHouse(base, small, progress) {
  let done = 0; const step = (p) => p.then((v) => { progress?.(++done / 8); return v; });
  const [parts, cars, ...maps] = await Promise.all([step(geometry(`${base}house.bin`)), step(geometry(`${base}cars.bin`)), ...MAPS.map((k) => step(lightmap(base, k, small)))]);
  const tex = Object.fromEntries(MAPS.map((k, i) => [k, maps[i]])), V3 = () => new THREE.Vector3();
  const shared = { uCut: { value: 0 }, uWing: { value: 0 }, uTop: { value: 0 }, uPart: { value: V3() } /* how far the east wing, the west pavilion and the east pavilion have stepped aside */, uSide: { value: V3() }, uBubble: { value: .3 }, uTime: { value: 0 }, uEye: { value: V3() }, uGlow: { value: new THREE.Color(.10, .42, 1) }, uNight: { value: 0 }, uRoom: { value: null }, uCourt: { value: null }, uHall: { value: null }, uLampP: { value: [new THREE.Vector4(0, -50, 0, 1), new THREE.Vector4(0, -50, 0, 1)] }, uLampC: { value: [new THREE.Color(0, 0, 0), new THREE.Color(0, 0, 0)] } };
  const light = Object.fromEntries(Object.keys(LM).map((k) => [k, [0, 1, 2].map(() => ({ value: new THREE.Color() }))]));
  const zone = {}, ghost = { value: 0 }; // per group: its meshes; ghost: how far every wall has turned to glass
  const root = new THREE.Group(), solid = [], FLIP = new THREE.Matrix4().makeScale(-1, 1, 1);
  /* the pavilion is drawn twice: once where it stands and once mirrored at the east end */
  const all = furnish(parts); for (const p of [...all]) if (p.group === 'pv' || p.group === 'pi') all.push({ ...p, group: p.group === 'pv' ? 'ev' : 'ei', flip: true });
  /* parts of one zone that share a pattern become one mesh */
  const sets = new Map();
  for (const { group, mat, g, flip, leaf } of all) {
    const k0 = zoneOf(group), a = ATLAS[k0], em = EMIT[mat], [alb, kind, spec, lod] = em ? [em[0], 0, 0, 0] : SURFACE[mat], outer = a === 'ext' || group === 'pv' || group === 'ev' || (group === 'ea' && !['wall', 'ceil', 'floor', 'floorb', 'sofa', 'noir', 'ivory', 'cab'].includes(mat)), defines = em ? { KIND: 0, EMIT: 1 } : mat === 'leaf' ? { KIND: kind, THIN: 1 } : mat === 'balu' ? { KIND: kind, THIN: 1, CUTOUT: 1 } : { KIND: kind };
    const key = `${k0}|${em ? 'lamp' : kind}${defines.THIN ? 't' : ''}${leaf === undefined ? '' : `|leaf${leaf}`}`; if (!sets.has(key)) sets.set(key, { k0, a, em, flip, leaf, defines, list: [] });
    sets.get(key).list.push({ g, A: [...alb, spec].map((v) => Math.round(Math.sqrt(v) * 255)), B: [who(group), Math.round(lod * 10), Math.round((em ? em[1] : outer ? 0 : 1) * 50), mat === 'roof' ? 1 : 0] });
  }
  const leaves = [[], []];
  for (const [key, { k0, a, em, flip, leaf, defines, list }] of sets) {
    const z = zone[k0] ||= { ghost, meshes: [], pres: [] }, g = weld(list), uniforms = { ...shared, uLM: { value: tex[a] }, uL0: light[a][0], uL1: light[a][1], uL2: light[a][2], uTexel: { value: tex[a].image.width }, uGhost: ghost, uPow: { value: 1 } }, side = em ? THREE.FrontSide : THREE.DoubleSide;
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, defines, side, blending: THREE.NoBlending }); /* no blending rather than the usual kind: solid or glass, it stays one and the same program */ if (em) m.userData.lamp = [uniforms.uPow, em[1], k0];
    const o = new THREE.Mesh(g, m); o.name = `h:${key}`; o.matrixAutoUpdate = false; if (flip) o.matrix.copy(FLIP); o.renderOrder = 6; root.add(o); z.meshes.push(o); solid.push(o);
    const pm = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, defines: { KIND: 0, PRE: 1, ...(defines.CUTOUT ? { CUTOUT: 1 } : {}) }, side, colorWrite: false, transparent: true }), q = new THREE.Mesh(g, pm); q.name = `p:${key}`; q.matrixAutoUpdate = false; if (flip) q.matrix.copy(FLIP); q.renderOrder = 5; q.visible = false; root.add(q); z.pres.push(q); if (leaf !== undefined) leaves[leaf].push(o, q);
  }
  /* window panes: only what they add, a cool reflection of the sky */
  const paneMat = (w) => new THREE.ShaderMaterial({ uniforms: { ...shared, uWho: { value: w } }, vertexShader: PANE, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    fragmentShader: `uniform float uWho, uNight; varying vec3 vP; varying vec3 vN; ${HASH} ${SKY} ${OPEN} void main(){ float e; if (gone(vP, uWho, e) > .5) discard; vec3 V = normalize(cameraPosition - vP), n = normalize(vN); n *= sign(dot(n, V)); float f = .045 + .8 * pow(1. - max(dot(n, V), 0.), 5.); vec3 R = reflect(-V, n); vec3 c = skyCol(vec3(R.x, abs(R.y), R.z), uNight) * f * 1.6 + vec3(.0016, .002, .003); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const panes = [...GLASS, ...GLASS.filter((v) => v[3] === 6).map(([ax, [a0, a1, z0, z1], t]) => (ax === 'x' ? [ax, [-a1, -a0, z0, z1], t, 7] : [ax, [a0, a1, z0, z1], -t, 7]))];
  for (const w of [0, 1, 2, 3, 4, 5, 6, 7]) { const P = [], N = [], X = []; // one mesh for all the panes of a wall
    for (const [ax, [a0, a1, z0, z1], t, k] of panes) { if (k !== w) continue; const i = P.length / 3, x = ax === 'x'; for (const [u, v] of [[a0, z0], [a1, z0], [a1, z1], [a0, z1]]) { P.push(x ? u : t, v, x ? -t : -u); N.push(x ? 0 : 1, 0, x ? 1 : 0); } X.push(i, i + 1, i + 2, i, i + 2, i + 3); }
    if (!P.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(X); const o = new THREE.Mesh(g, paneMat(w)); o.renderOrder = 8; root.add(o); }

  /* the front door: 0 closed, 1 wide open, both leaves swinging into the hall */
  let ajar = -1; const spin = new THREE.Matrix4(), hinge = new THREE.Matrix4(), door = (v) => { if (v === ajar) return; ajar = v; leaves.forEach((list, i) => { const x = LEAF[i][2]; hinge.makeTranslation(x, 0, -.02).multiply(spin.makeRotationY((i ? -1 : 1) * v * 1.45)).multiply(spin.makeTranslation(-x, 0, .02)); list.forEach((o) => { o.matrix.copy(hinge); o.matrixWorldNeedsUpdate = true; }); }); };

  /* mix: how strongly each light group burns, 0..1 */
  const mix = { sky: 1, out: 1, f1: 1, f2: 1, bs: 1, at: 1 }, GAIN = 1.5, KEY = { in1: [.50, .72, 1], in2: [.60, .34, 1], in3: [.42, .78, 1] } /* white rooms bounce a lot of light */, lum = (c) => c[0] * .2126 + c[1] * .7152 + c[2] * .0722;
  /* lamp light indoors sits closer to white than the bulbs that were baked */
  const tone = (k, i) => LM[k].color[i].map((c) => c + (1 - c) * (k.startsWith('in') ? (i < 2 ? .42 : 0) : i ? .3 : .45)); // outside, moonlight stays silver
  const apply = () => {
    const w = (mix.f1 + mix.f2) / 2, set = (k, i, v) => light[k][i].value.setRGB(...tone(k, i)).multiplyScalar(LM[k].range[i] * v * GAIN / lum(tone(k, i)));
    for (const k of ['ext', 'pav', 'ground']) { set(k, 0, mix.sky); set(k, 1, mix.out); set(k, 2, w); }
    for (const [k, m] of [['in1', [mix.f1, mix.bs, mix.sky]], ['in2', [mix.f2, mix.at, mix.sky]], ['in3', [mix.f1, mix.f2, mix.sky]]]) m.forEach((v, i) => set(k, i, v * KEY[k][i]));
    for (const o of solid) { const l = o.material.userData.lamp; if (l) l[0].value = (l[2] === 'bs' ? mix.bs : l[2] === 'pi' || l[2] === 'ei' ? w : l[2][1] === '2' ? mix.f2 : l[2] === 'at' ? mix.at : l[2][1] === '1' ? mix.f1 : mix.out); }
  };
  /* glass walls: the nearest surface is found first, so that only one layer of glass is seen */
  const glassy = (v) => { const on = v > .002, was = ghost.value > .002; ghost.value = v; if (on !== was) for (const z of Object.values(zone)) { z.meshes.forEach((m) => { m.material.transparent = on; m.material.blending = on ? THREE.NormalBlending : THREE.NoBlending; m.material.depthWrite = !on; }); z.pres.forEach((p, i) => { p.visible = on; }); } };
  apply();
  return { root, shared, zone, mix, apply, ghost: glassy, door, tex, light, cars };
}
