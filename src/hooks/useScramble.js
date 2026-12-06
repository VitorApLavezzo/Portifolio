import { useEffect } from 'react';
import { scrambleText } from '../utils/scramble';

const VIEW_MARGIN = '0px 0px -8% 0px'; // same trigger line as <Reveal>

/**
 * Decodes `text` from noise the first time `hostRef` scrolls into view.
 *
 * Without `liveRef` the noise is written straight into the host (the small
 * labels). With `liveRef` it is written into an overlay while the host carries
 * `is-scrambling`, so the real text keeps its layout and stays readable by
 * assistive tech (the big titles).
 */
const useScramble = (hostRef, text, { glyphs, frames = 18, frameMs = 35, liveRef } = {}) => {
  useEffect(() => {
    const host = hostRef.current;
    const live = liveRef ? liveRef.current : host;
    if (!host || !live) return undefined;

    const finalText = liveRef ? '' : text;
    let intervalId;

    const finish = () => {
      window.clearInterval(intervalId);
      live.textContent = finalText;
      host.classList.remove('is-scrambling');
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();

        let frame = 0;
        host.classList.add('is-scrambling');
        intervalId = window.setInterval(() => {
          frame += 1;
          live.textContent = scrambleText(text, frame / frames, glyphs);
          if (frame >= frames) finish();
        }, frameMs);
      },
      { rootMargin: VIEW_MARGIN }
    );

    observer.observe(host);
    return () => {
      observer.disconnect();
      finish();
    };
  }, [hostRef, liveRef, text, glyphs, frames, frameMs]);
};

export default useScramble;
