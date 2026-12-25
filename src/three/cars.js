import * as THREE from 'three';
import { SKY, HASH, OPEN, COURT } from './house.js';

/* Blacked-out cars: four on the forecourt, three behind the glass doors. x, z in metres, turn in degrees. */
const OUTSIDE = [['suv', -6.2, 12.6, 34], ['suv', -11.3, 11.2, 34], ['suv', 6.2, 12.6, -34], ['suv', 11.3, 11.2, -34]], INSIDE = [['suv', -7.55, -5.1, 0], ['gt', -11.0, -4.9, 0], ['gt', -14.45, -4.9, 0]];
/* name: [albedo, reflectance at normal incidence, blur of the reflection, own light] */
const LOOK = {
  paint: [[.0035, .0035, .004], .055, 0, 0], glass: [[.002, .002, .0025], .06, 0, 0], dark: [[.003, .003, .003], 0, 0, 0], trim: [[.030, .030, .032], .04, 3, 0], tyre: [[.018, .018, .018], .01, 4, 0], rim: [[.014, .014, .015], .17, 2, 0], disc: [[.10, .10, .105], .3, 3, 0], calip: [[.035, .035, .037], .04, 3, 0],
  lens: [[.006, .006, .007], .07, 0, 0], mesh: [[.008, .008, .009], .025, 4, 0], chrome: [[.10, .10, .105], .5, 1.6, 0], lamp: [[.92, .96, 1], 0, 0, 5.5], tail: [[1, .045, .03], 0, 0, 1.1],
};
const FRAG = /* glsl */`
  uniform vec3 uAlb, uL0, uL1; uniform float uF0, uLod, uSelf, uWho, uNight, uGhost, uPower; uniform samplerCube uEnv; uniform sampler2D uG; varying vec3 vP; varying vec3 vN;
  ${HASH} ${SKY} ${OPEN}
  void main(){
    float e; if (gone(vP, uWho, e) > .5) discard; if (uGhost > .02 && h2(floor(gl_FragCoord.xy)) < uGhost * 1.15) discard;
    vec3 n = normalize(gl_FrontFacing ? vN : -vN), V = normalize(cameraPosition - vP), R = reflect(-V, n), c;
    if (uSelf > 0.) c = uAlb * uSelf * (.25 + .75 * uPower);
    else {
      /* the reflected house stays where it stands: the ray is followed to the front of the house, or to the walls of the hall */
      vec3 q = R; if (uWho > .5) { if (R.z < -.02) { float t = (vP.z + .6) / -R.z; vec3 hit = vP + R * t; q = mix(R, normalize(hit - vec3(${COURT.map((v) => v.toFixed(1))})), smoothstep(-.02, -.12, R.z)); } }
      else { vec3 lo = vec3(-16.4, .12, -8.85), hi = vec3(-5.75, 3.1, -1.45), t = max((hi - vP) / R, (lo - vP) / R); q = vP + R * max(.05, min(t.x, min(t.y, t.z))) - vec3(-11., 1.45, -4.9); }
      /* small, strongly curved parts take a softer reflection, so nothing glitters */
      vec3 u = normalize(q); float w = length(fwidth(u)), lod = max(uLod, log2(max(w * 320., 1.))); vec3 env = textureLod(uEnv, q, lod).rgb * mix(.12, 1., uPower);
      if (uWho > .5) { float s = fwidth(R.y) * 1.5, out1 = smoothstep(-.7, .5, R.z); env = env * 1.4 + vec3(.84, .90, 1.) * (.42 * smoothstep(.22 - s, .36 + s, R.y) * smoothstep(.70 + s, .42 - s, R.y) * out1 + .20 * smoothstep(-.04, .16, R.y) * (.4 + .6 * out1)); // a wide glow over the drive draws the lines of the body
        env = mix(env, (uL1 * .05 * uPower + vec3(.05, .054, .062)) * (.35 + .65 * out1), smoothstep(.02, -.10, R.y)); }
      else if (R.y < 0.) env = mix(env, vec3(.10) * uPower, .6);
      vec3 L = uWho > .5 ? vec3(.30, .32, .37) * (.6 + .4 * n.y) + uL0 * .3 + uL1 * .12 * uPower * (.5 - .5 * n.z) : vec3(.9) * (.6 + .4 * n.y) * uPower;
      float f = uF0 + (1. - uF0) * pow(1. - max(dot(n, V), 0.), 5.) * (uLod > 2.5 ? .25 : .85); c = uAlb * L + env * f;
    }
    c += uGlow * e * 3.; gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const VERT = 'varying vec3 vP; varying vec3 vN; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';

/* what the parked cars take from the ground: light by the tyres, and the reflections they stand in front of (one box for the body, one for the cabin) */
const f = (v) => v.toFixed(4);
export const PARKED = `float slab(vec3 o, vec3 d, vec3 lo, vec3 hi){ vec3 a = (lo - o) / d, b = (hi - o) / d, n = min(a, b), f = max(a, b); return smoothstep(-.02, .3, min(f.x, min(f.y, f.z)) - max(max(n.x, n.y), max(n.z, 0.))); }
      vec2 parked1(vec3 p, vec3 R, vec2 at, float ca, float sa){ vec2 e = p.xz - at; if (dot(e, e) > 260.) return vec2(0., 1.); vec3 q = vec3(ca * e.x - sa * e.y, p.y, sa * e.x + ca * e.y), r = vec3(ca * R.x - sa * R.z, R.y, sa * R.x + ca * R.z) + 1e-5;
        vec2 w = (abs(vec2(q.x, q.z - .11)) - vec2(.845, 1.50)) * vec2(5.5, 3.6), u = smoothstep(vec2(1.15, 2.7), vec2(.75, 2.2), abs(q.xz)); return vec2(max(slab(q, r, vec3(-.98, .22, -2.5), vec3(.98, 1.04, 2.5)), slab(q, r, vec3(-.84, 1., -2.45), vec3(.84, 1.78, 1.))), (1. - .75 * exp(-dot(w, w))) * (1. - .6 * u.x * u.y)); }
      vec2 parked(vec3 p, vec3 R){ vec2 o = vec2(0., 1.), c; ${OUTSIDE.map(([, x, z, a]) => `c = parked1(p, R, vec2(${f(x)}, ${f(z)}), ${f(Math.cos(a * Math.PI / 180))}, ${f(Math.sin(a * Math.PI / 180))}); o = vec2(max(o.x, c.x), o.y * c.y);`).join(' ')} return o; }`;

export function createCars(house) {
  const root = new THREE.Group(), S = house.shared, uPower = { value: 1 }, uGhost = { value: 0 }, [g0, g1] = house.light.ground, D = new THREE.Object3D();
  for (const [list, w, env] of [[OUTSIDE, 1, S.uCourt], [INSIDE, 0, S.uHall]]) for (const { group, mat, g } of house.cars) {
    const at = list.filter((c) => c[0] === group); if (!at.length) continue; const [alb, f0, lod, self] = LOOK[mat];
    const o = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { ...S, uAlb: { value: new THREE.Color(...alb) }, uF0: { value: f0 }, uLod: { value: lod }, uSelf: { value: self }, uWho: { value: w }, uEnv: env, uGhost, uPower, uL0: g0, uL1: g1 } }), at.length);
    at.forEach(([, x, z, a], i) => { D.position.set(x, w ? .04 : .125, z); D.rotation.set(0, a * Math.PI / 180, 0); D.updateMatrix(); o.setMatrixAt(i, D.matrix); }); o.name = `c:${w}|${mat}|${group}`; o.computeBoundingSphere(); o.renderOrder = 6; root.add(o);
  }
  return { root, power: uPower, ghost: uGhost };
}
