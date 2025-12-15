Assets folder (public)
======================

Place your static files here. Anything under `public/` is served at the site root.

Structure
- /assets/logos        → brand logos (SVG/PNG)
- /assets/icons        → standalone icons
- /assets/images       → general images/photos
- /assets/illustrations→ decorative illustrations
- /assets/products     → product images

How to reference in React (Vite)
- Use absolute paths from the root. Example:
  <img src="/assets/logos/logo.svg" alt="Logo" />

Notes
- Prefer SVG for logos/icons when possible.
- Keep file names kebab-case (e.g., main-logo.svg, hero-1.png).
- Optimize big images for web to reduce bundle size.
