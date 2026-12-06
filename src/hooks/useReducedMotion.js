import useMediaQuery from './useMediaQuery';

/**
 * Tracks the user's reduced-motion preference. Like the CSS side, the site
 * accommodates it case by case instead of freezing everything (Windows turns
 * it on whenever "Efeitos de animação" is off): reveals rise without sliding,
 * the marquee slows down, and the simulated cursors start hidden behind a
 * "mostrar" button. Everything else plays normally.
 */
const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');

export default useReducedMotion;
