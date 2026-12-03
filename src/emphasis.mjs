const normalize = (text) =>
  text
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
const stop = new Set(
  "visita descubre conoce explora viaja aprende estos estas a al algo ante antes asi aunque bajo cada como con contra cual cuando de del desde donde dos el ella en entre era es esa ese eso esta este esto fue ha hasta hay la las le les lo los mas me mi muy ni no nos o otro para pero por porque que quien se sin sobre son su sus te tiene todo tu un una uno unos unas y ya the of and to in is it for on with you your this that".split(
    " ",
  ),
);
const important = new Set(
  "datos dato secreto secretos increible sorprendente peligro peligroso muerte altura metros kilometros historia descubre imprescindible unico mejor nunca siempre primero segundo tercero primero gratis record millones mil".split(
    " ",
  ),
);

// Local, deterministic suggestions. Names and numbers take precedence over long content words.
export function suggestEmphasis(words) {
  const selected = new Set();
  let sentence = [];
  const finish = () => {
    const groups = [];
    for (let i = 0; i < sentence.length; i++) {
      const w = sentence[i],
        key = normalize(w.text);
      if (!key || stop.has(key)) continue;
      const proper =
        /^\p{Lu}/u.test(w.text) &&
        /\p{Ll}/u.test(w.text) &&
        (i > 0 || /^\p{Lu}\p{Ll}/u.test(sentence[i + 1]?.text ?? ""));
      const group = [w];
      if (proper)
        while (
          i + 1 < sentence.length &&
          /^\p{Lu}\p{Ll}/u.test(sentence[i + 1].text) &&
          !stop.has(normalize(sentence[i + 1].text))
        )
          group.push(sentence[++i]);
      const score = /\d/u.test(key)
        ? 5
        : proper
          ? 4
          : important.has(key)
            ? 3
            : key.length >= 7
              ? 1
              : 0;
      if (score) groups.push({ group, score });
    }
    const budget = Math.max(1, Math.ceil(sentence.length * 0.22));
    let count = 0;
    for (const { group } of groups.sort((a, b) => b.score - a.score)) {
      if (count && count + group.length > budget) continue;
      for (const w of group) selected.add(w.id);
      count += group.length;
      if (count >= budget) break;
    }
    sentence = [];
  };
  words.forEach((w, i) => {
    sentence.push(w);
    if (
      /[.!?…]$/.test(w.text) ||
      sentence.length >= 30 ||
      (words[i + 1]?.start ?? w.end) - w.end > 0.8
    )
      finish();
  });
  finish();
  return [...selected];
}

export function emphasisAppearance(word, style, size) {
  return {
    color:
      word.style?.color ??
      (word.emphasis ? (style.emphasisColor ?? style.activeColor) : undefined),
    fontFamily:
      word.style?.fontFamily ??
      (word.emphasis ? style.emphasisFontFamily : undefined),
    fontSize:
      word.style?.fontSize ??
      (word.emphasis
        ? Math.min(180, Math.max(16, size * (style.emphasisScale ?? 1.12)))
        : undefined),
  };
}
