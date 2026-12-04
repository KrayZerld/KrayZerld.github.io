import { useEffect, useRef, useState, type RefObject } from 'react';
import { PROFILE } from '../data/profile';
import {
  ORBITS,
  ORBIT_COLORS,
  expLerpFactor,
  projectOrbitPoint,
  solveKepler,
} from '../lib/orbitalMath';

export type ActiveZodiac = 'pisces' | 'gemini' | null;

interface AstralCanvasProps {
  highlighted: ActiveZodiac;
  mainRef: RefObject<HTMLElement | null>;
  sunAnchorRef: RefObject<HTMLDivElement | null>;
  telemetryRef?: RefObject<HTMLSpanElement | null>;
  azRef?: RefObject<HTMLSpanElement | null>;
  radRef?: RefObject<HTMLSpanElement | null>;
}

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
const ORBIT_SEGMENTS = 128;
const TRAIL_SEGMENTS = 14;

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

/** 1:1 prototype crispness up to 1440p, gentle HiDPI boost on 4K displays */
function getHiDpiScale(width: number, height: number): number {
  const diag = Math.hypot(width, height);
  return Math.max(1, Math.min(1.28, diag / 2200));
}

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false,
  );

  useEffect(() => {
    const mql = window.matchMedia(query);
    setMatches(mql.matches);
    const onChange = (event: MediaQueryListEvent) => setMatches(event.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

export function AstralCanvas({
  highlighted,
  mainRef,
  sunAnchorRef,
  telemetryRef,
  azRef,
  radRef,
}: AstralCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const highlightedRef = useRef<ActiveZodiac>(highlighted);
  const staticRedrawRef = useRef<(() => void) | null>(null);

  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const finePointer = useMediaQuery('(pointer: fine)');

  useEffect(() => {
    highlightedRef.current = highlighted;
    staticRedrawRef.current?.();
  }, [highlighted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Populate imperative telemetry nodes initially so React never conflicts on textContent
    if (telemetryRef?.current) telemetryRef.current.textContent = PROFILE.telemetryIdle;
    if (azRef?.current) azRef.current.textContent = '000.0°';
    if (radRef?.current) radRef.current.textContent = '0.00 AU';

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let hiDpiScale = getHiDpiScale(width, height);
    let visibleStars = MAX_STARS;

    // Cached Solar anchor updated via ResizeObserver / rAF resize, never queried inside rAF
    let sunX = width * 0.68;
    let sunY = height * 0.5;
    let lastTelemetryString: string = PROFILE.telemetryIdle;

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

    const invalidateGeometryCache = () => {
      cachedTiltX = NaN;
      cachedRoll = NaN;
      cachedAxesPath = null;
      cachedRingsPath = null;
    };

    const measureAnchor = () => {
      const sunEl = sunAnchorRef.current;
      if (sunEl) {
        const rect = sunEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          sunX = rect.left + rect.width * 0.5;
          sunY = rect.top + rect.height * 0.5;
          return;
        }
      }
      sunX = width * 0.68;
      sunY = height * 0.5;
    };

    const pointer = {
      targetX: 0,
      targetY: 0,
      currentX: 0,
      currentY: 0,
      clientX: -999,
      clientY: -999,
      active: false,
    };

    const zodiacGlow = {
      pisces: highlightedRef.current === 'pisces' ? 1 : 0,
      gemini: highlightedRef.current === 'gemini' ? 1 : 0,
    };

    const applyResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      hiDpiScale = getHiDpiScale(width, height);
      visibleStars = Math.max(48, Math.min(MAX_STARS, Math.round((width * height) / 16000)));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      measureAnchor();
      invalidateGeometryCache();
    };

    applyResize();

    let resizeRafId = 0;
    const scheduleResize = () => {
      if (resizeRafId) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        applyResize();
        staticRedrawRef.current?.();
      });
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && mainRef.current) {
      resizeObserver = new ResizeObserver(() => {
        measureAnchor();
        invalidateGeometryCache();
        staticRedrawRef.current?.();
      });
      resizeObserver.observe(mainRef.current);
    }

    let fontReadyCancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!fontReadyCancelled) {
          measureAnchor();
          invalidateGeometryCache();
          staticRedrawRef.current?.();
        }
      });
    }

    const ensureAxesCache = (refScale: number) => {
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

    const drawStars = (elapsedSec: number, px: number, py: number) => {
      // Gentle ~1/3 subtle parallax breath
      const parallaxX = -px * 7;
      const parallaxY = -py * 5;

      for (let i = 0; i < visibleStars; i += 1) {
        const s = STAR_CATALOG[i];
        const twinkle = reducedMotion ? 1 : 0.72 + 0.28 * Math.sin(elapsedSec * 1.1 + s.phase);
        const alpha = (s.alpha * twinkle).toFixed(2);
        const sx = s.nx * width + parallaxX * s.depth;
        const sy = s.ny * height + parallaxY * s.depth;
        const size = s.baseSize * hiDpiScale;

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

    const drawOrbits = (elapsedSec: number, dtSec: number) => {
      // Exact prototype orbital scale & 2.5D ecliptic inclination + subtle 1/3 pointer breath
      const refScale = Math.min(width, height) * 0.88;
      const tiltX = 1.06 + pointer.currentY * 0.026;
      const roll = -0.18 + pointer.currentX * 0.02;

      drawDraftingAxes(refScale);
      ensureOrbitCache(refScale, tiltX, roll);

      const active = highlightedRef.current;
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

      if (telemetryRef?.current && activeTelemetry !== lastTelemetryString) {
        telemetryRef.current.textContent = activeTelemetry;
        lastTelemetryString = activeTelemetry;
      }
    };

    const drawCursorReticle = () => {
      if (!finePointer || !pointer.active) return;

      ctx.save();
      ctx.strokeStyle = 'rgba(245, 195, 10, 0.45)';
      ctx.lineWidth = 0.9;
      const x = pointer.clientX;
      const y = pointer.clientY;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.moveTo(x - 16, y);
      ctx.lineTo(x - 6, y);
      ctx.moveTo(x + 6, y);
      ctx.lineTo(x + 16, y);
      ctx.moveTo(x, y - 16);
      ctx.lineTo(x, y - 6);
      ctx.moveTo(x, y + 6);
      ctx.lineTo(x, y + 16);
      ctx.stroke();
      ctx.restore();
    };

    const updatePolarCoords = (cx: number, cy: number) => {
      const dx = cx - sunX;
      const dy = cy - sunY;
      const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
      const au = (Math.hypot(dx, dy) / Math.max(1, Math.min(width, height))) * 2.4;
      if (azRef?.current) {
        azRef.current.textContent = `${deg.toFixed(1).padStart(5, '0')}°`;
      }
      if (radRef?.current) {
        radRef.current.textContent = `${au.toFixed(2)} AU`;
      }
    };

    if (reducedMotion) {
      const renderStatic = () => {
        ctx.clearRect(0, 0, width, height);
        drawStars(0, 0, 0);
        drawOrbits(0, 1 / 60);
      };
      staticRedrawRef.current = renderStatic;
      renderStatic();

      const handleReducedPointer = (event: PointerEvent) => {
        if (!finePointer) return;
        updatePolarCoords(event.clientX, event.clientY);
      };

      window.addEventListener('resize', scheduleResize);
      window.addEventListener('pointermove', handleReducedPointer, { passive: true });
      return () => {
        staticRedrawRef.current = null;
        fontReadyCancelled = true;
        if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
        resizeObserver?.disconnect();
        window.removeEventListener('resize', scheduleResize);
        window.removeEventListener('pointermove', handleReducedPointer);
      };
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (!finePointer) return;
      pointer.targetX = event.clientX / width - 0.5;
      pointer.targetY = event.clientY / height - 0.5;
      pointer.clientX = event.clientX;
      pointer.clientY = event.clientY;
      pointer.active = true;
      updatePolarCoords(event.clientX, event.clientY);
    };

    const handlePointerLeave = () => {
      pointer.targetX = 0;
      pointer.targetY = 0;
      pointer.active = false;
    };

    const rootEl = document.documentElement;
    window.addEventListener('resize', scheduleResize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('blur', handlePointerLeave);
    rootEl.addEventListener('pointerleave', handlePointerLeave);

    let rafId = 0;
    let pausedAt = 0;
    let accumulatedPause = 0;
    const start = performance.now();
    let lastRenderTime = start;
    // Cap desktop at 60fps for crisp pointer reticle & touch devices at 30fps to save battery
    const minFrameMs = finePointer ? 15.2 : 32;

    const renderFrame = (now: number, dtSec: number) => {
      const pointerAlpha = expLerpFactor(0.048, dtSec);
      pointer.currentX += (pointer.targetX - pointer.currentX) * pointerAlpha;
      pointer.currentY += (pointer.targetY - pointer.currentY) * pointerAlpha;

      const elapsedSec = (now - start - accumulatedPause) / 1000;

      ctx.clearRect(0, 0, width, height);
      drawStars(elapsedSec, pointer.currentX, pointer.currentY);
      drawOrbits(elapsedSec, dtSec);
      drawCursorReticle();
    };

    // Draw initial frame synchronously on mount
    renderFrame(start, 1 / 60);

    const frame = (now: number) => {
      rafId = window.requestAnimationFrame(frame);

      const elapsedSinceLast = now - lastRenderTime;
      if (elapsedSinceLast < minFrameMs) return;

      const dtSec = Math.min(0.1, elapsedSinceLast / 1000);
      lastRenderTime = now;
      renderFrame(now, dtSec);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
          pausedAt = performance.now();
        }
      } else if (!rafId) {
        const now = performance.now();
        if (pausedAt > 0) {
          accumulatedPause += now - pausedAt;
          pausedAt = 0;
        }
        lastRenderTime = now;
        rafId = window.requestAnimationFrame(frame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    rafId = window.requestAnimationFrame(frame);

    return () => {
      staticRedrawRef.current = null;
      fontReadyCancelled = true;
      if (resizeRafId) window.cancelAnimationFrame(resizeRafId);
      resizeObserver?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('resize', scheduleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('blur', handlePointerLeave);
      rootEl.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [azRef, finePointer, mainRef, radRef, reducedMotion, sunAnchorRef, telemetryRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1]"
    />
  );
}
