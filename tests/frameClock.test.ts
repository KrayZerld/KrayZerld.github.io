import { expect, it } from 'vitest';
import { createFrameClock } from '../src/lib/frameClock';

for (const fps of [30, 60]) {
  it.each([60, 75, 90, 120, 144, 165])('maintains ' + fps + ' fps at %i Hz', hz => {
    const tick = createFrameClock(0, fps);
    let frames = 0;
    let elapsed = 0;
    for (let i = 1; i <= hz * 10; i++) {
      const dt = tick(1000 * i / hz);
      if (dt) frames++;
      elapsed += dt;
    }
    expect(frames).toBe(fps * 10);
    expect(elapsed).toBeCloseTo(10);
  });
}

it('skips missed deadlines without replaying a burst', () => {
  const tick = createFrameClock(0, 60);
  expect(tick(5000)).toBe(0.1);
  expect(tick(5001)).toBe(0);
});
