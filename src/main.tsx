import { VideoLibrary } from "./VideoLibrary";
import { AppIcon } from "./AppIcon";
import type { CoverTextRect } from "./cover-lines.mjs";
import { CoverTimeline } from "./CoverTimeline";
import {
  workspaceRoute,
  parseWorkspaceRoute,
  workspaceSnapshot,
  workspaceChanged,
  Workspace,
} from "./workspaces.mjs";
import { toggleCoverSelection } from "./cover-lines.mjs";
import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
  useLayoutEffect,
} from "react";
import type { CaptionBounds } from "./caption-position.mjs";
import { createRoot } from "react-dom/client";
import { Player, PlayerRef } from "@remotion/player";
import { CaptionVideo, Project, Word } from "./Video";
import "./style.css";
import "./studio.css";
import { CaptionSyncControl } from "./CaptionSyncControl";
import { useProjectUi } from "./useProjectUi";
import { PanelTabs } from "./PanelTabs";
import { StylePanel } from "./StylePanel";
import { GeminiPanel } from "./GeminiPanel";
import { GeminiSettings } from "./GeminiSettings";
import { GeminiControls } from "./GeminiControls";
import { ScriptPanel } from "./ScriptPanel";
import { EmphasisPanel } from "./EmphasisPanel";
import { Templates } from "./templates";
import { Timeline } from "./Timeline";
import { ThemeSelector } from "./ThemeSelector";
import { CoverPanel } from "./CoverPanel";
import {
  CoverPreview,
  CoverPreviewHandle,
  CoverDownloadState,
} from "./CoverPreview";
import { DeleteProjectModal } from "./DeleteProjectModal";
import { PreviewOverlay } from "./PreviewOverlay";
import { PreviewViewport } from "./PreviewViewport";
import { SubtitleFiles } from "./SubtitleFiles";
import { applyImportedSubtitles } from "./subtitle-files.mjs";
import { CaptionBlocksPanel } from "./CaptionBlocksPanel";
import "./themes.css";
import "./ui.css";
import { recordHistory, History } from "./project-history.mjs";
import { readApiResponse } from "./api-response.mjs";
import { insertWordAt } from "./insert-word.mjs";
async function api(url: string, options?: RequestInit) {
  const r = await fetch("/api" + url, options);
  return readApiResponse(r);
}
const json = (body: unknown) => ({
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
function App() {
  const [confirmation, setConfirmation] = useState<{
    name: string;
    title: string;
    description: string;
    confirmLabel: string;
    pendingLabel: string;
    destructive: boolean;
    onConfirm: () => Promise<void>;
    onAlternate?: () => Promise<void>;
    alternateLabel?: string;
  } | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [showGeminiSettings, setShowGeminiSettings] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  useEffect(() => {
    fetch("/api/gemini/config")
      .then((r) => r.json())
      .then((c) => setGeminiConfigured(!!c.configured))
      .catch(() => {});
  }, []);
  const [home, setHome] = useState(
    () => !parseWorkspaceRoute(window.location.hash),
  );
  const [projectsLoading, setProjectsLoading] = useState(true);
  const libraryUpload = useRef<HTMLInputElement>(null);
  const [projects, setProjects] = useState<Project[]>([]),
    [p, setP] = useState<Project | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [download, setDownload] = useState(""),
    [dirty, setDirty] = useState(false),
    [language, setLanguage] = useState("es");
  const [workspace, setWorkspace] = useState<Workspace>(
    () => parseWorkspaceRoute(window.location.hash)?.workspace ?? "subtitles",
  );
  const inspector = useRef<HTMLElement>(null);
  const workspaceHost = useRef<HTMLElement>(null);
  const workspaceScroll = useRef<Record<string, number>>({});
  const inspectorScroll = useRef<Record<string, number>>({});
  const [panel, setPanel] = useState("text");
  const { ui: editorUi, set: setEditorUi } = useProjectUi(p?.id);
  const { styleTab, subtitleTab } = editorUi;
  const setStyleTab = (value: string) => setEditorUi("styleTab", value);
  const setSubtitleTab = (value: string) => setEditorUi("subtitleTab", value);
  const [guideEnabled, setGuideEnabled] = useState(false);
  const [coverGuideEnabled, setCoverGuideEnabled] = useState(false);
  const coverPreview = useRef<CoverPreviewHandle>(null);
  const [coverDownload, setCoverDownload] = useState<CoverDownloadState>({
    ready: false,
    exporting: false,
  });
  useEffect(() => {
    setCoverDownload({ ready: false, exporting: false });
  }, [p?.id]);
  function selectCoverSection(value: string) {
    setEditorUi("coverSection", value);
  }
  const [selectedCoverLine, setSelectedCoverLine] = useState<number[]>([]);
  useEffect(() => {
    setSelectedCoverLine([]);
  }, [p?.id, p?.cover?.template]);
  const selectCoverLine = (index: number | null, additive = false) => {
    setSelectedCoverLine((current) =>
      toggleCoverSelection(current, index, additive),
    );
    if (index !== null) {
      setEditorUi("coverSection", "title");
    }
  };
  const [coverTitleBounds, setCoverTitleBounds] = useState<CaptionBounds>({
    halfWidth: 20,
    halfHeight: 5,
  });
  const measureCoverTitle = useCallback(
    (next: CaptionBounds, layout: CoverTextRect[]) => {
      setCoverTitleBounds((current) =>
        JSON.stringify(current) === JSON.stringify(next) ? current : next,
      );
      setCoverTitleLayout((current) =>
        JSON.stringify(current) === JSON.stringify(layout) ? current : layout,
      );
    },
    [],
  );
  const [coverTitleLayout, setCoverTitleLayout] = useState<CoverTextRect[]>([]);
  const [captionBounds, setCaptionBounds] = useState<CaptionBounds>({
    halfWidth: 25,
    halfHeight: 5,
  });
  const measureCaption = useCallback((next: CaptionBounds) => {
    setCaptionBounds((current) =>
      (["left", "right", "top", "bottom"] as const).some(
        (key) => Math.abs((current[key] ?? 0) - (next[key] ?? 0)) > 0.1,
      ) ||
      Math.abs(current.halfWidth - next.halfWidth) > 0.25 ||
      Math.abs(current.halfHeight - next.halfHeight) > 0.25
        ? next
        : current,
    );
  }, []);
  const safeGuide =
    guideEnabled && !!p && Math.abs(p.width / p.height - 9 / 16) < 0.002;
  useEffect(() => {
    setCaptionBounds({ halfWidth: 25, halfHeight: 5 });
  }, [p?.id]);
  const history = useRef<History>({ past: [], future: [], group: "", at: 0 });
  const coverHistory = useRef<History>({
    past: [],
    future: [],
    group: "",
    at: 0,
  });
  const activeHistory = workspace === "thumbnail" ? coverHistory : history;
  const [historyVersion, setHistoryVersion] = useState(0),
    [saveStatus, setSaveStatus] = useState("saved");
  const projectRef = useRef(p);
  projectRef.current = p;
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve());
  const accessQueue = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    if (home || !p) return;
    const id = p.id;
    accessQueue.current = accessQueue.current
      .then(async () => {
        const { lastOpenedAt } = await api(`/projects/${id}/open`, {
          method: "POST",
        });
        setProjects((items) =>
          items.map((item) =>
            item.id === id
              ? {
                  ...item,
                  library: {
                    ...item.library,
                    updatedAt: item.library?.updatedAt ?? lastOpenedAt,
                    lastOpenedAt,
                  },
                }
              : item,
          ),
        );
      })
      .catch((error) => setError((error as Error).message));
  }, [home, p?.id]);
  useEffect(() => {
    history.current = { past: [], future: [], group: "", at: 0 };
    coverHistory.current = { past: [], future: [], group: "", at: 0 };
    setHistoryVersion((n) => n + 1);
    setSaveStatus("saved");
  }, [p?.id]);
  const [textEditRequest, setTextEditRequest] = useState<{ id: string } | null>(
    null,
  );
  const wordInputs = useRef(new Map<string, HTMLInputElement>());
  useEffect(() => {
    setTextEditRequest(null);
  }, [p?.id]);
  useEffect(() => {
    if (panel !== "text" || !textEditRequest) return;
    const input = wordInputs.current.get(textEditRequest.id);
    if (input) {
      input.focus({ preventScroll: true });
      input.select();
      input
        .closest(".word")
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [panel, subtitleTab, textEditRequest]);
  const player = useRef<PlayerRef>(null);
  const coverPlayer = useRef<PlayerRef>(null);
  function navigateWorkspace(next: Workspace, id = projectRef.current?.id) {
    setHome(false);
    if (projectRef.current && inspector.current)
      inspectorScroll.current[projectRef.current.id + ":" + workspace] =
        inspector.current.scrollTop;
    if (projectRef.current && workspaceHost.current)
      workspaceScroll.current[projectRef.current.id + ":" + workspace] =
        workspaceHost.current.scrollTop;
    player.current?.pause();
    coverPlayer.current?.pause();
    setWorkspace(next);
    if (id && window.location.hash !== workspaceRoute(id, next))
      window.history.pushState(null, "", workspaceRoute(id, next));
  }
  useLayoutEffect(() => {
    if (workspaceHost.current)
      workspaceHost.current.scrollTop =
        workspaceScroll.current[(p?.id ?? "") + ":" + workspace] ?? 0;
    if (inspector.current)
      inspector.current.scrollTop =
        inspectorScroll.current[(p?.id ?? "") + ":" + workspace] ?? 0;
  }, [workspace, p?.id]);
  useEffect(() => {
    if (busy) {
      player.current?.pause();
      coverPlayer.current?.pause();
    }
  }, [busy]);
  useEffect(() => {
    const togglePlayback = (event: KeyboardEvent) => {
      const playback =
        workspace === "thumbnail" ? coverPlayer.current : player.current;
      if (
        !p ||
        home ||
        !playback ||
        (workspace === "thumbnail" &&
          projectRef.current?.cover?.source === "image") ||
        busy ||
        event.code !== "Space" ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey ||
        event.isComposing ||
        showGeminiSettings ||
        document.querySelector("dialog[open]")
      )
        return;
      const target = event.target instanceof Element ? event.target : null;
      if (
        target?.closest(
          'input,textarea,select,button,a,summary,[role="tab"],[contenteditable]:not([contenteditable="false"]),[role="textbox"]',
        )
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) playback.toggle();
    };
    window.addEventListener("keydown", togglePlayback, true);
    return () => window.removeEventListener("keydown", togglePlayback, true);
  }, [p?.id, showGeminiSettings, busy, workspace, home]);
  useEffect(() => {
    api("/projects")
      .then(setProjects)
      .catch((e) => setError(e.message))
      .finally(() => setProjectsLoading(false));
  }, []);
  const edit = (next: Project) => {
    const subtitleChanged = workspaceChanged(
      projectRef.current,
      next,
      "subtitles",
    );
    if (subtitleChanged)
      history.current = recordHistory(
        history.current,
        projectRef.current,
        next,
      );
    if (workspaceChanged(projectRef.current, next, "thumbnail"))
      coverHistory.current = recordHistory(
        coverHistory.current,
        projectRef.current,
        next,
      );
    setHistoryVersion((n) => n + 1);
    projectRef.current = next;
    setP(next);
    setDirty(true);
    if (subtitleChanged) setDownload("");
  };
  async function save() {
    const snapshot = projectRef.current;
    if (!snapshot) return;
    setSaveStatus("saving");
    const action = saveQueue.current
      .catch(() => {})
      .then(() =>
        api(
          "/projects/" + snapshot.id,
          json({ ...snapshot, cover: snapshot.cover ?? null }),
        ),
      );
    saveQueue.current = action;
    const saved = await action;
    setProjects((list) => [saved, ...list.filter((x) => x.id !== saved.id)]);
    if (JSON.stringify(projectRef.current) === JSON.stringify(snapshot)) {
      setDirty(false);
      setSaveStatus("saved");
    }
    return saved;
  }
  async function goHome(push = true) {
    player.current?.pause();
    coverPlayer.current?.pause();
    setHome(true);
    if (push && window.location.hash !== "#/history")
      window.history.pushState(null, "", "#/history");
    setProjectsLoading(true);
    try {
      if (projectRef.current && dirty) await save();
      await accessQueue.current;
      setProjects(await api("/projects"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProjectsLoading(false);
    }
  }
  function undoProject() {
    if (busy || !projectRef.current || !activeHistory.current.past.length)
      return;
    const current = projectRef.current,
      next = workspaceSnapshot(
        current,
        activeHistory.current.past.at(-1)!,
        workspace,
      );
    activeHistory.current = {
      past: activeHistory.current.past.slice(0, -1),
      future: [current, ...activeHistory.current.future],
      group: "",
      at: 0,
    };
    projectRef.current = next;
    setP(next);
    setDirty(true);
    if (workspace === "subtitles") setDownload("");
    setHistoryVersion((n) => n + 1);
  }
  function redoProject() {
    if (busy || !projectRef.current || !activeHistory.current.future.length)
      return;
    const current = projectRef.current,
      next = workspaceSnapshot(
        current,
        activeHistory.current.future[0],
        workspace,
      );
    activeHistory.current = {
      past: [...activeHistory.current.past, current],
      future: activeHistory.current.future.slice(1),
      group: "",
      at: 0,
    };
    projectRef.current = next;
    setP(next);
    setDirty(true);
    setDownload("");
    setHistoryVersion((n) => n + 1);
  }
  useEffect(() => {
    if (!p || !dirty || busy) return;
    setSaveStatus("pending");
    const timer = setTimeout(() => {
      save().catch(() => setSaveStatus("error"));
    }, 1500);
    return () => clearTimeout(timer);
  }, [p, dirty, busy]);
  useEffect(() => {
    const protect = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [dirty]);
  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (
        !(event.ctrlKey || event.metaKey) ||
        event.altKey ||
        event.isComposing ||
        showGeminiSettings ||
        home
      )
        return;
      const key = event.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      if (
        event.target instanceof Element &&
        event.target.closest(".personal-templates,.gemini-settings")
      )
        return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      if (!event.repeat) {
        if (key === "y" || event.shiftKey) redoProject();
        else undoProject();
      }
    };
    window.addEventListener("keydown", keyboard, true);
    return () => window.removeEventListener("keydown", keyboard, true);
  }, [p, busy, showGeminiSettings, historyVersion, workspace, home]);
  function openProject(item: Project, nextWorkspace: Workspace = "subtitles") {
    if (projectRef.current?.id === item.id) {
      navigateWorkspace(nextWorkspace, item.id);
      return;
    }
    const open = () => {
      setP(item);
      projectRef.current = item;
      setDirty(false);
      setDownload("");
      setError("");
      setPanel("text");
      navigateWorkspace(nextWorkspace, item.id);
    };
    if (dirty) {
      setConfirmation({
        name: item.name,
        title: "¿Abrir otro proyecto?",
        description: "Hay cambios pendientes en el proyecto actual.",
        confirmLabel: "Guardar y abrir",
        pendingLabel: "Guardando…",
        destructive: false,
        onConfirm: async () => {
          await save();
          open();
        },
        alternateLabel: "Descartar y abrir",
        onAlternate: async () => {
          await saveQueue.current.catch(() => {});
          open();
        },
      });
    } else open();
  }
  useEffect(() => {
    const applyRoute = () => {
      if (["", "#/", "#/history"].includes(window.location.hash)) {
        void goHome(false);
        return;
      }
      const route = parseWorkspaceRoute(window.location.hash);
      if (!route) return;
      const current = projectRef.current;
      if (current?.id === route.id) {
        navigateWorkspace(route.workspace, route.id);
        return;
      }
      const item = projects.find((project) => project.id === route.id);
      if (!item) return;
      if (current && (busy || dirty))
        window.history.replaceState(
          null,
          "",
          workspaceRoute(current.id, workspace),
        );
      if (!busy) openProject(item, route.workspace);
    };
    if (!projectRef.current && parseWorkspaceRoute(window.location.hash))
      applyRoute();
    window.addEventListener("hashchange", applyRoute);
    return () => window.removeEventListener("hashchange", applyRoute);
  }, [projects, busy, dirty, workspace]);
  function requestTranscription() {
    if (!p || busy) return;
    if (!p.words.length) {
      void job("transcribe");
      return;
    }
    setConfirmation({
      name: p.name,
      title: "¿Volver a transcribir?",
      description:
        "Se reemplazarán los subtítulos actuales. Podrás deshacer el resultado durante esta sesión.",
      confirmLabel: "Transcribir",
      pendingLabel: "Iniciando…",
      destructive: true,
      onConfirm: async () => {
        void job("transcribe");
      },
    });
  }
  async function deleteProject(item: Project) {
    if (busy) throw Error("Espera a que termine la operación en curso.");
    setBusy(true);
    setError("");
    try {
      await saveQueue.current.catch(() => {});
      await api(`/projects/${item.id}`, { method: "DELETE" });
      setProjects((list) => list.filter((project) => project.id !== item.id));
      if (projectRef.current?.id === item.id) {
        projectRef.current = null;
        setP(null);
        setDirty(false);
        setDownload("");
        setSaveStatus("saved");
      }
      setMessage("Proyecto eliminado.");
    } catch (e) {
      setError((e as Error).message);
      throw e;
    } finally {
      setBusy(false);
    }
  }
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    setMessage("Preparando video…");
    try {
      // Finish pending edits before replacing the active project. A failed
      // save aborts the upload and leaves the current project available.
      if (projectRef.current && dirty) await save();
      const body = new FormData();
      body.append("video", file);
      const project = await api("/projects", { method: "POST", body });
      projectRef.current = project;
      setP(project);
      navigateWorkspace("subtitles", project.id);
      setPanel("text");
      setProjects((l) => [project, ...l]);
      setDirty(false);
      setDownload("");
      setMessage("Video listo. Genera los subtítulos para empezar.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [cancellingJob, setCancellingJob] = useState(false);
  async function cancelActiveJob() {
    if (!activeJobId || cancellingJob) return;
    setCancellingJob(true);
    try {
      await api("/jobs/" + activeJobId + "/cancel", { method: "POST" });
    } catch (error) {
      setError((error as Error).message);
      setCancellingJob(false);
    }
  }
  async function job(action: string) {
    if (!p) return;
    setBusy(true);
    setError("");
    setDownload("");
    setMessage("En cola · esperando recursos…");
    setCancellingJob(false);
    try {
      await save();
      const { id } = await api(`/projects/${p.id}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language }),
      });
      setActiveJobId(id);
      while (true) {
        const j = await api("/jobs/" + id);
        setMessage(j.message);
        if (j.status === "error") throw Error(j.message);
        if (j.status === "cancelled") break;
        if (j.status === "done") {
          if (j.project) {
            edit(j.project);
            setProjects((l) => [j.project, ...l.filter((x) => x.id !== p.id)]);
          }
          if (j.url) setDownload(j.url);
          break;
        }
        await new Promise((r) => setTimeout(r, 900));
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      setActiveJobId(null);
      setCancellingJob(false);
    }
  }
  function addWord(index: number, referenceId?: string) {
    if (!p || busy) return;
    try {
      const result = insertWordAt(
        p.words,
        index,
        p.duration,
        crypto.randomUUID(),
        referenceId,
      );
      player.current?.pause();
      edit({ ...p, words: result.words });
      setSubtitleTab("text");
      setTextEditRequest({ id: result.word.id });
      setError("");
      setMessage(
        result.adjustedId
          ? "Palabra insertada. Se repartió el tiempo con una palabra vecina."
          : "Palabra insertada.",
      );
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function updateWord(id: string, patch: Partial<Word>) {
    if (p)
      edit({
        ...p,
        words: p.words.map((w) => (w.id === id ? { ...w, ...patch } : w)),
      });
  }
  return (
    <>
      <header className="studio-header">
        <a
          className="brand"
          href="#/history"
          onClick={(event) => {
            event.preventDefault();
            void goHome();
          }}
        >
          <span>✦</span> AnimaTX
        </a>
        <div className="header-project">
          <span className="local-dot" />{" "}
          {home ? "Historial de videos" : (p?.name ?? "Nuevo proyecto")}{" "}
          <small role="status">
            {saveStatus === "error"
              ? "No se pudo guardar: revisa los tiempos"
              : saveStatus === "saving"
                ? "Guardando…"
                : dirty
                  ? "Guardado automático pendiente"
                  : "Guardado local ✓"}
          </small>
        </div>
        <div className="header-actions">
          <ThemeSelector />
          {home && (
            <label
              className={`primary library-new-video ${busy ? "disabled" : ""}`}
              role="button"
              tabIndex={busy ? -1 : 0}
              aria-disabled={busy}
              onKeyDown={(event) => {
                if (!busy && (event.key === "Enter" || event.key === " ")) {
                  event.preventDefault();
                  libraryUpload.current?.click();
                }
              }}
            >
              ＋ Nuevo video
              <input
                ref={libraryUpload}
                type="file"
                accept="video/*"
                disabled={busy}
                hidden
                onChange={(event) => {
                  void upload(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
          )}
          {p && !home && (
            <>
              <button
                title="Deshacer (Ctrl + Z)"
                aria-label="Deshacer cambio"
                disabled={busy || !activeHistory.current.past.length}
                onClick={undoProject}
              >
                ↶
              </button>
              <button
                title="Rehacer (Ctrl + Y)"
                aria-label="Rehacer cambio"
                disabled={busy || !activeHistory.current.future.length}
                onClick={redoProject}
              >
                ↷
              </button>
            </>
          )}
          {p && !home && (
            <>
              <button
                disabled={busy || !dirty}
                onClick={() =>
                  save()
                    .then(() => setMessage("Proyecto guardado"))
                    .catch((e) => setError(e.message))
                }
              >
                {dirty ? "Guardar cambios" : "Guardado ✓"}
              </button>
              {workspace === "subtitles" && (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => job("export")}
                >
                  Exportar video
                </button>
              )}
              {workspace === "thumbnail" && (
                <button
                  type="button"
                  className="primary"
                  disabled={
                    busy || !coverDownload.ready || coverDownload.exporting
                  }
                  onClick={() => {
                    void coverPreview.current?.download();
                  }}
                >
                  {coverDownload.exporting
                    ? "Generando…"
                    : "Descargar miniatura"}
                </button>
              )}
            </>
          )}
        </div>
      </header>
      {confirmation && (
        <DeleteProjectModal
          {...confirmation}
          onClose={() => setConfirmation(null)}
        />
      )}
      {projectToDelete && (
        <DeleteProjectModal
          name={projectToDelete.name}
          onClose={() => setProjectToDelete(null)}
          onConfirm={() => deleteProject(projectToDelete)}
        />
      )}
      {showGeminiSettings && (
        <GeminiSettings
          onClose={() => setShowGeminiSettings(false)}
          onSaved={setGeminiConfigured}
        />
      )}
      {p && !home && (
        <nav
          className="workspace-navigation"
          aria-label="Espacios del proyecto"
        >
          <div className="workspace-tabs">
            {(
              [
                ["subtitles", "Subtítulos"],
                ["thumbnail", "Miniatura"],
              ] as const
            ).map(([id, label]) => (
              <a
                key={id}
                href={workspaceRoute(p.id, id)}
                aria-current={workspace === id ? "page" : undefined}
                onClick={(event) => {
                  if (
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    event.altKey
                  )
                    return;
                  event.preventDefault();
                  navigateWorkspace(id);
                }}
              >
                {label}
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              void goHome();
            }}
          >
            Mis videos
          </button>
        </nav>
      )}
      {home && (
        <VideoLibrary
          projects={projects}
          current={p}
          loading={projectsLoading}
          busy={busy}
          error={error}
          message={message}
          onUpload={() => libraryUpload.current?.click()}
          onOpen={openProject}
          onDelete={setProjectToDelete}
        />
      )}
      <main
        ref={workspaceHost}
        hidden={home}
        onScroll={() => {
          if (p && workspaceHost.current)
            workspaceScroll.current[p.id + ":" + workspace] =
              workspaceHost.current.scrollTop;
        }}
        className={`studio-layout workspace-section ${workspace === "thumbnail" && p ? "workspace-thumbnail" : "workspace-subtitles"}`}
      >
        <nav
          className="tool-rail workspace-section"
          aria-label={
            workspace === "thumbnail" && p
              ? "Herramientas de miniatura"
              : "Herramientas de subtítulos"
          }
        >
          {(workspace === "thumbnail" && p
            ? [
                ["image", "Imagen"],
                ["template", "Plantillas"],
                ["title", "Título"],
              ]
            : [
                ["text", "Subtítulos"],
                ["styles", "Estilos"],
                ["script", "Guion"],
                ["ai", "Revisión IA"],
              ]
          ).map(([id, label]) => (
            <button
              key={id}
              className={
                (
                  workspace === "thumbnail"
                    ? editorUi.coverSection === id
                    : panel === id
                )
                  ? "active"
                  : ""
              }
              onClick={() =>
                workspace === "thumbnail" && p
                  ? selectCoverSection(id)
                  : setPanel(id)
              }
              aria-pressed={
                workspace === "thumbnail" && p
                  ? editorUi.coverSection === id
                  : panel === id
              }
            >
              <span>
                <AppIcon name={id} />
              </span>
              {label}
            </button>
          ))}
          <span className="rail-local">LOCAL</span>
        </nav>
        <aside
          ref={inspector}
          onScroll={() => {
            if (p && inspector.current)
              inspectorScroll.current[p.id + ":" + workspace] =
                inspector.current.scrollTop;
          }}
          className="inspector"
          aria-label="Panel de herramientas"
          tabIndex={0}
        >
          <div
            className="workspace-section"
            hidden={workspace === "thumbnail" && !!p}
          >
            <div className="inspector-heading">
              <h2>
                {
                  (
                    {
                      projects: "Tus videos",
                      styles: "Estilos",
                      text: "Subtítulos",
                      script: "Guion original",
                      ai: "Revisión con IA",
                    } as Record<string, string>
                  )[panel]
                }
              </h2>
              <span className="inspector-badge">AnimaTX</span>
            </div>
            {panel === "ai" && (
              <GeminiControls
                configured={geminiConfigured}
                busy={busy}
                setBusy={setBusy}
                onConfigure={() => setShowGeminiSettings(true)}
              />
            )}
            {p && (
              <div hidden={panel !== "ai"}>
                <GeminiPanel
                  configured={geminiConfigured}
                  project={p}
                  language={language}
                  busy={busy}
                  setBusy={setBusy}
                  onApply={(words) => edit({ ...p, words })}
                />
              </div>
            )}
            {panel === "ai" ? (
              <></>
            ) : panel === "projects" ? (
              <>
                <label className="upload">
                  ＋ Subir video
                  <input
                    type="file"
                    accept="video/*"
                    disabled={busy}
                    onChange={(e) => {
                      upload(e.target.files?.[0]);
                      e.target.value = "";
                      setPanel("text");
                    }}
                  />
                </label>
                <small>Hasta 3 minutos · 500 MB</small>
                <div className="section-title">
                  PROYECTOS <span>{projects.length}</span>
                </div>
                <div className="projects">
                  {projects.map((item) => (
                    <div className="project-list-row" key={item.id}>
                      <button
                        disabled={busy}
                        className={p?.id === item.id ? "selected" : ""}
                        onClick={() => openProject(item)}
                      >
                        <span>▸</span>
                        <div>
                          {item.name}
                          <small>
                            {item.duration.toFixed(1)} s · {item.words.length}{" "}
                            palabras
                          </small>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="delete-project-button"
                        disabled={busy}
                        aria-label={`Eliminar proyecto ${item.name}`}
                        title="Eliminar proyecto"
                        onClick={() => setProjectToDelete(item)}
                      >
                        <svg
                          width="17"
                          height="17"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : p ? (
              <>
                {panel === "styles" && (
                  <>
                    <PanelTabs
                      label="Opciones de estilo"
                      items={[
                        ["templates", "Plantillas"],
                        ["customize", "Personalizar"],
                      ]}
                      value={styleTab}
                      onChange={setStyleTab}
                      panelIds={{
                        templates: "style-templates",
                        customize: "style-customize",
                      }}
                    />
                    <div
                      id="style-templates"
                      role="tabpanel"
                      aria-label="Plantillas"
                      hidden={styleTab !== "templates"}
                    >
                      <Templates
                        project={p}
                        disabled={busy}
                        onApply={(style, name) => {
                          edit({ ...p, style });
                          setMessage(`Plantilla ${name} aplicada.`);
                        }}
                      />
                      <EmphasisPanel
                        key={p.id}
                        project={p}
                        disabled={busy}
                        onChange={edit}
                      />
                      <button
                        className="add"
                        onClick={() => setStyleTab("customize")}
                      >
                        Personalizar estilo
                      </button>
                    </div>
                    <div
                      id="style-customize"
                      role="tabpanel"
                      aria-label="Personalizar"
                      hidden={styleTab !== "customize"}
                      className="settings"
                    >
                      <StylePanel
                        section={editorUi.styleSection}
                        onSectionChange={(value) =>
                          setEditorUi("styleSection", value)
                        }
                        selectedLine={editorUi.selectedLine}
                        onLineChange={(value) =>
                          setEditorUi("selectedLine", value)
                        }
                        safeGuide={safeGuide}
                        captionBounds={captionBounds}
                        style={p.style}
                        disabled={busy}
                        onChange={(style) => edit({ ...p, style })}
                      />
                    </div>
                  </>
                )}
                {panel === "script" && (
                  <ScriptPanel
                    onAlign={() => job("align")}
                    project={p}
                    disabled={busy}
                    onApply={(words) => edit({ ...p, words })}
                    onChange={(script) => edit({ ...p, script })}
                    onSeek={(seconds) =>
                      player.current?.seekTo(Math.floor(seconds * 30))
                    }
                  />
                )}
                {panel === "text" && (
                  <div className="transcript">
                    <PanelTabs
                      label="Opciones de subtítulos"
                      items={[
                        ["text", "Texto y tiempos"],
                        ["phrases", "Frases"],
                      ]}
                      value={subtitleTab}
                      onChange={setSubtitleTab}
                      panelIds={{
                        text: "subtitle-content",
                        phrases: "subtitle-content",
                      }}
                    />
                    <div
                      id="subtitle-content"
                      role="tabpanel"
                      aria-label={
                        subtitleTab === "phrases" ? "Frases" : "Texto y tiempos"
                      }
                    >
                      <div hidden={subtitleTab !== "text"}>
                        {" "}
                        <div className="generation-bar">
                          <select
                            aria-label="Idioma de transcripción"
                            disabled={busy}
                            value={language}
                            onChange={(e) => setLanguage(e.target.value)}
                          >
                            <option value="es">Español</option>
                            <option value="en">Inglés</option>
                            <option value="pt">Portugués</option>
                          </select>
                          <button
                            disabled={busy}
                            onClick={requestTranscription}
                          >
                            ✦ Transcribir
                          </button>
                        </div>
                      </div>
                      <SubtitleFiles
                        key={p.id}
                        project={p}
                        disabled={busy}
                        onImport={(words) =>
                          edit(applyImportedSubtitles(p, words))
                        }
                      />
                      <div hidden={subtitleTab !== "phrases"}>
                        <CaptionBlocksPanel
                          key={`blocks-${p.id}`}
                          project={p}
                          disabled={busy}
                          onChange={(words) => edit({ ...p, words })}
                          onSeek={(seconds) =>
                            player.current?.seekTo(
                              Math.floor(
                                Math.max(
                                  0,
                                  seconds -
                                    (p.style.captionLeadMs ?? 150) / 1000,
                                ) * 30,
                              ),
                            )
                          }
                        />
                      </div>
                      <div hidden={subtitleTab !== "text"}>
                        <CaptionSyncControl
                          style={p.style}
                          disabled={busy}
                          onChange={(style) => edit({ ...p, style })}
                        />
                      </div>
                      <div
                        hidden={subtitleTab === "phrases"}
                        className="transcript-editor transcript-unified"
                      >
                        {" "}
                        <div className="section-title">
                          PALABRAS <span>tiempos en segundos</span>
                        </div>
                        <div className="word-head" aria-hidden="true">
                          <span>Palabra</span>
                          <span>Inicio</span>
                          <span>Fin</span>
                          <span />
                        </div>
                        <fieldset disabled={busy} className="word-list">
                          {p.words.map((w, index) => (
                            <div
                              className={`word ${textEditRequest?.id === w.id ? "word-highlighted" : ""}`}
                              key={w.id}
                            >
                              <input
                                ref={(node) => {
                                  if (node) wordInputs.current.set(w.id, node);
                                  else wordInputs.current.delete(w.id);
                                }}
                                aria-label="Palabra"
                                value={w.text}
                                onFocus={() => {
                                  player.current?.seekTo(
                                    Math.floor(w.start * 30),
                                  );
                                }}
                                onChange={(e) =>
                                  updateWord(w.id, { text: e.target.value })
                                }
                              />
                              <label className="word-time">
                                <input
                                  aria-label="Inicio"
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={w.start}
                                  onChange={(e) =>
                                    updateWord(w.id, { start: +e.target.value })
                                  }
                                />
                              </label>
                              <label className="word-time">
                                <input
                                  aria-label="Fin"
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={w.end}
                                  onChange={(e) =>
                                    updateWord(w.id, { end: +e.target.value })
                                  }
                                />
                              </label>
                              <div className="word-actions">
                                {subtitleTab === "text" && (
                                  <button
                                    type="button"
                                    className="insert-word-button"
                                    aria-label={`Insertar palabra después de ${w.text}`}
                                    title="Agregar palabra debajo"
                                    onClick={() => addWord(index + 1, w.id)}
                                  >
                                    ＋
                                  </button>
                                )}
                                <button
                                  type="button"
                                  aria-label="Eliminar palabra"
                                  onClick={() =>
                                    edit({
                                      ...p,
                                      words: p.words.filter(
                                        (x) => x.id !== w.id,
                                      ),
                                    })
                                  }
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                          ))}
                          {!p.words.length && (
                            <p className="empty-text">Sin subtítulos</p>
                          )}
                        </fieldset>
                        <button
                          disabled={busy}
                          className="add"
                          onClick={() =>
                            addWord(p.words.length, p.words.at(-1)?.id)
                          }
                        >
                          ＋ Agregar al final
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="panel-empty">
                <span>▤</span>
                <h3>Todo empieza con tu video</h3>
                <button
                  onClick={() => {
                    void goHome();
                  }}
                >
                  Mis videos
                </button>
              </div>
            )}
          </div>
          <div
            className="workspace-section"
            hidden={workspace !== "thumbnail" || !p}
          >
            <div className="inspector-heading">
              <h2>
                {{
                  image: "Imagen",
                  template: "Plantillas",
                  title: "Título",
                }[editorUi.coverSection] ?? "Miniatura"}
              </h2>
              <span className="inspector-badge">Miniatura</span>
            </div>
            {p && (
              <CoverPanel
                workspaceLayout
                key={p.id}
                geminiConfigured={geminiConfigured}
                onConfigureGemini={() => setShowGeminiSettings(true)}
                selectedLine={selectedCoverLine}
                onSelectLine={selectCoverLine}
                section={editorUi.coverSection}
                onSectionChange={selectCoverSection}
                safeGuide={coverGuideEnabled}
                titleBounds={coverTitleBounds}
                titleLayout={coverTitleLayout}
                project={p}
                disabled={busy}
                onChange={(cover) => edit({ ...p, cover })}
              />
            )}
          </div>
        </aside>
        <section
          className="studio-stage"
          aria-label="Vista previa y línea de tiempo"
        >
          {(message || error || download) && (
            <div className="stage-notices">
              {message && (
                <div className="status" role="status">
                  <span className={busy ? "pulse" : ""}>●</span>
                  {message}
                  {activeJobId && (
                    <button
                      type="button"
                      disabled={cancellingJob}
                      onClick={cancelActiveJob}
                    >
                      {cancellingJob ? "Cancelando…" : "Cancelar"}
                    </button>
                  )}
                </div>
              )}
              {error && (
                <div className="error" role="alert">
                  {error}
                </div>
              )}
              {download && workspace === "subtitles" && (
                <a className="download" href={download} download>
                  ↓ Descargar video exportado
                </a>
              )}
            </div>
          )}
          {p ? (
            <>
              <div className="stage-canvas">
                <div
                  className="workspace-preview workspace-section"
                  hidden={workspace !== "thumbnail"}
                >
                  <CoverPreview
                    downloadRef={coverPreview}
                    onDownloadStateChange={setCoverDownload}
                    externalControls
                    selectedLine={selectedCoverLine}
                    onSelectLine={selectCoverLine}
                    safeGuide={coverGuideEnabled}
                    onGuideChange={setCoverGuideEnabled}
                    onBounds={measureCoverTitle}
                    key={p.id}
                    project={p}
                    disabled={busy}
                    onChange={(cover) => edit({ ...p, cover })}
                  />
                </div>
                <div
                  className="video-preview-slot workspace-section"
                  hidden={workspace === "thumbnail"}
                >
                  <PreviewViewport
                    key={p.id}
                    width={p.width}
                    height={p.height}
                    onGuideChange={setGuideEnabled}
                  >
                    {(scale) => (
                      <>
                        <Player
                          key={p.id}
                          ref={player}
                          component={CaptionVideo}
                          inputProps={{
                            project: p,
                            src: `/media/${p.id}/video.mp4`,
                          }}
                          durationInFrames={Math.max(
                            1,
                            Math.ceil(p.duration * 30),
                          )}
                          compositionWidth={p.width}
                          compositionHeight={p.height}
                          fps={30}
                          controls={false}
                          spaceKeyToPlayOrPause={false}
                          style={{ width: "100%", height: "100%" }}
                        />
                        <PreviewOverlay
                          safeGuide={safeGuide}
                          captionBounds={captionBounds}
                          onBounds={measureCaption}
                          viewScale={scale}
                          project={p}
                          player={player}
                          disabled={busy}
                          onChange={(style) => edit({ ...p, style })}
                        />
                      </>
                    )}
                  </PreviewViewport>
                </div>
              </div>
              <div
                className="workspace-section"
                hidden={workspace === "thumbnail"}
              >
                <Timeline
                  active={!home && workspace === "subtitles"}
                  onEditWord={(id) => {
                    setSubtitleTab("text");
                    setTextEditRequest({ id });
                    setPanel("text");
                  }}
                  onChange={(words) => edit({ ...p, words })}
                  key={p.id}
                  project={p}
                  player={player}
                  disabled={busy}
                />
              </div>
              <CoverTimeline
                key={p.id}
                project={p}
                player={coverPlayer}
                active={!home && workspace === "thumbnail"}
                disabled={busy}
                onChange={(cover) => edit({ ...projectRef.current!, cover })}
              />
            </>
          ) : (
            <div className="studio-welcome">
              <div className="welcome-mark">
                Aa<span>✦</span>
              </div>
              <span className="eyebrow">TU VOZ, EN MOVIMIENTO</span>
              <h1>
                Haz que cada
                <br />
                palabra cuente.
              </h1>
              <label className="primary upload">
                ＋ Seleccionar video
                <input
                  type="file"
                  accept="video/*"
                  disabled={busy}
                  onChange={(e) => upload(e.target.files?.[0])}
                />
              </label>
              <button onClick={() => setPanel("projects")}>
                Abrir un proyecto
              </button>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
