// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from '../src/App';

let root: Root;
const query = (selector: string) => document.querySelector<HTMLElement>(selector);
const escape = () => act(() => {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
});

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({
    matches: true, addEventListener() {}, removeEventListener() {},
  }));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  root = createRoot(document.body.appendChild(document.createElement('div')));
});

afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('ignores hover and focus, toggles only on activation and dismisses on Escape', () => {
  vi.useFakeTimers();
  act(() => root.render(<App />));
  const a = query('[data-zodiac=pisces]')!;
  const b = query('[data-zodiac=gemini]')!;
  const hover = (el: HTMLElement) => act(() => {
    el.dispatchEvent(Object.assign(new MouseEvent('pointerover', { bubbles: true }), { pointerType: 'mouse' }));
    vi.advanceTimersByTime(250);
  });
  act(() => a.focus());
  hover(a);
  expect(query('[role=tooltip]')).toBeNull();
  act(() => a.click());
  hover(b);
  expect(a.dataset.active).toBe('true');
  expect(query('#zodiac-tooltip-pisces')).toBeTruthy();
  act(() => b.click());
  expect(a.dataset.active).toBe('false');
  expect(b.dataset.active).toBe('true');
  act(() => b.click());
  expect(b.dataset.active).toBe('false');
  act(() => a.click());
  escape();
  expect(query('[aria-pressed=true]')).toBeNull();
});

it('repositions the email bubble as available space changes', async () => {
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000);
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(280);
  vi.stubGlobal('navigator', { clipboard: { writeText: async () => {} } });
  act(() => root.render(<App />));
  const bubble = query('.mail-bubble')!;
  const rect = vi.spyOn(bubble.parentElement!, 'getBoundingClientRect');
  rect.mockReturnValue(new DOMRect(750, 200, 140, 140));
  await act(async () => query('main button')!.click());
  expect(bubble.dataset.placement).toBe('left');
  rect.mockReturnValue(new DOMRect(400, 200, 140, 140));
  act(() => { window.dispatchEvent(new Event('resize')); });
  expect(bubble.dataset.placement).toBe('right');
});

it('does not reopen after Escape while a copy is pending', async () => {
  let finish!: () => void;
  const writeText = vi.fn(() => new Promise<void>(resolve => { finish = resolve; }));
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  act(() => root.render(<App />));
  act(() => query('main button')!.click());
  expect(writeText).toHaveBeenCalledOnce();
  escape();
  await act(async () => finish());
  expect(query('.bp-callout')).toBeNull();
});

function mockCanvas() {
  vi.useFakeTimers();
  const moveTo = vi.fn();
  vi.stubGlobal('Path2D', class {
    moveTo = moveTo;
    lineTo() {}
    arc() {}
    closePath() {}
  });
  const fills: string[] = [];
  const crosses: string[] = [];
  const clears = vi.fn();
  const arcs = vi.fn();
  const ctx = new Proxy({}, {
    set(_, key, value) {
      if (key === 'fillStyle') fills.push(value);
      if (key === 'strokeStyle' && typeof value === 'string' && value.startsWith('rgba(244, 247, 252,')) crosses.push(value);
      return true;
    },
    get: (_, key) => key === 'clearRect' ? clears : key === 'arc' ? arcs : () => ({ addColorStop() {} }),
  });
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(ctx as CanvasRenderingContext2D);
  return { moveTo, fills, crosses, clears, arcs };
}

it('locks WHISPYRM, lights the stars and clears them on toggle, switch or Escape', () => {
  const { fills, crosses } = mockCanvas();
  act(() => root.render(<App />));
  const powered = query('button[aria-label="Powered"]')!;
  const halos = () => fills.filter(color => color.startsWith('rgba(126, 200, 255, 0.12)'));
  expect(halos()).toHaveLength(0);
  const total = Math.max(48, Math.min(130, Math.round(window.innerWidth * window.innerHeight / 16000)));
  // Every fifth star is a cross. Axes and orbit strokes follow the star pass.
  const originalCrosses = crosses.splice(0).slice(0, Math.ceil(total / 5));
  expect(originalCrosses.length).toBeGreaterThan(0);
  const click = () => act(() => powered.click());
  click();
  expect(query('[role=tooltip]')?.textContent).toBe('WHISPYRM');
  expect(powered.getAttribute('aria-pressed')).toBe('true');
  expect(crosses.slice(0, originalCrosses.length)).toEqual(originalCrosses);
  expect(halos()).toHaveLength(total - originalCrosses.length);
  fills.length = 0;
  click();
  expect(halos()).toHaveLength(0);
  expect(powered.getAttribute('aria-pressed')).toBe('false');
  click();
  act(() => query('[data-zodiac=pisces]')!.click());
  expect(powered.getAttribute('aria-pressed')).toBe('false');
  click();
  expect(query('[data-zodiac=pisces]')!.dataset.active).toBe('false');
  escape();
  expect(powered.getAttribute('aria-pressed')).toBe('false');
});

it('moves the static orbit axes on nested scroll, once per frame', () => {
  const { moveTo } = mockCanvas();
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect');
  rect.mockReturnValue(new DOMRect(500, 200, 140, 140));
  act(() => root.render(<App />));
  expect(moveTo).toHaveBeenCalledWith(0, 270);
  moveTo.mockClear();
  rect.mockReturnValue(new DOMRect(500, 125, 140, 140));
  act(() => {
    document.body.dispatchEvent(new Event('scroll'));
    document.body.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(20);
  });
  expect(moveTo.mock.calls.filter(([x, y]) => x === 0 && y === 195)).toHaveLength(1);
});

it('moves mail below the emblem near the top and restores it after scroll', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: async () => {} } });
  act(() => root.render(<App />));
  const bubble = query('.mail-bubble')!;
  const rect = vi.spyOn(bubble.parentElement!, 'getBoundingClientRect');
  rect.mockReturnValue(new DOMRect(100, 5, 140, 140));
  await act(async () => query('main button')!.click());
  expect(bubble.dataset.below).toBe('true');
  rect.mockReturnValue(new DOMRect(100, 250, 140, 140));
  act(() => { document.body.dispatchEvent(new Event('scroll')); });
  expect(bubble.dataset.below).toBe('false');
  vi.spyOn(bubble, 'offsetHeight', 'get').mockReturnValue(180);
  vi.spyOn(query('.mail-stem')!, 'offsetHeight', 'get').mockReturnValue(20);
  vi.spyOn(query('.bp-callout')!, 'scrollHeight', 'get').mockReturnValue(230);
  vi.stubGlobal('innerHeight', 200);
  rect.mockReturnValue(new DOMRect(100, 30, 140, 140));
  act(() => { window.dispatchEvent(new Event('resize')); });
  expect(bubble.classList.contains('pointer-events-auto')).toBe(true);
  expect(query('.bp-callout')!.style.maxHeight).toBe('164px');
  expect(bubble.style.transform).toMatch(/^translateY\([1-9]/);
});

it.each([true, false])('refreshes identical live announcements (success=%s)', async success => {
  vi.stubGlobal('navigator', { clipboard: { writeText: async () => {
    if (!success) throw new Error('denied');
  } } });
  act(() => root.render(<App />));
  const copy = () => act(async () => query('main button')!.click());
  await copy();
  const region = query('[role=status]')!;
  const first = region.firstElementChild;
  expect(first?.textContent).toContain(success ? 'Copied' : 'Unable');
  await copy();
  expect(region.firstElementChild).not.toBe(first);
  expect(region.textContent).toBe(first!.textContent);
});

it.each([true, false])('refreshes stationary pointer readings (reduced motion=%s)', reduced => {
  mockCanvas();
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: q.includes('fine') || reduced, addEventListener() {}, removeEventListener() {},
  }));
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect');
  rect.mockReturnValue(new DOMRect(500, 200, 140, 140));
  act(() => root.render(<App />));
  window.dispatchEvent(new MouseEvent('pointermove', { clientX: 670, clientY: 270 }));
  const footer = query('footer')!;
  expect(footer.textContent).toContain('000.0°');
  rect.mockReturnValue(new DOMRect(500, 100, 140, 140));
  act(() => {
    document.body.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(20);
  });
  expect(footer.textContent).toContain('045.0°');
  vi.stubGlobal('innerHeight', 400);
  act(() => {
    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(20);
  });
  expect(footer.textContent).toContain('0.85 AU');
});

it('paints on resize before the next 30 fps tick and skips redundant bitmap resets', () => {
  const { fills } = mockCanvas();
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const width = vi.spyOn(HTMLCanvasElement.prototype, 'width', 'set');
  act(() => root.render(<App />));
  fills.length = 0;
  width.mockClear();
  vi.stubGlobal('innerWidth', 900);
  const resize = () => act(() => {
    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(16);
  });
  resize();
  expect(width).toHaveBeenCalledTimes(1);
  expect(fills.length).toBeGreaterThan(0);
  resize();
  expect(width).toHaveBeenCalledTimes(1);
});

it('places fallback mail after the trigger and restores focus on Escape', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: async () => { throw new Error('denied'); } } });
  act(() => root.render(<App />));
  const button = query('main button')!;
  await act(async () => { button.click(); });
  const link = query('a[href^="mailto:"]')!;
  expect(button.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  act(() => link.focus());
  expect(document.activeElement).toBe(link);
  escape();
  expect(document.activeElement).toBe(button);
  expect(query('.mail-bubble')!.hasAttribute('inert')).toBe(true);
});

it('coalesces animation, scroll and resize while respecting the 30 fps scroll cadence', () => {
  const { clears } = mockCanvas();
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect');
  rect.mockReturnValue(new DOMRect(500, 200, 140, 140));
  act(() => root.render(<App />));
  clears.mockClear();
  rect.mockReturnValue(new DOMRect(500, 120, 140, 140));
  act(() => {
    window.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(32);
  });
  expect(clears).not.toHaveBeenCalled();
  vi.stubGlobal('innerWidth', 900);
  act(() => {
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(16);
  });
  expect(clears).toHaveBeenCalledTimes(1);
  expect(clears).toHaveBeenCalledWith(0, 0, 900, window.innerHeight);
});

it('recenters star parallax after a stationary pointer becomes the viewport center', () => {
  const { arcs } = mockCanvas();
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: q.includes('fine'), addEventListener() {}, removeEventListener() {},
  }));
  vi.stubGlobal('innerWidth', 1200);
  vi.stubGlobal('innerHeight', 800);
  act(() => root.render(<App />));
  const originalX = arcs.mock.calls[0][0];
  window.dispatchEvent(new MouseEvent('pointermove', { clientX: 400, clientY: 400 }));
  vi.stubGlobal('innerWidth', 800);
  act(() => {
    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(16);
    arcs.mockClear();
    vi.advanceTimersByTime(16);
  });
  expect(arcs.mock.calls[0][0]).toBeCloseTo(originalX * 800 / 1200, 6);
});
