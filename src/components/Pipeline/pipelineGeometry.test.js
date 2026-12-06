import { describe, expect, it } from 'vitest';
import { CHAMFER, computePipeline, fillProgress, wrap } from './pipelineGeometry';

const nodes = [
  { x: 64, y: 200 },
  { x: 64, y: 900 },
  { x: 80, y: 1600 },
];

describe('computePipeline', () => {
  it('returns null when there is nothing to connect', () => {
    expect(computePipeline([])).toBeNull();
  });

  it('runs the trunk in the gutter, just left of the left-most label', () => {
    const p = computePipeline(nodes);
    expect(p.trunkX).toBe(64 - 22);
  });

  it('never pushes the trunk off the left edge', () => {
    const p = computePipeline([{ x: 10, y: 100 }]);
    expect(p.trunkX).toBe(6);
  });

  it('starts above the first node and ends where the last branch leaves', () => {
    const p = computePipeline(nodes);
    expect(p.top).toBe(200 - 48);
    expect(p.bottom).toBe(1600 - CHAMFER);
  });

  it('gives each node a chamfered branch that stops short of the label', () => {
    const p = computePipeline(nodes);
    expect(p.branches).toHaveLength(3);
    const b = p.branches[2];
    expect(b.at).toBe(1600 - CHAMFER);
    expect(b.d).toBe(`M ${p.trunkX} ${1600 - CHAMFER} L ${p.trunkX + CHAMFER} 1600 L ${80 - 6} 1600`);
    expect(b.end).toEqual({ x: 80 - 6, y: 1600 });
  });

  it('keeps short branches from folding back past the chamfer', () => {
    const p = computePipeline([{ x: 30, y: 100 }]);
    expect(p.branches[0].end.x).toBeGreaterThanOrEqual(p.trunkX + CHAMFER);
  });
});

describe('fillProgress', () => {
  it('maps the fill line onto 0..1 along the trunk', () => {
    expect(fillProgress(100, 100, 300)).toBe(0);
    expect(fillProgress(200, 100, 300)).toBe(0.5);
    expect(fillProgress(50, 100, 300)).toBe(0);
    expect(fillProgress(999, 100, 300)).toBe(1);
  });

  it('handles a zero-length trunk', () => {
    expect(fillProgress(100, 100, 100)).toBe(1);
  });
});

describe('wrap', () => {
  it('wraps offsets into [0, span)', () => {
    expect(wrap(5, 10)).toBe(5);
    expect(wrap(12, 10)).toBe(2);
    expect(wrap(-3, 10)).toBe(7);
    expect(wrap(4, 0)).toBe(0);
  });
});
