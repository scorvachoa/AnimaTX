import test from "node:test";
import assert from "node:assert/strict";
import {
  coverDefaults,
  coverTemplates,
  applyCoverTemplate,
  drawCover,
  validateCover,
} from "../src/cover.mjs";
import {
  coverTitlePosition,
  positionCoverTitle,
} from "../src/cover-position.mjs";
import { alignPosition } from "../src/caption-position.mjs";
function render(cover, safe = false) {
  const ctx = new Proxy(
    {
      measureText(text) {
        const size = Number(this.font.match(/ ([\d.]+)px/)?.[1] ?? 50);
        return {
          width: (text.length * size) / 2,
          actualBoundingBoxLeft: (text.length * size) / 4,
          actualBoundingBoxRight: (text.length * size) / 4,
          actualBoundingBoxAscent: size * 0.7,
          actualBoundingBoxDescent: size * 0.1,
        };
      },
      createLinearGradient: () => ({ addColorStop() {} }),
    },
    {
      get(t, k) {
        return k in t ? t[k] : () => {};
      },
    },
  );
  let layout;
  const bounds = drawCover(
    { getContext: () => ctx },
    { videoWidth: 1080, videoHeight: 1920 },
    cover,
    safe,
    (next) => (layout = next),
  );
  return { bounds, layout };
}
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);
test("centrar y mover el título usa su centro visible tras arrastrar líneas, sin perder separación", () => {
  let cover = applyCoverTemplate(
    { ...coverDefaults, title: "Hola mundo" },
    coverTemplates[0],
  );
  cover.lines = cover.lines.map((l, i) => ({
    ...l,
    offsetX: 9 + i * 2,
    offsetY: -4 + i,
  }));
  const before = structuredClone(cover);
  for (const requested of [
    { x: 50, y: 50 },
    { x: 60, y: 40 },
    { x: 30, y: 80 },
    { x: 50, y: 50 },
  ]) {
    const { bounds } = render(cover);
    cover = positionCoverTitle(cover, bounds, requested);
    const after = render(cover);
    const center = coverTitlePosition(cover, after.bounds);
    close(center.x, requested.x);
    close(center.y, requested.y);
    close(cover.lines[1].offsetX - cover.lines[0].offsetX, 2);
    close(cover.lines[1].offsetY - cover.lines[0].offsetY, 1);
    validateCover(cover, 5);
  }
  assert.deepEqual(
    before.lines.map((l) => l.text),
    cover.lines.map((l) => l.text),
  );
});
test("alinear a los extremos conserva el bloque, no se atasca y permite volver a cero", () => {
  let cover = applyCoverTemplate(
    { ...coverDefaults, title: "Hola mundo" },
    coverTemplates[0],
  );
  for (const safe of [false, true])
    for (const axis of ["x", "y"])
      for (const alignment of ["start", "end", "center"]) {
        const { bounds } = render(cover, safe),
          center = coverTitlePosition(cover, bounds);
        const requested = alignPosition(center, axis, alignment, safe, {
          halfWidth: bounds.halfWidth,
          halfHeight: bounds.halfHeight,
        });
        cover = positionCoverTitle(cover, bounds, requested, safe);
        const after = render(cover, safe),
          actual = coverTitlePosition(cover, after.bounds);
        close(actual[axis], requested[axis]);
      }
});

test("centrar una línea que llegó al borde elimina el exceso invisible de desplazamiento", () => {
  let cover = applyCoverTemplate(
    { ...coverDefaults, title: "Hola mundo" },
    coverTemplates[0],
  );
  cover.lines = cover.lines.map((line, i) => ({
    ...line,
    offsetX: 100,
    offsetY: i ? 100 : -100,
  }));
  const initial = render(cover);
  cover = positionCoverTitle(
    cover,
    initial.bounds,
    { x: 50, y: 50 },
    false,
    initial.layout,
  );
  const after = render(cover),
    center = coverTitlePosition(cover, after.bounds);
  close(center.x, 50);
  close(center.y, 50);
});
