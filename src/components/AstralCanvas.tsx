import { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  radius: number;
  depth: number;
  baseAlpha: number;
  phase: number;
  speed: number;
  color: string;
  sparkle: boolean;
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

const STAR_COLORS = [
  '244, 246, 255',
  '244, 246, 255',
  '244, 246, 255',
  '196, 214, 255',
  '212, 198, 255',
  '248, 206, 82',
];

const DANCE_COLORS = [
  '248, 202, 58',
  '255, 228, 138',
  '218, 228, 255',
  '188, 174, 255',
];

function createStars(width: number, height: number): Star[] {
  const area = width * height;
  const count = Math.max(64, Math.min(140, Math.round(area / 22000)));
  const stars: Star[] = [];

  for (let i = 0; i < count; i += 1) {
    const isHeroStar = i < 8;
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: isHeroStar ? 1.15 + Math.random() * 0.65 : 0.45 + Math.random() * 0.95,
      depth: 0.25 + Math.random() * 0.85,
      baseAlpha: isHeroStar ? 0.42 + Math.random() * 0.28 : 0.14 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
      speed: 0.35 + Math.random() * 0.85,
      color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
      sparkle: isHeroStar,
    });
  }

  return stars;
}

export function AstralCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
    let stars = createStars(width, height);
    const motes: DanceMote[] = [];

    const pointer = {
      targetX: 0,
      targetY: 0,
      currentX: 0,
      currentY: 0,
      lastX: -999,
      lastY: -999,
      lastSpawn: 0,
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
      stars = createStars(width, height);
    };

    resize();

    const drawStars = (timeSec: number, px: number, py: number) => {
      for (const star of stars) {
        const twinkle = reducedMotion
          ? 1
          : 0.62 + 0.38 * Math.sin(timeSec * star.speed + star.phase);
        const alpha = star.baseAlpha * twinkle;

        const sx = star.x + px * star.depth * 18;
        const sy = star.y + py * star.depth * 14;

        ctx.fillStyle = `rgba(${star.color}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, star.radius, 0, Math.PI * 2);
        ctx.fill();

        if (star.sparkle && alpha > 0.28) {
          const arm = star.radius * 4.4;
          ctx.strokeStyle = `rgba(${star.color}, ${(alpha * 0.42).toFixed(3)})`;
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
          ctx.stroke();
        }
      }
    };

    if (reducedMotion) {
      ctx.clearRect(0, 0, width, height);
      drawStars(0, 0, 0);
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (!finePointer) return;

      const nx = event.clientX / width - 0.5;
      const ny = event.clientY / height - 0.5;
      pointer.targetX = -nx;
      pointer.targetY = -ny;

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
            radius: 0.75 + Math.random() * 1.25,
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
    let lastFrame = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;

      pointer.currentX += (pointer.targetX - pointer.currentX) * 0.045;
      pointer.currentY += (pointer.targetY - pointer.currentY) * 0.045;

      ctx.clearRect(0, 0, width, height);

      drawStars(now / 1000, pointer.currentX, pointer.currentY);

      // Update & draw "Shall We Dance" subtle cursor stardust motes
      for (let i = motes.length - 1; i >= 0; i -= 1) {
        const m = motes[i];
        m.life += dt;
        if (m.life >= m.maxLife) {
          motes.splice(i, 1);
          continue;
        }

        // Gentle waltz curve drift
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

        // Soft halo
        const glowRadius = m.radius * 4.2;
        const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, glowRadius);
        grad.addColorStop(0, `rgba(${m.color}, ${(alpha * 0.62).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${m.color}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(m.x, m.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        // Crisp stardust core
        ctx.fillStyle = `rgba(${m.color}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius * (0.75 + fade * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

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
      className="pointer-events-none fixed inset-0 z-[1]"
    />
  );
}
