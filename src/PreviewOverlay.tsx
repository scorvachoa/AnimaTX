import { AlignmentGuides } from "./AlignmentGuides";
import { snapCaptionPosition } from "./caption-snapping.mjs";
import type { SnapGuide } from "./cover-snapping.mjs";
import React, { useEffect, useRef, useState, RefObject } from "react";
import { PlayerRef } from "@remotion/player";
import { Project } from "./Video";
import { lineAppearance } from "./text-appearance.mjs";
import { CaptionBounds } from "./caption-position.mjs";
export function PreviewOverlay({
  project,
  player,
  disabled,
  onChange,
  viewScale = 1,
  safeGuide = false,
  captionBounds = { halfWidth: 0, halfHeight: 0 },
  onBounds,
}: {
  project: Project;
  player: RefObject<PlayerRef | null>;
  disabled: boolean;
  onChange: (style: Project["style"]) => void;
  viewScale?: number;
  safeGuide?: boolean;
  captionBounds?: CaptionBounds;
  onBounds?: (bounds: CaptionBounds) => void;
}) {
  const host = useRef<HTMLDivElement>(null),
    drag = useRef<{
      x: number;
      y: number;
      width: number;
      height: number;
      style: Project["style"];
      bounds: CaptionBounds;
      text: HTMLElement | null;
      originalLeft: string;
      originalTop: string;
      mode: "move" | "size";
    } | null>(null);
  const measuredBounds = useRef(captionBounds);
  const [alignmentActive, setAlignmentActive] = useState(false);
  const [guides, setGuides] = useState<SnapGuide[]>([]);
  const [stage, setStage] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  const [box, setBox] = useState<{
      left: number;
      top: number;
      width: number;
      height: number;
    } | null>(null),
    [draft, setDraft] = useState<{
      x: number;
      y: number;
      scale: number;
    } | null>(null);
  useEffect(() => {
    const container = host.current?.parentElement;
    if (!container) return;
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const text = container.querySelector("[data-caption-text]");
        if (!text) {
          setBox(null);
          return;
        }
        const rect = text.getBoundingClientRect(),
          base = container.getBoundingClientRect();
        const words = Array.from(
          text.querySelectorAll(":scope > div > span"),
        ).map((word) => word.getBoundingClientRect());
        const scale = Math.min(
          base.width / project.width,
          base.height / project.height,
        );
        if (words.length && scale > 0) {
          const padding = Math.max(
            ...[
              lineAppearance(project.style),
              lineAppearance(project.style, true),
            ].map((appearance) =>
              appearance.outlineEnabled && appearance.outlineOpacity > 0
                ? appearance.outlineSize / 2 + 1
                : 1,
            ),
          );
          const width =
            Math.max(...words.map((r) => r.right)) -
            Math.min(...words.map((r) => r.left));
          const height =
            Math.max(...words.map((r) => r.bottom)) -
            Math.min(...words.map((r) => r.top));
          const bounds = {
            halfWidth: ((width / scale / 2 + padding) / project.width) * 100,
            halfHeight: ((height / scale / 2 + padding) / project.height) * 100,
            left:
              ((base.left +
                (base.width - project.width * scale) / 2 +
                ((project.style.x ?? 50) / 100) * project.width * scale -
                Math.min(...words.map((r) => r.left))) /
                (scale * project.width)) *
                100 +
              (padding / project.width) * 100,
            right:
              ((Math.max(...words.map((r) => r.right)) -
                (base.left +
                  (base.width - project.width * scale) / 2 +
                  ((project.style.x ?? 50) / 100) * project.width * scale)) /
                (scale * project.width)) *
                100 +
              (padding / project.width) * 100,
            top:
              ((base.top +
                (base.height - project.height * scale) / 2 +
                (project.style.y / 100) * project.height * scale -
                Math.min(...words.map((r) => r.top))) /
                (scale * project.height)) *
                100 +
              (padding / project.height) * 100,
            bottom:
              ((Math.max(...words.map((r) => r.bottom)) -
                (base.top +
                  (base.height - project.height * scale) / 2 +
                  (project.style.y / 100) * project.height * scale)) /
                (scale * project.height)) *
                100 +
              (padding / project.height) * 100,
          };
          measuredBounds.current = bounds;
          onBounds?.(bounds);
        }
        if (scale > 0)
          setStage({
            left: (base.width - project.width * scale) / 2 / viewScale,
            top: (base.height - project.height * scale) / 2 / viewScale,
            width: (project.width * scale) / viewScale,
            height: (project.height * scale) / viewScale,
          });
        setBox({
          left: (rect.left - base.left) / viewScale,
          top: (rect.top - base.top) / viewScale,
          width: rect.width / viewScale,
          height: rect.height / viewScale,
        });
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    player.current?.addEventListener("frameupdate", measure);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      player.current?.removeEventListener("frameupdate", measure);
    };
  }, [project, player, viewScale, onBounds]);
  function begin(e: React.PointerEvent<HTMLDivElement>, mode: "move" | "size") {
    if (disabled || e.button !== 0 || !host.current?.parentElement) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setAlignmentActive(mode === "move");
    setGuides([]);
    player.current?.pause();
    const rect = host.current.parentElement.getBoundingClientRect(),
      scale = Math.min(
        rect.width / project.width,
        rect.height / project.height,
      );
    const text = host.current.parentElement.querySelector<HTMLElement>(
      "[data-caption-text]",
    );
    drag.current = {
      text,
      originalLeft: text?.style.left ?? "",
      originalTop: text?.style.top ?? "",
      x: e.clientX,
      y: e.clientY,
      width: project.width * scale,
      height: project.height * scale,
      style: project.style,
      bounds: measuredBounds.current,
      mode,
    };
  }
  function next(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return null;
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    if (d.mode === "move") {
      const result = snapCaptionPosition(
        {
          x: (d.style.x ?? 50) + (dx / d.width) * 100,
          y: d.style.y + (dy / d.height) * 100,
        },
        d.bounds,
        {
          safeGuide,
          thresholdX: (6 / d.width) * 100,
          thresholdY: (6 / d.height) * 100,
          bypass: e.altKey,
        },
      );
      setGuides(result.guides);
      if (d.text) {
        d.text.style.left = `${result.position.x}%`;
        d.text.style.top = `${result.position.y}%`;
      }
      setDraft({
        x:
          (((result.position.x - (d.style.x ?? 50)) / 100) * d.width) /
          viewScale,
        y: (((result.position.y - d.style.y) / 100) * d.height) / viewScale,
        scale: 1,
      });
      return { ...d.style, ...result.position };
    }
    const ratio = Math.max(0.5, Math.min(2, 1 + (dx / d.width) * 3));
    setDraft({ x: 0, y: 0, scale: ratio });
    return {
      ...d.style,
      fontSize: Math.max(
        16,
        Math.min(180, Math.round(d.style.fontSize * ratio)),
      ),
      secondFontSize: Math.max(
        16,
        Math.min(
          180,
          Math.round((d.style.secondFontSize ?? d.style.fontSize) * ratio),
        ),
      ),
    };
  }
  function clearDrag() {
    const pending = drag.current;
    if (pending?.mode === "move" && pending.text) {
      pending.text.style.left = pending.originalLeft;
      pending.text.style.top = pending.originalTop;
    }
    drag.current = null;
    setDraft(null);
    setAlignmentActive(false);
    setGuides([]);
  }
  useEffect(() => {
    const cancel = (event: KeyboardEvent) => {
      if (event.key === "Escape" && drag.current) {
        event.preventDefault();
        event.stopPropagation();
        clearDrag();
      }
    };
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, []);
  useEffect(() => {
    if (disabled) clearDrag();
  }, [disabled, project.id]);
  return (
    <div ref={host} className="preview-edit-layer">
      {stage && (
        <div className="caption-alignment-frame" style={stage}>
          <AlignmentGuides
            active={alignmentActive}
            width={100}
            height={100}
            guides={guides}
          />
        </div>
      )}
      {box && !disabled && (
        <div
          className="caption-edit-box"
          style={{
            ...box,
            transform: draft
              ? `translate(${draft.x}px,${draft.y}px) scale(${draft.scale})`
              : undefined,
          }}
          onPointerDown={(e) => begin(e, "move")}
          onPointerMove={(e) => {
            next(e);
          }}
          onPointerUp={(e) => {
            if (!drag.current) return;
            const style = next(e);
            clearDrag();
            if (
              style &&
              JSON.stringify(style) !== JSON.stringify(project.style)
            )
              onChange(style);
          }}
          onPointerCancel={clearDrag}
          onLostPointerCapture={clearDrag}
        >
          <span className="caption-move-label">✥ Mover subtítulos</span>
          <div
            className="caption-size-handle"
            title="Arrastra para cambiar tamaño"
            onPointerDown={(e) => begin(e, "size")}
          />
        </div>
      )}
    </div>
  );
}
