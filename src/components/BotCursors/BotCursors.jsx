import { useEffect, useRef, useState } from 'react';
import useMediaQuery, { FINE_POINTER_DESKTOP } from '../../hooks/useMediaQuery';
import useReducedMotion from '../../hooks/useReducedMotion';
import { setBotPositions } from '../../utils/botPresence';
import { BOTS, commentFor, startsHidden } from './bots';
import {
  curvePoint,
  easeInOutCubic,
  makeCurve,
  pickTarget,
  travelDuration,
} from './botMotion';
import './BotCursors.css';

const HIDDEN_KEY = 'vl-portfolio-bots-hidden';
const START_DELAYS = [500, 1700, 2900, 4300];
const NAV_HEIGHT = 64; // sticky navbar; bots never park under it
const EDGE = 12;
const BALLOON_MS = 2600;
const BALLOON_COOLDOWN = 1800; // keeps the room from getting too chatty
const FLIP_AT = 250; // px from the right edge where labels flip to the left

const readChoice = () => {
  try {
    return localStorage.getItem(HIDDEN_KEY);
  } catch {
    return null;
  }
};

const viewport = () => ({ width: window.innerWidth, height: window.innerHeight, top: NAV_HEIGHT });

/**
 * Where a bot rests on its target: a fixed fraction of the part of the element
 * that is on screen right now, so it follows the element while the visitor
 * scrolls. Null once the element has left the screen.
 */
const targetPoint = (target, view) => {
  if (!target.el) return target.point;
  const r = target.el.getBoundingClientRect();
  const left = Math.max(r.left, EDGE);
  const right = Math.min(r.right, view.width - EDGE);
  const top = Math.max(r.top, view.top + EDGE);
  const bottom = Math.min(r.bottom, view.height - EDGE);
  if (right - left < 8 || bottom - top < 8) return null;
  return { x: left + (right - left) * target.fx, y: top + (bottom - top) * target.fy };
};

/** Runs the four simulated visitors. Everything per-frame goes straight to the DOM. */
const runBots = (container) => {
  const random = Math.random;
  const nodes = [...container.querySelectorAll('.bot')].map((root) => ({
    root,
    arrow: root.querySelector('.bot-arrow'),
    balloon: root.querySelector('.bot-balloon'),
    ripple: root.querySelector('.bot-ripple'),
  }));

  const start = viewport();
  const bots = BOTS.map((bot, i) => ({
    ...bot,
    dom: nodes[i],
    // Enter from alternating sides of the screen.
    pos: { x: i % 2 ? start.width + 40 : -40, y: 180 + random() * Math.max(100, start.height - 300) },
    phase: 'wait',
    until: START_DELAYS[i],
    target: null,
    prevEl: null,
    from: null,
    curve: null,
    startedAt: 0,
    duration: 0,
    clickAt: null,
    balloonUntil: 0,
    seed: random() * 1000,
  }));

  let clock = 0; // own clock, so pausing the tab never makes bots jump
  let last = null;
  let raf = null;
  let lastBalloonAt = -Infinity;

  const select = (bot, on) => {
    const el = bot.target?.el;
    if (!el) return;
    if (on) {
      el.style.setProperty('--bot-color', bot.color);
      el.setAttribute('data-bot-selected', '');
    } else {
      el.removeAttribute('data-bot-selected');
      el.style.removeProperty('--bot-color');
    }
  };

  const hideBalloon = (bot) => {
    bot.balloonUntil = 0;
    bot.dom.balloon.classList.remove('is-visible');
  };

  const chooseTarget = (bot, view) => {
    const taken = new Set(bots.map((b) => b.target?.el).filter(Boolean));
    if (bot.prevEl) taken.add(bot.prevEl);
    const visible = [...document.querySelectorAll('[data-bot]')].filter(
      (el) => targetPoint({ el, fx: 0.5, fy: 0.5 }, view) !== null
    );
    const el = pickTarget(visible, taken, random);
    if (el) return { el, key: el.dataset.bot, fx: 0.25 + random() * 0.5, fy: 0.3 + random() * 0.45 };
    // Nothing free on screen: drift somewhere and look around.
    return {
      el: null,
      key: null,
      point: {
        x: view.width * (0.15 + random() * 0.7),
        y: view.top + (view.height - view.top) * (0.15 + random() * 0.7),
      },
    };
  };

  const startTravel = (bot, view) => {
    select(bot, false);
    hideBalloon(bot);
    bot.clickAt = null;
    bot.prevEl = bot.target?.el ?? bot.prevEl;
    bot.target = chooseTarget(bot, view);
    const to = targetPoint(bot.target, view) ?? bot.pos;
    bot.from = { ...bot.pos };
    bot.curve = makeCurve(random);
    bot.startedAt = clock;
    bot.duration = travelDuration(Math.hypot(to.x - bot.pos.x, to.y - bot.pos.y));
    bot.phase = 'travel';
  };

  const arrive = (bot) => {
    bot.phase = 'dwell';
    bot.until = clock + (bot.target.el ? 1500 + random() * 2500 : 900);
    if (!bot.target.el) return;

    select(bot, true);
    if (random() < 0.35) bot.clickAt = clock + 350 + random() * 400;
    if (random() < 0.55 && clock - lastBalloonAt > BALLOON_COOLDOWN) {
      lastBalloonAt = clock;
      bot.dom.balloon.textContent = commentFor(bot.target.key, random);
      bot.dom.balloon.classList.add('is-visible');
      bot.balloonUntil = clock + Math.min(BALLOON_MS, bot.until - clock);
    }
  };

  const click = (bot) => {
    bot.dom.ripple.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 0.8 },
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 },
      ],
      { duration: 560, easing: 'cubic-bezier(0.19, 1, 0.22, 1)' }
    );
    bot.dom.arrow.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(0.82)' }, { transform: 'scale(1)' }],
      { duration: 220 }
    );
  };

  const step = (bot, view) => {
    if (bot.phase === 'wait') {
      if (clock >= bot.until) startTravel(bot, view);
      return;
    }

    const to = targetPoint(bot.target, view);
    if (!to) {
      startTravel(bot, view); // target scrolled away
      return;
    }

    if (bot.phase === 'travel') {
      const t = (clock - bot.startedAt) / bot.duration;
      bot.pos = curvePoint(bot.from, to, bot.curve, easeInOutCubic(t));
      if (t >= 1) arrive(bot);
      return;
    }

    // Dwelling: a resting hand is never perfectly still.
    const s = clock / 1000 + bot.seed;
    bot.pos = {
      x: to.x + Math.sin(s * 2.1) * 1.6 + Math.sin(s * 5.3) * 0.6,
      y: to.y + Math.cos(s * 1.7) * 1.4,
    };
    if (bot.clickAt !== null && clock >= bot.clickAt) {
      bot.clickAt = null;
      click(bot);
    }
    if (clock >= bot.until) startTravel(bot, view);
  };

  const frame = (now) => {
    clock += last === null ? 16 : Math.min(50, now - last);
    last = now;
    const view = viewport();

    bots.forEach((bot) => {
      step(bot, view);
      if (bot.balloonUntil && clock >= bot.balloonUntil) hideBalloon(bot);
      bot.dom.root.style.transform = `translate3d(${bot.pos.x}px, ${bot.pos.y}px, 0)`;
      bot.dom.root.classList.toggle('is-flipped', bot.pos.x > view.width - FLIP_AT);
    });

    setBotPositions(bots.filter((b) => b.phase !== 'wait').map((b) => b.pos));
    raf = requestAnimationFrame(frame);
  };

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = null;
    } else if (raf === null) {
      last = null;
      raf = requestAnimationFrame(frame);
    }
  };

  document.addEventListener('visibilitychange', onVisibility);
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', onVisibility);
    bots.forEach((bot) => select(bot, false));
    setBotPositions([]);
  };
};

const BotCursors = () => {
  const desktop = useMediaQuery(FINE_POINTER_DESKTOP);
  const reduced = useReducedMotion();
  const [choice, setChoice] = useState(readChoice);
  const [lifted, setLifted] = useState(false);
  const containerRef = useRef(null);

  // Reduced motion only changes the default: the pill still offers "mostrar".
  const hidden = startsHidden(choice, reduced);
  const available = desktop;
  const active = available && !hidden;

  useEffect(() => {
    if (!active || !containerRef.current) return undefined;
    return runBots(containerRef.current);
  }, [active]);

  // Lift the presence pill off the footer's status line when it scrolls in.
  useEffect(() => {
    const footer = document.querySelector('.footer');
    if (!available || !footer) return undefined;
    const observer = new IntersectionObserver(([entry]) => setLifted(entry.isIntersecting));
    observer.observe(footer);
    return () => observer.disconnect();
  }, [available]);

  const toggle = () => {
    const next = hidden ? '0' : '1';
    try {
      localStorage.setItem(HIDDEN_KEY, next);
    } catch {
      /* private mode: the choice just won't persist */
    }
    setChoice(next);
  };

  if (!available) return null;

  return (
    <>
      {active && (
        <div ref={containerRef} className="bots" aria-hidden="true">
          {BOTS.map((bot) => (
            <div key={bot.id} className="bot" style={{ '--bot-color': bot.color }}>
              <span className="bot-ripple" />
              <svg className="bot-arrow" viewBox="0 0 20 20" width="20" height="20">
                <path d="M3 2 L3 16.5 L7 12.8 L9.6 18.4 L12 17.3 L9.5 11.8 L15 11.8 Z" />
              </svg>
              <span className="bot-name">{bot.name}</span>
              <span className="bot-balloon" />
            </div>
          ))}
        </div>
      )}

      <div
        className={`bots-presence${hidden ? ' is-off' : ''}${lifted ? ' is-lifted' : ''}`}
        title="Visitantes simulados: não são pessoas reais"
      >
        <span className="bots-presence-dots" aria-hidden="true">
          {BOTS.map((bot) => (
            <span key={bot.id} style={{ background: bot.color }} />
          ))}
        </span>
        <span>{hidden ? 'bots ocultos' : `${BOTS.length} bots online`}</span>
        <button type="button" onClick={toggle} aria-pressed={hidden}>
          {hidden ? 'mostrar' : 'ocultar'}
        </button>
      </div>
    </>
  );
};

export default BotCursors;
