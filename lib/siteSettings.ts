import type { CSSProperties } from "react";
import { supabase } from "./supabase";
import { site } from "./site";

export type FontEntry = {
  family: string;
  source: "google" | "upload";
  url?: string; // uploaded file
  format?: string; // woff2 | woff | truetype | opentype
  weights?: string; // google only, e.g. "400;700"
};

export type SectionType = "hero" | "projects" | "about" | "contact" | "text" | "profile" | "pdf";

export type SectionPdf = {
  id: string;
  url: string;
  title: string;
  description?: string;
  height?: number; // px height for embedded viewer (default 640)
  showEmbed?: boolean; // default true
};

export type SectionImage = {
  id?: string;
  url: string;
  title?: string;
  alt?: string;
  caption?: string;
  category?: string;
  year?: string;
  tools?: string;
};

export type ArticleItem = {
  id: string;
  title: string;
  subtitle?: string;
  date?: string;
  category?: string;
  tags?: string;
  coverUrl?: string;
  body: string; // markdown
};

export type WebMapLinkItem = {
  id: string;
  title: string;
  slug: string;
  url: string;
  platform?: string; // e.g. Google Earth Engine, ArcGIS Online, Mapbox, Custom WebGIS
  category?: string;
  tools?: string;
  summary?: string;
  thumbnailUrl?: string;
  displayMode: "embed" | "new_tab"; // run inside my web (iframe + Open in new page) or open in new tab
  projectId?: string; // linked row in Supabase `projects` table so it appears in My Portfolio too
  createdAt?: string;
};

export type StickyNote = {
  id: string;
  title?: string;
  text: string;
  color: string;
  textColor?: string;
  font?: string;
  fontSize?: "sm" | "md" | "lg";
  decoration?: "none" | "tape" | "pin" | "paperclip" | "stamp";
  rotate?: number;
  x: number; // percent
  y: number; // percent
  width?: number; // px
};

export type DesktopIcon = {
  id: string;
  label: string;
  style: "text" | "folder" | "app" | "notes" | "badge" | "album" | "map" | "resume";
  color?: string;
  customIcon?: string; // uploaded PNG
  badge?: "none" | "projects" | "categories";
  sectionIds: string[]; // sections shown inside this icon window
  windowSize?: "sm" | "md" | "lg" | "full";
  windowTitle?: string;
  windowBg?: string;
  windowBgColor2?: string;
  windowBgImage?: string;
  windowBgOverlay?: number;
  windowTextColor?: string;
  windowTitleBg?: string;
  windowTitleColor?: string;
  windowFont?: string;
  windowPadding?: "none" | "compact" | "normal";
  autoOpen?: boolean;
  x?: number; // percent
  y?: number;
};

export type Desktop = {
  wallpaper: {
    type: "color" | "gradient" | "image";
    color: string;
    color2: string;
    image?: string;
    overlay: number;
    pattern: "none" | "dots" | "grid" | "lines";
    patternColor: string;
  };
  menuBar: {
    show: boolean;
    text: string;
    showCounters: boolean;
    showClock: boolean;
    showAppleMenu?: boolean;
    linkedinUrl?: string;
    githubUrl?: string;
    email?: string;
    bg: string;
    color: string;
    font?: string;
  };
  dock?: {
    show: boolean;
    showAdminShortcut?: boolean;
  };
  icons: DesktopIcon[];
  stickyNotes: StickyNote[];
  allowVisitorIconDrag?: boolean;
  allowVisitorNoteEdit?: boolean;
  iconSize: "sm" | "md" | "lg";
  arrangement: "grid-left" | "grid-center" | "free";
  gap: number;
  padding: number;
  iconLabelColor: string;
  labelChip: boolean;
  iconFont?: string;
  windowStyle: {
    titleBg: string;
    titleColor: string;
    bodyBg: string;
    bodyBg2?: string;
    bodyImage?: string;
    bodyOverlay?: number;
    radius: number;
    shadow: boolean;
    titleFont?: string;
    macTrafficLights?: boolean;
  };
};

export type Profile = {
  name: string;
  headline: string;
  location?: string;
  photoUrl?: string;
  coverUrl?: string;
  coverColor?: string;
  coverColor2?: string;
  about?: string; // markdown
  experience: { title: string; org: string; period?: string; location?: string; description?: string }[];
  education: { school: string; degree?: string; period?: string; description?: string }[];
  skills?: string; // comma separated
  certifications: { name: string; issuer?: string; year?: string }[];
  languages?: string;
  gallery: SectionImage[];
  articles?: ArticleItem[];
  webmaps?: WebMapLinkItem[];
  contactLabel?: string;
  contactHref?: string;
  links?: string; // Label | url per line
};

export type Section = {
  id: string;
  type: SectionType;
  visible: boolean;
  navLabel?: string;
  eyebrow?: string;
  title: string;
  body: string; // markdown
  tags?: string; // comma separated chips
  buttonLabel?: string;
  buttonHref?: string;
  links?: string; // one per line: Label | url
  bgColor?: string;
  bgColor2?: string; // gradient end
  textColor?: string;
  bgImage?: string;
  overlay?: number; // 0..0.85 dark overlay on image
  align: "left" | "center" | "right";
  titleSize: "sm" | "md" | "lg" | "xl";
  textSize: "sm" | "md" | "lg";
  padding: "compact" | "normal" | "spacious";
  titleFont?: string;
  bodyFont?: string;
  images?: SectionImage[];
  pdfs?: SectionPdf[];
  imagePosition?: "above" | "below" | "left" | "right";
  imageSize?: "sm" | "md" | "lg" | "full";
  profile?: Profile;
  sourceId?: string; // profile sections: use the data of another profile section
  profileShow?: string[]; // which profile cards to show (empty/undefined = all)
};

export type SiteSettings = {
  siteName: string;
  role: string;
  footerText: string; // {year} is replaced
  fonts: FontEntry[];
  layout?: "classic" | "desktop";
  desktop?: Desktop;
  headingFont?: string;
  bodyFont?: string;
  projectOrder?: string[];
  sections: Section[];
};

const SECTION_BASE: Omit<Section, "id" | "type"> = {
  visible: true,
  title: "",
  body: "",
  align: "left",
  titleSize: "md",
  textSize: "md",
  padding: "normal",
};

export function newSection(type: SectionType, over: Partial<Section> = {}): Section {
  const rand = Math.random().toString(36).slice(2, 7);
  const id = type === "text" ? `text-${rand}` : type === "pdf" ? `pdf-${rand}` : type;
  return {
    ...SECTION_BASE,
    id,
    type,
    title: type === "text" ? "New section" : type === "pdf" ? "Document / PDF" : "",
    body:
      type === "text"
        ? "Write something here. **Markdown** works."
        : type === "pdf"
        ? "View inline or download the PDF document below."
        : "",
    pdfs: type === "pdf" ? [] : undefined,
    bgColor: "#ffffff",
    textColor: "#0f172a",
    ...over,
  };
}

export function defaultSettings(): SiteSettings {
  return {
    siteName: site.name,
    role: site.role,
    footerText: `© {year} ${site.name}`,
    fonts: [],
    layout: "classic",
    desktop: defaultDesktop(),
    sections: [
      newSection("hero", {
        eyebrow: site.role,
        title: site.tagline,
        buttonLabel: "View projects",
        buttonHref: "#projects",
        bgColor: "#0f172a",
        bgColor2: "#1e3a8a",
        textColor: "#ffffff",
        titleSize: "xl",
        padding: "spacious",
      }),
      newSection("projects", {
        navLabel: "Projects",
        title: "Projects",
        body: "Open any project to explore the map, or follow its story.",
        bgColor: "#f8fafc",
      }),
      newSection("about", {
        navLabel: "About",
        title: "About",
        body: site.about.join("\n\n"),
        tags: site.skills.flatMap((g) => g.items).join(", "),
      }),
      newSection("contact", {
        navLabel: "Contact",
        title: "Let's work together",
        body: "Have a mapping or remote sensing project in mind?",
        buttonLabel: site.email,
        buttonHref: `mailto:${site.email}`,
        links: site.links.map((l) => `${l.label} | ${l.href}`).join("\n"),
        bgColor: "#0f172a",
        textColor: "#ffffff",
        align: "center",
      }),
    ],
  };
}

export function mergeSettings(raw: any): SiteSettings {
  const d = defaultSettings();
  if (!raw || typeof raw !== "object") return d;
  return {
    siteName: raw.siteName ?? d.siteName,
    role: raw.role ?? d.role,
    footerText: raw.footerText ?? d.footerText,
    fonts: Array.isArray(raw.fonts) ? raw.fonts : [],
    layout: raw.layout === "desktop" ? "desktop" : "classic",
    desktop: mergeDesktop(raw.desktop),
    headingFont: raw.headingFont || undefined,
    bodyFont: raw.bodyFont || undefined,
    projectOrder: Array.isArray(raw.projectOrder) ? raw.projectOrder.filter((x: any) => typeof x === "string") : undefined,
    sections: Array.isArray(raw.sections)
      ? raw.sections.map((s: any) => ({ ...SECTION_BASE, ...s }))
      : d.sections,
  };
}

export async function getSettings(): Promise<SiteSettings> {
  try {
    const { data } = await supabase.from("site_settings").select("data").eq("id", "main").maybeSingle();
    return mergeSettings(data?.data);
  } catch {
    return defaultSettings();
  }
}

// ---------- helpers shared by server pages and the admin preview

const safeName = (n: string) => n.replace(/["'\\<>{};]/g, "").trim();

export function fontStack(family?: string): string | undefined {
  if (!family) return undefined;
  const n = safeName(family);
  return n ? `"${n}", -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif` : undefined;
}

export function fontVars(s: SiteSettings): CSSProperties {
  const v: Record<string, string> = {};
  const h = fontStack(s.headingFont);
  const b = fontStack(s.bodyFont);
  if (h) v["--font-heading"] = h;
  if (b) v["--font-body"] = b;
  return v as CSSProperties;
}

export function safeHref(h?: string): string | undefined {
  const t = h?.trim();
  return t && /^(https?:|mailto:|tel:|#|\/)/i.test(t) ? t : undefined;
}

export function parseLinks(text?: string): { label: string; href: string }[] {
  return (text ?? "")
    .split("\n")
    .map((line) => {
      const i = line.indexOf("|");
      if (i < 0) return null;
      const label = line.slice(0, i).trim();
      const href = safeHref(line.slice(i + 1));
      return label && href ? { label, href } : null;
    })
    .filter(Boolean) as { label: string; href: string }[];
}

export function newProfile(): Profile {
  return {
    name: site.name,
    headline: site.role,
    location: "",
    about: site.about[0] ?? "",
    experience: [],
    education: [],
    skills: site.skills.flatMap((g) => g.items).join(", "),
    certifications: [],
    languages: "",
    gallery: [],
    articles: [],
    webmaps: [],
    contactLabel: "Contact me",
    contactHref: `mailto:${site.email}`,
    links: site.links.map((l) => `${l.label} | ${l.href}`).join("\n"),
  };
}

// ---------------- macOS Spatial Desktop layout ----------------

export function defaultDesktop(): Desktop {
  return {
    wallpaper: {
      type: "gradient",
      color: "#ede6d6",
      color2: "#d8ccb8",
      overlay: 0.25,
      pattern: "dots",
      patternColor: "#8c7f6a",
    },
    menuBar: {
      show: true,
      text: "",
      showCounters: false,
      showClock: true,
      showAppleMenu: true,
      linkedinUrl: "",
      githubUrl: "",
      email: site.email,
      bg: "rgba(255, 255, 255, 0.76)",
      color: "#1d1d1f",
    },
    dock: {
      show: true,
      showAdminShortcut: false,
    },
    icons: [],
    stickyNotes: [
      {
        id: "note-welcome",
        title: "Field Note",
        text: "Welcome to my spatial desk!\n• Drag any icon or note around\n• Click folders to explore maps & cartography\n• Zoom any map in Carto Albums",
        color: "#fef08a",
        textColor: "#422006",
        fontSize: "sm",
        decoration: "tape",
        rotate: -1.5,
        x: 82,
        y: 26,
        width: 220,
      },
    ],
    allowVisitorIconDrag: true,
    allowVisitorNoteEdit: true,
    iconSize: "md",
    arrangement: "free",
    gap: 28,
    padding: 32,
    iconLabelColor: "#1d1d1f",
    labelChip: true,
    windowStyle: {
      titleBg: "#f5f5f7",
      titleColor: "#1d1d1f",
      bodyBg: "#ffffff",
      radius: 14,
      shadow: true,
      macTrafficLights: true,
    },
  };
}

export function mergeDesktop(raw: any): Desktop {
  const d = defaultDesktop();
  if (!raw || typeof raw !== "object") return d;
  return {
    ...d,
    ...raw,
    wallpaper: { ...d.wallpaper, ...(raw.wallpaper ?? {}) },
    menuBar: {
      ...d.menuBar,
      ...(raw.menuBar ?? {}),
      showCounters: raw.menuBar?.showCounters ?? false,
    },
    dock: { ...d.dock, ...(raw.dock ?? {}) },
    windowStyle: { ...d.windowStyle, ...(raw.windowStyle ?? {}) },
    icons: Array.isArray(raw.icons)
      ? raw.icons.map((i: any) => ({
          sectionIds: [],
          ...i,
          sectionIds: Array.isArray(i.sectionIds) ? i.sectionIds : [],
        }))
      : d.icons,
    stickyNotes: Array.isArray(raw.stickyNotes) ? raw.stickyNotes : d.stickyNotes,
  };
}

/** A profile section can borrow the data of another profile section */
export function resolveSection(s: Section, all: Section[]): Section {
  if (s.type !== "profile" || !s.sourceId) return s;
  const src = all.find((x) => x.id === s.sourceId && x.type === "profile");
  return src?.profile ? { ...s, profile: src.profile } : s;
}

/** Creates the 6 default macOS desktop icons + the sections (windows) behind them */
export function desktopPreset(s: SiteSettings): SiteSettings {
  const rand = () => Math.random().toString(36).slice(2, 7);
  const sections = [...s.sections];
  const has = (id: string) => sections.some((x) => x.id === id);
  const add = (sec: Section) => {
    if (!has(sec.id)) sections.push(sec);
  };

  let dataId = sections.find((x) => x.type === "profile" && !x.sourceId)?.id;
  if (!dataId) {
    dataId = has("profile") ? `profile-${rand()}` : "profile";
    sections.push(
      newSection("profile", {
        id: dataId,
        visible: false,
        bgColor: "#f5f5f7",
        textColor: "#1d1d1f",
        profile: newProfile(),
      })
    );
  }

  add(
    newSection("text", {
      id: "win-about",
      visible: false,
      eyebrow: "about me.txt",
      title: "About me",
      body: site.about.join("\n\n"),
      bgColor: "#fffdf9",
      textColor: "#1d1d1f",
      imagePosition: "left",
      imageSize: "sm",
    })
  );
  add(
    newSection("profile", {
      id: "win-experience",
      visible: false,
      sourceId: dataId,
      profileShow: ["top", "experience", "education", "skills", "languages"],
      bgColor: "#f5f5f7",
      textColor: "#1d1d1f",
    })
  );
  add(
    newSection("projects", {
      id: "win-portfolio",
      visible: false,
      title: "My portfolio",
      body: "Open a project to explore the interactive map or follow its StoryMap.",
      bgColor: "#f8fafc",
      textColor: "#0f172a",
    })
  );
  add(
    newSection("profile", {
      id: "win-articles",
      visible: false,
      sourceId: dataId,
      profileShow: ["articles"],
      bgColor: "#fffdf9",
      textColor: "#1d1d1f",
    })
  );
  add(
    newSection("profile", {
      id: "win-achievements",
      visible: false,
      sourceId: dataId,
      profileShow: ["certifications"],
      bgColor: "#f5f5f7",
      textColor: "#1d1d1f",
    })
  );
  add(
    newSection("profile", {
      id: "win-albums",
      visible: false,
      sourceId: dataId,
      profileShow: ["gallery"],
      bgColor: "#f5f5f7",
      textColor: "#1d1d1f",
    })
  );
  add(
    newSection("pdf", {
      id: "win-resume",
      visible: false,
      eyebrow: "curriculum vitae",
      title: "Resume / CV",
      body: "Upload your Resume / CV PDF in Admin → Landing page → Sections (or attach PDFs to any section).",
      pdfs: [],
      bgColor: "#ffffff",
      textColor: "#0f172a",
    })
  );

  const icons: DesktopIcon[] = [
    { id: "about", label: "about me.txt", style: "text", color: "#475569", sectionIds: ["win-about"], windowSize: "md", x: 12, y: 20 },
    { id: "experience", label: "my experience", style: "folder", color: "#38bdf8", sectionIds: ["win-experience"], windowSize: "lg", x: 12, y: 46 },
    { id: "portfolio", label: "my portfolio", style: "app", color: "#2563eb", badge: "none", sectionIds: ["win-portfolio"], windowSize: "lg", x: 32, y: 28 },
    { id: "articles", label: "my articles", style: "notes", color: "#10b981", sectionIds: ["win-articles"], windowSize: "lg", x: 32, y: 56 },
    { id: "achievements", label: "my achievement, certification", style: "badge", color: "#a855f7", sectionIds: ["win-achievements"], windowSize: "md", x: 54, y: 22 },
    { id: "albums", label: "carto albums", style: "album", color: "#ec4899", sectionIds: ["win-albums"], windowSize: "lg", x: 54, y: 50 },
    { id: "resume", label: "resume / CV.pdf", style: "resume", color: "#dc2626", sectionIds: ["win-resume"], windowSize: "lg", x: 12, y: 72 },
  ];

  return { ...s, layout: "desktop", sections, desktop: { ...(s.desktop ?? defaultDesktop()), icons } };
}
