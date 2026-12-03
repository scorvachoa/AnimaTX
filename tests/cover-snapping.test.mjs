import test from "node:test";
import assert from "node:assert/strict";
import { snapCoverImage, snapCoverText } from "../src/cover-snapping.mjs";
import { coverDefaults, coverCrop } from "../src/cover.mjs";

const textCover = {
  ...coverDefaults,
  lines: [0, 1].map((i) => ({
    text: "Texto " + i,
    fontFamily: "Arial",
    fontSize: 64,
    color: "#ffffff",
    outline: "#000000",
    offsetX: 0,
    offsetY: 0,
  })),
};
const layout = [
  { index: 0, x: 440, y: 880, width: 200, height: 80 },
  { index: 1, x: 440, y: 1100, width: 200, height: 80 },
];

test("imán de imagen centra con precisión, sale del umbral y Alt permite mover libremente", () => {
  const cover = { ...coverDefaults, zoom: 1.5, offsetX: 20, offsetY: -10 };
  const before = structuredClone(cover);
  const crop = coverCrop(1600, 900, cover.zoom, cover.offsetX, cover.offsetY);
  const dx = 546 - (crop.x + crop.width / 2),
    dy = 956 - (crop.y + crop.height / 2);
  const result = snapCoverImage(cover, 1600, 900, dx, dy);
  assert.ok(
    Math.abs(result.cover.offsetX) < 1e-8 &&
      Math.abs(result.cover.offsetY) < 1e-8,
  );
  assert.deepEqual(result.guides, [
    { axis: "x", position: 540 },
    { axis: "y", position: 960 },
  ]);
  const free = snapCoverImage(cover, 1600, 900, dx, dy, { bypass: true });
  assert.notEqual(free.cover.offsetX, 0);
  assert.deepEqual(free.guides, []);
  const away = snapCoverImage(cover, 1600, 900, dx + 30, dy + 30);
  assert.deepEqual(away.guides, []);
  assert.deepEqual(cover, before);
  assert.deepEqual(Object.keys(result.cover).sort(), Object.keys(cover).sort());
});

test("los límites de la imagen se imantan sin dejar espacios vacíos", () => {
  for (const delta of [-100000, 100000]) {
    const result = snapCoverImage(
      { ...coverDefaults, zoom: 2 },
      1600,
      900,
      delta,
      delta,
    );
    const crop = coverCrop(
      1600,
      900,
      2,
      result.cover.offsetX,
      result.cover.offsetY,
    );
    assert.ok(crop.x <= 0 && crop.y <= 0);
    assert.ok(crop.x + crop.width >= 1080 && crop.y + crop.height >= 1920);
    assert.ok(result.guides.length > 0);
  }
});

test("texto se imanta al centro y las selecciones múltiples conservan su separación", () => {
  const single = snapCoverText(textCover, layout, [0], 7, 35);
  assert.ok(Math.abs(single.lines[0].offsetX) < 1e-8);
  assert.ok(Math.abs(single.lines[0].offsetY * 19.2 - 40) < 1e-8);
  assert.deepEqual(single.lines[1], textCover.lines[1]);
  assert.deepEqual(single.guides, [
    { axis: "x", position: 540 },
    { axis: "y", position: 960 },
  ]);
  const group = snapCoverText(textCover, layout, [0, 1], 7, -65);
  assert.equal(group.lines[0].offsetX, group.lines[1].offsetX);
  assert.equal(group.lines[0].offsetY, group.lines[1].offsetY);
  assert.ok(Math.abs(group.lines[0].offsetY * 19.2 + 70) < 1e-8);
  const free = snapCoverText(textCover, layout, [0], 7, 35, { bypass: true });
  assert.ok(Math.abs(free.lines[0].offsetX * 10.8 - 7) < 1e-8);
  assert.deepEqual(free.guides, []);
});

test("alinea con otros textos y respeta la zona segura sin anunciar alineaciones imposibles", () => {
  const boxes = [
    { index: 0, x: 100, y: 500, width: 100, height: 40 },
    { index: 1, x: 700, y: 1000, width: 100, height: 40 },
  ];
  const result = snapCoverText(textCover, boxes, [0], 593, 0);
  assert.ok(Math.abs(100 + result.lines[0].offsetX * 10.8 - 700) < 1e-8);
  assert.ok(result.guides.some((g) => g.axis === "x" && g.position === 700));
  const safe = snapCoverText(textCover, layout, [0, 1], 10000, 10000, {
    safeGuide: true,
  });
  for (const box of layout) {
    assert.ok(
      box.x + safe.lines[box.index].offsetX * 10.8 + box.width <= 886 + 1e-8,
    );
    assert.ok(
      box.y + safe.lines[box.index].offsetY * 19.2 + box.height <= 1545 + 1e-8,
    );
  }
  assert.ok(safe.guides.every((g) => Number.isFinite(g.position)));
});
