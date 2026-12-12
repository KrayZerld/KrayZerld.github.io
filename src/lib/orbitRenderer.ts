import { PROFILE } from '../data/profile';
import {
  ORBITS,
  ORBIT_COLORS,
  expLerpFactor,
  projectOrbitPoint,
  solveKepler,
} from './orbitalMath';

import type { CanvasViewport } from './canvasViewport';

export type ActiveHighlight = 'pisces' | 'gemini' | 'stars' | null;

const ORBIT_SEGMENTS = 128;
const TRAIL_SEGMENTS = 14;

export function createOrbitRenderer(
  ctx: CanvasRenderingContext2D,
  view: CanvasViewport,
  reducedMotion: boolean,
  initial: ActiveHighlight,
) {
  const zodiacGlow = {
    pisces: initial === 'pisces' ? 1 : 0,
    gemini: initial === 'gemini' ? 1 : 0,
  };

  // Path2D geometry caches (rebuilt only on resize or pointer tilt change)
  let cachedWidth = -1;
  let cachedHeight = -1;
  let cachedSunX = -1;
  let cachedSunY = -1;
  let cachedRefScale = -1;
  let cachedTiltX = NaN;
  let cachedRoll = NaN;
  let cachedAxesPath: Path2D | null = null;
  let cachedRingsPath: Path2D | null = null;
  let cachedOrbitPaths: Path2D[] = [];
  const ensureAxesCache = (refScale: number) => {
    const { width, height, sunX, sunY } = view;
    if (
      cachedAxesPath &&
      cachedRingsPath &&
      cachedWidth === width &&
      cachedHeight === height &&
      Math.abs(cachedSunX - sunX) < 0.25 &&
      Math.abs(cachedSunY - sunY) < 0.25 &&
      Math.abs(cachedRefScale - refScale) < 0.25
    ) {
      return;
    }

    const axes = new Path2D();
    axes.moveTo(0, sunY);
    axes.lineTo(width, sunY);
    axes.moveTo(sunX, 0);
    axes.lineTo(sunX, height);

    const rings = new Path2D();
    for (const factor of [0.28, 0.56]) {
      const radius = refScale * factor * 0.55;
      rings.moveTo(sunX + radius, sunY);
      rings.arc(sunX, sunY, radius, 0, Math.PI * 2);
    }

    cachedAxesPath = axes;
    cachedRingsPath = rings;
    cachedWidth = width;
    cachedHeight = height;
  };

  const ensureOrbitCache = (refScale: number, tiltX: number, roll: number) => {
    const { sunX, sunY } = view;
    if (
      cachedOrbitPaths.length === ORBITS.length &&
      Math.abs(cachedRefScale - refScale) < 0.25 &&
      Math.abs(cachedSunX - sunX) < 0.25 &&
      Math.abs(cachedSunY - sunY) < 0.25 &&
      Math.abs(cachedTiltX - tiltX) < 1e-4 &&
      Math.abs(cachedRoll - roll) < 1e-4
    ) {
      return;
    }

    cachedOrbitPaths = ORBITS.map((orb) => {
      const path = new Path2D();
      const a = refScale * orb.aFactor;
      const b = a * Math.sqrt(1 - orb.e * orb.e);
      const cosW = Math.cos(orb.omega);
      const sinW = Math.sin(orb.omega);

      for (let i = 0; i <= ORBIT_SEGMENTS; i += 1) {
        const E = (i / ORBIT_SEGMENTS) * Math.PI * 2;
        const lx = a * (Math.cos(E) - orb.e);
        const ly = b * Math.sin(E);
        const xOrb = lx * cosW - ly * sinW;
        const yOrb = lx * sinW + ly * cosW;
        const pt = projectOrbitPoint(
          xOrb,
          yOrb,
          orb.inc,
          tiltX,
          roll,
          sunX,
          sunY,
          refScale,
        );
        if (i === 0) path.moveTo(pt.sx, pt.sy);
        else path.lineTo(pt.sx, pt.sy);
      }
      path.closePath();
      return path;
    });

    cachedRefScale = refScale;
    cachedSunX = sunX;
    cachedSunY = sunY;
    cachedTiltX = tiltX;
    cachedRoll = roll;
  };

  const drawDraftingAxes = (refScale: number) => {
    ensureAxesCache(refScale);
    if (!cachedAxesPath || !cachedRingsPath) return;

    ctx.save();
    ctx.strokeStyle = 'rgba(244, 247, 252, 0.085)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.stroke(cachedAxesPath);
    ctx.setLineDash([]);

    // Faint concentric range circles centered on the Solar Origin (exact prototype ratios)
    ctx.strokeStyle = 'rgba(244, 247, 252, 0.05)';
    ctx.stroke(cachedRingsPath);
    ctx.restore();
  };

  return (elapsedSec: number, dtSec: number, px: number, py: number, active: ActiveHighlight) => {
    const { width, height, sunX, sunY, hiDpiScale } = view;
    // Exact prototype orbital scale & 2.5D ecliptic inclination + subtle 1/3 pointer breath
    const refScale = Math.min(width, height) * 0.88;
    const tiltX = 1.06 + py * 0.026;
    const roll = -0.18 + px * 0.02;

    drawDraftingAxes(refScale);
    ensureOrbitCache(refScale, tiltX, roll);

    const piscesTarget = active === 'pisces' ? 1 : 0;
    const geminiTarget = active === 'gemini' ? 1 : 0;
    if (reducedMotion) {
      zodiacGlow.pisces = piscesTarget;
      zodiacGlow.gemini = geminiTarget;
    } else {
      const glowAlpha = expLerpFactor(0.14, dtSec);
      zodiacGlow.pisces += (piscesTarget - zodiacGlow.pisces) * glowAlpha;
      zodiacGlow.gemini += (geminiTarget - zodiacGlow.gemini) * glowAlpha;
    }

    const anyHighlighted = Math.max(zodiacGlow.pisces, zodiacGlow.gemini);
    let activeTelemetry: string = PROFILE.telemetryIdle;

    for (let idx = 0; idx < ORBITS.length; idx += 1) {
      const orb = ORBITS[idx];
      const palette = ORBIT_COLORS[orb.style];
      const selfLit =
        orb.zodiac === 'pisces'
          ? zodiacGlow.pisces
          : orb.zodiac === 'gemini'
            ? zodiacGlow.gemini
            : 0;
      const dimBlend = anyHighlighted * (1 - selfLit);

      const a = refScale * orb.aFactor;
      const b = a * Math.sqrt(1 - orb.e * orb.e);
      const cosW = Math.cos(orb.omega);
      const sinW = Math.sin(orb.omega);

      // 1. Cached crisp cyanotype ellipse (0 trigonometry when static)
      const baseAlpha = orb.zodiac ? 0.26 : 0.16;
      const focusAlpha = orb.zodiac === 'gemini' ? 0.85 : 0.88;
      const orbitAlpha =
        selfLit > 0.02
          ? baseAlpha + (focusAlpha - baseAlpha) * selfLit
          : baseAlpha + (0.08 - baseAlpha) * dimBlend;

      const strokeRGB = selfLit > 0.15 ? palette.rgb : ORBIT_COLORS.chalk.rgb;
      const baseWidth = orb.zodiac ? 1.05 : 0.8;
      ctx.strokeStyle = `rgba(${strokeRGB}, ${orbitAlpha.toFixed(3)})`;
      ctx.lineWidth = (baseWidth + (1.6 - baseWidth) * selfLit) * hiDpiScale;
      ctx.stroke(cachedOrbitPaths[idx]);

      // 2. Current Keplerian Planet Position
      const M = (orb.m0 + elapsedSec * orb.meanMotion) % (Math.PI * 2);
      const E = solveKepler(M, orb.e);
      const lx = a * (Math.cos(E) - orb.e);
      const ly = b * Math.sin(E);
      const pos = projectOrbitPoint(
        lx * cosW - ly * sinW,
        lx * sinW + ly * cosW,
        orb.inc,
        tiltX,
        roll,
        sunX,
        sunY,
        refScale,
      );

      // 3. Single-stroke linear gradient tapering trail (stretches 0.68 -> 1.15 rad on highlight)
      const trailSpan = 0.68 + (1.15 - 0.68) * selfLit;
      const trailPeakAlpha =
        selfLit > 0.02
          ? 0.55 + (0.9 - 0.55) * selfLit
          : 0.55 + (0.15 - 0.55) * dimBlend;
      const trailWidth = (1.3 + (2.1 - 1.3) * selfLit) * hiDpiScale;

      let tailPt = pos;
      ctx.beginPath();
      ctx.moveTo(pos.sx, pos.sy);
      for (let i = 1; i <= TRAIL_SEGMENTS; i += 1) {
        const frac = i / TRAIL_SEGMENTS;
        const Et = solveKepler(M - trailSpan * frac, orb.e);
        const lxt = a * (Math.cos(Et) - orb.e);
        const lyt = b * Math.sin(Et);
        const pt = projectOrbitPoint(
          lxt * cosW - lyt * sinW,
          lxt * sinW + lyt * cosW,
          orb.inc,
          tiltX,
          roll,
          sunX,
          sunY,
          refScale,
        );
        ctx.lineTo(pt.sx, pt.sy);
        if (i === TRAIL_SEGMENTS) tailPt = pt;
      }

      const trailDist = Math.hypot(pos.sx - tailPt.sx, pos.sy - tailPt.sy);
      if (trailDist > 1) {
        const grad = ctx.createLinearGradient(tailPt.sx, tailPt.sy, pos.sx, pos.sy);
        grad.addColorStop(0, `rgba(${palette.rgb}, 0)`);
        grad.addColorStop(0.55, `rgba(${palette.rgb}, ${(trailPeakAlpha * 0.45).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${palette.rgb}, ${trailPeakAlpha.toFixed(3)})`);
        ctx.strokeStyle = grad;
      } else {
        ctx.strokeStyle = `rgba(${palette.rgb}, ${(trailPeakAlpha * 0.5).toFixed(3)})`;
      }
      ctx.lineWidth = trailWidth;
      ctx.stroke();

      // 4. Dashed radius vector from Solar Origin to highlighted Zodiac planet
      if (selfLit > 0.03) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle =
          orb.zodiac === 'gemini'
            ? `rgba(245, 195, 10, ${(0.58 * selfLit).toFixed(3)})`
            : `rgba(126, 200, 255, ${(0.62 * selfLit).toFixed(3)})`;
        ctx.lineWidth = 1 * hiDpiScale;
        ctx.beginPath();
        ctx.moveTo(sunX, sunY);
        ctx.lineTo(pos.sx, pos.sy);
        ctx.stroke();
        ctx.restore();
      }

      if (active && orb.zodiac === active) {
        const degM = ((((M * 180) / Math.PI) % 360) + 360) % 360;
        const rNorm = 1 - orb.e * Math.cos(E);
        activeTelemetry = `${orb.name} · M ${degM.toFixed(1).padStart(5, '0')}° · r/a ${rNorm.toFixed(3)} · e=${orb.e.toFixed(2)}`;
      }

      // 5. Saturn-like blueprint ring
      const bodyRadius = orb.r * hiDpiScale;
      if (orb.hasRing) {
        ctx.save();
        ctx.translate(pos.sx, pos.sy);
        ctx.rotate(-0.35);
        ctx.strokeStyle = `rgba(244, 247, 252, ${(0.72 + (0.2 - 0.72) * dimBlend).toFixed(3)})`;
        ctx.lineWidth = 1.1 * hiDpiScale;
        ctx.beginPath();
        ctx.ellipse(0, 0, bodyRadius * 2.3, bodyRadius * 0.78, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Pisces companion moon
      if (orb.hasMoon) {
        const moonRx = 12 * hiDpiScale;
        const moonRy = 7.5 * hiDpiScale;
        const mx = pos.sx + Math.cos(elapsedSec * 2.4) * moonRx;
        const my = pos.sy + Math.sin(elapsedSec * 2.4) * moonRy;

        ctx.strokeStyle =
          selfLit > 0.05
            ? `rgba(126, 200, 255, ${(0.18 + 0.27 * selfLit).toFixed(3)})`
            : `rgba(244, 247, 252, ${(0.18 * (1 - dimBlend * 0.5)).toFixed(3)})`;
        ctx.lineWidth = 0.75 * hiDpiScale;
        ctx.beginPath();
        ctx.ellipse(pos.sx, pos.sy, moonRx, moonRy, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = selfLit > 0.15 ? ORBIT_COLORS.cyan.hex : 'rgba(244, 247, 252, 0.85)';
        ctx.beginPath();
        ctx.arc(mx, my, 1.8 * hiDpiScale, 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Crisp solid Planet body + outer reticle ring on Zodiac bodies (no floating text labels)
      const bodyColor = palette.hex;
      ctx.globalAlpha = 1 - dimBlend * 0.65;
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.arc(pos.sx, pos.sy, bodyRadius * (1 + 0.25 * selfLit), 0, Math.PI * 2);
      ctx.fill();

      if (orb.zodiac) {
        ctx.strokeStyle = bodyColor;
        ctx.lineWidth = (0.85 + 0.4 * selfLit) * hiDpiScale;
        ctx.beginPath();
        ctx.arc(pos.sx, pos.sy, bodyRadius + (4.5 + 2.5 * selfLit) * hiDpiScale, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    return activeTelemetry;
  };
}
