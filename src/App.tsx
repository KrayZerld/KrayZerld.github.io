import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AstralBackdrop } from './components/AstralBackdrop';
import { AstralCanvas, type ActiveZodiac } from './components/AstralCanvas';
import { SunEmblem } from './components/SunEmblem';
import { ZodiacFooter } from './components/ZodiacFooter';
import { PROFILE } from './data/profile';

const EASE = [0.22, 1, 0.36, 1] as const;

export function App() {
  const [activeZodiac, setActiveZodiac] = useState<ActiveZodiac>(null);
  const telemetryRef = useRef<HTMLSpanElement>(null);
  const azRef = useRef<HTMLSpanElement>(null);
  const radRef = useRef<HTMLSpanElement>(null);

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden">
      <AstralBackdrop />
      <AstralCanvas
        highlighted={activeZodiac}
        telemetryRef={telemetryRef}
        azRef={azRef}
        radRef={radRef}
      />

      {/* Top Swiss Plate Index (Top-Right intentionally open whitespace) */}
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: EASE }}
        className="relative z-20 flex items-center justify-between px-8 pt-8 select-none sm:px-12 sm:pt-10 md:px-14 md:pt-11"
        style={{
          fontSize: 'clamp(0.75rem, 0.28vw + 0.56rem, 0.96rem)',
        }}
      >
        <div className="flex items-center gap-3 font-mono-tech tracking-[0.14em] text-[var(--bp-ink-soft)]">
          <span aria-hidden="true" className="inline-block h-[0.65em] w-[0.65em] bg-[var(--bp-sun)]" />
          <span className="font-medium text-[var(--bp-ink)]">PLATE 01</span>
          <span aria-hidden="true" className="hidden opacity-40 sm:inline">
            /
          </span>
          <span className="hidden sm:inline">KRAYZERLD.GITHUB.IO</span>
        </div>
      </motion.header>

      {/* Main Swiss Asymmetric Poster Composition */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-8 sm:px-12 md:px-16 select-none">
        <div className="grid w-full max-w-[min(1440px,86vw)] grid-cols-1 items-center gap-10 md:grid-cols-[minmax(0,1.28fr)_minmax(0,0.72fr)] md:gap-[clamp(2.5rem,5vw,6rem)]">
          {/* Solar Focus Column (top on mobile, right on desktop) */}
          <div className="flex justify-center md:order-2">
            {/* Static anchor wrapper so Keplerian focus locks cleanly without entrance-animation offset */}
            <div data-sun-anchor="true" className="inline-flex items-center justify-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.85, ease: EASE }}
              >
                <SunEmblem alt={PROFILE.name} email={PROFILE.email} />
              </motion.div>
            </div>
          </div>

          {/* Swiss Editorial Typography Column (below on mobile, left on desktop) */}
          <div
            data-hero-text="true"
            className="flex flex-col items-center text-center md:order-1 md:items-start md:text-left"
          >
            {/* FIG. 01 Index + KrayZerld Eyebrow */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.12, ease: EASE }}
              className="flex items-center gap-3.5"
            >
              <span
                className="border border-[var(--bp-line-strong)] px-2.5 py-0.5 font-mono-tech tracking-[0.14em] text-[var(--bp-sun)]"
                style={{
                  fontSize: 'clamp(0.72rem, 0.26vw + 0.56rem, 0.94rem)',
                }}
              >
                FIG. 01
              </span>
              <p
                className="font-light tracking-[0.28em] text-[var(--bp-ink)]/92 uppercase"
                style={{
                  fontSize: 'clamp(1rem, 1.05vw + 0.55rem, 1.65rem)',
                  textShadow: '0 8px 24px rgba(3, 9, 22, 0.5)',
                }}
              >
                {PROFILE.name}
              </p>
            </motion.div>

            {/* Hero Focal Centerpiece: "Shall We Dance." (single-line flow on desktop) */}
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.22, ease: EASE }}
              className="font-editorial mt-[clamp(0.7rem,1.4vh,1.4rem)] font-normal italic leading-[1.04] tracking-[0.015em] text-[var(--bp-ink)] md:whitespace-nowrap"
              style={{
                fontSize: 'clamp(2.6rem, 4.1vw + 0.85rem, 6rem)',
                textShadow: '0 12px 34px rgba(5, 14, 34, 0.42)',
              }}
            >
              {PROFILE.tagline}
              <span className="not-italic text-[var(--bp-sun)]">.</span>
            </motion.h1>
          </div>
        </div>
      </main>

      <ZodiacFooter
        active={activeZodiac}
        onChange={setActiveZodiac}
        telemetryRef={telemetryRef}
        azRef={azRef}
        radRef={radRef}
      />
    </div>
  );
}

export default App;
