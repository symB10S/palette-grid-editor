# Palette Maker

A simple web app for creating and editing colour palettes as square PNG grids.

## Features

- **n × n grid** with configurable image size (square PNG export)
- **Colour picker** per block
- **palette.json** in project root — auto-loaded on start
- **Local dev**: load and overwrite `palette.json`
- **Hosted (Vercel)**: upload/download JSON only (no overwrite)
- **Colour theory** suggestions (complementary, analogous, triadic, etc.)

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:5173 — changes can be saved back to `palette.json`.

## Deploy to Vercel

```bash
npm run build
```

Or connect the repo to Vercel. On hosted deployments, use **Upload JSON** and **Download JSON**; the **Save to palette.json** button is hidden.

## Palette file format

```json
{
  "gridSize": 8,
  "imageSize": 512,
  "colors": ["#e63946", "#f1faee", "..."]
}
```
