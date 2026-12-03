import type { CoverSettings } from "./cover.mjs";
import type { CoverLine, CoverTextRect } from "./cover-lines.mjs";
export type SnapGuide = { axis: "x" | "y"; position: number };
export type SnapOptions = {
  thresholdX?: number;
  thresholdY?: number;
  bypass?: boolean;
  safeGuide?: boolean;
};
export function snapCoverImage(
  cover: CoverSettings,
  width: number,
  height: number,
  dx: number,
  dy: number,
  options?: SnapOptions,
): { cover: CoverSettings; guides: SnapGuide[] };
export function snapCoverText(
  cover: CoverSettings,
  layout: CoverTextRect[],
  selected: number[],
  dx: number,
  dy: number,
  options?: SnapOptions,
): { lines: CoverLine[]; guides: SnapGuide[] };
