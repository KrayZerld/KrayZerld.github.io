# KrayZerld.github.io

Minimalist single-page personal observatory powered by React, Vite, Tailwind CSS, and Motion — designed with a **Midnight Cyanotype Observatory** visual system, Swiss asymmetric typography, live Keplerian orbital drafting canvas, and 4K fluid scaling.

## Design Highlights

- **Midnight Cyanotype Palette**: Prussian/midnight blueprint wash (`#08152C`), dual-scale engineering grid (`28px` / `140px`), cyanotype paper grain, `1px` architectural frame with `#F5C30A` corner registration marks, and `#7EC8FF` / `#F5C30A` celestial accents.
- **Swiss Asymmetric Layout**: Left editorial column (`FIG. 01` + `KrayZerld` + single-line Georgia italic `Shall We Dance.`) paired with the Solar Focus emblem and five 2.5D Keplerian orbits anchored on the right.
- **Interactive Blueprint Telemetry & Callouts**:
  - Hover or click the Solar Emblem to reveal a 45° CAD leader-line email callout and copy the address with an expanding compass ripple.
  - Hover or click `♓` / `♊` in the footer to reveal 45° zodiac tooltips (`KrayZerld` / `Geminyan`), highlight the matching orbit with a dashed Solar radius vector, and switch the bottom-left readout from `WHERE STARS BEGIN TO DANCE` to live orbital elements (`M`, `r/a`, `e`).
  - Desktop pointer tracking draws a crisp blueprint crosshair reticle and updates live Solar polar coordinates (`AZ` / `R`) in the bottom-right corner.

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
