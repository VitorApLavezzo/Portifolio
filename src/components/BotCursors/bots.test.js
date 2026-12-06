import { describe, expect, it } from 'vitest';
import { BOTS, COMMENTS, commentFor, startsHidden } from './bots';

describe('startsHidden', () => {
  it('shows the bots by default', () => {
    expect(startsHidden(null, false)).toBe(false);
  });

  it('starts hidden for visitors who asked the OS for less motion', () => {
    expect(startsHidden(null, true)).toBe(true);
  });

  it('honours an explicit "mostrar" even with reduced motion', () => {
    expect(startsHidden('0', true)).toBe(false);
  });

  it('honours an explicit "ocultar" either way', () => {
    expect(startsHidden('1', false)).toBe(true);
    expect(startsHidden('1', true)).toBe(true);
  });
});

describe('bots', () => {
  it('defines four personas with distinct names and colour tokens', () => {
    expect(BOTS).toHaveLength(4);
    expect(new Set(BOTS.map((b) => b.name)).size).toBe(4);
    expect(new Set(BOTS.map((b) => b.color)).size).toBe(4);
  });
});

describe('commentFor', () => {
  const first = () => 0;

  it('prefers lines written for the exact target', () => {
    expect(commentFor('project:Hub3D', first)).toBe(COMMENTS['project:Hub3D'][0]);
  });

  it('falls back to the target family before the prefix', () => {
    expect(commentFor('project:Unknown', first)).toBe(COMMENTS.project[0]);
  });

  it('falls back to generic lines for unknown targets', () => {
    expect(commentFor('nothing-here', first)).toBe(COMMENTS.default[0]);
  });
});
