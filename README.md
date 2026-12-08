# WebGIS Portfolio

Next.js + MapLibre + Supabase (PostGIS) portfolio with an admin panel,
StoryMap mode, Explorer mode and raster (COG) layers.

## Run locally
1. `npm install`
2. Copy `.env.local.example` to `.env.local` and fill it in
3. `npm run dev` -> http://localhost:3000 (admin: /admin/login)

## Docs
- `docs/DEPLOY.md`       deploy to Vercel
- `docs/RASTER_SETUP.md` COG + TiTiler workflow
- `phase1_setup.sql`     database schema (run once in Supabase)
