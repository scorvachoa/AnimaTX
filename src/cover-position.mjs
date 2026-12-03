import { constrainPosition } from "./caption-position.mjs";
import { getCoverLines } from "./cover-lines.mjs";

export function coverTitlePosition(cover, bounds) {
  return {
    x:
      cover.x +
      ((bounds.right ?? bounds.halfWidth) - (bounds.left ?? bounds.halfWidth)) /
        2,
    y:
      cover.y +
      ((bounds.bottom ?? bounds.halfHeight) -
        (bounds.top ?? bounds.halfHeight)) /
        2,
  };
}

// Move the visible title as one unit, including offsets saved by direct dragging.
export function positionCoverTitle(
  cover,
  bounds,
  requested,
  safeGuide = false,
  layout = [],
) {
  const center = coverTitlePosition(cover, bounds);
  const next = constrainPosition(requested, safeGuide, {
    halfWidth: bounds.halfWidth,
    halfHeight: bounds.halfHeight,
  });
  const lines = getCoverLines(cover).map((line, index) => {
    const rendered = layout.find((rect) => rect.index === index);
    return {
      ...line,
      offsetX: rendered?.offsetX ?? line.offsetX ?? 0,
      offsetY: rendered?.offsetY ?? line.offsetY ?? 0,
    };
  });
  const delta = (axis, value) =>
    Math.max(
      ...lines.map((line) => -100 - (line[axis] ?? 0)),
      Math.min(value, ...lines.map((line) => 100 - (line[axis] ?? 0))),
    );
  const dx = delta("offsetX", next.x - center.x);
  const dy = delta("offsetY", next.y - center.y);
  return {
    ...cover,
    lines: lines.map((line) => ({
      ...line,
      offsetX: (line.offsetX ?? 0) + dx,
      offsetY: (line.offsetY ?? 0) + dy,
    })),
  };
}
