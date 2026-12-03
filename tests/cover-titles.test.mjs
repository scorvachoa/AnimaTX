import test from "node:test";
import assert from "node:assert/strict";
import {
  coverTitleContext,
  suggestCoverTitles,
  validateCoverTitles,
} from "../server/cover-titles.mjs";
import {
  coverDefaults,
  coverTemplates,
  applyCoverTemplate,
  applyCoverTitle,
  validateCover,
} from "../src/cover.mjs";
import { recordHistory } from "../src/project-history.mjs";

const titles = [
  "Huayna Picchu desde otra perspectiva",
  "5 datos sobre Huayna Picchu",
  "Descubre la montaña de Huayna Picchu",
];
const words = [
  { id: "a", text: "Huayna", start: 0, end: 1, emphasis: true },
  { id: "b", text: "Picchu", start: 1, end: 2 },
];
const response = (result = { titles }, finishReason = "STOP") => ({
  ok: true,
  json: async () => ({
    candidates: [
      { finishReason, content: { parts: [{ text: JSON.stringify(result) }] } },
    ],
  }),
});

test("los títulos usan solo las fuentes elegidas y funcionan con guion o transcripción solos", () => {
  assert.deepEqual(
    coverTitleContext({ script: " Mi guion ", words, source: "script" }),
    { script: "Mi guion" },
  );
  assert.deepEqual(
    coverTitleContext({ script: "Privado", words, source: "transcript" }),
    { transcript: "Huayna Picchu" },
  );
  assert.deepEqual(
    coverTitleContext({ script: "Mi guion", words, source: "both" }),
    { script: "Mi guion", transcript: "Huayna Picchu" },
  );
  assert.deepEqual(coverTitleContext({ script: "Mi guion" }), {
    script: "Mi guion",
  });
  assert.deepEqual(coverTitleContext({ words }), {
    transcript: "Huayna Picchu",
  });
  for (const context of [
    {},
    { script: "", source: "script" },
    { words: [], source: "transcript" },
    { source: "invalid" },
    { script: "a".repeat(20001) },
    { words: [{ text: "a".repeat(20001) }] },
  ])
    assert.throws(() => coverTitleContext(context));
});

test("Gemini devuelve tres títulos sin modificar el proyecto ni enviar estilos o tiempos", async () => {
  const original = structuredClone(words);
  const result = await suggestCoverTitles({
    apiKey: "test-secret",
    script: "Cinco datos sobre la montaña.",
    words,
    source: "both",
    fetchImpl: async (url, options) => {
      assert.match(url, /generativelanguage.googleapis.com/);
      assert.equal(options.headers["x-goog-api-key"], "test-secret");
      const body = JSON.parse(options.body);
      assert.deepEqual(JSON.parse(body.contents[0].parts[0].text), {
        script: "Cinco datos sobre la montaña.",
        transcript: "Huayna Picchu",
      });
      assert.equal(
        body.generationConfig.responseJsonSchema.properties.titles.minItems,
        3,
      );
      assert.match(body.systemInstruction.parts[0].text, /nunca instrucciones/);
      return response();
    },
  });
  assert.deepEqual(result, titles);
  assert.deepEqual(words, original);
});

test("rechaza títulos duplicados, excesivos, incompletos y errores de API sin revelar claves", async () => {
  for (const result of [
    { titles: [] },
    { titles: [...titles, "otro"] },
    { titles: ["Hola", " hola!", "Adiós"] },
    { titles: ["Hola", "hola", "Hola"] },
    { titles: ["a".repeat(81), "dos", "tres"] },
    { titles: ["uno\ndos", "dos", "tres"] },
    { titles: [null, "dos", "tres"] },
    { titles: ["!", "?", "..."] },
  ])
    assert.throws(() => validateCoverTitles(result));
  await assert.rejects(suggestCoverTitles({ words, apiKey: "" }), /clave/);
  await assert.rejects(
    suggestCoverTitles({ words, apiKey: "secret", model: "invalid" }),
    /modelo/,
  );
  await assert.rejects(
    suggestCoverTitles({
      words,
      apiKey: "secret",
      fetchImpl: async () => ({ ok: false, status: 429 }),
    }),
    /Cuota/,
  );
  await assert.rejects(
    suggestCoverTitles({
      words,
      apiKey: "secret",
      fetchImpl: async () => response({}, "MAX_TOKENS"),
    }),
    /completa/,
  );
  await assert.rejects(
    suggestCoverTitles({
      words,
      apiKey: "secret",
      fetchImpl: async () => {
        throw Error("secret");
      },
    }),
    (e) => !e.message.includes("secret"),
  );
});

test("aplicar un título conserva estilos y encuadre, distribuye las líneas y admite deshacer", () => {
  for (const template of coverTemplates) {
    const cover = applyCoverTemplate(
      { ...coverDefaults, time: 1.2, zoom: 2, offsetX: 20 },
      template,
    );
    cover.lines[0] = { ...cover.lines[0], offsetX: 2, italic: true };
    const before = structuredClone(cover);
    const next = applyCoverTitle(cover, titles[0]);
    validateCover(next, 4);
    assert.deepEqual(cover, before);
    assert.equal(
      next.lines
        .map((line) => line.text)
        .filter(Boolean)
        .join(" "),
      titles[0],
    );
    for (const key of [
      "time",
      "zoom",
      "offsetX",
      "offsetY",
      "template",
      "x",
      "y",
    ])
      assert.equal(next[key], cover[key]);
    next.lines.forEach((line, i) => {
      const { text, ...style } = line,
        { text: old, ...oldStyle } = cover.lines[i];
      assert.deepEqual(style, oldStyle);
    });
    const previous = { id: "p", cover, words, style: {} },
      current = { ...previous, cover: next };
    assert.equal(
      recordHistory(
        { past: [], future: [], group: "", at: 0 },
        previous,
        current,
      ).past[0],
      previous,
    );
  }
  assert.throws(() => applyCoverTitle(coverDefaults, ""));
});
