# Prasanto Mahato | Portfolio

A scroll-driven 3D developer portfolio built with React, Vite, Three.js, GSAP ScrollTrigger and Lenis.

## Getting started

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev            # local development
npm run build          # production site in dist/
npm run build:single   # one self-contained HTML file in dist-single/
npm run preview        # serve the production build locally
npm run format         # format the source with Prettier
```

## Deploying

Run `npm run build` and upload the `dist/` folder to Netlify, Vercel or GitHub Pages.

The single-file build does not embed the résumé PDF. Keep the PDF next to the HTML file, or use the normal build.

## Editing your details

| What | Where |
|---|---|
| Name, contact links, objective, photo | `src/data/profile.js` |
| Projects | `src/data/projects.js` |
| Skills and "Why me" | `src/data/skills.js` |
| Internships, awards, education | `src/data/experience.js` |
| Menu items | `src/data/navigation.js` |
| Résumé download | `public/Prasanto-Mahato-Resume.pdf` |

Set `phone` to `''` in `profile.js` to keep the number off the public site.

See [docs/STRUCTURE.md](docs/STRUCTURE.md) for how the code is organised and [docs/CREDITS.md](docs/CREDITS.md) for asset licences.
