import test from "node:test";
import assert from "node:assert/strict";
import { suggestEmphasis, emphasisAppearance } from "../src/emphasis.mjs";
import { templateStyle, subtitleTemplates } from "../src/templates-data.mjs";
import { validateProject } from "../server/validation.mjs";
import { scaleTemplateStyle } from "../src/custom-templates.mjs";

const words = (text) =>
  text
    .split(" ")
    .map((text, i) => ({ id: String(i), text, start: i, end: i + 1 }));
test("propone cifras y nombres compuestos, evitando artículos y sin modificar palabras", () => {
  for (const text of [
    "Visita Huayna Picchu en un viaje por la historia.",
    "Visita Huayna Picchu y descubre estos 5 datos sobre la montaña.",
    "Huayna Picchu es un lugar para visitar.",
    "Estos 5 datos sobre la montaña te van a sorprender.",
  ]) {
    const input = words(text),
      before = structuredClone(input);
    const selected = suggestEmphasis(input);
    assert.ok(selected.length > 0);
    assert.deepEqual(input, before);
    const result = input
      .filter((w) => selected.includes(w.id))
      .map((w) => w.text);
    if (text.includes("Picchu")) {
      assert.ok(result.includes("Huayna"));
      assert.ok(result.includes("Picchu"));
    } else assert.ok(result.includes("5"));
    assert.ok(!result.includes("la") && !result.includes("en"));
    assert.deepEqual(suggestEmphasis(input), selected);
  }
  assert.deepEqual(suggestEmphasis([]), []);
  assert.deepEqual(suggestEmphasis(words("y de la en")), []);
});
test("el destacado mantiene su identidad durante toda la frase y los ajustes manuales tienen prioridad", () => {
  const style = templateStyle("editorial", 576),
    word = { ...words("viaje")[0], emphasis: true };
  const result = emphasisAppearance(word, style, 60);
  assert.equal(result.color, style.emphasisColor);
  assert.equal(result.fontSize, 60 * style.emphasisScale);
  assert.equal(
    emphasisAppearance({ ...word, emphasis: false }, style, 60).color,
    undefined,
  );
  assert.deepEqual(
    emphasisAppearance(
      {
        ...word,
        style: { color: "#123456", fontSize: 72, fontFamily: "Impact" },
      },
      style,
      60,
    ),
    { color: "#123456", fontSize: 72, fontFamily: "Impact" },
  );
  assert.equal(emphasisAppearance(word, style, 180).fontSize, 180);
});
test("destacados se guardan con proyectos y plantillas personales, validan límites y conservan tiempos", () => {
  const input = words("Una historia inolvidable.").map((w) => ({
    ...w,
    emphasis: true,
  }));
  for (const t of subtitleTemplates) {
    const style = templateStyle(t.id, 576);
    const project = JSON.parse(
      JSON.stringify({ duration: 3, words: input, style }),
    );
    assert.doesNotThrow(() => validateProject(project));
    const scaled = scaleTemplateStyle({ width: 576, style }, 1080);
    assert.equal(scaled.emphasisScale, style.emphasisScale);
    assert.equal(scaled.emphasisColor, style.emphasisColor);
    assert.deepEqual(project.words, input);
  }
  for (const bad of [
    { emphasisScale: 7 },
    { emphasisScale: NaN },
    { emphasisColor: "red" },
    { emphasisBackground: "bad" },
    { emphasisFontFamily: "unknown" },
  ])
    assert.throws(() =>
      validateProject({
        duration: 3,
        words: input,
        style: { ...templateStyle("minimal", 576), ...bad },
      }),
    );
  assert.throws(() =>
    validateProject({
      duration: 3,
      words: [{ ...input[0], emphasis: "true" }],
      style: templateStyle("minimal", 576),
    }),
  );
});
