# KrayZerld.github.io

Minimalist single-page personal card powered by React, Vite, Tailwind CSS, and Motion — designed with an **Astral Dusk** diffused mesh backdrop and 4K fluid scaling.

## Quick Start

```bash
pnpm install
pnpm run dev
```

## Build

```bash
pnpm run build
pnpm run preview
```

## Customization

Edit `src/data/profile.ts` to update your display name, tagline, email address, or footer labels without touching UI components.

## GitHub Pages Deployment

1. Push this repository to `https://github.com/KrayZerld/KrayZerld.github.io` on the `main` branch.
2. In your repository **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. Every push to `main` automatically builds and deploys the site via `.github/workflows/deploy.yml`.
