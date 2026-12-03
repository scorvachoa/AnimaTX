import React from "react";
import { subtitleTemplates, templateStyle } from "./templates-data.mjs";
import { Project, CaptionText } from "./Video";
import { CustomTemplates } from "./CustomTemplates";
export function Templates({
  project,
  disabled,
  onApply,
}: {
  project: Project;
  disabled: boolean;
  onApply: (style: Project["style"], name: string) => void;
}) {
  return (
    <section className="template-gallery">
      <div className="panel-section-heading">
        <h3>Plantillas de subtítulos</h3>
        <span>9 estilos</span>
      </div>

      <div className="templates-grid">
        {subtitleTemplates.map((t) => {
          const style = templateStyle(t.id, project.width),
            selected = Object.entries(style).every(
              ([key, value]) =>
                project.style[key as keyof Project["style"]] === value,
            );
          return (
            <button
              key={t.id}
              className={`template-card ${selected ? "active" : ""}`}
              disabled={disabled}
              onClick={() => onApply(style, t.name)}
              aria-label={`Aplicar plantilla ${t.name}`}
              aria-pressed={selected}
              title={t.description}
            >
              <div
                className={`template-art preset-${t.id}`}
                style={{ background: "#25282e" }}
              >
                <span className="template-tag">
                  {style.twoLines ? "2 LÍNEAS" : "1 LÍNEA"}
                </span>
                <svg
                  className="template-render"
                  viewBox="0 0 576 250"
                  aria-hidden="true"
                >
                  <foreignObject width="576" height="250">
                    <div
                      style={{ position: "relative", width: 576, height: 250 }}
                    >
                      <CaptionText
                        time={1.8}
                        project={{
                          ...project,
                          width: 576,
                          height: 250,
                          style: {
                            ...templateStyle(t.id, 576),
                            y: 50,
                            wordsPerBlock: 4,
                          },
                          words: [
                            {
                              id: "sample-1",
                              text: "Cada",
                              start: 0,
                              end: 0.5,
                            },
                            {
                              id: "sample-2",
                              text: "viaje",
                              start: 0.5,
                              end: 1,
                              emphasis: true,
                            },
                            {
                              id: "sample-3",
                              text: "tiene",
                              start: 1,
                              end: 1.5,
                            },
                            {
                              id: "sample-4",
                              text: "historia",
                              start: 1.5,
                              end: 2,
                            },
                          ],
                        }}
                      />
                    </div>
                  </foreignObject>
                </svg>
                {selected && <span className="template-check">✓</span>}
              </div>
              <div className="template-info">
                <b>{t.name}</b>
              </div>
            </button>
          );
        })}
      </div>

      <CustomTemplates
        project={project}
        disabled={disabled}
        onApply={onApply}
      />
    </section>
  );
}
