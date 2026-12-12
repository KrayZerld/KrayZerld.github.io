import { createFrameClock } from '../lib/frameClock';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { PROFILE } from '../data/profile';
import { expLerpFactor } from '../lib/orbitalMath';
import { createStarRenderer } from '../lib/starRenderer';
import { createOrbitRenderer, type ActiveHighlight } from '../lib/orbitRenderer';
import { trackViewport, type CanvasViewport } from '../lib/canvasViewport';

export type { ActiveHighlight } from '../lib/orbitRenderer';

interface AstralCanvasProps {
  highlighted: ActiveHighlight;
  mainRef: RefObject<HTMLElement | null>;
  sunAnchorRef: RefObject<HTMLDivElement | null>;
  telemetryRef?: RefObject<HTMLSpanElement | null>;
  azRef?: RefObject<HTMLSpanElement | null>;
  radRef?: RefObject<HTMLSpanElement | null>;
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
  const highlightedRef = useRef<ActiveHighlight>(highlighted);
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

    const view: CanvasViewport = { width: 0, height: 0, sunX: 0, sunY: 0, hiDpiScale: 1 };
    const drawStars = createStarRenderer(ctx, view, reducedMotion, highlightedRef.current === 'stars');
    const drawOrbits = createOrbitRenderer(ctx, view, reducedMotion, highlightedRef.current);
    let lastTelemetryString: string = PROFILE.telemetryIdle;
    const pointer = {
      targetX: 0,
      targetY: 0,
      currentX: 0,
      currentY: 0,
      clientX: -999,
      clientY: -999,
      active: false,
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

    const updatePointer = () => {
      if (!pointer.active) return;
      const { clientX: cx, clientY: cy } = pointer;
      const { width, height, sunX, sunY } = view;
      pointer.targetX = cx / Math.max(1, width) - 0.5;
      pointer.targetY = cy / Math.max(1, height) - 0.5;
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

    const handlePointerMove = (event: PointerEvent) => {
      if (!finePointer) return;
      pointer.clientX = event.clientX;
      pointer.clientY = event.clientY;
      pointer.active = true;
      updatePointer();
    };

    const handlePointerLeave = () => {
      pointer.targetX = 0;
      pointer.targetY = 0;
      pointer.active = false;
    };

    const rootEl = document.documentElement;
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('blur', handlePointerLeave);
    rootEl.addEventListener('pointerleave', handlePointerLeave);

    let rafId = 0;
    let pausedAt = 0;
    let accumulatedPause = 0;
    const start = performance.now();
    const fps = finePointer ? 60 : 30;
    let tick = createFrameClock(start, fps);

    let elapsedSec = 0;
    const render = (dtSec: number) => {
      const active = highlightedRef.current;
      const { currentX: x, currentY: y } = pointer;
      ctx.clearRect(0, 0, view.width, view.height);
      drawStars(elapsedSec, x, y, dtSec, active === 'stars');
      const activeTelemetry = drawOrbits(elapsedSec, dtSec, x, y, active);
      if (telemetryRef?.current && activeTelemetry !== lastTelemetryString) {
        telemetryRef.current.textContent = activeTelemetry;
        lastTelemetryString = activeTelemetry;
      }
      if (!reducedMotion) drawCursorReticle();
    };

    const requestFrame = () => {
      if (!rafId && (reducedMotion || !document.hidden)) rafId = window.requestAnimationFrame(frame);
    };
    const viewport = trackViewport(canvas, ctx, view, mainRef.current, sunAnchorRef.current, requestFrame);
    const redrawStatic = () => {
      if (viewport.flush() !== 'unchanged') updatePointer();
      render(0);
    };

    function frame(now: number) {
      rafId = 0;
      if (!reducedMotion) requestFrame();
      const dtSec = reducedMotion ? 0 : tick(now);
      const change = viewport.flush();
      if (change !== 'unchanged') updatePointer();
      // Keep scroll telemetry current between ticks. A resized bitmap needs paint immediately.
      if (!dtSec) {
        if (change === 'resize' || (reducedMotion && change === 'anchor')) render(0);
        return;
      }
      const pointerAlpha = expLerpFactor(0.048, dtSec);
      pointer.currentX += (pointer.targetX - pointer.currentX) * pointerAlpha;
      pointer.currentY += (pointer.targetY - pointer.currentY) * pointerAlpha;
      elapsedSec = (now - start - accumulatedPause) / 1000;
      render(dtSec);
    }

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
        tick = createFrameClock(now, fps);
        rafId = window.requestAnimationFrame(frame);
      }
    };

    redrawStatic();
    if (reducedMotion) {
      staticRedrawRef.current = redrawStatic;
    } else {
      document.addEventListener('visibilitychange', handleVisibility);
      rafId = window.requestAnimationFrame(frame);
    }

    return () => {
      staticRedrawRef.current = null;
      viewport.stop();
      if (rafId) window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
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
