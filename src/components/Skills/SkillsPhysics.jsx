import { useEffect, useRef } from 'react';
import Matter from 'matter-js';

const STEP = 1000 / 60;
const WALL = 200; // thick walls so a hard throw can't tunnel through
const CEILING = 900; // tags spawn above the box; the ceiling sits well above them
const MAX_SPEED = 38;

/**
 * Runs the physics for the tags already rendered inside `box`. The DOM stays
 * the renderer (crisp text, CSS styling); matter-js only moves it.
 */
const runPhysics = (box) => {
  const { Engine, Bodies, Body, Composite, Mouse, MouseConstraint, Events } = Matter;
  const els = [...box.querySelectorAll('.skill-tag')];
  const engine = Engine.create({ enableSleeping: true });

  let width = box.clientWidth;
  const height = box.clientHeight;
  const wallHeight = height + CEILING + WALL * 2;
  const wallY = (height - CEILING) / 2;

  const floor = Bodies.rectangle(width / 2, height + WALL / 2, width + WALL * 2, WALL, { isStatic: true });
  const ceiling = Bodies.rectangle(width / 2, -CEILING - WALL / 2, width + WALL * 2, WALL, { isStatic: true });
  const left = Bodies.rectangle(-WALL / 2, wallY, WALL, wallHeight, { isStatic: true });
  const right = Bodies.rectangle(width + WALL / 2, wallY, WALL, wallHeight, { isStatic: true });
  Composite.add(engine.world, [floor, ceiling, left, right]);

  const tags = els.map((el, i) => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const x = w / 2 + 8 + Math.random() * Math.max(1, width - w - 16);
    // A staggered column above the box, so they pour in one after another.
    const y = -60 - i * 18;
    const body = Bodies.rectangle(x, y, w, h, {
      chamfer: { radius: h / 2 },
      restitution: 0.3,
      friction: 0.25,
      frictionAir: 0.012,
      angle: (Math.random() - 0.5) * 0.6,
    });
    return { el, w, h, body };
  });

  const mouse = Mouse.create(box);
  // matter-js grabs the wheel and touch gestures; give them back to the page.
  box.removeEventListener('wheel', mouse.mousewheel);
  box.removeEventListener('touchmove', mouse.mousemove);
  box.removeEventListener('touchstart', mouse.mousedown);
  box.removeEventListener('touchend', mouse.mouseup);

  const grab = MouseConstraint.create(engine, {
    mouse,
    constraint: { stiffness: 0.18, damping: 0.1, render: { visible: false } },
  });
  Composite.add(engine.world, grab);
  Events.on(grab, 'startdrag', () => box.classList.add('is-dragging'));
  Events.on(grab, 'enddrag', () => box.classList.remove('is-dragging'));

  // Keep tracking a drag that leaves the box, and always let go on release.
  const onWindowMove = (event) => {
    if (grab.body) mouse.mousemove(event);
  };
  const onWindowUp = (event) => {
    if (grab.body || mouse.button !== -1) mouse.mouseup(event);
  };
  window.addEventListener('mousemove', onWindowMove);
  window.addEventListener('mouseup', onWindowUp);

  const paint = () => {
    tags.forEach(({ el, w, h, body }) => {
      el.style.transform = `translate(${body.position.x - w / 2}px, ${body.position.y - h / 2}px) rotate(${body.angle}rad)`;
    });
  };

  // Anything flung out of the box drops back in from the top.
  const recover = () => {
    tags.forEach(({ w, body }) => {
      const { x, y } = body.position;
      if (y > height + 100 || x < -100 || x > width + 100) {
        Body.setPosition(body, { x: w / 2 + 8 + Math.random() * Math.max(1, width - w - 16), y: -80 });
        Body.setVelocity(body, { x: 0, y: 0 });
      }
      const { x: vx, y: vy } = body.velocity;
      const speed = Math.hypot(vx, vy);
      if (speed > MAX_SPEED) Body.setVelocity(body, { x: (vx / speed) * MAX_SPEED, y: (vy / speed) * MAX_SPEED });
    });
  };

  let dropped = false;
  const drop = () => {
    if (dropped) return;
    dropped = true;
    Composite.add(engine.world, tags.map((t) => t.body));
    paint();
  };

  let raf = null;
  let last = null;
  let acc = 0;
  let visible = false;

  const frame = (now) => {
    acc += last === null ? STEP : Math.min(100, now - last);
    last = now;
    while (acc >= STEP) {
      Engine.update(engine, STEP);
      acc -= STEP;
    }
    recover();
    paint();
    raf = requestAnimationFrame(frame);
  };

  const run = () => {
    if (raf === null && visible && !document.hidden) {
      last = null;
      raf = requestAnimationFrame(frame);
    }
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = null;
  };

  const viewObserver = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        drop();
        run();
      } else {
        stop();
      }
    },
    { threshold: 0.35 }
  );
  viewObserver.observe(box);

  const onVisibility = () => (document.hidden ? stop() : run());
  document.addEventListener('visibilitychange', onVisibility);

  const resizeObserver = new ResizeObserver(() => {
    width = box.clientWidth;
    Body.setPosition(right, { x: width + WALL / 2, y: wallY });
    Body.setPosition(floor, { x: width / 2, y: floor.position.y });
    Body.setPosition(ceiling, { x: width / 2, y: ceiling.position.y });
  });
  resizeObserver.observe(box);

  return () => {
    stop();
    viewObserver.disconnect();
    resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('mousemove', onWindowMove);
    window.removeEventListener('mouseup', onWindowUp);
    box.removeEventListener('mousemove', mouse.mousemove);
    box.removeEventListener('mousedown', mouse.mousedown);
    box.removeEventListener('mouseup', mouse.mouseup);
    Events.off(grab);
    Composite.clear(engine.world, false);
    Engine.clear(engine);
  };
};

const SkillsPhysics = ({ categories }) => {
  const boxRef = useRef(null);
  const tags = categories.flatMap((category) =>
    category.skills.map((skill) => ({ key: `${category.id}-${skill}`, label: skill, category: category.id }))
  );

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    let cancelled = false;
    let cleanup = () => {};
    // Tag sizes depend on the web font, so measure only once it has landed.
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (!cancelled) cleanup = runPhysics(box);
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return (
    <>
      <div ref={boxRef} className="skills-box" aria-hidden="true">
        {tags.map((tag) => (
          <span key={tag.key} className={`skill-tag skill-tag--${tag.category}`}>
            {tag.label}
          </span>
        ))}
      </div>
      <div className="skills-legend" aria-hidden="true">
        {categories.map((category) => (
          <span key={category.id} className={`skills-legend-item skill-tag--${category.id}`}>
            {category.label}
          </span>
        ))}
      </div>
    </>
  );
};

export default SkillsPhysics;
