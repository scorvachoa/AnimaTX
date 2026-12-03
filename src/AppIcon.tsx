import React from "react";

const paths: Record<string, string> = {
  text: "M4 4h16v16H4zM7 9h4m3 0h3M7 13h10M7 17h6",
  styles: "m4 19 6-14 6 14M6 15h8m3-6h4m-2-2v12",
  script: "M6 3h9l4 4v14H6zM15 3v5h4M9 12h7m-7 4h7",
  ai: "m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z",
  image: "M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M15 8h.01",
  template: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  title: "M4 6V4h16v2M12 4v16m-4 0h8",
};
export function AppIcon({ name }: { name: string }) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name] ?? paths.text} />
    </svg>
  );
}
