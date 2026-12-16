import { useMemo, useSyncExternalStore } from "react";

export type GrokTheme = {
  bg: { subtle: string; elevated: string; page: string };
  border: { subtle: string; default: string; strong: string };
  text: {
    primary: string;
    secondary: string;
    tertiary: string;
    accent: string;
    inverse: string;
  };
  font: {
    family: string;
    mono: string;
    code: { fontSize: number; lineHeight: number };
    subtext: { fontSize: number; lineHeight: number };
    caption: { fontSize: number };
    heading3: { fontSize: number; lineHeight: number };
  };
  weight: { medium: number; semibold: number };
  radius: { md: number; lg: number };
  dataviz: { categorical: string[]; other: string };
  tone: {
    info: { bg: string; border: string; text: string };
    warning: { bg: string; border: string; text: string };
    success: { bg: string; border: string; text: string };
    danger: { bg: string; border: string; text: string };
  };
};

function buildTheme(dark: boolean): GrokTheme {
  if (dark) {
    return {
      bg: { subtle: "#1a1f2e", elevated: "#232a3b", page: "#0f131a" },
      border: { subtle: "#2a3344", default: "#3a4558", strong: "#5a6a82" },
      text: {
        primary: "#e8ecf4",
        secondary: "#a8b3c7",
        tertiary: "#7a869c",
        accent: "#6eb6ff",
        inverse: "#0f131a",
      },
      font: {
        family:
          '"IBM Plex Sans", "Segoe UI", "Helvetica Neue", Arial, sans-serif',
        mono: '"IBM Plex Mono", "SF Mono", Menlo, Consolas, monospace',
        code: { fontSize: 13, lineHeight: 1.55 },
        subtext: { fontSize: 14, lineHeight: 1.5 },
        caption: { fontSize: 12 },
        heading3: { fontSize: 17, lineHeight: 1.35 },
      },
      weight: { medium: 500, semibold: 600 },
      radius: { md: 8, lg: 12 },
      dataviz: {
        categorical: [
          "#6eb6ff",
          "#7dd3a7",
          "#f0b45a",
          "#d48ad8",
          "#f07178",
          "#5ecfe8",
        ],
        other: "#7a869c",
      },
      tone: {
        info: { bg: "#152238", border: "#3a6ea5", text: "#9ec5f0" },
        warning: { bg: "#2a2114", border: "#a67c2e", text: "#e6c07b" },
        success: { bg: "#14241c", border: "#3d8f6a", text: "#8fd4b0" },
        danger: { bg: "#2a1518", border: "#a04555", text: "#f0a0a8" },
      },
    };
  }

  return {
    bg: { subtle: "#f4f6f9", elevated: "#ffffff", page: "#eef1f6" },
    border: { subtle: "#e2e7ef", default: "#cfd6e2", strong: "#9aa6b8" },
    text: {
      primary: "#1a2332",
      secondary: "#4a5568",
      tertiary: "#6b778c",
      accent: "#0b6bcb",
      inverse: "#ffffff",
    },
    font: {
      family:
        '"IBM Plex Sans", "Segoe UI", "Helvetica Neue", Arial, sans-serif',
      mono: '"IBM Plex Mono", "SF Mono", Menlo, Consolas, monospace',
      code: { fontSize: 13, lineHeight: 1.55 },
      subtext: { fontSize: 14, lineHeight: 1.5 },
      caption: { fontSize: 12 },
      heading3: { fontSize: 17, lineHeight: 1.35 },
    },
    weight: { medium: 500, semibold: 600 },
    radius: { md: 8, lg: 12 },
    dataviz: {
      categorical: [
        "#0b6bcb",
        "#1f8a5b",
        "#c27803",
        "#9b4d96",
        "#c0394a",
        "#0e8aa8",
      ],
      other: "#6b778c",
    },
    tone: {
      info: { bg: "#eaf3fc", border: "#7eb0e0", text: "#0b4f8a" },
      warning: { bg: "#fff6e5", border: "#e0b45a", text: "#7a5200" },
      success: { bg: "#e9f7ef", border: "#6cbc8e", text: "#1a6b40" },
      danger: { bg: "#fdecee", border: "#e08a94", text: "#8a2430" },
    },
  };
}

export function getTheme(dark?: boolean): GrokTheme {
  if (typeof dark === "boolean") {
    return buildTheme(dark);
  }
  if (typeof window !== "undefined" && window.matchMedia) {
    return buildTheme(window.matchMedia("(prefers-color-scheme: dark)").matches);
  }
  return buildTheme(false);
}

function subscribeColorScheme(onStoreChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getColorSchemeSnapshot() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function useGrokTheme(): GrokTheme {
  const dark = useSyncExternalStore(
    subscribeColorScheme,
    getColorSchemeSnapshot,
    () => false,
  );
  return useMemo(() => getTheme(dark), [dark]);
}
