/* Geometry for the scroll pipeline. Input: where each section label sits
   (x = its left edge, y = its vertical centre, both relative to <main>).
   Output: a vertical trunk in the gutter plus one chamfered branch per label,
   like a bus line on a circuit board. */

export const CHAMFER = 8;
const BRANCH_GAP = 22; // trunk sits this far left of the left-most label
const LABEL_GAP = 6; // branch stops this far short of the label
const LEAD = 48; // trunk starts this far above the first label
const MIN_X = 6;

export const computePipeline = (nodes) => {
  if (!nodes.length) return null;

  const trunkX = Math.max(MIN_X, Math.min(...nodes.map((n) => n.x)) - BRANCH_GAP);
  const branches = nodes.map(({ x, y }) => {
    const at = y - CHAMFER;
    const endX = Math.max(trunkX + CHAMFER, x - LABEL_GAP);
    return {
      at,
      d: `M ${trunkX} ${at} L ${trunkX + CHAMFER} ${y} L ${endX} ${y}`,
      end: { x: endX, y },
    };
  });

  return {
    trunkX,
    top: nodes[0].y - LEAD,
    bottom: branches[branches.length - 1].at,
    branches,
  };
};

export const fillProgress = (fillY, top, bottom) => {
  if (bottom <= top) return 1;
  return Math.min(1, Math.max(0, (fillY - top) / (bottom - top)));
};

export const wrap = (value, span) => (span > 0 ? ((value % span) + span) % span : 0);
