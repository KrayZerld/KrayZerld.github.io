import { useRef, useState } from 'react';
import { m } from 'motion/react';
import { AstralBackdrop } from './components/AstralBackdrop';
import { AstralCanvas, type ActiveHighlight } from './components/AstralCanvas';
import { SunEmblem } from './components/SunEmblem';
import { ZodiacFooter } from './components/ZodiacFooter';
import { PROFILE } from './data/profile';

const EASE = [0.22, 1, 0.36, 1] as const;

export function App() {
  const [activeHighlight, setActiveHighlight] = useState<ActiveHighlight>(null);
  const mainRef = useRef<HTMLElement>(null);
  const sunAnchorRef = useRef<HTMLDivElement>(null);
  const telemetryRef = useRef<HTMLSpanElement>(null);
  const azRef = useRef<HTMLSpanElement>(null);
  const radRef = useRef<HTMLSpanElement>(null);

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden">
      <AstralBackdrop />
      <AstralCanvas
        highlighted={activeHighlight}
        mainRef={mainRef}
        sunAnchorRef={sunAnchorRef}
        telemetryRef={telemetryRef}
        azRef={azRef}
        radRef={radRef}
      />

      {/* Top Swiss Plate Index (Top-Right intentionally open whitespace) */}
      <m.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: EASE }}
        className="text-hud relative z-20 flex items-center justify-between px-8 pt-8 select-none sm:px-12 sm:pt-10 md:px-14 md:pt-11"
      >
        <div className="text-bp-ink-soft flex items-center gap-3 font-mono tracking-[0.14em] tabular-nums">
          <span aria-hidden="true" className="bg-bp-sun inline-block h-[0.65em] w-[0.65em]" />
          <span className="text-bp-ink font-medium">PLATE 01</span>
          <span aria-hidden="true" className="hidden opacity-40 sm:inline">
            /
          </span>
          <span className="hidden sm:inline">KRAYZERLD.GITHUB.IO</span>
        </div>
      </m.header>

      {/* Main Swiss Asymmetric Poster Composition */}
      <main
        ref={mainRef}
        className="relative z-10 flex flex-1 items-center justify-center px-8 select-none sm:px-12 md:px-16"
      >
        <div className="grid w-full max-w-[min(1440px,86vw)] grid-cols-1 items-center gap-10 md:grid-cols-[minmax(0,1.28fr)_minmax(0,0.72fr)] md:gap-[clamp(2.5rem,5vw,6rem)]">
          {/* Solar Focus Column (top on mobile, right on desktop) */}
          <div className="flex justify-center md:order-2">
            {/* Static anchor wrapper so Keplerian focus locks cleanly without entrance-animation offset */}
            <div ref={sunAnchorRef} className="inline-flex items-center justify-center">
              <m.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.85, ease: EASE }}
              >
                <SunEmblem alt={PROFILE.name} email={PROFILE.email} />
              </m.div>
            </div>
          </div>

          {/* Swiss Editorial Typography Column (below on mobile, left on desktop) */}
          <div className="flex flex-col items-center text-center md:order-1 md:items-start md:text-left">
            {/* FIG. 01 Index + KrayZerld Eyebrow */}
            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.12, ease: EASE }}
              className="flex items-center gap-3.5"
            >
              <span className="border-bp-line-strong text-callout text-bp-sun border px-2.5 py-0.5 font-mono tracking-[0.14em] tabular-nums">
                FIG. 01
              </span>
              <p
                className="text-eyebrow text-bp-ink/92 font-light tracking-[0.28em] uppercase"
                style={{
                  textShadow: '0 8px 24px rgba(3, 9, 22, 0.5)',
                }}
              >
                {PROFILE.name}
              </p>
            </m.div>

            {/* Hero Focal Centerpiece: "Shall We Dance." (single-line flow on desktop) */}
            <m.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.22, ease: EASE }}
              className="font-editorial text-hero text-bp-ink mt-[clamp(0.7rem,1.4vh,1.4rem)] leading-[1.04] font-normal tracking-[0.015em] italic md:whitespace-nowrap"
              style={{
                textShadow: '0 12px 34px rgba(5, 14, 34, 0.42)',
              }}
            >
              {PROFILE.tagline}
              <span className="text-bp-sun not-italic">.</span>
            </m.h1>
          </div>
        </div>
      </main>

      <ZodiacFooter
        active={activeHighlight}
        onChange={setActiveHighlight}
        telemetryRef={telemetryRef}
        azRef={azRef}
        radRef={radRef}
      />
    </div>
  );
}

export default App;
