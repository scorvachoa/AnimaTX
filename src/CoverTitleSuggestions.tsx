import React, { useEffect, useRef, useState } from "react";
import { Project } from "./Video";
import { CoverSettings, coverDefaults, applyCoverTitle } from "./cover.mjs";
import { readApiResponse } from "./api-response.mjs";

export function CoverTitleSuggestions({
  project,
  configured,
  disabled,
  onConfigure,
  onApply,
}: {
  project: Project;
  configured: boolean;
  disabled: boolean;
  onConfigure: () => void;
  onApply: (cover: CoverSettings) => void;
}) {
  const [source, setSource] = useState("both");
  const [titles, setTitles] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const hasScript = !!project.script?.trim(),
    hasTranscript = project.words.some((w) => w.text.trim());
  const context = JSON.stringify([
    project.id,
    project.script,
    project.words.map((w) => w.text),
    source,
  ]);
  useEffect(() => {
    request.current?.abort();
    setTitles([]);
    setError("");
    setPending(false);
    return () => request.current?.abort();
  }, [context]);
  async function generate() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError("");
    setTitles([]);
    try {
      const response = await fetch("/api/gemini/cover-titles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ project, source }),
      });
      const data = await readApiResponse(response);
      if (!controller.signal.aborted) {
        if (
          !Array.isArray(data.titles) ||
          data.titles.length !== 3 ||
          data.titles.some((t: unknown) => typeof t !== "string")
        )
          throw Error("La IA no devolvió tres títulos válidos.");
        setTitles(data.titles);
      }
    } catch (e) {
      if (!controller.signal.aborted) setError((e as Error).message);
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }
  const missing =
    source === "script"
      ? !hasScript
      : source === "transcript"
        ? !hasTranscript
        : !hasScript && !hasTranscript;
  return (
    <section
      className="cover-ai-titles"
      aria-label="Títulos de miniatura con IA"
    >
      <div className="cover-ai-heading">
        <h3>Tres ideas para tu miniatura</h3>
        <span>IA · Gemini</span>
      </div>
      <label>
        Contenido de referencia
        <select
          value={source}
          disabled={disabled || pending}
          onChange={(e) => setSource(e.target.value)}
        >
          <option value="both">Guion y/o transcripción disponibles</option>
          <option value="script" disabled={!hasScript}>
            Solo guion{!hasScript ? " (sin contenido)" : ""}
          </option>
          <option value="transcript" disabled={!hasTranscript}>
            Solo transcripción{!hasTranscript ? " (sin contenido)" : ""}
          </option>
        </select>
      </label>
      {!configured ? (
        <button type="button" disabled={disabled} onClick={onConfigure}>
          Configurar Gemini
        </button>
      ) : (
        <button
          type="button"
          disabled={disabled || pending || missing}
          onClick={generate}
        >
          {pending
            ? "Generando tres títulos…"
            : titles.length
              ? "Generar otras 3 ideas"
              : "Sugerir 3 títulos con IA"}
        </button>
      )}
      <div aria-live="polite">
        {pending && <p>Gemini está preparando las sugerencias…</p>}
        {titles.length > 0 && (
          <ol className="cover-title-suggestions">
            {titles.map((title) => (
              <li key={title}>
                <span>{title}</span>
                <button
                  type="button"
                  disabled={disabled || pending}
                  onClick={() =>
                    onApply(
                      applyCoverTitle(
                        { ...coverDefaults, ...project.cover },
                        title,
                      ),
                    )
                  }
                >
                  Usar título
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
