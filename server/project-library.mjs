import fs from "node:fs/promises";
import path from "node:path";

export async function describeLibraryProject(
  dataRoot,
  project,
  { excludeExports = [] } = {},
) {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
      project.id,
    )
  )
    throw Error("Proyecto inválido.");
  const dir = path.join(dataRoot, project.id);
  const [info, files, access] = await Promise.all([
    fs.stat(path.join(dir, "project.json")),
    fs.readdir(dir),
    fs
      .readFile(path.join(dir, "access.json"), "utf8")
      .then(JSON.parse)
      .catch(() => null),
  ]);
  const exports = await Promise.all(
    files
      .filter(
        (name) =>
          /^export-[0-9a-f-]{36}\.mp4$/.test(name) &&
          !excludeExports.includes(name),
      )
      .map(async (name) => {
        const stat = await fs.stat(path.join(dir, name)).catch(() => null);
        return stat?.isFile() ? { name, time: stat.mtimeMs } : null;
      }),
  );
  const latest = exports.filter(Boolean).sort((a, b) => b.time - a.time)[0];
  return {
    ...project,
    library: {
      updatedAt: info.mtime.toISOString(),
      ...(Number.isFinite(Date.parse(access?.lastOpenedAt))
        ? { lastOpenedAt: access.lastOpenedAt }
        : {}),
      ...(latest
        ? {
            exportUrl: `/media/${project.id}/${latest.name}`,
            exportedAt: new Date(latest.time).toISOString(),
          }
        : {}),
    },
  };
}
