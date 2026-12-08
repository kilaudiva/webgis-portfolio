export type CameraState = {
  center: [number, number]; // [lon, lat]
  zoom: number;
  pitch?: number;
  bearing?: number;
};

export type CategoryStop = { value: string | number; color: string };

export type StyleConfig = {
  fillColor?: string;
  fillOpacity?: number;
  strokeColor?: string;
  strokeWidth?: number;
  pointRadius?: number;
  opacity?: number; // raster opacity (0-1)
  categorized?: { field: string; stops: CategoryStop[]; fallback?: string };
  legendTitle?: string;
  raster?: {
    mode: "continuous" | "classified";
    min?: number;
    max?: number;
    colormap?: string; // TiTiler colormap name, e.g. viridis, rdylgn
    classes?: { value: number; label: string; color: string }[];
  };
};

export type MapLayer = {
  id: string;
  project_id: string;
  name: string;
  layer_type: "geojson" | "xyz_tile" | "cog";
  source_url: string;
  style_config: StyleConfig | null;
  z_index: number;
  visible_by_default: boolean;
};

export type Project = {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  category: string | null;
  tools: string[] | null;
  thumbnail_url: string | null;
  published: boolean;
  created_at: string;
  external_url?: string | null;
  embed_mode?: "embed" | "link" | null;
};

export type BasemapKey = "light" | "osm" | "satellite";

export type StoryChapter = {
  id: string;
  project_id: string;
  order_index: number;
  heading: string | null;
  body_markdown: string | null;
  camera_state: CameraState | null;
  active_layer_ids: string[] | null;
};

/* ---------- Phase 11: profile (LinkedIn-style biodata) ---------- */
// Dates are "YYYY-MM" strings (from <input type="month">). Empty `end` = still ongoing.
export type ExperienceItem = {
  id: string;
  title: string;
  org: string;
  location?: string;
  start: string;
  end?: string;
  description?: string;
};

export type EducationItem = {
  id: string;
  school: string;
  degree?: string;
  field?: string;
  start?: string;
  end?: string;
  description?: string;
};

export type CertificationItem = {
  id: string;
  name: string;
  issuer?: string;
  year?: string;
  url?: string;
};

export type LanguageItem = { id: string; name: string; level?: string };

export type Profile = {
  id: number;
  full_name: string;
  headline: string | null;
  location: string | null;
  about: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  email: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  website_url: string | null;
  skills: string[] | null;
  languages: LanguageItem[] | null;
  experience: ExperienceItem[] | null;
  education: EducationItem[] | null;
  certifications: CertificationItem[] | null;
  updated_at: string;
};
