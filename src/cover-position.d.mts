import type { CoverSettings } from "./cover.mjs";
import type { CaptionBounds } from "./caption-position.mjs";
export function coverTitlePosition(
  cover: CoverSettings,
  bounds: CaptionBounds,
): { x: number; y: number };
export function positionCoverTitle(
  cover: CoverSettings,
  bounds: CaptionBounds,
  requested: { x: number; y: number },
  safeGuide?: boolean,
  layout?: import("./cover-lines.mjs").CoverTextRect[],
): CoverSettings;
