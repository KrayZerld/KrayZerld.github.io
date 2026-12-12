import { expLerpFactor } from './orbitalMath';
import type { CanvasViewport } from './canvasViewport';

interface StarSeed {
  nx: number;
  ny: number;
  cross: boolean;
  baseSize: number;
  depth: number;
  alpha: number;
  phase: number;
}

const MAX_STARS = 130;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createStarCatalog(): StarSeed[] {
  const rand = mulberry32(0x202604);
  const stars: StarSeed[] = [];

  for (let i = 0; i < MAX_STARS; i += 1) {
    const cross = i % 5 === 0;
    stars.push({
      nx: rand(),
      ny: rand(),
      cross,
      baseSize: cross ? 3.2 : 1.0 + rand() * 1.1,
      depth: cross ? 0.55 + rand() * 0.45 : 0.2 + rand() * 0.6,
      alpha: 0.16 + rand() * 0.34,
      phase: rand() * Math.PI * 2,
    });
  }

  return stars;
}

const STAR_CATALOG = createStarCatalog();

export function createStarRenderer(ctx: CanvasRenderingContext2D, view: CanvasViewport, reducedMotion: boolean, lit: boolean) {
  let starGlow = lit ? 1 : 0;
  return (elapsedSec: number, px: number, py: number, dtSec: number, highlighted: boolean) => {
    const { width, height, hiDpiScale } = view;
    const visibleStars = Math.max(48, Math.min(MAX_STARS, Math.round(width * height / 16000)));
    const target = highlighted ? 1 : 0;
    starGlow = reducedMotion ? target : starGlow + (target - starGlow) * expLerpFactor(0.14, dtSec);
    if (Math.abs(target - starGlow) < 0.001) starGlow = target;
    // Gentle ~1/3 subtle parallax breath
    const parallaxX = -px * 7;
    const parallaxY = -py * 5;

    for (let i = 0; i < visibleStars; i += 1) {
      const s = STAR_CATALOG[i];
      const twinkle = reducedMotion ? 1 : 0.72 + 0.28 * Math.sin(elapsedSec * 1.1 + s.phase);
      const glow = s.cross ? 0 : starGlow;
      const base = s.alpha * twinkle;
      const alpha = (base + (0.72 + 0.26 * twinkle - base) * glow).toFixed(2);
      const sx = s.nx * width + parallaxX * s.depth;
      const sy = s.ny * height + parallaxY * s.depth;
      const size = s.baseSize * hiDpiScale * (1 + 0.55 * glow);

      if (glow > 0) {
        ctx.fillStyle = `rgba(126, 200, 255, ${0.12 * glow * twinkle})`;
        ctx.beginPath();
        ctx.arc(sx, sy, size * 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      if (s.cross) {
        ctx.strokeStyle = `rgba(244, 247, 252, ${alpha})`;
        ctx.lineWidth = 0.9 * hiDpiScale;
        ctx.beginPath();
        ctx.moveTo(sx - size, sy);
        ctx.lineTo(sx + size, sy);
        ctx.moveTo(sx, sy - size);
        ctx.lineTo(sx, sy + size);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(244, 247, 252, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
}
