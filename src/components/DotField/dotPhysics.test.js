import { describe, expect, it } from 'vitest';
import { buildGrid, halo, mixColor, parseColor, repel, springStep, waveOffset } from './dotPhysics';

describe('buildGrid', () => {
  it('centres a dot in every spacing x spacing tile, like the old CSS grid', () => {
    const g = buildGrid(44, 22, 22);
    expect(g.count).toBe(2);
    expect([...g.rx]).toEqual([11, 33]);
    expect([...g.ry]).toEqual([11, 11]);
  });

  it('covers partially visible tiles at the edges', () => {
    expect(buildGrid(50, 30, 22).count).toBe(3 * 2);
  });
});

describe('repel', () => {
  it('pushes a dot directly away from the source', () => {
    const [x, y] = repel(10, 0, 100, 30);
    expect(x).toBeGreaterThan(0);
    expect(y).toBe(0);
  });

  it('is stronger close to the source and zero at or beyond the radius', () => {
    expect(repel(10, 0, 100, 30)[0]).toBeGreaterThan(repel(60, 0, 100, 30)[0]);
    expect(repel(100, 0, 100, 30)).toEqual([0, 0]);
    expect(repel(150, 0, 100, 30)).toEqual([0, 0]);
  });

  it('does nothing for a dot exactly under the source', () => {
    expect(repel(0, 0, 100, 30)).toEqual([0, 0]);
  });
});

describe('waveOffset', () => {
  const wave = { speed: 1, width: 20, strength: 10, life: 1000 };

  it('pushes dots that sit on the expanding ring', () => {
    const [x] = waveOffset(200, 0, 200, wave);
    expect(x).toBeGreaterThan(0);
  });

  it('leaves dots away from the ring alone', () => {
    expect(waveOffset(50, 0, 200, wave)).toEqual([0, 0]);
  });

  it('fades out over its life', () => {
    expect(waveOffset(100, 0, 100, wave)[0]).toBeGreaterThan(waveOffset(900, 0, 900, wave)[0]);
    expect(waveOffset(1000, 0, 1000, wave)).toEqual([0, 0]);
  });
});

describe('springStep', () => {
  it('moves toward the target and eventually settles there', () => {
    let pos = 0;
    let vel = 0;
    for (let i = 0; i < 600; i += 1) {
      [pos, vel] = springStep(pos, vel, 10, 1, 0.12, 0.78);
    }
    expect(pos).toBeCloseTo(10, 2);
    expect(Math.abs(vel)).toBeLessThan(0.01);
  });

  it('overshoots a little, which is what makes it wobble', () => {
    let pos = 0;
    let vel = 0;
    let max = 0;
    for (let i = 0; i < 120; i += 1) {
      [pos, vel] = springStep(pos, vel, 10, 1, 0.12, 0.78);
      max = Math.max(max, pos);
    }
    expect(max).toBeGreaterThan(10);
  });
});

describe('halo', () => {
  it('is fully lit at the centre, dark at the radius and smooth in between', () => {
    expect(halo(0, 300)).toBe(1);
    expect(halo(300, 300)).toBe(0);
    expect(halo(400, 300)).toBe(0);
    expect(halo(150, 300)).toBeCloseTo(0.5);
  });
});

describe('colours', () => {
  it('parses hex tokens and mixes them', () => {
    expect(parseColor('#ff8a3d')).toEqual([255, 138, 61]);
    expect(parseColor(' #000000 ')).toEqual([0, 0, 0]);
    expect(mixColor([0, 0, 0], [255, 100, 50], 0.5)).toEqual([128, 50, 25]);
  });

  it('falls back to grey for values it cannot read', () => {
    expect(parseColor('rgb(1,2,3)')).toEqual([128, 128, 128]);
  });
});
