import React from "react";
import type { SnapGuide } from "./cover-snapping.mjs";
export function AlignmentGuides({
  active,
  width,
  height,
  guides,
}: {
  active: boolean;
  width: number;
  height: number;
  guides: SnapGuide[];
}) {
  if (!active) return null;
  return (
    <div className="cover-snap-guides alignment-guides" aria-hidden="true">
      <div
        className="alignment-reference alignment-vertical"
        style={{ left: "50%" }}
      />
      <div
        className="alignment-reference alignment-horizontal"
        style={{ top: "50%" }}
      />
      {guides.map((guide) => (
        <div
          key={guide.axis}
          data-snap-axis={guide.axis}
          data-snap-position={guide.position}
          className={`alignment-match ${guide.axis === "x" ? "alignment-vertical" : "alignment-horizontal"}`}
          style={
            guide.axis === "x"
              ? { left: `${(guide.position / width) * 100}%` }
              : { top: `${(guide.position / height) * 100}%` }
          }
        />
      ))}
    </div>
  );
}
