import { useEffect, useRef } from 'react';

export type ActiveZodiac = 'pisces' | 'gemini' | null;

interface AstralCanvasProps {
  highlighted: ActiveZodiac;
}

interface Star {
  x: number;
  y: number;
  radius: number;
  depth: number;
  baseAlpha: number;
  phase: number;
  speed: number;
  color: string;
  tier: 'dust' | 'mid' | 'hero';
}

interface DanceMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  spin: number;
}

interface OrbitSpec {
  id: string;
  zodiac?: 'pisces' | 'gemini';
  /** Semi-major axis as fraction of viewport reference scale */
  aFactor: number;
  /** Keplerian eccentricity (0 = circle, higher = elongated ellipse with Sun at focus) */
  e: number;
  /** Argument of periapsis in radians */
  omega: number;
  /** Individual orbital plane inclination relative to ecliptic (radians) */
  inc: number;
  /** Longitude of ascending node (radians) */
  ascNode: number;
  /** Mean angular speed in rad/s (Keplerian: inner fast, outer slow) */
  meanMotion: number;
  /** Initial mean anomaly */
  m0: number;
  /** Base planet radius before 4K visual scaling */
  planetRadius: number;
  /** RGB string */
  color: string;
  /** Trail angular span in radians */
  trailSpan: number;
  /** Base orbit line opacity */
  baseLineAlpha: number;
  /** Optional Saturn-like planetary ring */
  hasRing?: boolean;
  /** Optional orbiting companion moon */
  hasMoon?: boolean;
}

interface ProjectedPoint {
  sx: number;
  sy: number;
  depth: number; // roughly [-1, 1], positive = closer to viewer
  scale: number;
}

interface RectBox {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

const STAR_COLORS = [
  '246, 248, 255',
  '244, 246, 255',
  '236, 242, 255',
  '196, 216, 255',
  '214, 198, 255',
  '250, 214, 118',
];

const DANCE_COLORS = [
  '248, 202, 58',
  '255, 228, 138',
  '218, 228, 255',
  '188, 174, 255',
];

const ORBITS: OrbitSpec[] = [
  // 1. Inner near-circular orbit (warm ivory jewel)
  {
    id: 'inner-ivory',
    aFactor: 0.245,
    e: 0.045,
    omega: 0.42,
    inc: 0.02,
    ascNode: 0.5,
    meanMotion: 0.145,
    m0: 2.15,
    planetRadius: 2.5,
    color: '238, 241, 250',
    trailSpan: 0.82,
    baseLineAlpha: 0.135,
  },
  // 2. Inner-mid orbit (Gemini dedicated solar-gold planet)
  {
    id: 'gemini-gold',
    zodiac: 'gemini',
    aFactor: 0.365,
    e: 0.09,
    omega: -0.58,
    inc: -0.025,
    ascNode: 1.2,
    meanMotion: 0.098,
    m0: 0.52,
    planetRadius: 3.55,
    color: '248, 208, 92',
    trailSpan: 0.94,
    baseLineAlpha: 0.17,
  },
  // 3. Mid eccentric ellipse (Pisces dedicated silver-blue planet with companion moon)
  {
    id: 'pisces-silver',
    zodiac: 'pisces',
    aFactor: 0.54,
    e: 0.23,
    omega: 0.28,
    inc: 0.04,
    ascNode: -0.8,
    meanMotion: 0.064,
    m0: 3.72,
    planetRadius: 3.9,
    color: '176, 206, 255',
    trailSpan: 0.9,
    baseLineAlpha: 0.17,
    hasMoon: true,
  },
  // 4. Outer eccentric ellipse sweeping past viewport edges (Saturn-like ringed planet)
  {
    id: 'ringed-pearl',
    aFactor: 0.75,
    e: 0.28,
    omega: 2.62,
    inc: -0.045,
    ascNode: 0.35,
    meanMotion: 0.042,
    m0: 5.55,
    planetRadius: 4.3,
    color: '238, 216, 178',
    trailSpan: 0.74,
    baseLineAlpha: 0.145,
    hasRing: true,
  },
  // 5. Grand deep-space inclined ellipse extending generously beyond 4K frame
  {
    id: 'outer-comet',
    aFactor: 1.02,
    e: 0.4,
    omega: -0.34,
    inc: 0.105,
    ascNode: 0.9,
    meanMotion: 0.026,
    m0: 1.48,
    planetRadius: 3.1,
    color: '200, 188, 255',
    trailSpan: 0.7,
    baseLineAlpha: 0.125,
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

/** Smooth 4K-aware visual scale factor (~0.95 on mobile, ~1.25 on 1080p, ~1.5 on 4K) */
function getVisualScale(width: number, height: number): number {
  const diag = Math.hypot(width, height);
  return Math.max(0.95, Math.min(1.52, diag / 1760));
}

function createStars(width: number, height: number, visualScale: number): Star[] {
  const area = width * height;
  const count = Math.max(96, Math.min(340, Math.round(area / 12500)));
  const heroCount = Math.max(10, Math.min(22, Math.round(count * 0.07)));
  const midCutoff = heroCount + Math.round(count * 0.26);
  const stars: Star[] = [];

  for (let i = 0; i < count; i += 1) {
    const tier: Star['tier'] = i < heroCount ? 'hero' : i < midCutoff ? 'mid' : 'dust';

    // Keep hero sparkle stars slightly clear of the central title & emblem zone
    let x = Math.random() * width;
    let y = Math.random() * height;
    if (tier === 'hero') {
      const dx = (x - width * 0.5) / (width * 0.24);
      const dy = (y - height * 0.48) / (height * 0.24);
      if (dx * dx + dy * dy < 1) {
        x = x < width * 0.5 ? x * 0.42 : width - (width - x) * 0.42;
      }
    }

    const baseRadius =
      tier === 'hero'
        ? 1.25 + Math.random() * 0.72
        : tier === 'mid'
          ? 0.75 + Math.random() * 0.65
          : 0.42 + Math.random() * 0.48;

    const baseAlpha =
      tier === 'hero'
        ? 0.55 + Math.random() * 0.3
        : tier === 'mid'
          ? 0.32 + Math.random() * 0.32
          : 0.15 + Math.random() * 0.24;

    stars.push({
      x,
      y,
      radius: baseRadius * (0.78 + visualScale * 0.24),
      depth: tier === 'hero' ? 0.65 + Math.random() * 0.45 : 0.2 + Math.random() * 0.75,
      baseAlpha,
      phase: Math.random() * Math.PI * 2,
      speed: 0.32 + Math.random() * 0.85,
      color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
      tier,
    });
  }

  return stars;
}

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

  // Individual slight orbital inclination around ascending node
  const cosO = Math.cos(orbit.ascNode);
  const sinO = Math.sin(orbit.ascNode);
  const xNode = x1 * cosO - y1 * sinO;
  const yNode = x1 * sinO + y1 * cosO;

  const cosI = Math.cos(orbit.inc);
  const sinI = Math.sin(orbit.inc);
  const x3 = xNode;
  const y3 = yNode * cosI;
  const z3 = yNode * sinI;

  // Oblique ~59deg top-down ecliptic view
  const cosT = Math.cos(tiltX);
  const sinT = Math.sin(tiltX);
  const yt = y3 * cosT - z3 * sinT;
  const zt = y3 * sinT + z3 * cosT;

  // Elegant cosmic roll around Z (~ -10.5deg)
  const cosR = Math.cos(rollZ);
  const sinR = Math.sin(rollZ);
  const xr = x3 * cosR - yt * sinR;
  const yr = x3 * sinR + yt * cosR;

  const perspective = cameraDist / Math.max(260, cameraDist - zt);
  const sx = sunX + xr * perspective;
  const sy = sunY + yr * perspective;

  const depth = Math.max(-1, Math.min(1, zt / (refScale * 0.72)));

  return { sx, sy, depth, scale: perspective };
}

/** Soft optical attenuation factor when an orbit arc crosses the hero typography safe zone */
function getTitleClearanceFactor(x: number, y: number, box: RectBox | null): number {
  if (!box) return 1;
  const dx = (x - box.cx) / box.rx;
  const dy = (y - box.cy) / box.ry;
  const d2 = dx * dx + dy * dy;
  if (d2 >= 1.7) return 1;
  if (d2 <= 0.48) return 0.24;
  const t = (d2 - 0.48) / (1.7 - 0.48);
  return 0.24 + t * t * (3 - 2 * t) * 0.76;
}

export function AstralCanvas({ highlighted }: AstralCanvasProps) {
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
    let visualScale = getVisualScale(width, height);
    let stars = createStars(width, height, visualScale);
    const motes: DanceMote[] = [];

    // Cached layout geometry — updated via ResizeObserver / resize, never queried inside rAF
    let sunX = width * 0.5;
    let sunY = height * 0.42;
    let titleBox: RectBox | null = null;

    const measureAnchors = () => {
      const sunEl = document.querySelector<HTMLElement>('[data-sun-anchor="true"]');
      if (sunEl) {
        const rect = sunEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          sunX = rect.left + rect.width * 0.5;
          sunY = rect.top + rect.height * 0.5;
        }
      } else {
        sunX = width * 0.5;
        sunY = height * 0.42;
      }

      const textEl = document.querySelector<HTMLElement>('[data-hero-text="true"]');
      if (textEl) {
        const rect = textEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          titleBox = {
            cx: rect.left + rect.width * 0.5,
            cy: rect.top + rect.height * 0.5,
            rx: rect.width * 0.56 + 24,
            ry: rect.height * 0.68 + 18,
          };
        }
      } else {
        titleBox = null;
      }
    };

    const pointer = {
      targetX: 0,
      targetY: 0,
      currentX: 0,
      currentY: 0,
      lastX: -999,
      lastY: -999,
      lastSpawn: 0,
    };

    const zodiacGlow = {
      pisces: 0,
      gemini: 0,
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      visualScale = getVisualScale(width, height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = createStars(width, height, visualScale);
      measureAnchors();
    };

    resize();

    // Observe hero layout shifts (e.g. font load, viewport change) without per-frame reflow
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        measureAnchors();
      });
      const mainEl = document.querySelector('main');
      if (mainEl) resizeObserver.observe(mainEl);
    }

    let fontReadyCancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!fontReadyCancelled) measureAnchors();
      });
    }

    const drawStars = (timeSec: number, px: number, py: number) => {
      const parallaxX = -px * 22;
      const parallaxY = -py * 16;

      for (const star of stars) {
        const twinkle = reducedMotion
          ? 1
          : 0.64 + 0.36 * Math.sin(timeSec * star.speed + star.phase);
        const alpha = star.baseAlpha * twinkle;

        const sx = star.x + parallaxX * star.depth;
        const sy = star.y + parallaxY * star.depth;

        if (star.tier === 'hero' && alpha > 0.3) {
          // Soft starlight bloom around hero stars
          const bloomR = star.radius * 4.2;
          const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, bloomR);
          grad.addColorStop(0, `rgba(${star.color}, ${(alpha * 0.36).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${star.color}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, sy, bloomR, 0, Math.PI * 2);
          ctx.fill();

          // Delicate 4-point diffraction cross
          const arm = star.radius * 4.6;
          ctx.strokeStyle = `rgba(${star.color}, ${(alpha * 0.46).toFixed(3)})`;
          ctx.lineWidth = 0.65 * Math.min(1.25, visualScale);
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
          ctx.stroke();
        }

        ctx.fillStyle = `rgba(${star.color}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, star.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawOrbits = (elapsedSec: number) => {
      const refScale = Math.max(width * 0.88, height * 1.32);
      const cameraDist = refScale * 2.65;

      const baseTiltX = (59 * Math.PI) / 180;
      const baseRollZ = (-10.5 * Math.PI) / 180;
      const tiltX = baseTiltX + pointer.currentY * 0.085;
      const rollZ = baseRollZ + pointer.currentX * 0.065;

      const active = highlightedRef.current;
      const piscesTarget = active === 'pisces' ? 1 : 0;
      const geminiTarget = active === 'gemini' ? 1 : 0;
      zodiacGlow.pisces += (piscesTarget - zodiacGlow.pisces) * 0.08;
      zodiacGlow.gemini += (geminiTarget - zodiacGlow.gemini) * 0.08;

      const anyHighlighted = Math.max(zodiacGlow.pisces, zodiacGlow.gemini);
      const lineScale = 0.82 + visualScale * 0.28;

      // Fewer, cleaner continuous segments reduce per-frame stroke calls by >55%
      const orbitSegments = 60;
      const trailSteps = 26;

      for (const orbit of ORBITS) {
        const selfLit =
          orbit.zodiac === 'pisces'
            ? zodiacGlow.pisces
            : orbit.zodiac === 'gemini'
              ? zodiacGlow.gemini
              : 0;
        const dimFactor = 1 - anyHighlighted * (1 - selfLit) * 0.35;

        // 1. Delicate 3D perspective-faded Keplerian orbit path with title-zone optical clearance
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

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let s = 1; s <= orbitSegments; s += 1) {
          const E = (s / orbitSegments) * Math.PI * 2;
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

          const midX = (prev.sx + curr.sx) * 0.5;
          const midY = (prev.sy + curr.sy) * 0.5;
          const clearance =
            selfLit > 0.05
              ? Math.max(getTitleClearanceFactor(midX, midY, titleBox), 0.55 * selfLit)
              : getTitleClearanceFactor(midX, midY, titleBox);

          const depthNorm = (curr.depth + 1) * 0.5;
          const depthFactor = 0.44 + depthNorm * 0.72;
          const lineAlpha =
            (orbit.baseLineAlpha + selfLit * 0.26) * depthFactor * dimFactor * clearance;

          ctx.strokeStyle = `rgba(${orbit.color}, ${lineAlpha.toFixed(4)})`;
          ctx.lineWidth = (0.76 + depthNorm * 0.44) * lineScale * (1 + selfLit * 0.36);
          ctx.beginPath();
          ctx.moveTo(prev.sx, prev.sy);
          ctx.lineTo(curr.sx, curr.sy);
          ctx.stroke();

          prev = curr;
        }

        // 2. Solve current Keplerian planet anomaly
        const M = orbit.m0 + elapsedSec * orbit.meanMotion;
        const Ecurr = solveKepler(M, orbit.e);

        // 3. Tapered luminous orbital wake trail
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

          const fade = Math.pow(frac, 2.15);
          const depthBoost = 0.56 + ((pt.depth + 1) * 0.5) * 0.54;
          const wakeAlpha = (0.46 + selfLit * 0.36) * fade * depthBoost * dimFactor;

          ctx.strokeStyle = `rgba(${orbit.color}, ${wakeAlpha.toFixed(4)})`;
          ctx.lineWidth = (0.76 + fade * 1.65) * lineScale * (1 + selfLit * 0.3);
          ctx.beginPath();
          ctx.moveTo(trailPrev.sx, trailPrev.sy);
          ctx.lineTo(pt.sx, pt.sy);
          ctx.stroke();

          trailPrev = pt;
        }

        // 4. Planet body (4K-scaled radius, layered Saturn ring, and Pisces companion moon)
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

        const depthScale = 0.8 + ((p.depth + 1) * 0.5) * 0.38;
        const r = orbit.planetRadius * visualScale * depthScale * (1 + selfLit * 0.25);
        const bodyAlpha = Math.min(
          1,
          (0.74 + ((p.depth + 1) * 0.5) * 0.26) * dimFactor + selfLit * 0.24,
        );

        // Soft planetary glow halo
        const haloR = r * (4.8 + selfLit * 2.2);
        const haloGrad = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, haloR);
        haloGrad.addColorStop(0, `rgba(${orbit.color}, ${(0.48 * bodyAlpha).toFixed(3)})`);
        haloGrad.addColorStop(0.38, `rgba(${orbit.color}, ${(0.16 * bodyAlpha).toFixed(3)})`);
        haloGrad.addColorStop(1, `rgba(${orbit.color}, 0)`);
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Back half of Saturn-like tilted ring (drawn behind planet sphere)
        if (orbit.hasRing) {
          ctx.save();
          ctx.translate(p.sx, p.sy);
          ctx.rotate(-0.42);
          ctx.strokeStyle = `rgba(${orbit.color}, ${(0.42 * bodyAlpha).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.05, 0.95 * visualScale);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 2.6, r * 0.84, 0, Math.PI, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Planet core
        ctx.fillStyle = `rgba(${orbit.color}, ${bodyAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fill();

        // Tiny bright specular highlight
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.78 * bodyAlpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.sx - r * 0.22, p.sy - r * 0.22, r * 0.4, 0, Math.PI * 2);
        ctx.fill();

        // Front half of Saturn-like tilted ring (drawn in front of planet sphere for 3D depth)
        if (orbit.hasRing) {
          ctx.save();
          ctx.translate(p.sx, p.sy);
          ctx.rotate(-0.42);
          ctx.strokeStyle = `rgba(255, 244, 224, ${(0.64 * bodyAlpha).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.15, 1.05 * visualScale);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 2.6, r * 0.84, 0, 0, Math.PI);
          ctx.stroke();
          ctx.restore();
        }

        // Orbiting companion moon (Pisces planet)
        if (orbit.hasMoon) {
          const moonAngle = elapsedSec * 1.15 + 0.8;
          const moonDist = r * 3.15;
          const mx = p.sx + Math.cos(moonAngle) * moonDist;
          const my = p.sy + Math.sin(moonAngle) * moonDist * 0.56;
          const moonR = Math.max(1.25, r * 0.34);

          const moonGlow = ctx.createRadialGradient(mx, my, 0, mx, my, moonR * 3.4);
          moonGlow.addColorStop(0, `rgba(220, 234, 255, ${(0.45 * bodyAlpha).toFixed(3)})`);
          moonGlow.addColorStop(1, 'rgba(220, 234, 255, 0)');
          ctx.fillStyle = moonGlow;
          ctx.beginPath();
          ctx.arc(mx, my, moonR * 3.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(238, 244, 255, ${(0.86 * bodyAlpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(mx, my, moonR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const drawMotes = (dt: number) => {
      for (let i = motes.length - 1; i >= 0; i -= 1) {
        const m = motes[i];
        m.life += dt;
        if (m.life >= m.maxLife) {
          motes.splice(i, 1);
          continue;
        }

        const cos = Math.cos(m.spin);
        const sin = Math.sin(m.spin);
        const nvx = m.vx * cos - m.vy * sin;
        const nvy = m.vx * sin + m.vy * cos;
        m.vx = nvx * 0.992;
        m.vy = nvy * 0.992;
        m.x += m.vx * (dt * 60);
        m.y += m.vy * (dt * 60);

        const t = m.life / m.maxLife;
        const fade = t < 0.18 ? t / 0.18 : Math.pow(1 - (t - 0.18) / 0.82, 1.5);
        const alpha = fade * 0.68;

        const glowRadius = m.radius * 4.2;
        const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, glowRadius);
        grad.addColorStop(0, `rgba(${m.color}, ${(alpha * 0.62).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${m.color}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(m.x, m.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${m.color}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius * (0.75 + fade * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (reducedMotion) {
      const renderStatic = () => {
        zodiacGlow.pisces = highlightedRef.current === 'pisces' ? 1 : 0;
        zodiacGlow.gemini = highlightedRef.current === 'gemini' ? 1 : 0;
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
      window.addEventListener('resize', handleReducedResize);
      return () => {
        staticRedrawRef.current = null;
        fontReadyCancelled = true;
        resizeObserver?.disconnect();
        window.removeEventListener('resize', handleReducedResize);
      };
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (!finePointer) return;

      pointer.targetX = event.clientX / width - 0.5;
      pointer.targetY = event.clientY / height - 0.5;

      const now = performance.now();
      const dx = event.clientX - pointer.lastX;
      const dy = event.clientY - pointer.lastY;
      const dist = Math.hypot(dx, dy);

      if (pointer.lastX > -500 && dist > 11 && now - pointer.lastSpawn > 24) {
        const spawnCount = dist > 42 ? 2 : 1;
        for (let i = 0; i < spawnCount; i += 1) {
          if (motes.length > 68) {
            motes.shift();
          }
          const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.4;
          const speed = 0.16 + Math.random() * 0.34;
          motes.push({
            x: event.clientX + (Math.random() - 0.5) * 14,
            y: event.clientY + (Math.random() - 0.5) * 14,
            vx: Math.cos(angle) * speed * 0.5 + (Math.random() - 0.5) * 0.25,
            vy: Math.sin(angle) * speed * 0.5 - 0.12 - Math.random() * 0.2,
            radius: (0.78 + Math.random() * 1.2) * (0.85 + visualScale * 0.2),
            life: 0,
            maxLife: 1.15 + Math.random() * 0.85,
            color: DANCE_COLORS[Math.floor(Math.random() * DANCE_COLORS.length)],
            spin: (Math.random() - 0.5) * 0.032,
          });
        }
        pointer.lastSpawn = now;
        pointer.lastX = event.clientX;
        pointer.lastY = event.clientY;
      } else if (pointer.lastX <= -500) {
        pointer.lastX = event.clientX;
        pointer.lastY = event.clientY;
      }
    };

    const handlePointerLeave = () => {
      pointer.targetX = 0;
      pointer.targetY = 0;
      pointer.lastX = -999;
      pointer.lastY = -999;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);

    let rafId = 0;
    let pausedAt = 0;
    let accumulatedPause = 0;
    const start = performance.now();
    let lastFrame = start;

    const frame = (now: number) => {
      const dt = Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;

      pointer.currentX += (pointer.targetX - pointer.currentX) * 0.045;
      pointer.currentY += (pointer.targetY - pointer.currentY) * 0.045;

      const elapsedSec = (now - start - accumulatedPause) / 1000;

      ctx.clearRect(0, 0, width, height);
      drawStars(elapsedSec, pointer.currentX, pointer.currentY);
      drawOrbits(elapsedSec);
      drawMotes(dt);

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
        lastFrame = now;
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
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1]"
    />
  );
}
