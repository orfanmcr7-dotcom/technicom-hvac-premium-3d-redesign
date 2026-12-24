/* Where the camera goes and what the house does there.
   t: what it looks at (metres), az/el/r: orbit in degrees and metres, fit: how strongly it backs off on narrow screens,
   state: how far the front opens and how bright each floor is, fx: which equipment comes alive. */
const IN = { cut: 1, night: 1, sky: .45, out: .5 }, HOUSE = { fit: .8 };
export const VIEWS = {
  home: { ...HOUSE, t: [-1.0, 3.1, -2.6], az: 34, el: 4, r: 28, spin: 2.2, zoom: [.5, 1.5], state: {}, fx: {} },
  porch: { t: [-1.0, 1.9, .4], az: 24, el: 5, r: 13.5, low: 1.5, drift: 8, zoom: [.5, 1.8], state: { focus: .5 }, fx: {} },
  exterior: { ...HOUSE, t: [-1.6, 3.0, -3], az: -34, el: 9, r: 27, spin: 5, zoom: [.4, 1.5], state: {}, fx: { outdoor: 1 } },
  interior: { fit: .95, t: [-.6, 2.9, -2], az: 6, el: 5, r: 24, in: 1, sweep: 50, up: [-6, 40], drift: 9, zoom: [.35, 1.35], state: { ...IN }, fx: { air: 'cool', rooms: 'all', soft: .22 } },
  cooling: { fit: .7, t: [7.5, .82, -2.45], az: 47, el: 9, r: 5.2, low: 2, drift: 7, zoom: [.5, 2.2], state: { focus: .9 }, fx: { hi: 'ac', lines: 1, outdoor: 1, air: 'cool' } },
  heating: { fit: .75, t: [3.2, -1.5, -4.5], az: 17, el: 5, r: 5.1, in: 1, sweep: 32, drift: 5, state: { ...IN, bs: .62, focus: .8 }, fx: { hi: 'heat', air: 'warm', rooms: ['base'], ducts: .85 } },
  ducts: { ...HOUSE, t: [-.1, 2.9, -4], az: 12, el: 7, r: 23, in: 1, sweep: 60, up: [-8, 40], drift: 14, zoom: [.4, 1.3], state: { ...IN, ghost: .92, f1: .42, f2: .42, bs: .42, at: .5, sky: .2, amb: .6 }, fx: { air: 'cool', ducts: 1, wave: 1, rooms: 'all', soft: .4 } },
  filter: { t: [1.05, 1.0, -5.55], az: 113, el: 9, r: 2.9, in: 1, sweep: 20, drift: 4, state: { ...IN, f1: .8, focus: .8 }, fx: { hi: 'filter', filter: 1, return: .8 } },
  thermostat: { t: [.8, 1.84, -4.4], az: 38, el: 3, r: 1.5, in: 1, sweep: 24, up: [-10, 18], drift: 4, zoom: [.6, 2.4], state: { ...IN, f1: .72, focus: 1 }, fx: { signal: 1, air: 'cool' } },
  ventilation: { t: [2.0, 6.0, -2.6], az: 13, el: 6, r: 13, in: 1, sweep: 34, drift: 6, state: { ...IN, at: 1.4, f1: .5 }, fx: { hi: 'vent', air: 'fresh', fresh: 1, exhaust: 1, rooms: ['master', 'bath', 'bed'], ducts: .5, soft: .4 } },
  install: { ...HOUSE, t: [.6, 2.7, -4], az: 20, el: 10, r: 24, in: 1, sweep: 60, up: [-8, 40], drift: 12, zoom: [.4, 1.3], state: { ...IN, ghost: 1, f1: .3, f2: .3, bs: .4, at: .4, sky: .16, amb: .8 }, fx: { build: 1, ducts: .75, air: 'cool', rooms: 'all', lines: 1, hi: 'heat', service: 1 } },
  repair: { fit: .75, t: [7.5, 1.3, -2.45], az: 40, el: 10, r: 6.2, low: 2, drift: 8, zoom: [.5, 2], state: { focus: .9 }, fx: { hi: 'ac', explode: 1, repair: 1 } },
  maintenance: { fit: .7, t: [3.05, -1.75, -4.5], az: -14, el: 9, r: 4.4, in: 1, sweep: 30, drift: 5, state: { ...IN, bs: .75, focus: .9 }, fx: { hi: 'heat', service: 1, air: 'cool', return: .7 } },
  water: { fit: .7, t: [4.8, -1.7, -6.1], az: -14, el: 7, r: 4.4, in: 1, sweep: 28, drift: 4, state: { ...IN, bs: .8, focus: .8 }, fx: { hi: 'water' } },
  living: { t: [3.1, 1.4, -4.2], az: 4, el: 7, r: 7.2, fov: 40, in: 1, sweep: 26, drift: 5, state: { ...IN }, fx: { air: 'cool', rooms: ['living'] } },
  kitchen: { t: [-3.6, 1.4, -4.2], az: 6, el: 7, r: 7.0, fov: 40, in: 1, sweep: 26, drift: 5, state: { ...IN }, fx: { air: 'cool', rooms: ['kitchen'] } },
  fridge: { t: [-4.7, 1.3, -6.7], az: 24, el: 11, r: 3.3, fov: 36, in: 1, sweep: 26, drift: 5, state: { ...IN, focus: .6, f1: .7 }, fx: { lamp: [-4.3, 1.7, -5.7] } },
  bedroom: { t: [3.2, 4.5, -4.2], az: 4, el: 7, r: 7.0, fov: 40, in: 1, sweep: 26, drift: 5, state: { ...IN }, fx: { air: 'cool', rooms: ['master'] } },
  bathroom: { t: [-.65, 4.4, -2.9], az: 5, el: 7, r: 5.2, fov: 40, in: 1, sweep: 20, drift: 4, state: { ...IN }, fx: { air: 'cool', rooms: ['bath'], exhaust: 1 } },
  basement: { t: [0, -1.4, -3.6], az: 6, el: 9, r: 10, fov: 36, in: 1, sweep: 26, drift: 6, state: { ...IN, bs: 1 }, fx: { air: 'cool', rooms: ['base'], ducts: .25 } },
  attic: { t: [0, 7.0, -3.4], az: 8, el: 7, r: 10, fov: 36, in: 1, sweep: 30, drift: 7, state: { ...IN, at: 1.5 }, fx: { air: 'cool', ducts: .6, fresh: 1 } },
};
/* Flights that follow the equipment: through the wall beside the refrigerant lines. */
export const LINKS = {
  'cooling>heating': [{ p: [8.3, .95, -1.55], t: [5.9, .4, -2.4] }, { p: [6.2, .1, -1.6], t: [4.0, -.9, -4.0] }],
};
/* Inside the ductwork: into the trunk above the furnace, up the riser, along the branch and out of a ceiling vent. */
export const RIDES = {
  'heating>living': { time: 8.5, path: [[3.3, -.62, -3.9], [2.7, -.42, -4.55], [1.6, -.42, -4.66], [1.08, -.42, -5.2], [1.05, -.36, -6.5], [1.05, .3, -7.03], [1.05, 1.6, -7.05], [1.05, 2.9, -7.05], [1.05, 3.18, -7.02], [1.05, 3.28, -6.85], [1.05, 3.29, -6.2], [1.05, 3.29, -4.4], [1.07, 3.29, -3.8], [1.25, 3.29, -3.61], [1.9, 3.29, -3.6], [2.9, 3.29, -3.6], [3.16, 3.22, -3.58], [3.2, 2.95, -3.4], [3.2, 2.3, -2.2]] },
};
/* Names that appear beside the equipment, and points you can pick on the house. d: label offset in pixels. */
export const TAGS = {
  cooling: [{ t: 'AIR CONDITIONING', p: [7.55, 1.3, -2.9], d: [-60, -130], main: 1 }, { t: 'Fan', p: [7.62, 1.28, -2.35], d: [120, -76] }, { t: 'Condenser Coil', p: [8.08, .72, -2.1], d: [96, 20] }, { t: 'Refrigerant Lines', p: [6.3, .42, -2.33], d: [-70, 74] }],
  heating: [{ t: 'HEATING SYSTEM', p: [3.0, -.95, -4.25], d: [-150, -70], main: 1 }, { t: 'Cooling Coil', p: [3.52, -1.0, -4.22], d: [110, -34] }, { t: 'Heat Exchanger', p: [3.5, -1.6, -4.3], d: [112, -4] }, { t: 'Burners', p: [3.06, -1.84, -4.2], d: [-150, 6] }, { t: 'Blower', p: [3.27, -2.27, -4.4], d: [150, 34] }],
  ducts: [{ t: 'AIR DUCT SYSTEM', p: [1.05, 4.7, -7.05], d: [-250, -190], main: 1 }],
  filter: [{ t: 'INDOOR AIR QUALITY', p: [.9, 1.38, -5.5], d: [-60, -110], main: 1 }, { t: 'Air Filter', p: [1.12, .62, -5.9], d: [-130, 60] }, { t: 'Return Vent', p: [1.3, 1.0, -5.95], d: [120, 30] }],
  thermostat: [{ t: 'SMART THERMOSTAT', p: [.8, 1.95, -4.35], d: [-90, -120], main: 1 }],
  ventilation: [{ t: 'VENTILATION', p: [4.5, 7.1, -2.0], d: [-120, -96], main: 1 }, { t: 'Fresh Air', p: [5.6, 7.0, -2.0], d: [30, -110] }, { t: 'Ceiling Vent', p: [3.2, 6.04, -3.3], d: [110, 64] }, { t: 'Exhaust', p: [.05, 7.2, -4.6], d: [-60, -70] }],
  install: [{ t: 'HVAC INSTALLATION', p: [3.3, -.9, -4.4], d: [-330, 120], main: 1 }],
  repair: [{ t: 'HVAC REPAIR', p: [7.55, 2.75, -2.5], d: [-150, -40], main: 1 }, { t: 'Fan Motor', p: [7.62, 2.2, -2.45], d: [130, -30] }, { t: 'Condenser Coil', p: [8.0, 1.2, -2.1], d: [120, 0] }, { t: 'Compressor', p: [7.7, .45, -2.55], d: [150, 50] }],
  maintenance: [{ t: 'MAINTENANCE', p: [3.2, -1.05, -4.25], d: [-190, -30], main: 1 }, { t: 'Air Filter', p: [2.93, -2.05, -3.9], d: [-120, 70] }, { t: 'Blower', p: [3.3, -2.27, -4.4], d: [150, 30] }],
  water: [{ t: 'WATER HEATERS', p: [4.9, -.98, -6.1], d: [-190, -60], main: 1 }],
  ...Object.fromEntries([['living', 'Living Room', [3.2, 3.05, -3.6]], ['kitchen', 'Kitchen', [-3.55, 3.05, -2.5]], ['bedroom', 'Bedroom', [3.2, 6.0, -3.3]], ['bathroom', 'Bathroom', [-.65, 6.0, -2.6]], ['basement', 'Basement', [-3.1, -.18, -3.5]], ['attic', 'Attic', [0, 6.8, -5.1]]].map(([k, t, p]) => [k, [{ t, p, d: [90, -26] }]])),
};
export const SPOTS = {
  exterior: [['cooling', [7.55, 1.4, -2.5]], ['ventilation', [5.9, 7.05, -2.0]]],
  home: [['cooling', [7.55, 1.4, -2.5]]],
  interior: [['cooling', [7.55, 1.4, -2.5]], ['heating', [3.3, -1.3, -4.3]], ['ducts', [1.05, 6.8, -5.1]], ['filter', [.9, 1.0, -5.55]], ['thermostat', [.8, 1.88, -4.35]], ['ventilation', [4.5, 6.9, -1.9]], ['water', [4.9, -1.6, -6.0]], ['living', [3.4, 1.1, -3.4]], ['kitchen', [-3.6, 1.2, -4.0]], ['bedroom', [3.4, 4.4, -4]], ['bathroom', [-.7, 4.4, -3]], ['basement', [-3.2, -1.6, -3.6]]],
};
/* The unattended tour: seconds to stay at each place. It loops until someone takes over. */
export const TOUR = [['home', 7], ['exterior', 8], ['cooling', 8.5], ['heating', 8], ['living', 5.5], ['ducts', 10], ['thermostat', 7], ['filter', 8], ['kitchen', 5], ['bedroom', 5], ['ventilation', 8.5], ['install', 10], ['interior', 7]];
