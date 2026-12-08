# WebGIS Portfolio

A personal WebGIS portfolio and spatial project showcase built with Next.js, MapLibre GL, Supabase (PostgreSQL and PostGIS), and TiTiler. The application presents spatial projects, StoryMaps, static cartography, external web mapping applications, and technical notes within a desktop-style workspace interface alongside an authenticated content management panel.

## Overview

The platform is designed to host and present multiple forms of geospatial work in a single deployment:

- **Interactive Desktop Interface:** Organizes portfolio sections, projects, and documents into draggable icons, movable windows, a bottom application dock, and pinned notes. On smaller screens, the layout adapts to a standard mobile grid and modal sheet view.
- **Interactive Web Maps:** Renders vector layers (GeoJSON, KML, and zipped Shapefiles) using MapLibre GL JS with attribute-driven styling, opacity controls, and feature inspection popups.
- **Basemap Support:** Includes built-in Esri tile services (Topographic, Imagery, Street, Terrain, Shaded Relief, Physical, National Geographic, Light Gray, and Dark Gray) as well as custom XYZ tile endpoints.
- **StoryMaps:** Pairs Markdown chapters with saved camera coordinates, zoom, pitch, bearing, and per-chapter layer visibility, allowing visitors to switch between guided narrative reading and free map exploration.
- **Raster Visualization:** Integrates with TiTiler to render Cloud Optimized GeoTIFF (COG) datasets using continuous color ramps or discrete class palettes.
- **Multi-Format Publishing:** Supports embedded external web applications (Google Earth Engine Apps, ArcGIS Online, Mapbox, Felt), high-resolution static cartography plates with a zoomable viewer, Markdown articles, and downloadable PDF documents such as a curriculum vitae.
- **Administration Panel (`/admin`):** Provides an authenticated interface for uploading spatial files, configuring map styles, editing desktop layout settings, and managing profile sections.

## Technology Stack

- **Framework:** Next.js 14 (App Router), React, TypeScript, Tailwind CSS
- **Mapping & Geospatial:** MapLibre GL JS, TiTiler, client-side KML and Shapefile-to-GeoJSON conversion
- **Database, Storage & Auth:** Supabase (PostgreSQL, PostGIS, Row-Level Security, Storage buckets, Email/Password authentication)
- **Hosting:** Vercel

## Repository Structure

```text
├── app/
│   ├── about/                  # Standalone profile and curriculum vitae route
│   ├── admin/
│   │   ├── articles/new/       # Markdown article editor
│   │   ├── cartography/new/    # Static map plate uploader
│   │   ├── login/              # Admin authentication page
│   │   ├── new/                # Vector and raster project creator
│   │   ├── site/               # Desktop layout, theme, notes, and section settings
│   │   ├── webmaps/new/        # External web map embedder
│   │   └── page.tsx            # Admin dashboard
│   └── page.tsx                # Main landing page and desktop workspace
├── components/
│   ├── admin/                  # Admin form components and live layout previews
│   ├── DeskIcon.tsx            # Desktop icon component
│   ├── Desktop.tsx             # Desktop window manager, dock, and sticky notes
│   ├── MapViewer.tsx           # MapLibre GL map component
│   ├── ProfileView.tsx         # Profile, web map embed, and cartography lightbox views
│   └── SectionView.tsx         # Markdown and PDF document section renderer
└── lib/
    ├── convert.ts              # Spatial format conversion utilities
    ├── siteSettings.ts         # Default layout configuration and settings helpers
    └── supabase.ts             # Supabase client configuration
```

