import { describe, expect, it } from 'vitest';
import {
  curvePoint,
  easeInOutCubic,
  makeCurve,
  pickTarget,
  pointInView,
  travelDuration,
} from './botMotion';

describe('easeInOutCubic', () => {
  it('starts at 0, ends at 1 and is symmetric around the midpoint', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5);
    expect(easeInOutCubic(0.25) + easeInOutCubic(0.75)).toBeCloseTo(1);
  });

  it('clamps out-of-range input', () => {
    expect(easeInOutCubic(-1)).toBe(0);
    expect(easeInOutCubic(2)).toBe(1);
  });
});

describe('curvePoint', () => {
  const from = { x: 0, y: 0 };
  const to = { x: 100, y: 0 };
  const curve = { a1: 0.3, b1: 0.2, a2: 0.7, b2: -0.2 };

  it('starts exactly at the origin and lands exactly on the target', () => {
    expect(curvePoint(from, to, curve, 0)).toEqual({ x: 0, y: 0 });
    const end = curvePoint(from, to, curve, 1);
    expect(end.x).toBeCloseTo(100);
    expect(end.y).toBeCloseTo(0);
  });

  it('bends away from the straight line in between', () => {
    const mid = curvePoint(from, to, { a1: 0.3, b1: 0.3, a2: 0.7, b2: 0.3 }, 0.5);
    expect(Math.abs(mid.y)).toBeGreaterThan(5);
  });

  it('follows a target that moved (e.g. after the page scrolled)', () => {
    const end = curvePoint(from, { x: 100, y: -300 }, curve, 1);
    expect(end.x).toBeCloseTo(100);
    expect(end.y).toBeCloseTo(-300);
  });
});

describe('makeCurve', () => {
  it('keeps control points inside the segment and the bend bounded', () => {
    for (const r of [0, 0.5, 0.999]) {
      const c = makeCurve(() => r);
      expect(c.a1).toBeGreaterThanOrEqual(0.15);
      expect(c.a1).toBeLessThan(c.a2);
      expect(c.a2).toBeLessThanOrEqual(0.85);
      expect(Math.abs(c.b1)).toBeLessThanOrEqual(0.35);
      expect(Math.abs(c.b2)).toBeLessThanOrEqual(0.35);
    }
  });
});

describe('travelDuration', () => {
  it('grows with distance but stays within 600-1600ms', () => {
    expect(travelDuration(0)).toBe(600);
    expect(travelDuration(400)).toBeGreaterThan(travelDuration(100));
    expect(travelDuration(5000)).toBe(1600);
  });
});

describe('pickTarget', () => {
  it('never returns a target another bot is already visiting', () => {
    const picked = pickTarget(['cv', 'hero', 'project'], new Set(['cv', 'hero']), () => 0);
    expect(picked).toBe('project');
  });

  it('returns null when every candidate is taken', () => {
    expect(pickTarget(['cv'], new Set(['cv']), () => 0)).toBeNull();
    expect(pickTarget([], new Set(), () => 0)).toBeNull();
  });

  it('uses the random source to choose among the free ones', () => {
    expect(pickTarget(['a', 'b', 'c'], new Set(), () => 0.99)).toBe('c');
  });
});

describe('pointInView', () => {
  const view = { width: 1000, height: 800, top: 60 };

  it('accepts points inside the viewport below the navbar', () => {
    expect(pointInView({ x: 500, y: 400 }, view)).toBe(true);
  });

  it('rejects points under the navbar or off screen', () => {
    expect(pointInView({ x: 500, y: 30 }, view)).toBe(false);
    expect(pointInView({ x: 500, y: 900 }, view)).toBe(false);
    expect(pointInView({ x: -10, y: 400 }, view)).toBe(false);
  });
});
