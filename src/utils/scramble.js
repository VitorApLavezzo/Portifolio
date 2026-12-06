/* Shared "decode from noise" step, used by the section labels and the big
   section titles. Pure so it can be tested without timers or the DOM. */

// Block glyphs for the small mono labels ("01 / SKILLS").
export const LABEL_GLYPHS = '▚▞█▓▒░/<>_#01';

// Lower-case-width glyphs for the large proportional titles, so the noise
// takes roughly the same room as the words it turns into.
export const TITLE_GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789#/<>_';

/**
 * Returns `text` with its first `progress * length` characters revealed and
 * the rest replaced by random glyphs. Whitespace and line breaks are kept so
 * the line structure never changes mid-animation.
 */
export const scrambleText = (text, progress, glyphs, random = Math.random) => {
  if (progress >= 1) return text;
  const chars = [...text];
  const revealed = progress * chars.length;
  return chars
    .map((char, i) =>
      i < revealed || /\s/.test(char) ? char : glyphs[Math.floor(random() * glyphs.length)]
    )
    .join('');
};
