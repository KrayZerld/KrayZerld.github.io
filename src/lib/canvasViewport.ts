export interface CanvasViewport {
  width: number;
  height: number;
  sunX: number;
  sunY: number;
  hiDpiScale: number;
}

/** 1:1 prototype crispness up to 1440p, gentle HiDPI boost on 4K displays */
function getHiDpiScale(width: number, height: number): number {
  const diag = Math.hypot(width, height);
  return Math.max(1, Math.min(1.28, diag / 2200));
}

export function trackViewport(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  view: CanvasViewport,
  main: HTMLElement | null,
  anchor: HTMLElement | null,
  requestFrame: () => void,
) {
  let dirty = true;
  let disposed = false;
  let previousDpr = 0;
  const flush = () => {
    if (!dirty) return 'unchanged';
    dirty = false;
    const { innerWidth: width, innerHeight: height } = window;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = anchor?.getBoundingClientRect();
    const valid = rect && rect.width > 0 && rect.height > 0;
    const sunX = valid ? rect.left + rect.width / 2 : width * 0.68;
    const sunY = valid ? rect.top + rect.height / 2 : height * 0.5;
    const resized = view.width !== width || view.height !== height || previousDpr !== dpr;
    if (!resized && view.sunX === sunX && view.sunY === sunY) return 'unchanged';
    previousDpr = dpr;
    view.sunX = sunX;
    view.sunY = sunY;
    if (!resized) return 'anchor';
    view.width = width;
    view.height = height;
    view.hiDpiScale = getHiDpiScale(width, height);
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    // Even assigning the current size clears the bitmap.
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return 'resize';
  };
  const schedule = () => {
    if (disposed) return;
    dirty = true;
    requestFrame();
  };
  window.addEventListener('resize', schedule);
  window.addEventListener('scroll', schedule, true);
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
  if (main) observer?.observe(main);
  document.fonts?.ready?.then(schedule);
  const stop = () => {
    disposed = true;
    observer?.disconnect();
    window.removeEventListener('resize', schedule);
    window.removeEventListener('scroll', schedule, true);
  };
  return { flush, stop };
}
