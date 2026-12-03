import type { CoverSettings } from "./cover.mjs";
export function panCoverImage(
  cover: CoverSettings,
  width: number,
  height: number,
  dx: number,
  dy: number,
): CoverSettings;
export function zoomCoverImage(
  cover: CoverSettings,
  width: number,
  height: number,
  requested: number,
  anchor?: { x: number; y: number },
): CoverSettings;
