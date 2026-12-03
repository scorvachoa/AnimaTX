import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import {
  libraryStatus,
  libraryProjects,
  libraryDuration,
} from "../src/video-library.mjs";
import { describeLibraryProject } from "../server/project-library.mjs";

test("las etiquetas distinguen subtítulos, miniatura y exportación sin inventar estados", () => {
  assert.deepEqual(libraryStatus({ words: [] }), {
    subtitles: false,
    thumbnail: false,
    exported: false,
  });
  assert.equal(
    libraryStatus({ words: [{ text: "  " }], script: "Guion" }).subtitles,
    false,
  );
  assert.deepEqual(
    libraryStatus({
      words: [{ text: "Hola" }],
      cover: { title: "Título" },
      library: { exportUrl: "/media/export.mp4" },
    }),
    { subtitles: true, thumbnail: true, exported: true },
  );
  assert.equal(libraryDuration(59), "0:59");
  assert.equal(libraryDuration(126), "2:06");
});

test("el historial busca con tildes, filtra y mezcla el proyecto abierto conservando metadatos", () => {
  const projects = [
    {
      id: "a",
      name: "Montaña",
      words: [],
      library: { updatedAt: "2026-12-01T12:00:00Z" },
    },
    {
      id: "b",
      name: "Mi viaje",
      words: [{ text: "Hola" }],
      cover: { title: "Huayna Picchu" },
      library: { updatedAt: "2026-12-02T12:00:00Z", exportUrl: "/media/b.mp4" },
    },
  ];
  const before = structuredClone(projects);
  assert.deepEqual(
    libraryProjects(projects, null).map((p) => p.id),
    ["b", "a"],
  );
  assert.equal(libraryProjects(projects, null, "montana")[0].id, "a");
  assert.equal(libraryProjects(projects, null, "picchu")[0].id, "b");
  for (const filter of ["subtitles", "thumbnail", "exported"])
    assert.deepEqual(
      libraryProjects(projects, null, "", filter).map((p) => p.id),
      ["b"],
    );
  const current = {
    ...projects[0],
    words: [{ text: "Nuevo" }],
    library: undefined,
  };
  const merged = libraryProjects(projects, current, "", "subtitles");
  assert.equal(merged.length, 2);
  assert.equal(
    merged.find((p) => p.id === "a").library.updatedAt,
    projects[0].library.updatedAt,
  );
  assert.deepEqual(projects, before);
  const opened = projects.map((project) =>
    project.id === "a"
      ? {
          ...project,
          library: { ...project.library, lastOpenedAt: "2026-12-03T12:00:00Z" },
        }
      : project,
  );
  assert.deepEqual(
    libraryProjects(opened, current).map((p) => p.id),
    ["a", "b"],
  );
  assert.equal(
    libraryProjects(opened, current)[0].library.lastOpenedAt,
    "2026-12-03T12:00:00Z",
  );
});

test("metadatos del historial eligen la última exportación terminada y no publican rutas arbitrarias", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "animatx-library-")),
    id = "12345678-1234-1234-1234-123456789abc";
  const dir = path.join(root, id);
  await fs.mkdir(dir);
  const oldName = "export-11111111-1111-1111-1111-111111111111.mp4",
    newName = "export-22222222-2222-2222-2222-222222222222.mp4";
  try {
    await fs.writeFile(path.join(dir, "project.json"), "{}");
    for (const name of [
      oldName,
      newName,
      "render-33333333-3333-3333-3333-333333333333.mp4",
      "other.mp4",
    ])
      await fs.writeFile(path.join(dir, name), "test");
    await fs.utimes(
      path.join(dir, oldName),
      new Date("2026-12-01"),
      new Date("2026-12-01"),
    );
    await fs.utimes(
      path.join(dir, newName),
      new Date("2026-12-02"),
      new Date("2026-12-02"),
    );
    const result = await describeLibraryProject(root, {
      id,
      name: "Video",
      words: [],
    });
    assert.equal(result.library.exportUrl, `/media/${id}/${newName}`);
    assert.ok(Number.isFinite(Date.parse(result.library.updatedAt)));
    assert.equal(result.library.lastOpenedAt, undefined);
    await fs.writeFile(
      path.join(dir, "access.json"),
      JSON.stringify({ lastOpenedAt: "2026-12-03T12:00:00Z" }),
    );
    const reopened = await describeLibraryProject(root, { id });
    assert.equal(reopened.library.lastOpenedAt, "2026-12-03T12:00:00Z");
    assert.equal(reopened.library.updatedAt, result.library.updatedAt);
    const active = await describeLibraryProject(
      root,
      { id },
      { excludeExports: [newName] },
    );
    assert.equal(active.library.exportUrl, `/media/${id}/${oldName}`);
    const none = await describeLibraryProject(
      root,
      { id },
      { excludeExports: [newName, oldName] },
    );
    assert.equal(none.library.exportUrl, undefined);
    await assert.rejects(
      describeLibraryProject(root, { id: "../other" }),
      /inválido/,
    );
  } finally {
    assert.equal(path.dirname(root), path.resolve(os.tmpdir()));
    await fs.rm(root, { recursive: true, force: true });
  }
});
