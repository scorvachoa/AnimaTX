import { coverCrop } from "./cover.mjs";
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const offset = (position, extent, frame) =>
  extent - frame < 0.000001
    ? 0
    : clamp(
        (200 * (position - (frame - extent) / 2)) / (extent - frame),
        -100,
        100,
      );

// Deltas and anchors use output pixels, independent of the preview's display zoom.
export function panCoverImage(cover, width, height, dx, dy) {
  if (
    ![width, height, dx, dy].every(Number.isFinite) ||
    width <= 0 ||
    height <= 0
  )
    return cover;
  const crop = coverCrop(
    width,
    height,
    cover.zoom,
    cover.offsetX,
    cover.offsetY,
  );
  return {
    ...cover,
    offsetX: offset(crop.x + dx, crop.width, 1080),
    offsetY: offset(crop.y + dy, crop.height, 1920),
  };
}

export function zoomCoverImage(
  cover,
  width,
  height,
  requested,
  anchor = { x: 540, y: 960 },
) {
  if (
    ![width, height, requested, anchor.x, anchor.y].every(Number.isFinite) ||
    width <= 0 ||
    height <= 0
  )
    return cover;
  const zoom = clamp(requested, 1, 4);
  const before = coverCrop(
    width,
    height,
    cover.zoom,
    cover.offsetX,
    cover.offsetY,
  );
  const after = coverCrop(width, height, zoom, 0, 0);
  const x = anchor.x - ((anchor.x - before.x) * after.width) / before.width;
  const y = anchor.y - ((anchor.y - before.y) * after.height) / before.height;
  return {
    ...cover,
    zoom,
    offsetX: offset(x, after.width, 1080),
    offsetY: offset(y, after.height, 1920),
  };
}
