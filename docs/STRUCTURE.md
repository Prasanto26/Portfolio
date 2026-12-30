# Project structure

```text
prasanto-portfolio/
├── index.html
├── package.json
├── vite.config.js
├── .editorconfig  .prettierrc  .gitignore
├── docs/                   Structure notes and asset credits
├── public/                 Files served as they are (résumé PDF)
└── src/
    ├── main.jsx            Entry point
    ├── app/App.jsx         Page composition and UI state
    ├── components/
    │   ├── layout/         Header, Preloader
    │   ├── sections/       One file per page section
    │   ├── panels/         Detail drawer and contact letter form
    │   └── ui/             Small reusable pieces
    ├── hooks/              Scroll animation, 3D engine loading, input
    ├── store/              Scroll state shared by React and the 3D loop
    ├── utils/              Intro animation, motion preference
    ├── data/               All text content
    ├── three/
    │   ├── core/           Renderer loop and asset loading
    │   ├── scenes/         space, delta, city, room
    │   ├── objects/        Building geometry
    │   └── utils/          Noise and code-drawn textures
    ├── styles/             CSS by area, imported in order by index.css
    └── assets/             images, textures, models, hdr
```

## Data flow

Scroll → `useScrollAnimations` → `scrollStore` → `three/core/engine` → the scene for the active section.
