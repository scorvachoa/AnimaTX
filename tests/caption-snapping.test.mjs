import test from "node:test";
import assert from "node:assert/strict";
import { snapCaptionPosition } from "../src/caption-snapping.mjs";

test("centra el bloque visible de subtítulos y muestra las mismas guías que miniatura", () => {
  const result = snapCaptionPosition(
    { x: 50.4, y: 49.6 },
    { halfWidth: 12, halfHeight: 4 },
  );
  assert.deepEqual(result.position, { x: 50, y: 50 });
  assert.deepEqual(result.guides, [
    { axis: "x", position: 50 },
    { axis: "y", position: 50 },
  ]);
});

test("centra límites asimétricos reales y alinea los bordes a los márgenes", () => {
  const bounds = {
    halfWidth: 15,
    halfHeight: 5,
    left: 10,
    right: 20,
    top: 3,
    bottom: 7,
  };
  const centered = snapCaptionPosition({ x: 45.3, y: 48.2 }, bounds);
  assert.deepEqual(centered.position, { x: 45, y: 48 });
  const margin = snapCaptionPosition({ x: 15.3, y: 87.7 }, bounds);
  assert.ok(Math.abs(margin.position.x - bounds.left - 5) < 1e-8);
  assert.ok(Math.abs(margin.position.y + bounds.bottom - 95) < 1e-8);
  assert.deepEqual(margin.guides, [
    { axis: "x", position: 5 },
    { axis: "y", position: 95 },
  ]);
});

test("Alt evita imanes, la tolerancia se adapta al zoom y los límites siguen respetándose", () => {
  const bounds = { halfWidth: 10, halfHeight: 4 };
  const free = snapCaptionPosition({ x: 50.4, y: 49.6 }, bounds, {
    bypass: true,
  });
  assert.deepEqual(free.position, { x: 50.4, y: 49.6 });
  assert.deepEqual(free.guides, []);
  assert.equal(
    snapCaptionPosition({ x: 50.8, y: 60 }, bounds, { thresholdX: 0.5 })
      .position.x,
    50.8,
  );
  assert.equal(
    snapCaptionPosition({ x: 50.8, y: 60 }, bounds, { thresholdX: 1 }).position
      .x,
    50,
  );
  const safe = snapCaptionPosition({ x: 100, y: 100 }, bounds, {
    safeGuide: true,
  });
  assert.ok(safe.position.x + 10 <= 886 / 10.8 + 1e-8);
  assert.ok(safe.position.y + 4 <= 1545 / 19.2 + 1e-8);
  assert.ok(safe.guides.every((g) => Number.isFinite(g.position)));
});
