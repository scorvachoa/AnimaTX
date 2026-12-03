import type { Project, Word } from "./Video";
export function suggestEmphasis(words: Word[]): string[];
export function emphasisAppearance(
  word: Word,
  style: Project["style"],
  size: number,
): { color?: string; fontFamily?: string; fontSize?: number };
