import { useEffect, useRef, useState } from 'react';
import { computePipeline, wrap } from './pipelineGeometry';
import './Pipeline.css';

const FILL_LINE = 0.6; // the lit head follows this fraction of the viewport height
const PACKETS = 3;
const PACKET_FADE = 30; // px over which packets fade in at the top and out at the head

const measure = (main) => {
  const mainRect = main.getBoundingClientRect();
  const labels = [...main.querySelectorAll('[data-pipeline-node]')];
  const nodes = labels.map((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left - mainRect.left, y: r.top - mainRect.top + r.height / 2 };
  });
  // The contact band is orange, so the line switches to ink from there down.
  const contact = main.querySelector('#contact');
  // offsetHeight, not scrollHeight: the SVG itself must never keep <main> tall.
  const height = main.offsetHeight;
  const invertAt = contact ? (contact.getBoundingClientRect().top - mainRect.top) / height : 1;

  return {
    labels,
    layout: {
      width: main.clientWidth,
      height,
      mainTop: mainRect.top + window.scrollY,
      invert: Math.min(1, Math.max(0, invertAt)),
      geometry: computePipeline(nodes),
    },
  };
};

/**
 * Integration diagram running down the page: a trunk in the gutter with a
 * branch into every section label. It lights up as the visitor scrolls, and
 * data packets run down the lit part, faster while the page is moving.
 */
const Pipeline = ({ containerRef }) => {
  const [layout, setLayout] = useState(null);
  const labelsRef = useRef([]);
  const litRef = useRef(null);
  const branchRefs = useRef([]);
  const nodeRefs = useRef([]);
  const packetRefs = useRef([]);

  // Re-measure whenever <main> changes size (fonts landing, accordion opening, resize).
  useEffect(() => {
    const main = containerRef.current;
    if (!main) return undefined;

    let frame = null;
    let labels = [];
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next = measure(main);
        labels = next.labels;
        labelsRef.current = labels;
        setLayout(next.layout);
      });
    };

    const observer = new ResizeObserver(update);
    observer.observe(main);
    window.addEventListener('resize', update);
    document.fonts?.ready.then(update);
    update();

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      cancelAnimationFrame(frame);
      labels.forEach((el) => el.removeAttribute('data-lit'));
    };
  }, [containerRef]);

  // Per-frame: move the lit head, light nodes, run packets.
  useEffect(() => {
    const g = layout?.geometry;
    if (!g) return undefined;

    let raf = null;
    let last = null;
    let lastScroll = window.scrollY;
    let velocity = 0;
    let offset = 0;

    const frame = (now) => {
      const dt = last === null ? 1 : Math.min(4, (now - last) / (1000 / 60));
      last = now;

      const scrollY = window.scrollY;
      velocity = velocity * 0.85 + ((scrollY - lastScroll) / dt) * 0.15;
      lastScroll = scrollY;

      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const head = scrollY >= maxScroll - 2 ? g.bottom : scrollY + window.innerHeight * FILL_LINE - layout.mainTop;
      const fillY = Math.min(g.bottom, Math.max(g.top, head));

      litRef.current?.setAttribute('y2', fillY);
      g.branches.forEach((branch, i) => {
        const lit = fillY >= branch.at;
        branchRefs.current[i]?.classList.toggle('is-lit', lit);
        nodeRefs.current[i]?.classList.toggle('is-lit', lit);
        labelsRef.current[i]?.toggleAttribute('data-lit', lit);
      });

      const span = fillY - g.top;
      offset += (0.6 + Math.min(14, Math.abs(velocity) * 0.25)) * dt;
      packetRefs.current.forEach((packet, i) => {
        if (!packet) return;
        const along = wrap(offset + (i * span) / PACKETS, span);
        packet.setAttribute('y', g.top + along - 2.5);
        packet.style.opacity = Math.max(0, Math.min(1, along / PACKET_FADE, (span - along) / PACKET_FADE));
      });

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [layout]);

  const g = layout?.geometry;
  if (!g) return null;

  const { width, height, invert } = layout;

  return (
    <svg
      className="pipeline"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pipe-lit" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={height}>
          <stop offset={invert} style={{ stopColor: 'var(--signal)' }} />
          <stop offset={invert} style={{ stopColor: 'var(--on-signal)' }} />
        </linearGradient>
        <linearGradient id="pipe-dim" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={height}>
          <stop offset={invert} style={{ stopColor: 'var(--hairline)' }} />
          <stop offset={invert} style={{ stopColor: 'rgba(20, 16, 11, 0.28)' }} />
        </linearGradient>
      </defs>

      <line className="pipeline-trunk" x1={g.trunkX} x2={g.trunkX} y1={g.top} y2={g.bottom} />
      {g.branches.map((branch) => (
        <path key={`dim-${branch.at}`} className="pipeline-branch" d={branch.d} />
      ))}

      <line
        ref={litRef}
        className="pipeline-trunk pipeline-trunk--lit"
        x1={g.trunkX}
        x2={g.trunkX}
        y1={g.top}
        y2={g.top}
      />
      {g.branches.map((branch, i) => (
        <path
          key={`lit-${branch.at}`}
          ref={(el) => { branchRefs.current[i] = el; }}
          className="pipeline-branch pipeline-branch--lit"
          d={branch.d}
          pathLength="1"
        />
      ))}

      {g.branches.map((branch, i) => (
        <rect
          key={`node-${branch.at}`}
          ref={(el) => { nodeRefs.current[i] = el; }}
          className="pipeline-node"
          x={branch.end.x - 3}
          y={branch.end.y - 3}
          width="6"
          height="6"
        />
      ))}

      {Array.from({ length: PACKETS }, (_, i) => (
        <rect
          key={`packet-${i}`}
          ref={(el) => { packetRefs.current[i] = el; }}
          className="pipeline-packet"
          x={g.trunkX - 2.5}
          y={g.top}
          width="5"
          height="5"
        />
      ))}
    </svg>
  );
};

export default Pipeline;
