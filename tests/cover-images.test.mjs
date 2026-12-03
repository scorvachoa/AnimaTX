import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import {
  validateCoverImage,
  installCoverImageRoutes,
} from "../server/cover-images.mjs";
import { createJobLock } from "../server/job-lock.mjs";
import {
  coverDefaults,
  coverTemplates,
  applyCoverTemplate,
  applyCoverTitle,
  validateCover,
  drawCover,
} from "../src/cover.mjs";
import { recordHistory } from "../src/project-history.mjs";

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
  "base64",
);
const id = "12345678-1234-1234-1234-123456789abc";
const image = `cover-image-${id}.png`;

test("la imagen de portada valida formato, tamaño y dimensiones", () => {
  assert.deepEqual(validateCoverImage(png), { width: 1, height: 1 });
  for (const invalid of [
    Buffer.from("no es PNG"),
    png.subarray(0, 32),
    Buffer.alloc(21 * 1024 * 1024),
  ])
    assert.throws(() => validateCoverImage(invalid));
  const huge = Buffer.from(png);
  huge.writeUInt32BE(9000, 16);
  assert.throws(() => validateCoverImage(huge));
});

test("ambas fuentes se guardan, conservan imagen al cambiar de template y título y admiten deshacer", () => {
  const initial = {
    ...coverDefaults,
    source: "image",
    image,
    time: 1,
    zoom: 2,
    offsetX: 20,
  };
  for (const template of coverTemplates) {
    const cover = applyCoverTemplate(initial, template);
    validateCover(cover, 3);
    assert.equal(cover.source, "image");
    assert.equal(cover.image, image);
    const title = applyCoverTitle(cover, "Una imagen para mi historia");
    assert.equal(title.image, image);
    assert.equal(title.source, "image");
    const video = { ...title, source: "video" };
    validateCover(video, 3);
    assert.equal(video.image, image);
    const previous = { id, cover: title, words: [], style: {} },
      current = { ...previous, cover: video };
    assert.equal(
      recordHistory(
        { past: [], future: [], group: "", at: 0 },
        previous,
        current,
      ).past[0].cover.source,
      "image",
    );
  }
  for (const bad of [
    { source: "other" },
    { source: "image" },
    { image: "../../file.png" },
    { image: "https://example.com/image.png" },
  ])
    assert.throws(() => validateCover({ ...coverDefaults, ...bad }, 3));
});

test("el PNG usa las dimensiones naturales de la imagen y el mismo encuadre y textos", () => {
  const calls = [];
  const ctx = new Proxy(
    {
      measureText: (t) => ({ width: t.length * 30 }),
      createLinearGradient: () => ({ addColorStop() {} }),
    },
    { get: (o, k) => (k in o ? o[k] : (...args) => calls.push([k, ...args])) },
  );
  const canvas = { getContext: () => ctx },
    source = { naturalWidth: 1600, naturalHeight: 900, width: 100, height: 50 };
  drawCover(canvas, source, { ...coverDefaults, source: "image", image });
  assert.equal(canvas.width, 1080);
  assert.equal(canvas.height, 1920);
  const draw = calls.find((c) => c[0] === "drawImage");
  assert.equal(draw[1], source);
  assert.ok(Math.abs(draw[4] / draw[5] - 1600 / 900) < 1e-8);
  assert.ok(calls.some((c) => c[0] === "fillText"));
});

test("subir imagen guarda un recurso único sin modificar el proyecto y respeta el bloqueo de borrado", async () => {
  const root = await fs.mkdtemp(
    path.join(os.tmpdir(), "animatx-cover-images-"),
  );
  const jobLock = createJobLock();
  let handler;
  const project = { id, cover: coverDefaults };
  await fs.mkdir(path.join(root, id));
  installCoverImageRoutes(
    {
      post: (...args) => {
        handler = args.at(-1);
      },
    },
    {
      data: root,
      jobLock,
      read: async (value) => {
        if (value !== id) throw Error("Proyecto inválido");
        return project;
      },
    },
  );
  const response = () => ({
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
    },
  });
  try {
    const res = response();
    let error;
    await handler({ params: { id }, file: { buffer: png } }, res, (e) => {
      error = e;
    });
    assert.equal(error, undefined);
    assert.match(res.body.image, /^cover-image-[0-9a-f-]{36}\.png$/);
    assert.deepEqual(
      await fs.readFile(path.join(root, id, res.body.image)),
      png,
    );
    assert.equal(project.cover, coverDefaults);
    const release = jobLock.tryAcquire(),
      blocked = response();
    await handler({ params: { id }, file: { buffer: png } }, blocked, () => {});
    assert.equal(blocked.statusCode, 409);
    release();
    await handler(
      { params: { id }, file: { buffer: Buffer.from("bad") } },
      response(),
      (e) => {
        error = e;
      },
    );
    assert.ok(error);
    assert.equal(jobLock.state().busy, false);
    assert.equal((await fs.readdir(path.join(root, id))).length, 1);
  } finally {
    assert.equal(path.dirname(root), path.resolve(os.tmpdir()));
    await fs.rm(root, { recursive: true, force: true });
  }
});
