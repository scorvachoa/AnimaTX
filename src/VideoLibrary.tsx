import React, { useState } from "react";
import { Project } from "./Video";
import { ProjectPoster } from "./ProjectPoster";
import {
  libraryProjects,
  libraryStatus,
  libraryDuration,
} from "./video-library.mjs";
import type { Workspace } from "./workspaces.mjs";

export function VideoLibrary({
  projects,
  current,
  loading,
  busy,
  error,
  message,
  onUpload,
  onOpen,
  onDelete,
}: {
  projects: Project[];
  current: Project | null;
  loading: boolean;
  busy: boolean;
  error: string;
  message: string;
  onUpload: () => void;
  onOpen: (project: Project, workspace?: Workspace) => void;
  onDelete: (project: Project) => void;
}) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all");
  const items = libraryProjects(projects, current, query, filter);
  const total = libraryProjects(projects, current).length;
  return (
    <main className="video-library" aria-label="Historial de videos">
      <div className="library-heading">
        <div>
          <h1>Mis videos</h1>
        </div>
        <span className="library-count">
          {total} {total === 1 ? "video" : "videos"}
        </span>
      </div>
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
      {busy && message && (
        <p className="status" role="status">
          {message}
        </p>
      )}
      <div className="library-toolbar">
        <label className="library-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            aria-label="Buscar videos"
            placeholder="Buscar por nombre o título…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div
          className="library-filters"
          role="group"
          aria-label="Filtrar historial"
        >
          {[
            ["all", "Todos"],
            ["subtitles", "Con subtítulos"],
            ["thumbnail", "Con miniatura"],
            ["exported", "Exportados"],
          ].map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {loading ? (
        <div className="library-loading" role="status">
          Cargando tus videos…
        </div>
      ) : items.length ? (
        <div className="library-grid">
          {items.map((project) => {
            const status = libraryStatus(project);
            const date =
              project.library?.lastOpenedAt ?? project.library?.updatedAt;
            return (
              <article className="library-card" key={project.id}>
                <button
                  type="button"
                  className="library-card-preview"
                  disabled={busy}
                  onClick={() => onOpen(project)}
                  aria-label={`Abrir ${project.name}`}
                >
                  <ProjectPoster project={project} />
                  <span className="library-play" aria-hidden="true">
                    ▶
                  </span>
                  <span className="library-duration">
                    {libraryDuration(project.duration)}
                  </span>
                  {status.exported && (
                    <span className="library-exported">MP4 listo</span>
                  )}
                </button>
                <div className="library-card-body">
                  <h2 title={project.name}>{project.name}</h2>
                  <p className="library-date">
                    {date && Number.isFinite(Date.parse(date)) ? (
                      <time dateTime={date}>
                        {project.library?.lastOpenedAt ? "Abierto" : "Editado"}{" "}
                        {new Intl.DateTimeFormat("es-PE", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "America/Lima",
                        }).format(new Date(date))}
                      </time>
                    ) : (
                      "Proyecto local"
                    )}
                  </p>
                  <div className="library-tags">
                    <span
                      className={`library-tag ${status.subtitles ? "has-subtitles" : "is-empty"}`}
                    >
                      {status.subtitles ? "✓ Con subtítulos" : "Sin subtítulos"}
                    </span>
                    <span
                      className={`library-tag ${status.thumbnail ? "has-thumbnail" : "is-empty"}`}
                    >
                      {status.thumbnail ? "✓ Con miniatura" : "Sin miniatura"}
                    </span>
                  </div>
                  <div className="library-card-actions">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onOpen(project)}
                    >
                      Editar video
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onOpen(project, "thumbnail")}
                    >
                      Miniatura
                    </button>
                    {project.library?.exportUrl && (
                      <a
                        href={project.library.exportUrl}
                        download
                        title="Descargar la última exportación guardada"
                      >
                        ↓ MP4
                      </a>
                    )}
                    <button
                      type="button"
                      className="library-delete"
                      disabled={busy}
                      aria-label={`Eliminar proyecto ${project.name}`}
                      onClick={() => onDelete(project)}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="library-empty">
          <span aria-hidden="true">▣</span>
          <h2>
            {total
              ? "No hay videos que coincidan"
              : "Tu próxima historia empieza aquí"}
          </h2>
          {!total && (
            <button
              type="button"
              className="primary"
              disabled={busy}
              onClick={onUpload}
            >
              ＋ Subir video
            </button>
          )}
        </div>
      )}
    </main>
  );
}
