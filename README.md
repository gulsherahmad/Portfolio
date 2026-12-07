# Gulsher portfolio

Static site built with Astro. The home page is a 3D mountain (three.js): scroll to hike down past each project.

    npm install
    npm run dev       # work on it
    npm run build     # output in dist/
    npm run preview   # look at the built site

## Replace before going live
- Adding a project to `src/data/site.ts` adds a stop on the trail.
- `src/data/site.ts`: email, social links, role, statement and all three projects.
- `src/pages/about.astro`: the introduction and the four steps.
- `src/layouts/Base.astro` and `src/pages/index.astro`: footer question and the summit and base camp wording.
- `public/og.png`: the social share image. Re-make it if the hero changes.

## Deploy
Published with GitHub Pages: every push to `main` rebuilds the site (`.github/workflows/deploy.yml`).
The site is served from `/Portfolio/`, so wrap new internal links in `to()` from `src/data/to.ts`.
