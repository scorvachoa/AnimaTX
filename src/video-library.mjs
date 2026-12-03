export function libraryStatus(project) {
  return {
    subtitles:
      Array.isArray(project.words) &&
      project.words.some((word) => word.text?.trim()),
    thumbnail: !!project.cover,
    exported: !!project.library?.exportUrl,
  };
}
export function libraryProjects(projects, current, query = "", filter = "all") {
  const draft = current
    ? {
        ...current,
        library:
          projects.find((p) => p.id === current.id)?.library ?? current.library,
      }
    : null;
  const list = draft
    ? [draft, ...projects.filter((p) => p.id !== draft.id)]
    : projects;
  const normalize = (text) =>
    text.toLocaleLowerCase("es").normalize("NFD").replace(/\p{M}/gu, "");
  const search = normalize(query.trim());
  return list
    .filter((project) => {
      const status = libraryStatus(project);
      return (
        (!search ||
          normalize(project.name + " " + (project.cover?.title ?? "")).includes(
            search,
          )) &&
        (filter === "all" || status[filter] === true)
      );
    })
    .sort(
      (a, b) =>
        (Date.parse(b.library?.lastOpenedAt ?? b.library?.updatedAt ?? "") ||
          0) -
          (Date.parse(a.library?.lastOpenedAt ?? a.library?.updatedAt ?? "") ||
            0) || a.name.localeCompare(b.name, "es"),
    );
}
export function libraryDuration(duration) {
  const seconds = Math.max(0, Math.round(duration));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
