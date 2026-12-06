import { useEffect, useRef } from 'react';
import { getBotPositions } from '../../utils/botPresence';
import { buildGrid, halo, mixColor, parseColor, repel, springStep, waveOffset } from './dotPhysics';
import './DotField.css';

const SPACING = 22; // same pitch as the old CSS dot grid
const POINTER = { radius: 140, strength: 26 };
const BOT = { radius: 110, strength: 16 };
const HALO = 320; // dots are only visible inside this radius of the cursor
const BOT_HALO = 170;
const HEAT = 120; // dots inside this radius warm toward the accent
const WAVE = { speed: 0.9, width: 46, strength: 22, life: 1100 }; // speed in px/ms
const SPRING = { stiffness: 0.12, damping: 0.78 };
const HEAT_STEPS = 6;
const REST = 0.01;

/**
 * The hero's dot grid as a living field: dots shy away from the cursor (and
 * from the simulated cursors) and spring back with a little wobble; a click or
 * tap sends a shockwave through it. It sleeps whenever nothing is moving.
 */
const DotField = ({ hostRef }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    const styles = getComputedStyle(host);
    const cold = parseColor(styles.getPropertyValue('--grid-dot'));
    const hot = parseColor(styles.getPropertyValue('--signal'));
    const palette = Array.from(
      { length: HEAT_STEPS + 1 },
      (_, i) => `rgb(${mixColor(cold, hot, i / HEAT_STEPS).join(',')})`
    );

    let width = 0;
    let height = 0;
    let grid = { count: 0, rx: new Float32Array(), ry: new Float32Array() };
    let ox;
    let oy;
    let vx;
    let vy;
    let pointer = null;
    let haloCentre = null; // stays where the cursor left, like the old CSS mask
    let waves = [];
    let raf = null;
    let last = null;
    let visible = false;
    let dirty = true;

    const schedule = () => {
      if (raf === null && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      dirty = true;
      schedule();
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      grid = buildGrid(width, height, SPACING);
      ox = new Float32Array(grid.count);
      oy = new Float32Array(grid.count);
      vx = new Float32Array(grid.count);
      vy = new Float32Array(grid.count);
      if (!haloCentre) haloCentre = { x: width * 0.5, y: height * 0.4 };
      wake();
    };

    function frame(now) {
      raf = null;
      const dt = last === null ? 1 : Math.min(3, (now - last) / (1000 / 60));
      last = now;

      const hostRect = host.getBoundingClientRect();
      const bots = getBotPositions()
        .map((p) => ({ x: p.x - hostRect.left, y: p.y - hostRect.top }))
        .filter((p) => p.x > -BOT_HALO && p.x < width + BOT_HALO && p.y > -BOT_HALO && p.y < height + BOT_HALO);
      waves = waves.filter((w) => now - w.t < WAVE.life);

      if (!pointer && !bots.length && !waves.length && !dirty) {
        // Asleep. Keep an eye out only while bots are roaming the page.
        last = null;
        if (getBotPositions().length) schedule();
        return;
      }

      ctx.clearRect(0, 0, width, height);
      let moving = false;

      for (let i = 0; i < grid.count; i += 1) {
        const rx = grid.rx[i];
        const ry = grid.ry[i];
        let tx = 0;
        let ty = 0;

        if (pointer) {
          const dx = rx - pointer.x;
          const dy = ry - pointer.y;
          if (Math.abs(dx) < POINTER.radius && Math.abs(dy) < POINTER.radius) {
            const [a, b] = repel(dx, dy, POINTER.radius, POINTER.strength);
            tx += a;
            ty += b;
          }
        }
        for (const bot of bots) {
          const dx = rx - bot.x;
          const dy = ry - bot.y;
          if (Math.abs(dx) < BOT.radius && Math.abs(dy) < BOT.radius) {
            const [a, b] = repel(dx, dy, BOT.radius, BOT.strength);
            tx += a;
            ty += b;
          }
        }
        for (const wave of waves) {
          const [a, b] = waveOffset(rx - wave.x, ry - wave.y, now - wave.t, WAVE);
          tx += a;
          ty += b;
        }

        if (tx !== 0 || ty !== 0 || ox[i] !== 0 || oy[i] !== 0 || vx[i] !== 0 || vy[i] !== 0) {
          [ox[i], vx[i]] = springStep(ox[i], vx[i], tx, dt, SPRING.stiffness, SPRING.damping);
          [oy[i], vy[i]] = springStep(oy[i], vy[i], ty, dt, SPRING.stiffness, SPRING.damping);
          const settled =
            Math.abs(vx[i]) < REST && Math.abs(vy[i]) < REST &&
            Math.abs(tx - ox[i]) < REST && Math.abs(ty - oy[i]) < REST;
          if (settled) {
            ox[i] = tx;
            oy[i] = ty;
            vx[i] = 0;
            vy[i] = 0;
          } else {
            moving = true;
          }
        }

        const x = rx + ox[i];
        const y = ry + oy[i];
        let alpha = halo(Math.hypot(x - haloCentre.x, y - haloCentre.y), HALO);
        for (const bot of bots) {
          alpha = Math.max(alpha, halo(Math.hypot(x - bot.x, y - bot.y), BOT_HALO) * 0.85);
        }
        if (alpha < 0.03) continue;

        const heat = pointer ? halo(Math.hypot(x - pointer.x, y - pointer.y), HEAT) : 0;
        const size = 2 + heat * 1.6;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = palette[Math.round(heat * HEAT_STEPS)];
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }

      ctx.globalAlpha = 1;
      dirty = moving;
      schedule();
    }

    const toLocal = (event) => {
      const rect = host.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const onMove = (event) => {
      pointer = toLocal(event);
      haloCentre = pointer;
      wake();
    };
    const onLeave = () => {
      pointer = null;
      wake();
    };
    const onDown = (event) => {
      const point = toLocal(event);
      waves.push({ ...point, t: performance.now() });
      if (event.pointerType !== 'mouse') {
        pointer = point;
        haloCentre = point;
      }
      wake();
    };
    const onUp = (event) => {
      if (event.pointerType === 'mouse') return;
      pointer = null;
      wake();
    };
    const onVisibility = () => {
      last = null;
      wake();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = null;
      wake();
    });
    viewObserver.observe(host);

    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointerdown', onDown);
    host.addEventListener('pointerup', onUp);
    host.addEventListener('pointercancel', onUp);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointercancel', onUp);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [hostRef]);

  return <canvas ref={canvasRef} className="dot-field" aria-hidden="true" />;
};

export default DotField;
