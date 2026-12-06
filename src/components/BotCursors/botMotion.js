/* Pure motion helpers for the simulated cursors. No DOM, no timers. */

const clamp01 = (t) => Math.min(1, Math.max(0, t));

export const easeInOutCubic = (raw) => {
  const t = clamp01(raw);
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
};

/**
 * A curve is stored relative to its segment: `a` is how far along the line a
 * control point sits, `b` how far it is pushed sideways (as a fraction of the
 * segment length). That way the same curve still lands on a target that moved
 * while the bot was travelling, e.g. because the visitor scrolled.
 */
export const makeCurve = (random = Math.random) => ({
  a1: 0.15 + random() * 0.2,
  b1: (random() * 2 - 1) * 0.35,
  a2: 0.65 + random() * 0.2,
  b2: (random() * 2 - 1) * 0.35,
});

export const curvePoint = (from, to, curve, t) => {
  if (t <= 0) return { x: from.x, y: from.y };
  if (t >= 1) return { x: to.x, y: to.y };

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const p1x = from.x + dx * curve.a1 - dy * curve.b1;
  const p1y = from.y + dy * curve.a1 + dx * curve.b1;
  const p2x = from.x + dx * curve.a2 - dy * curve.b2;
  const p2y = from.y + dy * curve.a2 + dx * curve.b2;

  const u = 1 - t;
  const w0 = u * u * u;
  const w1 = 3 * u * u * t;
  const w2 = 3 * u * t * t;
  const w3 = t * t * t;
  return {
    x: w0 * from.x + w1 * p1x + w2 * p2x + w3 * to.x,
    y: w0 * from.y + w1 * p1y + w2 * p2y + w3 * to.y,
  };
};

// Longer trips take longer, but never so long that a bot looks stuck.
export const travelDuration = (distance) => Math.min(1600, Math.max(600, 600 + distance * 0.9));

export const pickTarget = (candidates, taken, random = Math.random) => {
  const free = candidates.filter((c) => !taken.has(c));
  if (free.length === 0) return null;
  return free[Math.floor(random() * free.length)];
};

// `top` is the height covered by the sticky navbar.
export const pointInView = (point, view) =>
  point.x >= 0 && point.x <= view.width && point.y >= view.top && point.y <= view.height;
