import type { Project } from "./Video";
export type Workspace = "subtitles" | "thumbnail";
export function workspaceRoute(id: string, workspace: Workspace): string;
export function parseWorkspaceRoute(
  hash: string,
): { id: string; workspace: Workspace } | null;
export function workspaceSnapshot(
  current: Project,
  snapshot: Project,
  workspace: Workspace,
): Project;
export function workspaceChanged(
  previous: Project | null,
  next: Project,
  workspace: Workspace,
): boolean;
