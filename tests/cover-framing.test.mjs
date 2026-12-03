import test from "node:test";
import assert from "node:assert/strict";
import { panCoverImage, zoomCoverImage } from "../src/cover-framing.mjs";
import { coverDefaults, coverCrop } from "../src/cover.mjs";

test("arrastrar mueve el fondo en píxeles del PNG sin cambiar textos ni fuente", () => {
  const cover = {
    ...coverDefaults,
    source: "image",
    image: "guardada.png",
    zoom: 2,
    title: "Mi título",
  };
  const before = coverCrop(1600, 900, 2, 0, 0);
  const next = panCoverImage(cover, 1600, 900, 80, -60);
  const after = coverCrop(1600, 900, next.zoom, next.offsetX, next.offsetY);
  assert.ok(Math.abs(after.x - before.x - 80) < 1e-8);
  assert.ok(Math.abs(after.y - before.y + 60) < 1e-8);
  assert.equal(next.title, cover.title);
  assert.equal(next.source, cover.source);
  assert.equal(next.image, cover.image);
  assert.equal(cover.offsetX, 0);
  assert.equal(cover.offsetY, 0);
});

test("arrastre y zoom mantienen el lienzo cubierto en todas las proporciones y extremos", () => {
  for (const [width, height] of [
    [1080, 1920],
    [1920, 1080],
    [800, 800],
  ])
    for (const zoom of [1, 1.5, 4])
      for (const delta of [-100000, 0, 100000]) {
        const base = { ...coverDefaults, zoom };
        for (const next of [
          panCoverImage(base, width, height, delta, delta),
          zoomCoverImage(base, width, height, delta, { x: 0, y: 1920 }),
        ]) {
          const crop = coverCrop(
            width,
            height,
            next.zoom,
            next.offsetX,
            next.offsetY,
          );
          assert.ok(crop.x <= 1e-8 && crop.y <= 1e-8);
          assert.ok(
            crop.x + crop.width >= 1080 - 1e-8 &&
              crop.y + crop.height >= 1920 - 1e-8,
          );
          assert.ok(next.zoom >= 1 && next.zoom <= 4);
        }
      }
});

test("zoom conserva el punto bajo el cursor si los bordes lo permiten", () => {
  const cover = { ...coverDefaults, zoom: 2, offsetX: 10, offsetY: -15 };
  const anchor = { x: 380, y: 800 };
  const before = coverCrop(1400, 900, cover.zoom, cover.offsetX, cover.offsetY);
  const next = zoomCoverImage(cover, 1400, 900, 2.6, anchor);
  const after = coverCrop(1400, 900, next.zoom, next.offsetX, next.offsetY);
  assert.ok(
    Math.abs(
      (anchor.x - before.x) / before.width - (anchor.x - after.x) / after.width,
    ) < 1e-8,
  );
  assert.ok(
    Math.abs(
      (anchor.y - before.y) / before.height -
        (anchor.y - after.y) / after.height,
    ) < 1e-8,
  );
});

test("sin margen no desplaza ese eje y las dimensiones sin cargar no alteran el proyecto", () => {
  assert.equal(panCoverImage(coverDefaults, 1080, 1920, 50, 90).offsetX, 0);
  assert.equal(panCoverImage(coverDefaults, 1080, 1920, 50, 90).offsetY, 0);
  assert.equal(panCoverImage(coverDefaults, 0, 0, 10, 10), coverDefaults);
  assert.equal(zoomCoverImage(coverDefaults, 0, 0, 2), coverDefaults);
});
