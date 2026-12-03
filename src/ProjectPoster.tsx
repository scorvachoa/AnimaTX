import React, { useEffect, useRef, useState } from "react";
import { Project } from "./Video";
import { coverDefaults, drawCover } from "./cover.mjs";

// Limit simultaneous media decoding when the library contains many projects.
let running = 0;
const pending: (() => void)[] = [];
function queuePoster<T>(work: () => Promise<T>) {
  return new Promise<T>((resolve, reject) => {
    const start = () => {
      running++;
      work()
        .then(resolve, reject)
        .finally(() => {
          running--;
          pending.shift()?.();
        });
    };
    if (running < 2) start();
    else pending.push(start);
  });
}
function mediaReady(
  element: HTMLVideoElement | HTMLImageElement,
  event: string,
  signal: AbortSignal,
  start: () => void,
) {
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      element.removeEventListener(event, loaded);
      element.removeEventListener("error", failed);
      signal.removeEventListener("abort", failed);
    };
    const loaded = () => {
        cleanup();
        resolve();
      },
      failed = () => {
        cleanup();
        reject(Error("No se pudo cargar la portada."));
      };
    const timer = setTimeout(failed, 15000);
    element.addEventListener(event, loaded, { once: true });
    element.addEventListener("error", failed, { once: true });
    signal.addEventListener("abort", failed, { once: true });
    if (signal.aborted) failed();
    else start();
  });
}
async function makePoster(project: Project, signal: AbortSignal) {
  if (signal.aborted) throw Error("Cancelado");
  const source =
    project.cover?.source === "image" && project.cover.image
      ? new Image()
      : document.createElement("video");
  try {
    if (source instanceof HTMLVideoElement) {
      source.muted = true;
      source.preload = "auto";
      source.playsInline = true;
      await mediaReady(source, "loadeddata", signal, () => {
        source.src = `/media/${project.id}/video.mp4`;
        source.load();
      });
      const time = Math.max(
        0,
        Math.min(
          project.cover?.time ?? Math.min(1, project.duration / 10),
          project.duration - 1 / 30,
        ),
      );
      if (Math.abs(source.currentTime - time) > 0.001)
        await mediaReady(source, "seeked", signal, () => {
          source.currentTime = time;
        });
    } else
      await mediaReady(source, "load", signal, () => {
        source.src = `/media/${project.id}/${project.cover!.image}`;
      });
    if (signal.aborted) throw Error("Cancelado");
    await document.fonts.ready;
    const composition = document.createElement("canvas");
    if (project.cover)
      drawCover(composition, source, { ...coverDefaults, ...project.cover });
    else {
      composition.width =
        source instanceof HTMLVideoElement
          ? source.videoWidth
          : source.naturalWidth;
      composition.height =
        source instanceof HTMLVideoElement
          ? source.videoHeight
          : source.naturalHeight;
      composition.getContext("2d")?.drawImage(source, 0, 0);
    }
    const canvas = document.createElement("canvas");
    const scale = Math.min(
      1,
      480 / Math.max(composition.width, composition.height),
    );
    canvas.width = Math.max(1, Math.round(composition.width * scale));
    canvas.height = Math.max(1, Math.round(composition.height * scale));
    canvas
      .getContext("2d")
      ?.drawImage(composition, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob ? resolve(blob) : reject(Error("Portada no disponible")),
        "image/jpeg",
        0.85,
      ),
    );
  } finally {
    if (source instanceof HTMLVideoElement) {
      source.pause();
      source.removeAttribute("src");
      source.load();
    } else source.src = "";
  }
}

export function ProjectPoster({ project }: { project: Project }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false),
    [url, setUrl] = useState(""),
    [failed, setFailed] = useState(false);
  const latest = useRef(project);
  latest.current = project;
  const version = JSON.stringify([project.id, project.cover]);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    let objectUrl = "";
    setUrl("");
    setFailed(false);
    queuePoster(() => makePoster(latest.current, controller.signal))
      .then((blob) => {
        if (!controller.signal.aborted) {
          objectUrl = URL.createObjectURL(blob);
          setUrl(objectUrl);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [visible, version]);
  return (
    <div ref={host} className="project-poster">
      {url ? (
        <img src={url} alt="" />
      ) : (
        <span className="project-poster-placeholder" aria-hidden="true">
          {failed ? "▧" : "▸"}
        </span>
      )}
    </div>
  );
}
