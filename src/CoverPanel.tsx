import { RangeField, ColorField } from "./ControlFields";
import { coverTitlePosition, positionCoverTitle } from "./cover-position.mjs";
import { CoverImageSource } from "./CoverImageSource";
import { CoverTemplateSample } from "./CoverTemplateSample";
import { CoverTitleSuggestions } from "./CoverTitleSuggestions";
import { lineAppearance } from "./text-appearance.mjs";
import { LineTextControls } from "./LineTextControls";
import { getCoverLines, CoverLine, CoverTextRect } from "./cover-lines.mjs";
import React, { useState } from "react";
import { PanelTabs } from "./PanelTabs";
import { Project } from "./Video";
import {
  CaptionBounds,
  positionOffset,
  offsetPosition,
  alignPosition,
  positionBounds,
} from "./caption-position.mjs";
import {
  CoverSettings,
  coverDefaults,
  coverTemplates,
  applyCoverTemplate,
} from "./cover.mjs";
export function CoverPanel({
  project,
  workspaceLayout = false,
  geminiConfigured,
  onConfigureGemini,
  selectedLine,
  onSelectLine,
  disabled,
  onChange,
  safeGuide = false,
  titleBounds = { halfWidth: 20, halfHeight: 5 },
  titleLayout = [],
  section: persistedSection,
  onSectionChange,
}: {
  project: Project;
  workspaceLayout?: boolean;
  geminiConfigured: boolean;
  onConfigureGemini: () => void;
  selectedLine: number[];
  onSelectLine: (index: number | null, additive?: boolean) => void;
  disabled: boolean;
  onChange: (cover: CoverSettings) => void;
  safeGuide?: boolean;
  titleBounds?: CaptionBounds;
  titleLayout?: CoverTextRect[];
  section?: string;
  onSectionChange?: (value: string) => void;
}) {
  const [localSection, setLocalSection] = useState("template");
  const section = persistedSection ?? localSection,
    setSection = onSectionChange ?? setLocalSection;
  const c = { ...coverDefaults, ...project.cover };
  const lines = getCoverLines(c);
  const activeLine =
    selectedLine.filter((index) => index < lines.length).at(-1) ?? null;
  const updateLine = (index: number, patch: Partial<CoverLine>) => {
    const next = lines.map((line, i) =>
      i === index ? { ...line, ...patch } : line,
    );
    onChange({
      ...c,
      lines: next,
      title: next.map((line) => line.text).join("\n"),
    });
  };
  const updateSelection = (patch: Partial<CoverLine>) => {
    const next = lines.map((line, index) =>
      selectedLine.includes(index) ? { ...line, ...patch } : line,
    );
    onChange({
      ...c,
      lines: next,
      title: next.map((line) => line.text).join("\n"),
    });
  };
  const set = (key: keyof CoverSettings, value: unknown) =>
    onChange({ ...c, [key]: value });
  const position = coverTitlePosition(c, titleBounds);
  const setPosition = (next: { x: number; y: number }) =>
    onChange(positionCoverTitle(c, titleBounds, next, safeGuide, titleLayout));
  const positionControl = (axis: "x" | "y") => {
    const labels =
      axis === "x"
        ? ["Izquierda", "Centro", "Derecha"]
        : ["Arriba", "Centro", "Abajo"];
    const offset = positionOffset(axis, position[axis]);
    const bounds = positionBounds(
      safeGuide,
      titleBounds.halfWidth,
      titleBounds.halfHeight,
      position.y,
    );
    const minimum = axis === "x" ? bounds.left - 50 : 50 - bounds.bottom;
    const maximum = axis === "x" ? bounds.right - 50 : 50 - bounds.top;
    const min = Math.min(0, Math.ceil(minimum * 10) / 10);
    const max = Math.max(0, Math.floor(maximum * 10) / 10);
    return (
      <div className="caption-position-control">
        <label>
          {axis === "x" ? "Posición horizontal" : "Posición vertical"}
          <output>
            {offset > 0 ? "+" : ""}
            {offset === 0 ? "0" : offset.toFixed(1)}
          </output>
          <input
            type="range"
            min={min}
            max={max}
            step="0.1"
            value={offset}
            disabled={disabled || !titleLayout.length}
            onChange={(e) =>
              setPosition({
                ...position,
                [axis]: offsetPosition(
                  axis,
                  Math.abs(+e.target.value) <= 0.1 ? 0 : +e.target.value,
                  false,
                ),
              })
            }
            onKeyDown={(e) => {
              if (
                !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
                  e.key,
                )
              )
                return;
              e.preventDefault();
              const delta =
                (e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 1) *
                (e.shiftKey ? 10 : 1);
              setPosition({
                ...position,
                [axis]: offsetPosition(
                  axis,
                  Math.max(min, Math.min(max, offset + delta)),
                  false,
                ),
              });
            }}
            aria-label={
              axis === "x"
                ? "Posición horizontal del título"
                : "Posición vertical del título"
            }
          />
        </label>
        <div className="caption-align-buttons">
          {(["start", "center", "end"] as const).map((alignment, i) => (
            <button
              type="button"
              key={alignment}
              disabled={disabled || !titleLayout.length}
              aria-label={`${labels[i]} ${axis === "x" ? "horizontal" : "vertical"}`}
              onClick={() =>
                setPosition(
                  alignPosition(position, axis, alignment, safeGuide, {
                    halfWidth: titleBounds.halfWidth,
                    halfHeight: titleBounds.halfHeight,
                  }),
                )
              }
            >
              {labels[i]}
            </button>
          ))}
        </div>
      </div>
    );
  };
  const range = (
    key: keyof CoverSettings,
    label: string,
    min: number,
    max: number,
    step = 1,
  ) => (
    <RangeField
      className="cover-field"
      label={label}
      value={Number(c[key])}
      min={min}
      max={max}
      step={step}
      onChange={(value) => set(key, value)}
    />
  );
  return (
    <fieldset className="cover-panel" disabled={disabled}>
      <div
        className="workspace-section"
        hidden={workspaceLayout && section !== "image"}
      >
        <CoverImageSource
          project={project}
          disabled={disabled}
          onChange={onChange}
        />
      </div>
      {!workspaceLayout && (
        <PanelTabs
          label="Opciones de miniatura"
          items={[
            ["template", "Plantilla"],
            ["title", "Título"],
            ["image", "Imagen"],
          ]}
          value={section}
          onChange={setSection}
          panelIds={{
            template: "cover-template",
            title: "cover-title",
            image: "cover-image-controls",
          }}
        />
      )}
      <div
        id="cover-template"
        role="tabpanel"
        aria-label="Plantilla"
        hidden={section !== "template"}
      >
        <div className="cover-template-list">
          {coverTemplates.map((t) => (
            <button
              type="button"
              key={t.id}
              className={`cover-preset-card cover-preset-${t.id}`}
              title={t.description}
              aria-label={`Aplicar portada ${t.name}`}
              aria-pressed={c.template === t.id}
              onClick={() => {
                onSelectLine(null);
                onChange(applyCoverTemplate(c, t));
              }}
            >
              <span className="cover-preset-sample" aria-hidden="true">
                <CoverTemplateSample template={t} />
                <span className="cover-line-count">
                  {t.style.lines?.length}{" "}
                  {t.style.lines?.length === 1 ? "línea" : "líneas"}
                </span>
              </span>
              <span className="cover-preset-name">{t.name}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="add"
          onClick={() => setSection("title")}
        >
          Sugerir títulos con IA →
        </button>
      </div>
      <div
        id="cover-title"
        role="tabpanel"
        aria-label="Título"
        hidden={section !== "title"}
      >
        <CoverTitleSuggestions
          project={project}
          configured={geminiConfigured}
          disabled={disabled}
          onConfigure={onConfigureGemini}
          onApply={(cover) => {
            onSelectLine(null);
            onChange(cover);
          }}
        />
        <div
          className="cover-layer-list"
          role="group"
          aria-label="Textos de miniatura"
        >
          {lines.map((line, i) => (
            <button
              type="button"
              key={i}
              aria-pressed={selectedLine.includes(i)}
              onClick={(event) =>
                onSelectLine(i, event.ctrlKey || event.metaKey)
              }
              title={line.text || "Texto vacío"}
            >
              <span className="cover-layer-number">{i + 1}</span>
              <span>{line.text || "Texto vacío"}</span>
            </button>
          ))}
        </div>
        {activeLine === null ? (
          <div className="cover-selection-empty">Sin selección</div>
        ) : (
          <>
            <div className="cover-selected-heading">
              <strong>
                {selectedLine.length > 1
                  ? selectedLine.length + " textos seleccionados"
                  : "Texto seleccionado"}
              </strong>
              <button
                type="button"
                aria-label="Deseleccionar texto"
                onClick={() => onSelectLine(null)}
              >
                ×
              </button>
            </div>
            {selectedLine.length === 1 && (
              <label className="cover-line-input active">
                <span>Texto</span>
                <input
                  type="text"
                  aria-label={"Texto de línea " + (activeLine + 1)}
                  value={lines[activeLine].text}
                  maxLength={Math.max(
                    0,
                    160 -
                      (lines.length - 1) -
                      lines.reduce(
                        (n, item, index) =>
                          n + (index === activeLine ? 0 : item.text.length),
                        0,
                      ),
                  )}
                  onChange={(event) =>
                    updateLine(activeLine, { text: event.target.value })
                  }
                />
              </label>
            )}
            <div className="settings cover-line-settings">
              <LineTextControls
                staticImage
                second={false}
                lineLabel={"línea " + (activeLine + 1)}
                style={{
                  ...project.style,
                  ...lines[activeLine],
                  ...lineAppearance(lines[activeLine]),
                }}
                onSet={(key, value) => updateSelection({ [key]: value })}
              />
              <button
                type="button"
                onClick={() => updateSelection({ offsetX: 0, offsetY: 0 })}
              >
                Restablecer posición del texto
              </button>
            </div>
          </>
        )}
        <section className="cover-block-settings">
          <h4>Bloque completo</h4>
          <div className="cover-colors">
            <ColorField
              label="Fondo"
              value={c.background}
              onChange={(value) => set("background", value)}
            />
          </div>
          <label className="cover-checkbox">
            <input
              type="checkbox"
              checked={c.textBackground}
              onChange={(e) => set("textBackground", e.target.checked)}
            />{" "}
            Fondo del título
          </label>
          {positionControl("y")}
          {positionControl("x")}
          {safeGuide && (
            <span className="caption-safe-badge">Zona segura activa</span>
          )}
        </section>
      </div>
      <div
        id="cover-image-controls"
        role="tabpanel"
        aria-label="Ajustes de imagen"
        hidden={section !== "image"}
      >
        {range("zoom", "Zoom de imagen", 1, 4, 0.05)}
        {range("offsetX", "Desplazamiento horizontal", -100, 100)}
        {range("offsetY", "Desplazamiento vertical", -100, 100)}
        <button
          type="button"
          onClick={() => onChange({ ...c, zoom: 1, offsetX: 0, offsetY: 0 })}
        >
          Restablecer imagen
        </button>
      </div>
    </fieldset>
  );
}
