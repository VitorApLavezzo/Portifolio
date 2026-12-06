import { useEffect, useState } from 'react';

/** Live boolean for a CSS media query. */
const useMediaQuery = (query) => {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches
  );

  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);

  return matches;
};

// Desktop with a real mouse: where the cursors and the skills physics make sense.
export const FINE_POINTER_DESKTOP = '(pointer: fine) and (min-width: 900px)';

export default useMediaQuery;
