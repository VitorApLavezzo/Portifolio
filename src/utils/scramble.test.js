import { describe, expect, it } from 'vitest';
import { scrambleText } from './scramble';

const first = () => 0;

describe('scrambleText', () => {
  it('replaces every visible character with a glyph at progress 0', () => {
    expect(scrambleText('AB C', 0, 'xy', first)).toBe('xx x');
  });

  it('returns the text untouched once progress reaches 1', () => {
    expect(scrambleText('Sistemas construídos', 1, 'xy', first)).toBe('Sistemas construídos');
    expect(scrambleText('Stack', 1.4, 'xy', first)).toBe('Stack');
  });

  it('reveals characters left to right in proportion to progress', () => {
    expect(scrambleText('ABCD', 0.5, '#', first)).toBe('AB##');
    expect(scrambleText('ABCD', 0.75, '#', first)).toBe('ABC#');
  });

  it('keeps whitespace and line breaks so the layout does not reflow', () => {
    expect(scrambleText('a b\nc', 0, '#', first)).toBe('# #\n#');
  });

  it('picks glyphs using the random source', () => {
    expect(scrambleText('AAA', 0, 'xyz', () => 0.99)).toBe('zzz');
  });
});
