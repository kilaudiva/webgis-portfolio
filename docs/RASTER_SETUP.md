# Raster (COG) workflow

Your remote sensing results (LULC, NDVI, change detection) are shown as
Cloud Optimized GeoTIFFs. A small tile server (TiTiler) turns them into map
tiles on demand, so the browser never downloads the whole raster.

    GEE / QGIS -> COG file -> storage (public URL) -> TiTiler -> MapLibre

## 1. Make a COG

**From Google Earth Engine** (export, do not use getMapId links for the
portfolio: those tile URLs expire):

    Export.image.toDrive({
      image: classified,            // your ee.Image
      description: 'lulc_2024',
      scale: 30,
      region: aoi,
      fileFormat: 'GeoTIFF',
      formatOptions: {cloudOptimized: true},
      maxPixels: 1e13
    });

**From QGIS / any GeoTIFF:** `rio cogeo create input.tif output_cog.tif`
(pip install rio-cogeo), or QGIS: Export > Save As > GeoTIFF with
"Cloud Optimized" in the creation options.

Use EPSG:4326 or EPSG:3857 if you can, and keep classified rasters as
integer values (0-255) so classes map cleanly.

## 2. Host the file

- Under 50 MB: upload it in the admin layer form (goes to Supabase `geodata`).
- Larger: put it on Cloudflare R2 / any public storage that supports HTTP
  range requests and paste the public URL.

## 3. Run TiTiler

**Test locally:**

    pip install titiler.application uvicorn
    uvicorn titiler.application.main:app --port 8000

Set `NEXT_PUBLIC_TITILER_URL=http://localhost:8000` (local only; it cannot
read files that are not reachable from your machine).

**Free hosting on Hugging Face Spaces:** create a new Space, SDK = Docker,
and add this Dockerfile:

    FROM ghcr.io/developmentseed/titiler:latest
    ENV PORT=7860
    CMD ["uvicorn", "titiler.application.main:app", "--host", "0.0.0.0", "--port", "7860"]

Your URL will look like `https://USER-SPACENAME.hf.space`. Free Spaces sleep
when idle, so the first tile request after a while is slow. Render, Fly.io
or Railway also work.

The TiTiler URL must be https once your site is on Vercel.

## 4. Use it

Admin > New project > Add layer > "Raster COG": paste/upload the file, then
choose Continuous (colormap + min/max) or Classified (value, label, color per
class). The legend is built from those settings automatically.

If tiles do not appear, open
`YOUR_TITILER/cog/info?url=YOUR_COG_URL` in the browser first. If it fails,
the problem is the file URL or TiTiler, not the site. If your TiTiler is an
older version, set `NEXT_PUBLIC_TITILER_TILE_PATH` (see .env.local.example).
