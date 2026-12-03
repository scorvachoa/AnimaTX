import React, { useEffect, useRef } from "react";
import { coverDefaults, coverTemplates, drawCover } from "./cover.mjs";

export function CoverTemplateSample({
  template,
}: {
  template: (typeof coverTemplates)[number];
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const source = document.createElement("canvas");
    source.width = 1080;
    source.height = 1920;
    const ctx = source.getContext("2d");
    if (!ctx || !canvas.current) return;
    const sky = ctx.createLinearGradient(0, 0, 0, 1920);
    sky.addColorStop(0, "#466472");
    sky.addColorStop(0.5, "#a7b2a0");
    sky.addColorStop(1, "#253d3b");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1080, 1920);
    const glow = ctx.createRadialGradient(780, 450, 10, 780, 450, 490);
    glow.addColorStop(0, "#fce8b0aa");
    glow.addColorStop(1, "#fce8b000");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1100);
    for (const [color, points] of [
      [
        "#6d8582",
        [
          [0, 1050],
          [300, 550],
          [590, 990],
          [850, 760],
          [1080, 1080],
        ],
      ],
      [
        "#3d625b",
        [
          [0, 1250],
          [260, 980],
          [540, 670],
          [870, 1200],
          [1080, 1070],
        ],
      ],
      [
        "#254b42",
        [
          [0, 1400],
          [240, 1160],
          [580, 1420],
          [860, 1000],
          [1080, 1300],
        ],
      ],
    ] as [string, number[][]][]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 1920);
      for (const [x, y] of points) ctx.lineTo(x, y);
      ctx.lineTo(1080, 1920);
      ctx.closePath();
      ctx.fill();
    }
    drawCover(canvas.current, source, {
      ...coverDefaults,
      ...template.style,
      title:
        template.style.lines?.map((line) => line.text).join("\n") ??
        template.name,
    });
  }, [template]);
  return (
    <canvas
      ref={canvas}
      width={1080}
      height={1920}
      className="cover-preset-canvas"
      aria-hidden="true"
    />
  );
}
