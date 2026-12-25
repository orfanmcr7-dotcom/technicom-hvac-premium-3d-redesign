/* Where the camera goes and what the house does there.
   t: what it looks at (metres), az/el/r: orbit in degrees and metres, fit: how strongly it backs off on narrow screens,
   state: how far the front opens and how bright each floor is, fx: which equipment comes alive. */
/* tall: what changes on an upright screen. */
/* room: the camera is inside. box: the space it may use [x0, x1, z0, z1, y0, y1], so a full turn never meets a wall.
   turn: seconds for one automatic turn all the way round. pan: the room to look round in, for things fixed to a wall.
   open: every outside wall that faces the camera opens. zone: places in the same room are joined directly. */
/* Arriving: the whole house from far off, then up the drive, over the water and to the front door, which opens. [progress, camera, looks at, field of view] */
const ARRIVE = [[0, [0, 7.5, 66], [0, 5.2, 0], 40], [.3, [0, 3.4, 46], [0, 4.6, 0], 40], [.52, [0, 2.2, 29], [0, 4.1, 0], 42], [.76, [-.1, 4.3, 16.6], [-.1, 3.7, 0], 44], [1, [-.4, 1.95, 3.0], [-.4, 1.75, 0], 60]];
const ARRIVE_TALL = [[0, [0, 14, 88], [0, 6, 0], 60], [.3, [0, 9, 56], [0, 4.8, 0], 56], [.52, [0, 4, 34], [0, 4.2, 0], 54], [.76, [-.2, 4.4, 17], [-.2, 3.6, 0], 54], [1, [-.4, 1.95, 2.95], [-.4, 1.8, 0], 78]];
const ALL = { east: 0, pavl: 0, pavr: 0 }, NEAR = { east: 1, pavr: 1, sky: .5, out: .5 }, DUSK = { f1: .74, f2: .74, sky: .52, out: .62 }, IN = { cut: 1, night: 1, sky: .45, out: .5 }, ROOM = { night: .72, sky: .5, out: .7, f1: .78, f2: .76 }, HOUSE = { fit: .8 }, MECH = [1.25, 5.0, -6.75, -.75, -2.2, -.55];
export const VIEWS = {
  home: { ...HOUSE, t: [0, 4.6, 2], az: 0, el: -1.6, low: -1.8, r: 50, fov: 42, span: 57, zoom: [.4, 1.2], path: ARRIVE, tall: { path: ARRIVE_TALL, span: 67 }, state: { ...DUSK, ...ALL }, fx: {} },
  porch: { t: [-.4, 3.5, -1], az: 22, el: 0, low: -3, r: 21, fov: 34, drift: 6, zoom: [.5, 1.8], state: { ...DUSK, ...ALL, focus: .4 }, fx: {} },
  front: { span: 58, t: [0, 4.6, 0], az: 0, el: 4.5, low: -1, r: 66, fov: 34, drift: 9, zoom: [.35, 1.3], tall: { span: 62, t: [0, 5, 0], el: 6.5, fov: 50 }, state: { ...DUSK, ...ALL }, fx: {} },
  door: { t: [-.4, 1.75, 0], az: 0, el: 3, low: -6, r: 3.0, fov: 60, fit: .1, drift: 8, zoom: [.5, 2], tall: { r: 2.95, fov: 78, fit: 0 }, state: { ...DUSK, ...ALL, out: .42, door: 1 }, fx: {} },
  roof: { span: 60, t: [0, 5, 0], az: 22, el: 44, r: 66, fov: 34, drift: 14, zoom: [.35, 1.3], tall: { fov: 48, az: 34 }, state: { ...DUSK, ...ALL, sky: 1.1, out: .8 }, fx: {} },
  back: { span: 58, t: [0, 4.2, -7], az: 164, el: 8, r: 60, fov: 34, drift: 12, zoom: [.3, 1.3], tall: { span: 62, fov: 50 }, state: { ...DUSK, ...ALL, sky: .9, out: .8 }, fx: {} },
  exterior: { ...HOUSE, t: [0, 2.6, 5], az: -32, el: 17, r: 64, fov: 34, turn: 28, spin: 3.2, zoom: [.35, 1.3], span: 54, tall: { span: 59, t: [0, 3.0, 2], fov: 46 }, state: { ...DUSK, ...ALL, sky: .86, out: .7 }, fx: {} },
  interior: { fit: .95, t: [-4.8, 3.5, -3.4], az: 8, el: 7, r: 39, in: 1, open: 1, turn: 26, up: [-6, 48], drift: 8, zoom: [.3, 1.35], tall: { t: [-.6, 3.2, -3.4], r: 25 }, state: { ...IN }, fx: { air: 'cool', rooms: 'all', soft: .22 } },
  first: { span: 31, t: [-5.4, 2.6, -3.4], az: 0, el: 5, r: 24, in: 1, open: 1, up: [-4, 40], drift: 7, zoom: [.3, 1.5], tall: { t: [0, 1.6, -3.4], span: 13.4, fov: 40 }, state: { ...IN, f2: .16, bs: .16, at: .12 }, fx: { air: 'cool', rooms: ['living', 'kitchen'], soft: .2 } },
  second: { span: 31, t: [-5.4, 4.4, -3.4], az: 0, el: 5, r: 24, in: 1, open: 1, up: [-4, 40], drift: 7, zoom: [.3, 1.5], tall: { t: [0, 4.6, -3.4], span: 13.4, fov: 40 }, state: { ...IN, f1: .16, bs: .16, at: .12 }, fx: { air: 'cool', rooms: ['master', 'bath', 'bed'], soft: .2 } },
  top: { span: 15, t: [0, 7.2, -3.4], az: 0, el: 6, r: 17, in: 1, open: 1, up: [-4, 40], drift: 7, zoom: [.3, 1.6], tall: { span: 13.4, fov: 40 }, state: { ...IN, f1: .16, f2: .16, bs: .16, at: 1.4 }, fx: { air: 'fresh', fresh: 1, ducts: .4 } },
  under: { span: 15, t: [0, -1.2, -3.4], az: 0, el: 5, r: 17, in: 1, open: 1, up: [-2, 40], drift: 7, zoom: [.3, 1.6], tall: { span: 13.4, fov: 40 }, state: { ...IN, f1: .16, f2: .16, at: .12 }, fx: { air: 'cool', rooms: ['base'], ducts: .3, soft: .2 } },
  cooling: { fit: .7, t: [7.5, .82, -2.45], az: 47, el: 9, r: 5.2, box: [6.0, 20, -20, 20], lift: 26, dolly: .62, low: 2, turn: 17, drift: 7, zoom: [.5, 2.2], state: { ...NEAR, focus: .9 }, fx: { hi: 'ac', lines: 1, outdoor: 1, air: 'cool' } },
  heating: { room: 1, zone: 'mech', t: [3.25, -1.5, -4.5], az: 17, el: 4, r: 3.4, fov: 46, box: MECH, lift: 4, in: 1, turn: 18, drift: 5, state: { ...ROOM, bs: .85, focus: .5 }, fx: { hi: 'heat', air: 'warm', rooms: ['base'], ducts: .85 } },
  ducts: { ...HOUSE, t: [-1.2, 3.1, -4], az: 12, el: 7, r: 25, in: 1, open: 1, turn: 24, up: [-8, 45], drift: 12, zoom: [.4, 1.3], state: { ...IN, ghost: .92, f1: .42, f2: .42, bs: .42, at: .5, sky: .2, amb: .6 }, fx: { air: 'cool', ducts: 1, wave: 1, rooms: 'all', soft: .4 } },
  filter: { zone: 'live', t: [1.05, 1.0, -5.55], az: 113, el: 9, r: 2.9, in: 1, pan: 'living', turn: 18, drift: 4, state: { ...ROOM, f1: .9, focus: .5 }, fx: { hi: 'filter', filter: 1, return: .8 } },
  thermostat: { zone: 'live', t: [.8, 1.84, -4.4], az: 58, el: 3, r: 1.4, in: 1, pan: 'living', turn: 18, drift: 4, zoom: [.6, 2.4], state: { ...ROOM, f1: .85, focus: .6 }, fx: { signal: 1, air: 'cool' } },
  ventilation: { t: [1.4, 6.6, -3.4], az: 13, el: 9, r: 14.5, in: 1, open: 1, turn: 22, drift: 6, up: [-6, 40], state: { ...IN, at: 1.4, f1: .5 }, fx: { hi: 'vent', air: 'fresh', fresh: 1, exhaust: 1, rooms: ['master', 'bath', 'bed'], ducts: .5, soft: .4 } },
  install: { ...HOUSE, t: [-.6, 3.1, -4], az: 20, el: 10, r: 26, in: 1, open: 1, turn: 24, up: [-8, 45], drift: 12, zoom: [.4, 1.3], state: { ...IN, ghost: 1, f1: .3, f2: .3, bs: .4, at: .4, sky: .16, amb: .8 }, fx: { build: 1, ducts: .75, air: 'cool', rooms: 'all', lines: 1, hi: 'heat', service: 1 } },
  repair: { fit: .75, t: [7.5, 1.3, -2.45], az: 40, el: 10, r: 6.2, box: [6.0, 20, -20, 20], lift: 20, dolly: .62, low: 2, turn: 17, drift: 8, zoom: [.5, 2], state: { ...NEAR, focus: .9 }, fx: { hi: 'ac', explode: 1, repair: 1 } },
  maintenance: { room: 1, zone: 'mech', t: [3.2, -1.72, -4.5], az: -20, el: 9, r: 3.0, fov: 46, box: MECH, lift: 4, in: 1, turn: 18, drift: 5, state: { ...ROOM, bs: .9, focus: .5 }, fx: { hi: 'heat', service: 1, air: 'cool', return: .7 } },
  water: { zone: 'mech', fit: .7, t: [4.75, -1.6, -6.1], az: -5, el: 5, r: 4.1, fov: 34, in: 1, pan: 'heating', turn: 18, drift: 4, state: { ...ROOM, bs: .9, focus: .5 }, fx: { hi: 'water' } },
  living: { room: 1, zone: 'live', t: [3.1, 1.62, -3.5], az: 12, el: 5, r: 3.6, fov: 50, box: [1.35, 4.75, -6.2, -.1, 1.5, 2.6], dolly: .25, in: 1, turn: 18, drift: 5, tall: { az: 0 }, state: { ...ROOM }, fx: { air: 'cool', rooms: ['living'], soft: .12 } },
  kitchen: { room: 1, zone: 'cook', t: [-3.55, 1.45, -3.5], az: 22, el: 9, r: 3.4, fov: 52, box: [-5.1, -1.95, -6.2, -.65, 1.95, 2.6], dolly: .25, in: 1, turn: 18, drift: 5, tall: { az: -6 }, state: { ...ROOM, f1: .62 }, fx: { air: 'cool', rooms: ['kitchen'], soft: .12 } },
  fridge: { zone: 'cook', t: [-4.7, 1.3, -6.7], az: 24, el: 11, r: 3.3, fov: 36, in: 1, pan: 'kitchen', turn: 18, drift: 5, state: { ...ROOM, focus: .5, f1: .85 }, fx: { lamp: [-4.3, 1.7, -5.7] } },
  bedroom: { room: 1, t: [3.1, 4.65, -3.5], az: 30, el: 8, r: 3.6, fov: 50, box: [1.35, 4.7, -6.3, -.1, 4.6, 5.75], dolly: .25, in: 1, turn: 18, drift: 5, tall: { az: 2 }, state: { ...ROOM }, fx: { air: 'cool', rooms: ['master'], soft: .12 } },
  bathroom: { room: 1, t: [-.65, 4.75, -2.15], az: 8, el: 9, r: 2.2, fov: 62, box: [-1.6, .3, -3.5, -.5, 4.7, 5.75], dolly: .2, in: 1, turn: 17, drift: 4, state: { ...ROOM }, fx: { air: 'cool', rooms: ['bath'], soft: .1, exhaust: .3 } },
  garage: { room: 1, t: [-11, 1.0, -4.8], az: 334, el: 7, r: 6.2, fov: 52, box: [-12.75, -9.05, -8.5, -1.75, 1.45, 2.55], dolly: .25, in: 1, turn: 20, drift: 5, state: { ...ROOM, f1: 1.25, f2: 1.25 }, fx: {} },
  lounge: { room: 1, t: [-10, 4.5, -4.9], az: 232, el: 7, r: 4.4, fov: 52, box: [-13.4, -6.3, -8.4, -1.5, 4.7, 5.7], dolly: .25, in: 1, turn: 20, drift: 5, tall: { az: 200 }, state: { ...ROOM, f1: 1.3, f2: 1.35 }, fx: {} },
  dining: { room: 1, t: [-21.5, 1.4, 3.4], az: 14, el: 7, r: 4.4, fov: 52, box: [-25.2, -17.8, -.4, 7.2, 1.6, 2.6], dolly: .25, in: 1, turn: 20, drift: 5, tall: { az: 188 }, state: { ...ROOM, f1: 1.25, f2: 1.25 }, fx: {} },
  basement: { room: 1, zone: 'base', t: [-2.5, -1.4, -3.6], az: 34, el: 6, r: 3.4, fov: 52, box: [-4.9, -.05, -6.2, -.6, -1.7, -.55], dolly: .25, in: 1, turn: 18, drift: 6, tall: { az: 48 }, state: { ...ROOM, bs: 1 }, fx: { air: 'cool', rooms: ['base'], ducts: .25 } },
  attic: { room: 1, t: [0, 6.95, -3.4], az: 318, el: 11, r: 3.6, fov: 54, box: [-3.7, 3.7, -4.4, -2.45, 7.35, 7.75], dolly: .2, in: 1, turn: 18, drift: 7, tall: { az: 44 }, state: { ...ROOM, at: 1.5 }, fx: { air: 'cool', ducts: .6, fresh: 1 } },
};
/* Flights that follow the equipment: through the wall beside the refrigerant lines. */
export const LINKS = {
  'cooling>heating': [{ p: [8.3, .95, -1.55], t: [5.9, .4, -2.4] }, { p: [6.2, .1, -1.6], t: [4.0, -.9, -4.0] }],
  'living>kitchen': [{ p: [.7, 1.85, -1.8], t: [-2.4, 1.6, -2.6] }, { p: [-1.6, 1.85, -1.9], t: [-4.4, 1.5, -4.2] }], 'kitchen>living': [{ p: [-1.6, 1.85, -1.9], t: [1.6, 1.6, -2.6] }, { p: [.7, 1.85, -1.8], t: [3.4, 1.5, -4.4] }],
  'heating>basement': [{ p: [.7, -1.1, -1.3], t: [-2.4, -1.4, -2.6] }], 'basement>heating': [{ p: [.7, -1.1, -1.3], t: [3.2, -1.4, -3.4] }],
};
/* Inside the ductwork: into the trunk above the furnace, up the riser, along the branch and out of a ceiling vent. */
const DUCT = [[3.3, -.62, -3.9], [2.7, -.42, -4.55], [1.6, -.42, -4.66], [1.08, -.42, -5.2], [1.05, -.36, -6.5], [1.05, .3, -7.03], [1.05, 1.6, -7.05], [1.05, 2.9, -7.05], [1.05, 3.18, -7.02], [1.05, 3.28, -6.85], [1.05, 3.29, -6.2], [1.05, 3.29, -4.4], [1.07, 3.29, -3.8], [1.25, 3.29, -3.61], [1.9, 3.29, -3.6], [2.9, 3.29, -3.6], [3.16, 3.22, -3.58], [3.2, 2.95, -3.4], [3.2, 2.3, -2.2]];
export const RIDES = { 'heating>living': { time: 8.5, path: DUCT }, 'heating>thermostat': { time: 8.5, path: DUCT } };
/* Names that appear beside the equipment, and points you can pick on the house. d: label offset in pixels. */
export const TAGS = {
  cooling: [{ t: 'AIR CONDITIONING', p: [7.55, 1.3, -2.9], d: [-60, -130], main: 1 }, { t: 'Fan', p: [7.62, 1.28, -2.35], d: [120, -76] }, { t: 'Condenser Coil', p: [8.08, .72, -2.1], d: [96, 20] }, { t: 'Refrigerant Lines', p: [6.3, .42, -2.33], d: [-70, 74] }],
  heating: [{ t: 'HEATING SYSTEM', p: [3.0, -.95, -4.25], d: [-150, -70], main: 1 }, { t: 'Cooling Coil', p: [3.52, -1.0, -4.22], d: [110, -34] }, { t: 'Heat Exchanger', p: [3.5, -1.6, -4.3], d: [112, -4] }, { t: 'Burners', p: [3.06, -1.84, -4.2], d: [-150, 6] }, { t: 'Blower', p: [3.27, -2.27, -4.4], d: [150, 34] }],
  ducts: [{ t: 'AIR DUCT SYSTEM', p: [1.05, 4.7, -7.05], d: [-250, -190], main: 1 }],
  filter: [{ t: 'INDOOR AIR QUALITY', p: [.9, 1.38, -5.5], d: [-60, -110], main: 1 }, { t: 'Air Filter', p: [1.12, .62, -5.9], d: [-130, 60] }, { t: 'Return Vent', p: [1.3, 1.0, -5.95], d: [120, 30] }],
  thermostat: [{ t: 'SMART THERMOSTAT', p: [.8, 1.95, -4.35], d: [-90, -120], main: 1 }],
  ventilation: [{ t: 'VENTILATION', p: [4.5, 7.1, -2.0], d: [-120, -96], main: 1 }, { t: 'Fresh Air', p: [6.3, 7.0, -2.0], d: [30, -110] }, { t: 'Ceiling Vent', p: [3.2, 6.04, -3.3], d: [110, 64] }, { t: 'Exhaust', p: [.05, 7.9, -.42], d: [-60, -70] }],
  install: [{ t: 'HVAC INSTALLATION', p: [3.3, -.9, -4.4], d: [-330, 120], main: 1 }],
  repair: [{ t: 'HVAC REPAIR', p: [7.55, 2.75, -2.5], d: [-150, -40], main: 1 }, { t: 'Fan Motor', p: [7.62, 2.2, -2.45], d: [130, -30] }, { t: 'Condenser Coil', p: [8.0, 1.2, -2.1], d: [120, 0] }, { t: 'Compressor', p: [7.7, .45, -2.55], d: [150, 50] }],
  maintenance: [{ t: 'MAINTENANCE', p: [3.2, -1.05, -4.25], d: [-190, -30], main: 1 }, { t: 'Air Filter', p: [2.93, -2.05, -3.9], d: [-120, 70] }, { t: 'Blower', p: [3.3, -2.27, -4.4], d: [150, 30] }],
  water: [{ t: 'WATER HEATERS', p: [4.9, -.98, -6.1], d: [-190, -60], main: 1 }],
  ...Object.fromEntries([['living', 'Living Room', [3.2, 3.05, -3.6]], ['kitchen', 'Kitchen', [-3.55, 3.05, -2.5]], ['bedroom', 'Bedroom', [3.2, 6.0, -3.3]], ['bathroom', 'Bathroom', [-.65, 6.0, -2.6]], ['basement', 'Basement', [-3.1, -.18, -3.5]], ['attic', 'Attic', [0, 6.8, -5.1]], ['garage', 'Garage', [-11, 1.4, -5]], ['lounge', 'Lounge', [-10, 5, -5]], ['dining', 'Dining Room', [-21.5, 1.4, 3.4]]].map(([k, t, p]) => [k, [{ t, p, d: [90, -26] }]])),
};
export const SPOTS = {
  front: [['door', [-.4, 1.9, .3]], ['roof', [0, 11.6, -3]], ['garage', [-11, 1.7, .9]], ['dining', [-21.5, 1.9, 8.1]], ['cooling', [7.55, 1.6, -2.5]]],
  exterior: [['door', [-.4, 1.9, .3]], ['roof', [0, 11.6, -3]], ['garage', [-11, 1.7, .9]], ['cooling', [7.55, 1.4, -2.5]]],
  roof: [['ventilation', [0, 10.4, -3.4]], ['door', [-.4, .3, 5]], ['garage', [-11, 6.9, -4]], ['cooling', [7.55, 1.6, -2.5]]],
  back: [['kitchen', [-3.6, 1.7, -7.7]], ['living', [3.4, 1.7, -7.7]], ['lounge', [-9.9, 5.0, -9.1]], ['garage', [-10.5, 1.9, -9.1]], ['roof', [0, 11.6, -3]]],
  first: [['living', [3.3, 1.2, -3.4]], ['kitchen', [-3.6, 1.3, -4.0]], ['garage', [-11, 1.3, -4]], ['thermostat', [.8, 2.3, -4.35]]],
  second: [['bedroom', [3.3, 4.5, -4]], ['bathroom', [-.7, 4.5, -3]], ['lounge', [-10, 4.6, -4]]],
  top: [['attic', [-2.2, 7.3, -4]], ['ventilation', [4.5, 6.95, -1.9]]],
  under: [['basement', [-3.2, -1.5, -3.6]], ['heating', [3.3, -1.3, -4.3]], ['water', [4.9, -1.6, -6.0]]],
  interior: [['cooling', [7.55, 1.4, -2.5]], ['heating', [3.3, -1.3, -4.3]], ['ducts', [1.05, 6.8, -5.1]], ['filter', [.9, 1.0, -5.55]], ['thermostat', [.8, 1.88, -4.35]], ['ventilation', [4.5, 6.9, -1.9]], ['water', [4.9, -1.6, -6.0]], ['living', [3.4, 1.1, -3.4]], ['kitchen', [-3.6, 1.2, -4.0]], ['bedroom', [3.4, 4.4, -4]], ['bathroom', [-.7, 4.4, -3]], ['basement', [-3.2, -1.6, -3.6]], ['garage', [-11, 1.3, -4]], ['lounge', [-10, 4.6, -4]]],
};
/* The unattended tour: seconds to stay at each place once the full turn there is complete. It loops until someone takes over. */
export const TOUR = [['home', 7], ['exterior', 2], ['cooling', 3], ['heating', 3], ['living', 2], ['first', 4], ['garage', 2], ['ducts', 3], ['thermostat', 3], ['filter', 3], ['kitchen', 2], ['second', 4], ['bedroom', 2], ['lounge', 2], ['roof', 5], ['ventilation', 3], ['back', 5], ['install', 3], ['interior', 3]];
