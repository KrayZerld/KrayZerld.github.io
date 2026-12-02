import { useEffect, useRef } from 'react';

export type ActiveZodiac = 'pisces' | 'gemini' | null;

interface PlanetaryOrbitsProps {
  highlighted: ActiveZodiac;
}

interface OrbitSpec {
  id: string;
  zodiac?: 'pisces' | 'gemini';
  /** Semi-major axis as fraction of viewport reference scale */
  aFactor: number;
  /** Keplerian eccentricity (0 = pure circle, higher = elongated ellipse with Sun at focus) */
  e: number;
  /** Argument of periapsis in radians (rotates ellipse orientation around Sun focus) */
  omega: number;
  /** Individual orbital plane inclination relative to ecliptic (radians) */
  inc: number;
  /** Longitude of ascending node (radians) */
  ascNode: number;
  /** Mean angular speed in rad/s (Keplerian: inner fast, outer slow) */
  meanMotion: number;
  /** Initial mean anomaly */
  m0: number;
  /** Planet visual radius in CSS px */
  planetRadius: number;
  /** RGB string */
  color: string;
  /** Trail angular span in radians */
  trailSpan: number;
  /** Base orbit line opacity */
  baseLineAlpha: number;
  /** Optional planetary ring (Saturn-like) */
  hasRing?: boolean;
  /** Optional tiny orbiting moon */
  hasMoon?: boolean;
}

const ORBITS: OrbitSpec[] = [
  // 1. Inner near-circular orbit (Mercury-like warm ivory jewel)
  {
    id: 'inner-ivory',
    aFactor: 0.22,
    e: 0.04,
    omega: 0.4,
    inc: 0.02,
    ascNode: 0.5,
    meanMotion: 0.145,
    m0: 2.15,
    planetRadius: 2.2,
    color: '238, 241, 250',
    trailSpan: 0.82,
    baseLineAlpha: 0.13,
  },
  // 2. Inner near-circular orbit (Gemini dedicated solar-gold planet)
  {
    id: 'gemini-gold',
    zodiac: 'gemini',
    aFactor: 0.34,
    e: 0.09,
    omega: -0.62,
    inc: -0.025,
    ascNode: 1.2,
    meanMotion: 0.098,
    m0: 0.52,
    planetRadius: 3.2,
    color: '248, 208, 92',
    trailSpan: 0.92,
    baseLineAlpha: 0.16,
  },
  // 3. Mid eccentric ellipse (Pisces dedicated silver-blue planet with tiny moon)
  {
    id: 'pisces-silver',
    zodiac: 'pisces',
    aFactor: 0.52,
    e: 0.24,
    omega: 0.28,
    inc: 0.04,
    ascNode: -0.8,
    meanMotion: 0.064,
    m0: 3.72,
    planetRadius: 3.5,
    color: '176, 204, 255',
    trailSpan: 0.88,
    baseLineAlpha: 0.16,
    hasMoon: true,
  },
  // 4. Outer eccentric ellipse sweeping past viewport edges (Saturn-like ringed planet)
  {
    id: 'ringed-pearl',
    aFactor: 0.74,
    e: 0.29,
    omega: 2.62,
    inc: -0.045,
    ascNode: 0.35,
    meanMotion: 0.042,
    m0: 5.55,
    planetRadius: 3.8,
    color: '236, 214, 178',
    trailSpan: 0.72,
    baseLineAlpha: 0.135,
    hasRing: true,
  },
  // 5. Grand deep-space inclined ellipse extending generously beyond 4K frame
  {
    id: 'outer-comet',
    aFactor: 1.02,
    e: 0.42,
    omega: -0.34,
    inc: 0.105,
    ascNode: 0.9,
    meanMotion: 0.026,
    m0: 1.48,
    planetRadius: 2.7,
    color: '198, 186, 255',
    trailSpan: 0.68,
    baseLineAlpha: 0.115,
  },
];

/** Solve Kepler's equation M = E - e * sin(E) via Newton-Raphson */
function solveKepler(meanAnomaly: number, e: number): number {
  let E = meanAnomaly;
  for (let i = 0; i < 4; i += 1) {
    const f = E - e * Math.sin(E) - meanAnomaly;
    const fp = 1 - e * Math.cos(E);
    E -= f / fp;
  }
  return E;
}

interface ProjectedPoint {
  sx: number;
  sy: number;
  depth: number; // roughly [-1, 1], positive = closer to viewer
  scale: number;
}

/**
 * Compute 3D Keplerian position with Sun at focus (0,0,0),
 * then project onto the ~60deg inclined ecliptic screen plane.
 */
function projectOrbitPoint(
  orbit: OrbitSpec,
  E: number,
  refScale: number,
  sunX: number,
  sunY: number,
  tiltX: number,
  rollZ: number,
  cameraDist: number,
): ProjectedPoint {
  const a = orbit.aFactor * refScale;
  const b = a * Math.sqrt(1 - orbit.e * orbit.e);

  // Orbital plane coordinates with Sun at focus
  const xo = a * (Math.cos(E) - orbit.e);
  const yo = b * Math.sin(E);

  // Rotate by argument of periapsis (omega)
  const cosW = Math.cos(orbit.omega);
  const sinW = Math.sin(orbit.omega);
  const x1 = xo * cosW - yo * sinW;
  const y1 = xo * sinW + yo * cosW;

  // Apply individual slight orbital inclination (inc) around ascending node
  const cosO = Math.cos(orbit.ascNode);
  const sinO = Math.sin(orbit.ascNode);
  const xNode = x1 * cosO - y1 * sinO;
  const yNode = x1 * sinO + y1 * cosO;

  const cosI = Math.cos(orbit.inc);
  const sinI = Math.sin(orbit.inc);
  const x3 = xNode;
  const y3 = yNode * cosI;
  const z3 = yNode * sinI;

  // Tilt the entire ecliptic plane to ~60deg oblique top-down view (rotate around X)
  const cosT = Math.cos(tiltX);
  const sinT = Math.sin(tiltX);
  const yt = y3 * cosT - z3 * sinT;
  const zt = y3 * sinT + z3 * cosT;

  // Slight elegant cosmic roll around Z (~ -10deg)
  const cosR = Math.cos(rollZ);
  const sinR = Math.sin(rollZ);
  const xr = x3 * cosR - yt * sinR;
  const yr = x3 * sinR + yt * cosR;

  // Subtle perspective projection
  const perspective = cameraDist / Math.max(260, cameraDist - zt);
  const sx = sunX + xr * perspective;
  const sy = sunY + yr * perspective;

  // Normalize depth in [-1, 1] for atmospheric fade & scale
  const depth = Math.max(-1, Math.min(1, zt / (refScale * 0.72)));

  return { sx, sy, depth, scale: perspective };
}

export function PlanetaryOrbits({ highlighted }: PlanetaryOrbitsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const highlightedRef = useRef<ActiveZodiac>(highlighted);

  useEffect(() => {
    highlightedRef.current = highlighted;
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

    const pointer = {
      targetX: 0,
      targetY: 0,
      currentX: 0,
      currentY: 0,
    };

    // Smooth highlight intensity per zodiac [0..1]
    const zodiacGlow = {
      pisces: 0,
      gemini: 0,
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const handlePointerMove = (event: PointerEvent) => {
      if (!finePointer || reducedMotion) return;
      pointer.targetX = event.clientX / width - 0.5;
      pointer.targetY = event.clientY / height - 0.5;
    };

    const handlePointerLeave = () => {
      pointer.targetX = 0;
      pointer.targetY = 0;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);

    const drawSystem = (elapsedSec: number) => {
      ctx.clearRect(0, 0, width, height);

      // Pixel-lock solar focus to the real Sun Emblem center across all viewports (mobile -> 4K)
      const anchor = document.querySelector<HTMLElement>('[data-sun-anchor="true"]');
      const rect = anchor?.getBoundingClientRect();
      const sunX = rect ? rect.left + rect.width * 0.5 : width * 0.5;
      const sunY = rect ? rect.top + rect.height * 0.5 : height * 0.44;
      const refScale = Math.max(width * 0.88, height * 1.32);
      const cameraDist = refScale * 2.65;

      // ~60deg oblique top-down ecliptic viewing angle + subtle mouse tilt
      const baseTiltX = (59 * Math.PI) / 180;
      const baseRollZ = (-10.5 * Math.PI) / 180;
      const tiltX = baseTiltX + pointer.currentY * 0.085;
      const rollZ = baseRollZ + pointer.currentX * 0.065;

      const active = highlightedRef.current;

      // Smoothly interpolate zodiac highlight glow
      const piscesTarget = active === 'pisces' ? 1 : 0;
      const geminiTarget = active === 'gemini' ? 1 : 0;
      zodiacGlow.pisces += (piscesTarget - zodiacGlow.pisces) * 0.08;
      zodiacGlow.gemini += (geminiTarget - zodiacGlow.gemini) * 0.08;

      const anyHighlighted = Math.max(zodiacGlow.pisces, zodiacGlow.gemini);

      for (const orbit of ORBITS) {
        const selfLit =
          orbit.zodiac === 'pisces'
            ? zodiacGlow.pisces
            : orbit.zodiac === 'gemini'
              ? zodiacGlow.gemini
              : 0;
        const dimFactor = 1 - anyHighlighted * (1 - selfLit) * 0.35;

        // 1. Draw delicate 3D perspective-faded full Keplerian orbit path
        const segments = 128;
        let prev = projectOrbitPoint(
          orbit,
          0,
          refScale,
          sunX,
          sunY,
          tiltX,
          rollZ,
          cameraDist,
        );

        for (let s = 1; s <= segments; s += 1) {
          const E = (s / segments) * Math.PI * 2;
          const curr = projectOrbitPoint(
            orbit,
            E,
            refScale,
            sunX,
            sunY,
            tiltX,
            rollZ,
            cameraDist,
          );

          // Foreground arcs crisper, background arcs fade organically into dusk
          const depthFactor = 0.42 + ((curr.depth + 1) * 0.5) * 0.72;
          const lineAlpha =
            (orbit.baseLineAlpha + selfLit * 0.24) * depthFactor * dimFactor;

          ctx.strokeStyle = `rgba(${orbit.color}, ${lineAlpha.toFixed(4)})`;
          ctx.lineWidth = (0.72 + ((curr.depth + 1) * 0.5) * 0.42) * (1 + selfLit * 0.35);
          ctx.beginPath();
          ctx.moveTo(prev.sx, prev.sy);
          ctx.lineTo(curr.sx, curr.sy);
          ctx.stroke();

          prev = curr;
        }

        // 2. Solve current Keplerian planet anomaly
        const M = orbit.m0 + elapsedSec * orbit.meanMotion;
        const Ecurr = solveKepler(M, orbit.e);

        // 3. Draw luminous tapered orbital wake trail behind the planet
        const trailSteps = 34;
        let trailPrev = projectOrbitPoint(
          orbit,
          solveKepler(M - orbit.trailSpan, orbit.e),
          refScale,
          sunX,
          sunY,
          tiltX,
          rollZ,
          cameraDist,
        );

        for (let t = 1; t <= trailSteps; t += 1) {
          const frac = t / trailSteps;
          const mSample = M - orbit.trailSpan * (1 - frac);
          const eSample = solveKepler(mSample, orbit.e);
          const pt = projectOrbitPoint(
            orbit,
            eSample,
            refScale,
            sunX,
            sunY,
            tiltX,
            rollZ,
            cameraDist,
          );

          const fade = Math.pow(frac, 2.2);
          const depthBoost = 0.55 + ((pt.depth + 1) * 0.5) * 0.55;
          const wakeAlpha = (0.42 + selfLit * 0.36) * fade * depthBoost * dimFactor;

          ctx.strokeStyle = `rgba(${orbit.color}, ${wakeAlpha.toFixed(4)})`;
          ctx.lineWidth = (0.7 + fade * 1.55) * (1 + selfLit * 0.3);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(trailPrev.sx, trailPrev.sy);
          ctx.lineTo(pt.sx, pt.sy);
          ctx.stroke();

          trailPrev = pt;
        }

        // 4. Draw the planet body (with depth scaling, optional ring, or tiny moon)
        const p = projectOrbitPoint(
          orbit,
          Ecurr,
          refScale,
          sunX,
          sunY,
          tiltX,
          rollZ,
          cameraDist,
        );

        const depthScale = 0.78 + ((p.depth + 1) * 0.5) * 0.38;
        const r = orbit.planetRadius * depthScale * (1 + selfLit * 0.24);
        const bodyAlpha = Math.min(1, (0.68 + ((p.depth + 1) * 0.5) * 0.32) * dimFactor + selfLit * 0.25);

        // Soft planetary glow halo
        const haloR = r * (4.6 + selfLit * 2.2);
        const haloGrad = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, haloR);
        haloGrad.addColorStop(0, `rgba(${orbit.color}, ${(0.45 * bodyAlpha).toFixed(3)})`);
        haloGrad.addColorStop(0.4, `rgba(${orbit.color}, ${(0.14 * bodyAlpha).toFixed(3)})`);
        haloGrad.addColorStop(1, `rgba(${orbit.color}, 0)`);
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Optional Saturn-like tilted ring
        if (orbit.hasRing) {
          ctx.save();
          ctx.translate(p.sx, p.sy);
          ctx.rotate(-0.42);
          ctx.strokeStyle = `rgba(${orbit.color}, ${(0.46 * bodyAlpha).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 2.55, r * 0.82, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Planet core
        ctx.fillStyle = `rgba(${orbit.color}, ${bodyAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fill();

        // Tiny bright specular center
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.72 * bodyAlpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.sx - r * 0.2, p.sy - r * 0.2, r * 0.38, 0, Math.PI * 2);
        ctx.fill();

        // Optional tiny orbiting companion moon (Pisces planet)
        if (orbit.hasMoon) {
          const moonAngle = elapsedSec * 1.15 + 0.8;
          const moonDist = r * 3.1;
          const mx = p.sx + Math.cos(moonAngle) * moonDist;
          const my = p.sy + Math.sin(moonAngle) * moonDist * 0.56;
          ctx.fillStyle = `rgba(232, 240, 255, ${(0.72 * bodyAlpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(mx, my, Math.max(0.95, r * 0.32), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    if (reducedMotion) {
      drawSystem(0);
      return () => {
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointermove', handlePointerMove);
        document.removeEventListener('pointerleave', handlePointerLeave);
      };
    }

    let rafId = 0;
    const start = performance.now();

    const loop = (now: number) => {
      pointer.currentX += (pointer.targetX - pointer.currentX) * 0.04;
      pointer.currentY += (pointer.targetY - pointer.currentY) * 0.04;

      drawSystem((now - start) / 1000);
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[2]"
    />
  );
}
