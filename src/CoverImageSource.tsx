import React, { useEffect, useRef, useState } from "react";
import { Project } from "./Video";
import { CoverSettings, coverDefaults } from "./cover.mjs";
import { readApiResponse } from "./api-response.mjs";

async function prepareImage(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw Error("Elige una imagen JPG, PNG o WebP.");
  if (file.size > 20 * 1024 * 1024)
    throw Error("La imagen admite hasta 20 MB.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw Error("No se pudo leer la imagen. Prueba con otro archivo.");
  }
  try {
    if (bitmap.width * bitmap.height > 50000000)
      throw Error("Elige una imagen de hasta 50 megapíxeles.");
    const scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw Error("No se pudo preparar la imagen.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob
            ? resolve(blob)
            : reject(Error("No se pudo preparar la imagen.")),
        "image/png",
      ),
    );
  } finally {
    bitmap.close();
  }
}

export function CoverImageSource({
  project,
  disabled,
  onChange,
}: {
  project: Project;
  disabled: boolean;
  onChange: (cover: CoverSettings) => void;
}) {
  const cover = { ...coverDefaults, ...project.cover };
  const latest = useRef({ cover, onChange, projectId: project.id });
  latest.current = { cover, onChange, projectId: project.id };
  const input = useRef<HTMLInputElement>(null),
    request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    setPending(false);
    setError("");
    return () => request.current?.abort();
  }, [project.id]);
  async function upload(file?: File) {
    if (!file) return;
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    setPending(true);
    setError("");
    try {
      const image = await prepareImage(file);
      if (controller.signal.aborted) return;
      const data = new FormData();
      data.append("image", image, "miniatura.png");
      const response = await fetch(`/api/projects/${project.id}/cover-image`, {
        method: "POST",
        body: data,
        signal: controller.signal,
      });
      const result = await readApiResponse(response);
      if (!controller.signal.aborted && latest.current.projectId === project.id)
        latest.current.onChange({
          ...latest.current.cover,
          source: "image",
          image: result.image,
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
        });
    } catch (e) {
      if (!controller.signal.aborted) setError((e as Error).message);
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }
  return (
    <section className="cover-image-source" aria-label="Imagen de la miniatura">
      <h3>Imagen de la miniatura</h3>
      <div
        className="cover-source-options"
        role="group"
        aria-label="Origen de la imagen"
      >
        <button
          type="button"
          disabled={disabled || pending}
          aria-pressed={cover.source !== "image"}
          onClick={() => onChange({ ...cover, source: "video" })}
        >
          Fotograma del video
        </button>
        <button
          type="button"
          disabled={disabled || pending || !cover.image}
          aria-pressed={cover.source === "image"}
          onClick={() => onChange({ ...cover, source: "image" })}
        >
          Imagen local
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        disabled={disabled || pending}
        aria-label="Seleccionar imagen local para miniatura"
        onChange={(e) => {
          upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={disabled || pending}
        onClick={() => input.current?.click()}
      >
        {pending
          ? "Guardando imagen…"
          : cover.image
            ? "Cambiar imagen local"
            : "Subir imagen local"}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
