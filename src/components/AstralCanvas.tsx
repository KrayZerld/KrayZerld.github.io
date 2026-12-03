import { useEffect, useRef, type RefObject } from 'react';

export type ActiveZodiac = 'pisces' | 'gemini' | null;

interface AstralCanvasProps {
  highlighted: ActiveZodiac;
  telemetryRef?: RefObject<HTMLSpanElement | null>;
  azRef?: RefObject<HTMLSpanElement | null>;
  radRef?: RefObject<HTMLSpanElement | null>;
}

interface Star {
  x: number;
  y: number;
  cross: boolean;
  size: number;
  depth: number;
  alpha: number;
  phase: number;
}

interface OrbitSpec {
  id: string;
  name: string;
  zodiac?: 'pisces' | 'gemini';
  aFactor: number;
  e: number;
  omega: number;
  inc: number;
  meanMotion: number;
  m0: number;
  r: number;
  style: 'chalk' | 'gold' | 'cyan';
  hasRing?: boolean;
  hasMoon?: boolean;
}

interface ProjectedPoint {
  sx: number;
  sy: number;
  depth: number;
}

const DEFAULT_TELEMETRY = 'WHERE STARS BEGIN TO DANCE';

// Exact 5 Keplerian orbits aligned with the Cyanotype Observatory prototype
const ORBITS: OrbitSpec[] = [
  {
    id: '01',
    name: 'INNER-I',
    aFactor: 0.24,
    e: 0.05,
    omega: 0.42,
    inc: 0.04,
    meanMotion: 0.16,
    m0: 2.1,
    r: 3.2,
    style: 'chalk',
  },
  {
    id: '02',
    name: 'GEMINI · GEMINYAN',
    zodiac: 'gemini',
    aFactor: 0.36,
    e: 0.11,
    omega: -0.52,
    inc: -0.05,
    meanMotion: 0.105,
    m0: 0.55,
    r: 4.5,
    style: 'gold',
  },
  {
    id: '03',
    name: 'PISCES · KRAYZERLD',
    zodiac: 'pisces',
    aFactor: 0.53,
    e: 0.23,
    omega: 0.26,
    inc: 0.06,
    meanMotion: 0.072,
    m0: 3.7,
    r: 4.8,
    style: 'cyan',
    hasMoon: true,
  },
  {
    id: '04',
    name: 'SATURNINE-IV',
    aFactor: 0.74,
    e: 0.27,
    omega: 2.55,
    inc: -0.05,
    meanMotion: 0.045,
    m0: 5.5,
    r: 5.0,
    style: 'chalk',
    hasRing: true,
  },
  {
    id: '05',
    name: 'APOGEE-V',
    aFactor: 0.98,
    e: 0.38,
    omega: -0.32,
    inc: 0.09,
    meanMotion: 0.028,
    m0: 1.45,
    r: 3.6,
    style: 'chalk',
  },
];

/** Solve Kepler's equation M = E - e * sin(E) via Newton-Raphson */
function solveKepler(meanAnomaly: number, e: number): number {
  let E = meanAnomaly;
  for (let i = 0; i < 4; i += 1) {
    E -= (E - e * Math.sin(E) - meanAnomaly) / (1 - e * Math.cos(E));
  }
  return E;
}

/** 1:1 prototype crispness up to 1440p, gentle HiDPI boost on 4K displays */
function getHiDpiScale(width: number, height: number): number {
  const diag = Math.hypot(width, height);
  return Math.max(1, Math.min(1.28, diag / 2200));
}

function buildStars(width: number, height: number, scale: number): Star[] {
  const count = Math.max(48, Math.min(130, Math.round((width * height) / 16000)));
  const stars: Star[] = [];

  for (let i = 0; i < count; i += 1) {
    const cross = i % 5 === 0;
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      cross,
      size: (cross ? 3.2 : 1.0 + Math.random() * 1.1) * scale,
      depth: cross ? 0.55 + Math.random() * 0.45 : 0.2 + Math.random() * 0.6,
      alpha: 0.16 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
    });
  }

  return stars;
}

function projectOrbitPoint(
  xOrb: number,
  yOrb: number,
  inc: number,
  tiltX: number,
  roll: number,
  sunX: number,
  sunY: number,
): ProjectedPoint {
  const cosR = Math.cos(roll);
  const sinR = Math.sin(roll);
  const rx = xOrb * cosR - yOrb * sinR;
  const ry = xOrb * sinR + yOrb * cosR;
  const z = ry * Math.sin(tiltX + inc);
  const py = ry * Math.cos(tiltX + inc);
  const persp = 1 / (1 - z * 0.00032);
  return {
    sx: sunX + rx * persp,
    sy: sunY + py * persp,
    depth: z,
  };
}

function getOrbitRGB(style: OrbitSpec['style']): string {
  if (style === 'gold') return '245, 195, 10';
  if (style === 'cyan') return '126, 200, 255';
  return '244, 247, 252';
}

function getOrbitHex(style: OrbitSpec['style']): string {
  if (style === 'gold') return '#F5C30A';
  if (style === 'cyan') return '#7EC8FF';
  return '#F4F7FC';
}

export function AstralCanvas({
  highlighted,
  telemetryRef,
  azRef,
  radRef,
}: AstralCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const highlightedRef = useRef<ActiveZodiac>(highlighted);
  const staticRedrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    highlightedRef.current = highlighted;
    staticRedrawRef.current?.();
  }, [highlighted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let hiDpiScale = getHiDpiScale(width, height);
    let stars = buildStars(width, height, hiDpiScale);

    // Cached Solar anchor updated via ResizeObserver / resize, never queried inside rAF
    let sunX = width * 0.68;
    let sunY = height * 0.5;
    let lastTelemetryString = '';

    const measureAnchor = () => {
      const sunEl = document.querySelector<HTMLElement>('[data-sun-anchor="true"]');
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
      pisces: 0,
      gemini: 0,
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      hiDpiScale = getHiDpiScale(width, height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = buildStars(width, height, hiDpiScale);
      measureAnchor();
    };

    resize();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        measureAnchor();
      });
      const mainEl = document.querySelector('main');
      if (mainEl) resizeObserver.observe(mainEl);
    }

    let fontReadyCancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!fontReadyCancelled) measureAnchor();
      });
    }

    const drawDraftingAxes = (refScale: number) => {
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 247, 252, 0.085)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(0, sunY);
      ctx.lineTo(width, sunY);
      ctx.moveTo(sunX, 0);
      ctx.lineTo(sunX, height);
      ctx.stroke();
      ctx.setLineDash([]);

      // Faint concentric range circles centered on the Solar Origin (exact prototype ratios)
      ctx.strokeStyle = 'rgba(244, 247, 252, 0.05)';
      ctx.lineWidth = 1;
      for (const factor of [0.28, 0.56]) {
        ctx.beginPath();
        ctx.arc(sunX, sunY, refScale * factor * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawStars = (elapsedSec: number, px: number, py: number) => {
      // Gentle ~1/3 subtle parallax breath
      const parallaxX = -px * 7;
      const parallaxY = -py * 5;

      for (const s of stars) {
        const twinkle = reducedMotion ? 1 : 0.72 + 0.28 * Math.sin(elapsedSec * 1.1 + s.phase);
        const alpha = s.alpha * twinkle;
        const sx = s.x + parallaxX * s.depth;
        const sy = s.y + parallaxY * s.depth;

        if (s.cross) {
          ctx.strokeStyle = `rgba(244, 247, 252, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.9 * hiDpiScale;
          ctx.beginPath();
          ctx.moveTo(sx - s.size, sy);
          ctx.lineTo(sx + s.size, sy);
          ctx.moveTo(sx, sy - s.size);
          ctx.lineTo(sx, sy + s.size);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(244, 247, 252, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const drawOrbits = (elapsedSec: number) => {
      // Exact prototype orbital scale & 2.5D ecliptic inclination + subtle 1/3 pointer breath
      const refScale = Math.min(width, height) * 0.88;
      const tiltX = 1.06 + pointer.currentY * 0.026;
      const roll = -0.18 + pointer.currentX * 0.02;

      drawDraftingAxes(refScale);

      const active = highlightedRef.current;
      const piscesTarget = active === 'pisces' ? 1 : 0;
      const geminiTarget = active === 'gemini' ? 1 : 0;
      if (reducedMotion) {
        zodiacGlow.pisces = piscesTarget;
        zodiacGlow.gemini = geminiTarget;
      } else {
        zodiacGlow.pisces += (piscesTarget - zodiacGlow.pisces) * 0.14;
        zodiacGlow.gemini += (geminiTarget - zodiacGlow.gemini) * 0.14;
      }

      const anyHighlighted = Math.max(zodiacGlow.pisces, zodiacGlow.gemini);
      const segments = 128;
      const trailSteps = 26;

      let activeTelemetry = DEFAULT_TELEMETRY;

      for (const orb of ORBITS) {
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

        // 1. Single-stroke continuous crisp cyanotype ellipse (100% uniform brightness all around)
        ctx.beginPath();
        for (let i = 0; i <= segments; i += 1) {
          const E = (i / segments) * Math.PI * 2;
          const lx = a * (Math.cos(E) - orb.e);
          const ly = b * Math.sin(E);
          const xOrb = lx * cosW - ly * sinW;
          const yOrb = lx * sinW + ly * cosW;
          const pt = projectOrbitPoint(xOrb, yOrb, orb.inc, tiltX, roll, sunX, sunY);
          if (i === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        }
        ctx.closePath();

        const baseAlpha = orb.zodiac ? 0.26 : 0.16;
        const focusAlpha = orb.zodiac === 'gemini' ? 0.85 : 0.88;
        const orbitAlpha =
          selfLit > 0.02
            ? baseAlpha + (focusAlpha - baseAlpha) * selfLit
            : baseAlpha + (0.08 - baseAlpha) * dimBlend;

        const strokeRGB = selfLit > 0.15 ? getOrbitRGB(orb.style) : '244, 247, 252';
        const baseWidth = orb.zodiac ? 1.05 : 0.8;
        ctx.strokeStyle = `rgba(${strokeRGB}, ${orbitAlpha.toFixed(4)})`;
        ctx.lineWidth = (baseWidth + (1.6 - baseWidth) * selfLit) * hiDpiScale;
        ctx.stroke();

        // 2. Current Keplerian Planet Position
        const M = (orb.m0 + elapsedSec * orb.meanMotion) % (Math.PI * 2);
        const E = solveKepler(M, orb.e);
        const lx = a * (Math.cos(E) - orb.e);
        const ly = b * Math.sin(E);
        const xOrb = lx * cosW - ly * sinW;
        const yOrb = lx * sinW + ly * cosW;
        const pos = projectOrbitPoint(xOrb, yOrb, orb.inc, tiltX, roll, sunX, sunY);

        // 3. Prototype linear crisp tapering trail (stretches 0.68 -> 1.15 rad on zodiac highlight)
        const trailSpan = 0.68 + (1.15 - 0.68) * selfLit;
        const trailPeakAlpha =
          selfLit > 0.02
            ? 0.55 + (0.9 - 0.55) * selfLit
            : 0.55 + (0.15 - 0.55) * dimBlend;
        const trailWidth = (1.3 + (2.1 - 1.3) * selfLit) * hiDpiScale;
        const trailRGB = getOrbitRGB(orb.style);

        for (let i = 0; i < trailSteps; i += 1) {
          const frac0 = i / trailSteps;
          const frac1 = (i + 1) / trailSteps;
          const E0 = solveKepler(M - trailSpan * frac0, orb.e);
          const E1 = solveKepler(M - trailSpan * frac1, orb.e);
          const lx0 = a * (Math.cos(E0) - orb.e);
          const ly0 = b * Math.sin(E0);
          const lx1 = a * (Math.cos(E1) - orb.e);
          const ly1 = b * Math.sin(E1);
          const p0 = projectOrbitPoint(
            lx0 * cosW - ly0 * sinW,
            lx0 * sinW + ly0 * cosW,
            orb.inc,
            tiltX,
            roll,
            sunX,
            sunY,
          );
          const p1 = projectOrbitPoint(
            lx1 * cosW - ly1 * sinW,
            lx1 * sinW + ly1 * cosW,
            orb.inc,
            tiltX,
            roll,
            sunX,
            sunY,
          );

          const fade = (1 - frac0) * trailPeakAlpha;
          ctx.strokeStyle = `rgba(${trailRGB}, ${fade.toFixed(4)})`;
          ctx.lineWidth = trailWidth;
          ctx.beginPath();
          ctx.moveTo(p0.sx, p0.sy);
          ctx.lineTo(p1.sx, p1.sy);
          ctx.stroke();
        }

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

          ctx.fillStyle = selfLit > 0.15 ? '#7EC8FF' : 'rgba(244, 247, 252, 0.85)';
          ctx.beginPath();
          ctx.arc(mx, my, 1.8 * hiDpiScale, 0, Math.PI * 2);
          ctx.fill();
        }

        // 7. Crisp solid Planet body + outer reticle ring on Zodiac bodies (no floating text labels)
        const bodyColor = getOrbitHex(orb.style);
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
        drawOrbits(0);
      };
      staticRedrawRef.current = renderStatic;
      renderStatic();

      const handleReducedResize = () => {
        resize();
        renderStatic();
      };
      const handleReducedPointer = (event: PointerEvent) => {
        if (!finePointer) return;
        updatePolarCoords(event.clientX, event.clientY);
      };

      window.addEventListener('resize', handleReducedResize);
      window.addEventListener('pointermove', handleReducedPointer, { passive: true });
      return () => {
        staticRedrawRef.current = null;
        fontReadyCancelled = true;
        resizeObserver?.disconnect();
        window.removeEventListener('resize', handleReducedResize);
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

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);

    let rafId = 0;
    let pausedAt = 0;
    let accumulatedPause = 0;
    const start = performance.now();

    const frame = (now: number) => {
      pointer.currentX += (pointer.targetX - pointer.currentX) * 0.048;
      pointer.currentY += (pointer.targetY - pointer.currentY) * 0.048;

      const elapsedSec = (now - start - accumulatedPause) / 1000;

      ctx.clearRect(0, 0, width, height);
      drawStars(elapsedSec, pointer.currentX, pointer.currentY);
      drawOrbits(elapsedSec);
      drawCursorReticle();

      rafId = window.requestAnimationFrame(frame);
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
        rafId = window.requestAnimationFrame(frame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    rafId = window.requestAnimationFrame(frame);

    return () => {
      fontReadyCancelled = true;
      resizeObserver?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [azRef, radRef, telemetryRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1]"
    />
  );
}
