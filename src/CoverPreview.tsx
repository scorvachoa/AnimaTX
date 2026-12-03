import { AlignmentGuides } from "./AlignmentGuides";
import { snapCoverImage, snapCoverText, SnapGuide } from "./cover-snapping.mjs";
import { panCoverImage, zoomCoverImage } from "./cover-framing.mjs";
import {
  CoverTextRect,
  moveCoverSelection,
  hitCoverLine,
} from "./cover-lines.mjs";
import React, { useEffect, useRef, useState, useImperativeHandle } from "react";
import { Project } from "./Video";
import { CoverSettings, coverDefaults, drawCover } from "./cover.mjs";
import { CaptionBounds } from "./caption-position.mjs";
import { PreviewViewport } from "./PreviewViewport";
export type CoverPreviewHandle = { download: () => Promise<void> };
export type CoverDownloadState = { ready: boolean; exporting: boolean };
export function CoverPreview({
  project,
  downloadRef,
  onDownloadStateChange,
  externalControls = false,
  selectedLine,
  onSelectLine,
  disabled,
  onChange,
  safeGuide = false,
  onBounds,
  onGuideChange,
}: {
  project: Project;
  downloadRef?: React.Ref<CoverPreviewHandle>;
  onDownloadStateChange?: (state: CoverDownloadState) => void;
  externalControls?: boolean;
  selectedLine: number[];
  onSelectLine: (index: number | null, additive?: boolean) => void;
  disabled: boolean;
  onChange: (cover: CoverSettings) => void;
  safeGuide?: boolean;
  onBounds?: (bounds: CaptionBounds, layout: CoverTextRect[]) => void;
  onGuideChange?: (enabled: boolean) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    video = useRef<HTMLVideoElement>(null),
    image = useRef<HTMLImageElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [draggingImage, setDraggingImage] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const [layout, setLayout] = useState<CoverTextRect[]>([]);
  const titleBounds = useRef<CaptionBounds>({ halfWidth: 20, halfHeight: 5 });
  useEffect(() => {
    const element = area.current;
    if (!element) return;
    const resize = () => {
      if (!canvas.current || !frame.current) return;
      const width = Math.max(
        0,
        Math.min(element.clientWidth, (element.clientHeight * 9) / 16),
      );
      frame.current.style.width = `${width}px`;
      frame.current.style.height = `${(width * 16) / 9}px`;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    return () => observer.disconnect();
  }, []);
  const cover = { ...coverDefaults, ...project.cover },
    latest = useRef(cover);
  latest.current = cover;
  const imageSource = cover.source === "image",
    imageUrl = cover.image ? `/media/${project.id}/${cover.image}` : "";
  const [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [exporting, setExporting] = useState(false);
  const drag = useRef<{
    mode: "text" | "image";
    sourceWidth: number;
    sourceHeight: number;
    x: number;
    y: number;
    width: number;
    height: number;
    cover: CoverSettings;
    index: number;
    layout: CoverTextRect[];
    selection: number[];
    moved: boolean;
  } | null>(null);
  function render() {
    const source =
      latest.current.source === "image" ? image.current : video.current;
    const loaded =
      source instanceof HTMLImageElement
        ? source.complete &&
          source.naturalWidth > 0 &&
          source.getAttribute("src") === imageUrl
        : source instanceof HTMLVideoElement &&
          source.readyState >= 2 &&
          !source.seeking;
    if (canvas.current && source && loaded) {
      let renderedLayout: CoverTextRect[] = [];
      const bounds = drawCover(
        canvas.current,
        source,
        latest.current,
        safeGuide,
        (next) => {
          renderedLayout = next;
          setLayout((current) =>
            JSON.stringify(current) === JSON.stringify(next) ? current : next,
          );
        },
      );
      if (bounds) {
        titleBounds.current = bounds;
        onBounds?.(bounds, renderedLayout);
      }
      setReady(true);
    }
  }
  function seek() {
    const v = video.current;
    if (latest.current.source === "image" || !v || v.readyState < 1) return;
    setReady(false);
    setError("");
    const time = Math.max(
      0,
      Math.min(latest.current.time, project.duration - 1 / 30),
    );
    if (Math.abs(v.currentTime - time) < 0.001) render();
    else v.currentTime = time;
  }
  useEffect(() => {
    setReady(false);
    setError("");
    setLayout([]);
    if (imageSource) render();
    else seek();
  }, [cover.time, imageSource, imageUrl]);
  useEffect(() => {
    render();
  }, [project.cover, safeGuide]);
  function dimensions() {
    return latest.current.source === "image"
      ? {
          width: image.current?.naturalWidth ?? 0,
          height: image.current?.naturalHeight ?? 0,
        }
      : {
          width: video.current?.videoWidth ?? 0,
          height: video.current?.videoHeight ?? 0,
        };
  }
  function zoomImage(value: number, anchor?: { x: number; y: number }) {
    const { width, height } = dimensions();
    onChange(zoomCoverImage(latest.current, width, height, value, anchor));
  }
  const interactionRef = useRef({ disabled, ready, onChange });
  interactionRef.current = { disabled, ready, onChange };
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      const state = interactionRef.current;
      if (state.disabled || !state.ready || event.ctrlKey || event.metaKey)
        return;
      event.preventDefault();
      event.stopPropagation();
      if (drag.current || !event.deltaY) return;
      const rect = element.getBoundingClientRect(),
        { width, height } = dimensions();
      state.onChange(
        zoomCoverImage(
          latest.current,
          width,
          height,
          latest.current.zoom * Math.exp(-Math.sign(event.deltaY) * 0.08),
          {
            x: ((event.clientX - rect.left) / rect.width) * 1080,
            y: ((event.clientY - rect.top) / rect.height) * 1920,
          },
        ),
      );
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, []);
  useEffect(() => {
    drag.current = null;
    setDraggingImage(false);
    setDragActive(false);
    setSnapGuides([]);
  }, [disabled, imageSource, imageUrl]);
  async function download() {
    if (disabled || !canvas.current || !ready || exporting) return;
    setExporting(true);
    setError("");
    try {
      await document.fonts.ready;
      render();
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.current!.toBlob(
          (b) => (b ? resolve(b) : reject(Error("No se pudo generar el PNG."))),
          "image/png",
        ),
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download =
        project.name
          .replace(/\.[^.]+$/, "")
          .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_") + "-portada.png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setExporting(false);
    }
  }
  useImperativeHandle(downloadRef, () => ({ download }));
  useEffect(() => {
    onDownloadStateChange?.({ ready, exporting });
  }, [ready, exporting, onDownloadStateChange]);
  return (
    <div className="cover-workspace">
      {!externalControls && (
        <>
          <div className="cover-preview-toolbar">
            <span>MINIATURA · 1080 × 1920</span>
            <button
              type="button"
              className="primary"
              disabled={disabled || !ready || exporting}
              onClick={download}
            >
              {exporting ? "Generando…" : "↓ Descargar miniatura"}
            </button>
          </div>
          <div className="cover-framing-toolbar">
            <div className="cover-framing-zoom">
              <button
                type="button"
                aria-label="Alejar imagen de miniatura"
                disabled={disabled || !ready || cover.zoom <= 1}
                onClick={() => zoomImage(cover.zoom - 0.1)}
              >
                −
              </button>
              <label>
                Zoom de imagen{" "}
                <input
                  aria-label="Zoom de imagen de miniatura"
                  type="range"
                  min="1"
                  max="4"
                  step="0.01"
                  value={cover.zoom}
                  disabled={disabled || !ready}
                  onChange={(e) => zoomImage(+e.target.value)}
                />
              </label>
              <output>{Math.round(cover.zoom * 100)}%</output>
              <button
                type="button"
                aria-label="Acercar imagen de miniatura"
                disabled={disabled || !ready || cover.zoom >= 4}
                onClick={() => zoomImage(cover.zoom + 0.1)}
              >
                +
              </button>
              <button
                type="button"
                disabled={disabled || !ready}
                onClick={() =>
                  onChange({
                    ...latest.current,
                    zoom: 1,
                    offsetX: 0,
                    offsetY: 0,
                  })
                }
              >
                Restablecer
              </button>
            </div>
          </div>
        </>
      )}
      {imageSource ? (
        <img
          ref={image}
          src={imageUrl}
          alt=""
          hidden
          onLoad={() => {
            setError("");
            render();
          }}
          onError={() => {
            setError(
              "No se pudo cargar la imagen local. Puedes volver al fotograma del video o subir otra imagen.",
            );
            setReady(false);
          }}
        />
      ) : (
        <video
          ref={video}
          src={`/media/${project.id}/video.mp4`}
          preload="auto"
          muted
          playsInline
          hidden
          onLoadedData={seek}
          onSeeked={seek}
          onError={() => {
            setError("No se pudo cargar el video para la portada.");
            setReady(false);
          }}
        />
      )}
      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}
      {!ready && !error && (
        <div role="status" className="cover-loading">
          {imageSource ? "Preparando imagen…" : "Preparando fotograma…"}
        </div>
      )}
      <PreviewViewport width={1080} height={1920} onGuideChange={onGuideChange}>
        {() => (
          <div
            ref={area}
            className="cover-canvas-area"
            onPointerDown={(event) => {
              if (event.target === event.currentTarget) onSelectLine(null);
            }}
          >
            <div ref={frame} className="cover-interactive-frame">
              <canvas
                data-preview-text-edit="true"
                className={`is-framing ${draggingImage ? "is-dragging-image" : ""}`}
                ref={canvas}
                width={1080}
                height={1920}
                aria-label="Miniatura. Arrastra el fondo para encuadrar o los textos para moverlos. Rueda para zoom de imagen."
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    drag.current = null;
                    setDraggingImage(false);
                    setDragActive(false);
                    setSnapGuides([]);
                    onSelectLine(null);
                    event.stopPropagation();
                  }
                  if (
                    disabled ||
                    !ready ||
                    event.ctrlKey ||
                    event.metaKey ||
                    event.altKey
                  )
                    return;
                  const arrows: Record<string, [number, number]> = {
                    ArrowLeft: [-1, 0],
                    ArrowRight: [1, 0],
                    ArrowUp: [0, -1],
                    ArrowDown: [0, 1],
                  };
                  if (arrows[event.key]) {
                    event.preventDefault();
                    event.stopPropagation();
                    const { width, height } = dimensions(),
                      [dx, dy] = arrows[event.key],
                      step = event.shiftKey ? 40 : 8;
                    if (selectedLine.length) {
                      const lines = moveCoverSelection(
                        latest.current,
                        layout,
                        selectedLine,
                        (dx * step) / 10.8,
                        (dy * step) / 19.2,
                        safeGuide,
                      );
                      onChange({
                        ...latest.current,
                        lines,
                        title: lines.map((line) => line.text).join("\n"),
                      });
                    } else
                      onChange(
                        panCoverImage(
                          latest.current,
                          width,
                          height,
                          dx * step,
                          dy * step,
                        ),
                      );
                  } else if (["+", "=", "-"].includes(event.key)) {
                    event.preventDefault();
                    event.stopPropagation();
                    zoomImage(
                      latest.current.zoom + (event.key === "-" ? -0.1 : 0.1),
                    );
                  }
                }}
                onPointerDown={(e) => {
                  if (disabled || !ready || e.button !== 0) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  const index = hitCoverLine(
                    layout,
                    ((e.clientX - r.left) / r.width) * 1080,
                    ((e.clientY - r.top) / r.height) * 1920,
                  );
                  const additive = e.ctrlKey || e.metaKey;
                  const selection =
                    index !== null && selectedLine.includes(index) && !additive
                      ? selectedLine
                      : index === null
                        ? []
                        : [index];
                  if (
                    additive ||
                    index === null ||
                    !selectedLine.includes(index)
                  )
                    onSelectLine(index, additive);
                  e.currentTarget.focus({ preventScroll: true });
                  if (additive) return;
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const source = dimensions();
                  setDraggingImage(index === null);
                  setDragActive(true);
                  setSnapGuides([]);
                  e.currentTarget.style.cursor =
                    index === null ? "grabbing" : "move";
                  drag.current = {
                    mode: index === null ? "image" : "text",
                    sourceWidth: source.width,
                    sourceHeight: source.height,
                    x: e.clientX,
                    y: e.clientY,
                    width: r.width,
                    height: r.height,
                    cover: latest.current,
                    index: index ?? -1,
                    layout,
                    selection,
                    moved: false,
                  };
                }}
                onPointerMove={(e) => {
                  const d = drag.current;
                  if (disabled || !ready) return;
                  if (!d) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const hit = hitCoverLine(
                      layout,
                      ((e.clientX - rect.left) / rect.width) * 1080,
                      ((e.clientY - rect.top) / rect.height) * 1920,
                    );
                    e.currentTarget.style.cursor =
                      hit === null ? "grab" : "move";
                    return;
                  }
                  const dx = ((e.clientX - d.x) / d.width) * 100,
                    dy = ((e.clientY - d.y) / d.height) * 100;
                  if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 3)
                    return;
                  d.moved = true;
                  const snapOptions = {
                    thresholdX: (6 * 1080) / d.width,
                    thresholdY: (6 * 1920) / d.height,
                    bypass: e.altKey,
                    safeGuide,
                  };
                  if (d.mode === "image") {
                    const result = snapCoverImage(
                      d.cover,
                      d.sourceWidth,
                      d.sourceHeight,
                      dx * 10.8,
                      dy * 19.2,
                      snapOptions,
                    );
                    setSnapGuides(result.guides);
                    onChange({
                      ...latest.current,
                      offsetX: result.cover.offsetX,
                      offsetY: result.cover.offsetY,
                    });
                    return;
                  }
                  const { lines, guides } = snapCoverText(
                    d.cover,
                    d.layout,
                    d.selection,
                    dx * 10.8,
                    dy * 19.2,
                    snapOptions,
                  );
                  setSnapGuides(guides);
                  onChange({
                    ...latest.current,
                    lines,
                    title: lines.map((line) => line.text).join("\n"),
                  });
                }}
                onPointerUp={(e) => {
                  e.currentTarget.style.cursor = "";
                  if (drag.current?.mode === "text" && !drag.current.moved)
                    onSelectLine(drag.current.index);
                  drag.current = null;
                  setDraggingImage(false);
                  setDragActive(false);
                  setSnapGuides([]);
                }}
                onLostPointerCapture={(e) => {
                  e.currentTarget.style.cursor = "";
                  drag.current = null;
                  setDraggingImage(false);
                  setDragActive(false);
                  setSnapGuides([]);
                }}
                onPointerCancel={(e) => {
                  e.currentTarget.style.cursor = "";
                  drag.current = null;
                  setDraggingImage(false);
                  setDragActive(false);
                  setSnapGuides([]);
                }}
              />
              <AlignmentGuides
                active={dragActive}
                width={1080}
                height={1920}
                guides={snapGuides}
              />
              {layout
                .filter((rect) => selectedLine.includes(rect.index))
                .map((rect) => (
                  <div
                    key={rect.index}
                    className="cover-text-selection"
                    aria-hidden="true"
                    style={{
                      left: rect.x / 10.8 + "%",
                      top: rect.y / 19.2 + "%",
                      width: rect.width / 10.8 + "%",
                      height: rect.height / 19.2 + "%",
                    }}
                  />
                ))}
            </div>
          </div>
        )}
      </PreviewViewport>
    </div>
  );
}
