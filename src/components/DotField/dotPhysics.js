/* Pure maths for the hero's dot field. Offsets are in CSS pixels; `dt` is in
   60fps frame units, like the rest of the site's animation loops. */

export const buildGrid = (width, height, spacing) => {
  const cols = Math.ceil(width / spacing);
  const rows = Math.ceil(height / spacing);
  const count = cols * rows;
  const rx = new Float32Array(count);
  const ry = new Float32Array(count);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const i = r * cols + c;
      rx[i] = spacing / 2 + c * spacing;
      ry[i] = spacing / 2 + r * spacing;
    }
  }
  return { count, rx, ry };
};

/** Displacement for a dot sitting at (dx, dy) from a repelling source. */
export const repel = (dx, dy, radius, strength) => {
  const d = Math.hypot(dx, dy);
  if (d === 0 || d >= radius) return [0, 0];
  const f = (1 - d / radius) ** 2 * strength;
  return [(dx / d) * f, (dy / d) * f];
};

/** Displacement from an expanding shockwave ring `age` ms after it started. */
export const waveOffset = (dx, dy, age, { speed, width, strength, life }) => {
  const d = Math.hypot(dx, dy);
  if (d === 0 || age >= life) return [0, 0];
  const band = 1 - Math.abs(d - age * speed) / width;
  if (band <= 0) return [0, 0];
  const amp = strength * band * (1 - age / life);
  return [(dx / d) * amp, (dy / d) * amp];
};

/** One damped-spring step toward `target`. Returns [position, velocity]. */
export const springStep = (pos, vel, target, dt, stiffness, damping) => {
  const v = (vel + (target - pos) * stiffness * dt) * damping ** dt;
  return [pos + v * dt, v];
};

/** Smooth 1 → 0 falloff from the centre to `radius`. */
export const halo = (d, radius) => {
  const t = Math.min(1, Math.max(0, 1 - d / radius));
  return t * t * (3 - 2 * t);
};

export const parseColor = (value) => {
  const m = /^#([0-9a-f]{6})$/i.exec(String(value).trim());
  if (!m) return [128, 128, 128];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const mixColor = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
