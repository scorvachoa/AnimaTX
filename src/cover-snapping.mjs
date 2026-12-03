import { coverCrop } from "./cover.mjs";
import { getCoverLines, moveCoverSelection } from "./cover-lines.mjs";
import { panCoverImage } from "./cover-framing.mjs";

import { nearestAlignment as nearest } from "./alignment-snapping.mjs";

const union = (rects) => {
  const x = Math.min(...rects.map((r) => r.x)),
    y = Math.min(...rects.map((r) => r.y));
  return {
    x,
    y,
    width: Math.max(...rects.map((r) => r.x + r.width)) - x,
    height: Math.max(...rects.map((r) => r.y + r.height)) - y,
  };
};
const anchors = (r, axis) =>
  axis === "x"
    ? [r.x, r.x + r.width / 2, r.x + r.width]
    : [r.y, r.y + r.height / 2, r.y + r.height];

export function snapCoverImage(cover, width, height, dx, dy, options = {}) {
  const free = panCoverImage(cover, width, height, dx, dy);
  if (options.bypass || width <= 0 || height <= 0)
    return { cover: free, guides: [] };
  const rect = coverCrop(width, height, free.zoom, free.offsetX, free.offsetY);
  const pick = (axis, size, threshold) => {
    const values = anchors(rect, axis);
    return nearest(
      [
        { delta: size / 2 - values[1], position: size / 2, priority: 0 },
        { delta: -values[0], position: 0 },
        { delta: size - values[2], position: size },
      ],
      threshold,
    );
  };
  const x = pick("x", 1080, options.thresholdX ?? 12),
    y = pick("y", 1920, options.thresholdY ?? 12);
  return {
    cover: panCoverImage(free, width, height, x?.delta ?? 0, y?.delta ?? 0),
    guides: [
      ...(x ? [{ axis: "x", position: x.position }] : []),
      ...(y ? [{ axis: "y", position: y.position }] : []),
    ],
  };
}

export function snapCoverText(cover, layout, selected, dx, dy, options = {}) {
  const boxes = layout.filter((r) => selected.includes(r.index));
  const move = (x, y) =>
    moveCoverSelection(
      cover,
      layout,
      selected,
      x / 10.8,
      y / 19.2,
      !!options.safeGuide,
    );
  const free = move(dx, dy);
  if (!boxes.length || options.bypass) return { lines: free, guides: [] };
  const original = getCoverLines(cover),
    first = boxes[0].index,
    bounds = union(boxes);
  const translated = (lines) => ({
    ...bounds,
    x:
      bounds.x +
      ((lines[first].offsetX ?? 0) - (original[first].offsetX ?? 0)) * 10.8,
    y:
      bounds.y +
      ((lines[first].offsetY ?? 0) - (original[first].offsetY ?? 0)) * 19.2,
  });
  const rect = translated(free);
  const others = layout.filter((r) => !selected.includes(r.index));
  const pick = (axis, size, threshold) => {
    const values = anchors(rect, axis);
    const margins =
      axis === "x"
        ? [54, options.safeGuide && rect.y + rect.height > 958 ? 886 : 1026]
        : options.safeGuide
          ? [216, 1545]
          : [96, 1824];
    const candidates = [
      { delta: size / 2 - values[1], position: size / 2, priority: 0 },
      { delta: margins[0] - values[0], position: margins[0] },
      { delta: margins[1] - values[2], position: margins[1] },
    ];
    for (const other of others)
      anchors(other, axis).forEach((position, i) =>
        candidates.push({ delta: position - values[i], position }),
      );
    return nearest(candidates, threshold);
  };
  const x = pick("x", 1080, options.thresholdX ?? 12),
    y = pick("y", 1920, options.thresholdY ?? 12);
  const lines = move(dx + (x?.delta ?? 0), dy + (y?.delta ?? 0));
  const final = translated(lines);
  const guides = [];
  for (const [axis, snap] of [
    ["x", x],
    ["y", y],
  ]) {
    // Never advertise an alignment that the safe area or movement limits rejected.
    if (snap && Math.abs(final[axis] - rect[axis] - snap.delta) < 0.01)
      guides.push({ axis, position: snap.position });
  }
  return { lines, guides };
}
