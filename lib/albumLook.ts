import type { CSSProperties } from "react";
import { defaultProfileTheme, fontStack, type ProfileTheme, type Section } from "./siteSettings";

/** The Carto Albums look (from the profile theme), reused by the portfolio and PDF popups */
export function albumLook(sections: Section[]) {
  const source =
    sections.find((s) => s.type === "profile" && !s.sourceId && s.profile) ??
    sections.find((s) => s.type === "profile" && s.profile);
  const t: ProfileTheme = { ...defaultProfileTheme(), ...(source?.profile?.theme ?? {}) };
  const border = t.borderColor || "#8c7a75";

  const button: CSSProperties = {
    backgroundColor: `var(--btn-bg, ${t.buttonBg || "#fdf2f4"})`,
    color: `var(--btn-text, ${t.buttonText || "#4a3b36"})`,
    border: `1.5px solid var(--btn-border, ${t.buttonBorderColor || border})`,
    borderRadius: t.buttonRadius ?? 999,
  };

  return {
    text: t.primaryTextColor || "#3d2f2b",
    muted: t.mutedTextColor || "#75635e",
    bodyFont: fontStack(t.bodyFont),
    mono: fontStack(t.monoFont) || 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Courier New", monospace',
    card: {
      backgroundColor: t.rowBg || "#ffffff",
      border: `${t.rowBorderWidth ?? 1.5}px ${t.rowBorderStyle || "solid"} ${t.rowBorderColor || "#a89893"}`,
      borderRadius: t.rowRadius ?? 16,
      boxShadow: t.rowShadow ? "0 3px 8px rgba(0,0,0,0.08)" : undefined,
    } as CSSProperties,
    button,
    activePill: {
      backgroundColor: `var(--pill-bg, ${t.filterPillBg || "#e3e8ff"})`,
      color: `var(--pill-text, ${t.filterPillText || "#3d2f2b"})`,
      border: `1.5px solid var(--pill-border, ${border})`,
      borderRadius: 999,
    } as CSSProperties,
  };
}

export type AlbumLook = ReturnType<typeof albumLook>;
