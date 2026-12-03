import React, { useState } from "react";
import { Project, fonts } from "./Video";
import { suggestEmphasis } from "./emphasis.mjs";
import { WordStylePanel } from "./WordStylePanel";
import { RangeField, ColorField } from "./ControlFields";

export function EmphasisPanel({
  project,
  disabled,
  onChange,
}: {
  project: Project;
  disabled: boolean;
  onChange: (project: Project) => void;
}) {
  const [proposal, setProposal] = useState<string[] | null>(null);
  const [selected, setSelected] = useState("");
  const [phrase, setPhrase] = useState("");
  const [message, setMessage] = useState("");
  const s = project.style;
  const setStyle = (style: Partial<Project["style"]>) =>
    onChange({ ...project, style: { ...s, ...style } });
  const toggle = (id: string) => {
    setSelected(id);
    if (proposal !== null)
      setProposal(
        proposal.includes(id)
          ? proposal.filter((x) => x !== id)
          : [...proposal, id],
      );
    else
      onChange({
        ...project,
        words: project.words.map((w) =>
          w.id === id ? { ...w, emphasis: !w.emphasis } : w,
        ),
      });
  };
  function markPhrase() {
    const clean = (value: string) =>
      value
        .toLocaleLowerCase("es")
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim();
    const query = clean(phrase).split(/\s+/).filter(Boolean);
    const ids = new Set<string>();
    const tokens = project.words.map((w) => clean(w.text));
    for (let i = 0; query.length && i <= tokens.length - query.length; i++)
      if (query.every((part, j) => tokens[i + j] === part))
        project.words.slice(i, i + query.length).forEach((w) => ids.add(w.id));
    if (proposal !== null) setProposal([...new Set([...proposal, ...ids])]);
    else if (ids.size)
      onChange({
        ...project,
        words: project.words.map((w) =>
          ids.has(w.id) ? { ...w, emphasis: true } : w,
        ),
      });
    setMessage(
      ids.size
        ? `${ids.size} palabras marcadas en las coincidencias.`
        : "No se encontró esa expresión.",
    );
  }
  return (
    <section className="emphasis-panel">
      <h3>Palabras destacadas</h3>
      <fieldset disabled={disabled || !project.words.length}>
        <div className="inline-form">
          <button
            onClick={() => {
              setProposal(suggestEmphasis(project.words));
              setMessage("");
            }}
          >
            Proponer destacados
          </button>
          <button
            onClick={() => {
              setProposal(null);
              onChange({
                ...project,
                words: project.words.map((w) => ({ ...w, emphasis: false })),
              });
            }}
          >
            Quitar destacados
          </button>
        </div>
        {proposal !== null && (
          <div className="emphasis-review" role="status">
            <p>{proposal.length} propuestas</p>
            <button
              onClick={() => {
                const ids = new Set(proposal);
                onChange({
                  ...project,
                  words: project.words.map((w) => ({
                    ...w,
                    emphasis: ids.has(w.id),
                  })),
                });
                setProposal(null);
              }}
            >
              Aplicar selección
            </button>
            <button onClick={() => setProposal(null)}>Cancelar</button>
          </div>
        )}
        <div className="inline-form">
          <input
            aria-label="Palabra o expresión a destacar"
            placeholder="Ej.: Huayna Picchu"
            value={phrase}
            onChange={(e) => setPhrase(e.target.value)}
          />
          <button disabled={!phrase.trim()} onClick={markPhrase}>
            Marcar coincidencias
          </button>
        </div>
        {message && <p role="status">{message}</p>}
        <div
          className="emphasis-transcript"
          aria-label="Selección de palabras destacadas"
        >
          {project.words.map((w) => (
            <button
              key={w.id}
              aria-pressed={
                proposal !== null ? proposal.includes(w.id) : !!w.emphasis
              }
              title={`${w.start.toFixed(2)} s · Cambiar destacado`}
              onClick={() => toggle(w.id)}
            >
              {w.text}
            </button>
          ))}
        </div>
        <p>{project.words.filter((w) => w.emphasis).length} destacadas</p>
        <div className="inline-form">
          <ColorField
            label="Color destacado"
            value={s.emphasisColor ?? s.activeColor}
            onChange={(value) => setStyle({ emphasisColor: value })}
          />
          <RangeField
            label="Tamaño relativo"
            percent
            value={s.emphasisScale ?? 1.12}
            min={0.8}
            max={1.5}
            step={0.01}
            onChange={(value) => setStyle({ emphasisScale: value })}
          />
        </div>
        <label className="emphasis-toggle">
          <input
            type="checkbox"
            checked={!!s.emphasisBackground}
            onChange={(e) =>
              setStyle({
                emphasisBackground: e.target.checked ? "#ffe44b" : undefined,
              })
            }
          />{" "}
          Fondo del destacado
        </label>
        {s.emphasisBackground && (
          <ColorField
            label="Color del fondo"
            value={s.emphasisBackground}
            onChange={(value) => setStyle({ emphasisBackground: value })}
          />
        )}
        <label>
          Fuente destacada
          <select
            value={s.emphasisFontFamily ?? ""}
            onChange={(e) =>
              setStyle({ emphasisFontFamily: e.target.value || undefined })
            }
          >
            <option value="">Fuente del template</option>
            {fonts.map((font) => (
              <option key={font}>{font}</option>
            ))}
          </select>
        </label>
      </fieldset>
      <WordStylePanel
        project={project}
        selected={selected}
        onSelect={setSelected}
        disabled={disabled}
        onChange={(word) =>
          onChange({
            ...project,
            words: project.words.map((w) => (w.id === word.id ? word : w)),
          })
        }
      />
    </section>
  );
}
