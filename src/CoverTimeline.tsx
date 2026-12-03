import React, { RefObject, useEffect, useRef, useState } from "react";
import { Player, PlayerRef } from "@remotion/player";
import { CaptionVideo, Project } from "./Video";
import { CoverSettings, coverDefaults } from "./cover.mjs";
import { Timeline } from "./Timeline";

export function CoverTimeline({
  project,
  player,
  active,
  disabled,
  onChange,
}: {
  project: Project;
  player: RefObject<PlayerRef | null>;
  active: boolean;
  disabled: boolean;
  onChange: (cover: CoverSettings) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const image = project.cover?.source === "image";
  const syncingFrame = useRef<number | null>(null);
  const latest = useRef({ project, onChange, active, disabled });
  latest.current = { project, onChange, active, disabled };
  useEffect(() => {
    const target = player.current;
    if (!target) return;
    const update = ({ detail }: { detail: { frame: number } }) => {
      if (syncingFrame.current === detail.frame) {
        syncingFrame.current = null;
        return;
      }
      const state = latest.current;
      if (
        !state.active ||
        state.disabled ||
        state.project.cover?.source === "image"
      )
        return;
      const cover = { ...coverDefaults, ...state.project.cover };
      const time = Math.max(
        0,
        Math.min(detail.frame / 30, state.project.duration - 1 / 30),
      );
      if (Math.abs(cover.time - time) > 0.001)
        state.onChange({ ...cover, time });
    };
    target.addEventListener("frameupdate", update);
    return () => target.removeEventListener("frameupdate", update);
  }, [project.id, player]);
  useEffect(() => {
    const target = player.current;
    if (!target) return;
    if (!active || disabled || image) target.pause();
    const frame = Math.max(
      0,
      Math.min(
        Math.ceil(project.duration * 30) - 1,
        Math.floor((project.cover?.time ?? 0) * 30 + 0.00001),
      ),
    );
    if (Math.abs(target.getCurrentFrame() - frame) > 0) {
      syncingFrame.current = frame;
      target.seekTo(frame);
    }
  }, [active, disabled, image, project.cover?.time, project.id]);
  return (
    <div
      className="cover-timeline-workspace workspace-section"
      hidden={!active}
    >
      <div className="cover-clock" aria-hidden="true">
        <Player
          ref={player}
          component={CaptionVideo}
          inputProps={{
            project: { ...project, words: [] },
            src: `/media/${project.id}/video.mp4`,
          }}
          durationInFrames={Math.max(1, Math.ceil(project.duration * 30))}
          compositionWidth={project.width}
          compositionHeight={project.height}
          fps={30}
          initialFrame={Math.max(
            0,
            Math.min(
              Math.ceil(project.duration * 30) - 1,
              Math.floor((project.cover?.time ?? 0) * 30),
            ),
          )}
          controls={false}
          spaceKeyToPlayOrPause={false}
          style={{ width: 1, height: 1 }}
        />
      </div>
      {image && (
        <div className="cover-timeline-note">
          <span>Estás usando una imagen local.</span>
          <button type="button" onClick={() => setExpanded(!expanded)}>
            {expanded ? "Ocultar fotogramas" : "Ver fotogramas del video"}
          </button>
          {expanded && (
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                onChange({
                  ...coverDefaults,
                  ...project.cover,
                  source: "video",
                  time: Math.min(
                    project.duration - 1 / 30,
                    (player.current?.getCurrentFrame() ?? 0) / 30,
                  ),
                })
              }
            >
              Usar este fotograma
            </button>
          )}
        </div>
      )}
      <div className="workspace-section" hidden={image && !expanded}>
        <Timeline
          mode="frames"
          active={active && (!image || expanded)}
          project={project}
          player={player}
          disabled={disabled}
          onChange={() => {}}
          onEditWord={() => {}}
        />
      </div>
    </div>
  );
}
