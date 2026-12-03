import type { Project } from "./Video";
export function libraryStatus(project: Project): {
  subtitles: boolean;
  thumbnail: boolean;
  exported: boolean;
};
export function libraryProjects(
  projects: Project[],
  current: Project | null,
  query?: string,
  filter?: string,
): Project[];
export function libraryDuration(duration: number): string;
