import { useRef } from 'react';
import useScramble from '../../hooks/useScramble';
import { LABEL_GLYPHS } from '../../utils/scramble';
import './SectionLabel.css';

/**
 * The numbered section eyebrow ("01 / SKILLS"). On first scroll-in the text
 * decodes from noise into its final characters. It is also a node of the
 * scroll pipeline, which marks it `data-lit` once the line reaches it.
 */
const SectionLabel = ({ text, tone = 'signal' }) => {
  const ref = useRef(null);
  useScramble(ref, text, { glyphs: LABEL_GLYPHS });

  return (
    <div ref={ref} className={`section-label section-label-${tone}`} data-pipeline-node="">
      {text}
    </div>
  );
};

export default SectionLabel;
