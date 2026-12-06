import { useRef } from 'react';
import Reveal from '../Reveal/Reveal';
import useScramble from '../../hooks/useScramble';
import { TITLE_GLYPHS } from '../../utils/scramble';
import './DecodeTitle.css';

/**
 * A section title that rises in like every other <Reveal> and decodes from
 * noise as it does. `text` may contain "\n" for a forced line break.
 *
 * The real words stay in the DOM the whole time (only made transparent while
 * the noise plays over them), so the heading never changes size and screen
 * readers always get the actual title.
 */
const DecodeTitle = ({ text, className, as = 'h2' }) => {
  const hostRef = useRef(null);
  const liveRef = useRef(null);
  useScramble(hostRef, text, { glyphs: TITLE_GLYPHS, frames: 16, frameMs: 40, liveRef });

  return (
    <Reveal as={as} className={className}>
      <span ref={hostRef} className="decode">
        <span className="decode-text">{text}</span>
        <span ref={liveRef} className="decode-live" aria-hidden="true" />
      </span>
    </Reveal>
  );
};

export default DecodeTitle;
