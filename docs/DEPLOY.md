# Deploy to Vercel

## 0. Check the build locally first
    npm install
    npm run build
Fix any error it prints before deploying. Vercel runs the same command.

## 1. Put the code on GitHub
    git init
    git add .
    git commit -m "WebGIS portfolio"
    # create an empty repo on github.com, then:
    git remote add origin https://github.com/YOU/webgis-portfolio.git
    git push -u origin main
`.gitignore` keeps `.env.local` out. Never commit it.

## 2. Import into Vercel
1. vercel.com > Add New > Project > pick the repo (Next.js is auto-detected).
2. Before clicking Deploy, add Environment Variables:

| Name | Value |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL | Supabase Project URL |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Supabase anon public key |
| NEXT_PUBLIC_TITILER_URL | your https TiTiler address (skip if no raster layers) |
| NEXT_PUBLIC_SITE_URL | your final address, e.g. https://yourname.vercel.app |

3. Deploy. Variables starting with NEXT_PUBLIC_ are baked in at build time,
   so after changing one you must Redeploy.

The anon key is meant to be public. What protects your data is the
row-level-security from `phase1_setup.sql`, and sign-ups being switched off.

## 3. Supabase settings
- Authentication > URL Configuration: set Site URL to your Vercel address.
- Authentication > Sign In / Providers: confirm "Allow new users to sign up" is OFF.

## 4. TiTiler (raster layers)
Once your site has a final address, restrict TiTiler to it by setting the
environment variable `TITILER_API_CORS_ORIGINS` to that address on your
TiTiler host. TiTiler must be reachable over https.

## 5. Custom domain (optional)
Vercel > Project > Settings > Domains > add it and follow the DNS steps.
Then update NEXT_PUBLIC_SITE_URL and Redeploy.

## 6. Post-deploy checklist
- [ ] /admin/login works and /admin is NOT reachable when signed out
- [ ] Create a test project, publish it, and see it on the home page (can take up to a minute)
- [ ] Open a story project on your phone: map pinned on top, scrolling flies the map
- [ ] Raster layer and legend show up
- [ ] Share a project link in a chat and check the preview card
- [ ] Add your site in Google Search Console and submit /sitemap.xml

## Free-tier things to know
- Supabase free projects are paused after a period of inactivity (about a week).
  If your site goes quiet, log into the dashboard and restore it.
- Supabase free storage/bandwidth is limited. Simplify big vector files
  (mapshaper.org) and keep very large rasters on separate storage (e.g. Cloudflare R2).
- Vercel Hobby is for personal, non-commercial use, which fits a portfolio.

## Troubleshooting
- Empty gallery: project not published, or the SQL file was not fully run.
- Admin login fails: user not created in Supabase > Authentication > Users.
- Map blank on the live site only: env vars missing in Vercel; add and Redeploy.
- Raster tiles missing on the live site: TiTiler on http (blocked) or CORS.
