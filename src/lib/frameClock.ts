// Keep the target cadence independent of the display refresh rate.
export function createFrameClock(start: number, fps: number) {
  const interval = 1000 / fps;
  let previous = start;
  let deadline = start + interval;
  return (now: number) => {
    // Allow for rounding of requestAnimationFrame timestamps.
    if (now + 0.5 < deadline) return 0;
    const seconds = Math.min(0.1, (now - previous) / 1000);
    previous = now;
    deadline += (1 + Math.floor((now + 0.5 - deadline) / interval)) * interval;
    return seconds;
  };
}
