import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import multer from "multer";

export function validateCoverImage(buffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (
    !Buffer.isBuffer(buffer) ||
    buffer.length < 45 ||
    buffer.length > 20 * 1024 * 1024 ||
    !buffer.subarray(0, 8).equals(signature) ||
    buffer.toString("ascii", 12, 16) !== "IHDR" ||
    buffer.readUInt32BE(8) !== 13 ||
    buffer.toString("ascii", buffer.length - 8, buffer.length - 4) !== "IEND"
  )
    throw Error(
      "La imagen de miniatura debe ser un PNG válido de hasta 20 MB.",
    );
  const width = buffer.readUInt32BE(16),
    height = buffer.readUInt32BE(20);
  if (
    !width ||
    !height ||
    width > 4096 ||
    height > 4096 ||
    width * height > 16000000
  )
    throw Error("La imagen supera las dimensiones admitidas.");
  return { width, height };
}

export function installCoverImageRoutes(app, { data, read, jobLock }) {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 20 * 1024 * 1024, files: 1, fields: 0 },
  });
  app.post(
    "/api/projects/:id/cover-image",
    upload.single("image"),
    async (req, res, next) => {
      const release = jobLock.tryAcquire();
      if (!release)
        return res
          .status(409)
          .json({
            error:
              "Espera a que termine el trabajo en curso para subir la imagen.",
          });
      try {
        const project = await read(req.params.id);
        if (!/^[0-9a-f-]{36}$/.test(project.id) || project.id !== req.params.id)
          throw Error("Proyecto inválido.");
        if (!req.file) throw Error("Selecciona una imagen.");
        const dimensions = validateCoverImage(req.file.buffer);
        const image = `cover-image-${randomUUID()}.png`;
        await fs.writeFile(
          path.join(data, project.id, image),
          req.file.buffer,
          { flag: "wx" },
        );
        res.json({ image, ...dimensions });
      } catch (e) {
        next(e);
      } finally {
        release();
      }
    },
  );
}
