export type OrbitStyle = 'chalk' | 'gold' | 'cyan';

export interface OrbitSpec {
  name: string;
  zodiac?: 'pisces' | 'gemini';
  aFactor: number;
  e: number;
  omega: number;
  inc: number;
  meanMotion: number;
  m0: number;
  r: number;
  style: OrbitStyle;
  hasRing?: boolean;
  hasMoon?: boolean;
}

export interface ProjectedPoint {
  sx: number;
  sy: number;
}

export const ORBIT_COLORS: Record<OrbitStyle, { rgb: string; hex: string }> = {
  chalk: { rgb: '244, 247, 252', hex: '#F4F7FC' },
  gold: { rgb: '245, 195, 10', hex: '#F5C30A' },
  cyan: { rgb: '126, 200, 255', hex: '#7EC8FF' },
};

// Exact 5 Keplerian orbits aligned with the Cyanotype Observatory prototype
export const ORBITS: OrbitSpec[] = [
  {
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
export function solveKepler(meanAnomaly: number, e: number): number {
  let E = meanAnomaly;
  for (let i = 0; i < 4; i += 1) {
    E -= (E - e * Math.sin(E) - meanAnomaly) / (1 - e * Math.cos(E));
  }
  return E;
}

/** Resolution-invariant 2.5D perspective projection normalized by orbital reference scale */
export function projectOrbitPoint(
  xOrb: number,
  yOrb: number,
  inc: number,
  tiltX: number,
  roll: number,
  sunX: number,
  sunY: number,
  refScale: number,
): ProjectedPoint {
  const cosR = Math.cos(roll);
  const sinR = Math.sin(roll);
  const rx = xOrb * cosR - yOrb * sinR;
  const ry = xOrb * sinR + yOrb * cosR;
  const incl = tiltX + inc;
  const z = ry * Math.sin(incl);
  const py = ry * Math.cos(incl);
  const normDepth = z / Math.max(1, refScale);
  const persp = 1 / Math.max(0.2, 1 - normDepth * 0.28);

  return {
    sx: sunX + rx * persp,
    sy: sunY + py * persp,
  };
}

/** Frame-rate independent exponential smoothing factor relative to a 60Hz baseline */
export function expLerpFactor(baseRate60Hz: number, dtSeconds: number): number {
  return 1 - Math.pow(1 - baseRate60Hz, Math.max(0, dtSeconds) * 60);
}
