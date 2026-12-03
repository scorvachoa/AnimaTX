import { constrainPosition } from "./caption-position.mjs";
import { nearestAlignment } from "./alignment-snapping.mjs";

// Positions, measured bounds and guide coordinates use percentages of the video.
export function snapCaptionPosition(position, bounds, options = {}) {
  const free = constrainPosition(position, !!options.safeGuide, bounds);
  if (options.bypass) return { position: free, guides: [] };
  const left = bounds.left ?? bounds.halfWidth,
    right = bounds.right ?? bounds.halfWidth;
  const top = bounds.top ?? bounds.halfHeight,
    bottom = bounds.bottom ?? bounds.halfHeight;
  const xMargins = [
    5,
    options.safeGuide && free.y + bottom > 958 / 19.2 ? 886 / 10.8 : 95,
  ];
  const yMargins = options.safeGuide ? [216 / 19.2, 1545 / 19.2] : [5, 95];
  const pick = (center, low, high, margins, threshold) =>
    nearestAlignment(
      [
        { delta: 50 - (center + (high - low) / 2), position: 50, priority: 0 },
        { delta: margins[0] - (center - low), position: margins[0] },
        { delta: margins[1] - (center + high), position: margins[1] },
      ],
      threshold,
    );
  const x = pick(free.x, left, right, xMargins, options.thresholdX ?? 1);
  const y = pick(free.y, top, bottom, yMargins, options.thresholdY ?? 1);
  const snapped = constrainPosition(
    { x: free.x + (x?.delta ?? 0), y: free.y + (y?.delta ?? 0) },
    !!options.safeGuide,
    bounds,
  );
  const guides = [];
  for (const [axis, match] of [
    ["x", x],
    ["y", y],
  ]) {
    if (match && Math.abs(snapped[axis] - free[axis] - match.delta) < 0.00001)
      guides.push({ axis, position: match.position });
  }
  return { position: snapped, guides };
}
