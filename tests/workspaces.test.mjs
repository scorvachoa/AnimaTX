import test from "node:test";
import assert from "node:assert/strict";
import {
  workspaceRoute,
  parseWorkspaceRoute,
  workspaceSnapshot,
  workspaceChanged,
} from "../src/workspaces.mjs";
import { recordHistory } from "../src/project-history.mjs";
const id = "12345678-1234-1234-1234-123456789abc";
const initial = {
  id,
  words: [{ id: "w", text: "Hola", start: 0, end: 1 }],
  style: { color: "#fff" },
  script: "Hola",
  cover: { title: "Original", time: 1 },
};
const empty = () => ({ past: [], future: [], group: "", at: 0 });

test("cada espacio tiene una ruta recuperable del mismo proyecto", () => {
  for (const workspace of ["subtitles", "thumbnail"])
    assert.deepEqual(parseWorkspaceRoute(workspaceRoute(id, workspace)), {
      id,
      workspace,
    });
  for (const hash of [
    "",
    "#/projects/other/thumbnail",
    "#/projects/../../thumbnail",
    `#/projects/${id}/other`,
  ])
    assert.equal(parseWorkspaceRoute(hash), null);
});

test("deshacer miniatura conserva los subtítulos posteriores y deshacer subtítulos conserva la portada", () => {
  let subtitleHistory = empty(),
    coverHistory = empty();
  const captionEdit = {
    ...initial,
    words: [{ ...initial.words[0], text: "Hola mundo" }],
  };
  subtitleHistory = recordHistory(subtitleHistory, initial, captionEdit, 1);
  const coverEdit = {
    ...captionEdit,
    cover: { title: "Nueva portada", time: 2 },
  };
  coverHistory = recordHistory(coverHistory, captionEdit, coverEdit, 2);
  const laterCaption = {
    ...coverEdit,
    script: "Nuevo guion",
    style: { color: "#123456" },
  };
  subtitleHistory = recordHistory(
    subtitleHistory,
    coverEdit,
    laterCaption,
    1000,
  );
  const undoCover = workspaceSnapshot(
    laterCaption,
    coverHistory.past.at(-1),
    "thumbnail",
  );
  assert.deepEqual(undoCover.cover, initial.cover);
  assert.equal(undoCover.script, "Nuevo guion");
  assert.equal(undoCover.style.color, "#123456");
  const undoCaption = workspaceSnapshot(
    coverEdit,
    subtitleHistory.past[0],
    "subtitles",
  );
  assert.deepEqual(undoCaption.words, initial.words);
  assert.equal(undoCaption.cover.title, "Nueva portada");
  const redoCover = workspaceSnapshot(undoCover, coverEdit, "thumbnail");
  assert.equal(redoCover.script, "Nuevo guion");
  assert.equal(redoCover.cover.title, "Nueva portada");
});

test("solo registra cambios en el historial al que pertenecen, incluida la primera miniatura", () => {
  assert.equal(
    workspaceChanged(
      initial,
      { ...initial, cover: { title: "Nueva" } },
      "subtitles",
    ),
    false,
  );
  assert.equal(
    workspaceChanged(initial, { ...initial, words: [] }, "thumbnail"),
    false,
  );
  assert.equal(
    workspaceChanged(
      initial,
      { ...initial, cover: { title: "Nueva" } },
      "thumbnail",
    ),
    true,
  );
  const without = { ...initial, cover: undefined };
  assert.equal(workspaceChanged(without, initial, "thumbnail"), true);
  assert.equal(
    workspaceSnapshot(initial, without, "thumbnail").cover,
    undefined,
  );
  assert.equal(
    workspaceSnapshot(initial, { ...initial, id: "otro" }, "thumbnail"),
    initial,
  );
});
