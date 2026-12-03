export function workspaceRoute(id, workspace) {
  return `#/projects/${encodeURIComponent(id)}/${workspace === "thumbnail" ? "thumbnail" : "subtitles"}`;
}
export function parseWorkspaceRoute(hash) {
  const match = /^#\/projects\/([0-9a-f-]{36})\/(subtitles|thumbnail)$/.exec(
    hash,
  );
  return match ? { id: match[1], workspace: match[2] } : null;
}
export function workspaceSnapshot(current, snapshot, workspace) {
  if (current.id !== snapshot.id) return current;
  return workspace === "thumbnail"
    ? { ...current, cover: snapshot.cover }
    : {
        ...current,
        words: snapshot.words,
        style: snapshot.style,
        script: snapshot.script,
      };
}
export function workspaceChanged(previous, next, workspace) {
  if (!previous || previous.id !== next.id) return false;
  return workspace === "thumbnail"
    ? previous.cover !== next.cover &&
        JSON.stringify(previous.cover) !== JSON.stringify(next.cover)
    : ["words", "style", "script"].some(
        (key) =>
          previous[key] !== next[key] &&
          JSON.stringify(previous[key]) !== JSON.stringify(next[key]),
      );
}
