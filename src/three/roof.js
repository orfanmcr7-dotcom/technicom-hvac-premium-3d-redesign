import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { box, pipe, instances } from './kit.js';

/* Lit-window towers: one draw call, windows computed in the shader. */
function skyline(count) {
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { fogColor: { value: new THREE.Color(0x0a1830) }, power: { value: 1 } },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying float vS; varying float vD;
      void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position,1.); vP = w.xyz; vN = normal; vS = instanceMatrix[3].x + instanceMatrix[3].z; vec4 v = viewMatrix * w; vD = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform vec3 fogColor; uniform float power; varying vec3 vP; varying vec3 vN; varying float vS; varying float vD;
      float h(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      void main(){ vec2 uv = vec2(vP.x + vP.z, vP.y) / vec2(.78, 1.25); vec2 c = floor(uv), f = fract(uv); vec2 w = fwidth(uv);
        float m = smoothstep(.14, .14 + w.x, f.x) * smoothstep(.88 + w.x, .88, f.x) * smoothstep(.26, .26 + w.y, f.y) * smoothstep(.84 + w.y, .84, f.y);
        float r = h(vec3(c, floor(vS))); float on = step(.56, r) * (.25 + .75 * h(vec3(c.yx, 7.)));
        vec3 warm = mix(vec3(1., .66, .36), vec3(.6, .8, 1.), step(.74, h(vec3(c, 3.))));
        vec3 col = vec3(.008, .014, .028) + (abs(vN.y) < .5 ? warm * m * on * .6 * power : vec3(0.));
        col = mix(col, fogColor, smoothstep(60., 210., vD) * .8);
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.InstancedMesh(geo, mat, count), d = new THREE.Object3D();
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    const z = 78 + rnd() * 120, x = (rnd() - .5) * z * 1.9;
    d.position.set(x, -30, -z); d.scale.set(6 + rnd() * 7, 33 + rnd() * 9 + Math.max(0, 1 - Math.abs(x - 30) / 52) * rnd() * 26, 6 + rnd() * 7);
    d.updateMatrix(); o.setMatrixAt(i, d.matrix);
  }
  o.frustumCulled = false; return o;
}

/* Wet deck: a softened planar reflection under a lit, shadow-catching surface. */
function wetFloor() {
  const r = new Reflector(new THREE.PlaneGeometry(60, 26), {
    textureWidth: 1024, textureHeight: 640, clipBias: .003, multisample: 0,
    shader: {
      name: 'WetDeck', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; void main(){ vU = textureMatrix * vec4(position,1.); vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D tDiffuse; varying vec4 vU; varying vec3 vW;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ vec2 uv = vU.xy / vU.w; float a = n(vW.xz * 1.1) * .6 + n(vW.xz * 3.7) * .4; float puddle = smoothstep(.38, .66, a);
          vec2 j = (vec2(n(vW.xz * 22.), n(vW.xz * 22. + 9.)) - .5) * mix(.02, .004, puddle); vec3 c = vec3(0.); float s = mix(.011, .0025, puddle);
          for (int i = -3; i <= 3; i++) c += texture2D(tDiffuse, uv + j + vec2(float(i) * s * .35, float(i) * s)).rgb;
          c = min(c / 7., vec3(1.6)); float fade = 1. - smoothstep(6., 20., length(vW.xz));
          gl_FragColor = vec4(c * mix(.32, 1.15, puddle) * fade, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  });
  r.rotation.x = -Math.PI / 2; r.position.set(0, -.226, -3); return r;
}

function mist(n) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,.5)'); r.addColorStop(.5, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c), G = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: 0x7fb0ff, transparent: true, opacity: .07, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.set(9 + i % 3 * 3, 3 + i % 2, 1); s.position.set((i / n - .5) * 24, .5 + i % 3 * .5, -3.4 - i % 4 * 1.2); s.userData.v = .12 + i % 5 * .04; G.add(s);
  }
  return { group: G, tick: (dt) => G.children.forEach((s) => { s.position.x += s.userData.v * dt; if (s.position.x > 13) s.position.x = -13; }) };
}

/* Night rooftop around the hero unit. `lite` drops the reflection, the neighbour units and the mist. */
export function rooftop(stage, unit, lite) {
  const { scene, materials: m } = stage, G = new THREE.Group(); scene.add(G);
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshStandardMaterial({ color: 0x141d2a, roughness: .5, metalness: .25, transparent: !lite, opacity: lite ? 1 : .6 }));
  deck.rotation.x = -Math.PI / 2; deck.position.set(0, -.22, 9); deck.receiveShadow = true; G.add(deck);
  G.add(box(90, 1.15, .4, m.panelDark, 0, .35, -11), box(90, .08, .62, m.steel, 0, .97, -11));
  const towers = skyline(lite ? 80 : 150); G.add(towers);
  let fog = null;
  if (!lite) {
    G.add(wetFloor());
    [[-7.4, -6.2, .06], [7.6, -6.6, -.04]].forEach(([x, z, r]) => { const c = unit.group.clone(); c.position.set(x, 0, z); c.rotation.y = r; G.add(c); });
    const galv = m.steel.clone(); galv.roughness = .55; galv.color.set(0xa3afbb);
    for (let i = 0; i < 7; i++) G.add(box(1.5, .62, .8, galv, -4.4 + i * 1.53, .5, -4.3, .012), box(.05, .66, .84, galv, -3.64 + i * 1.53, .5, -4.3, .01));
    G.add(instances(new THREE.BoxGeometry(.1, .5, .8), m.black, [-4, -1, 2, 5].map((x) => [x, 0, -4.3])));
    G.add(pipe([[-14, -.08, -3.1], [14, -.08, -3.1]], .05, m.copper), pipe([[-14, -.06, -2.95], [14, -.06, -2.95]], .075, m.foam));
    fog = mist(9); G.add(fog.group);
  }
  return { group: G, towers, tick: (dt) => fog?.tick(dt) };
}
