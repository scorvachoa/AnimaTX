import type { CaptionBounds } from "./caption-position.mjs";
import type { SnapGuide, SnapOptions } from "./cover-snapping.mjs";
export function snapCaptionPosition(
  position: { x: number; y: number },
  bounds: CaptionBounds,
  options?: SnapOptions,
): { position: { x: number; y: number }; guides: SnapGuide[] };
