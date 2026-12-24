/* Drag to turn, with inertia. Vertical swipes still scroll the page. */
export function grab(canvas) {
  const s = { yaw: 0, v: 0, down: false, hover: 0, zoom: 0 }; let x = 0;
  canvas.addEventListener('pointerdown', (e) => { s.down = true; x = e.clientX; s.v = 0; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!s.down) return; const d = (e.clientX - x) * .0075; x = e.clientX; s.yaw += d; s.v = d; });
  const up = () => { s.down = false; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('lostpointercapture', up);
  canvas.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') s.hover = 1; }); canvas.addEventListener('pointerleave', () => { s.hover = 0; });
  s.tick = (dt) => { if (!s.down) { s.yaw += s.v; s.v *= Math.pow(.02, dt); } s.zoom += ((s.down ? 1.6 : s.hover) - s.zoom) * (1 - Math.pow(.02, dt)); };
  return s;
}
