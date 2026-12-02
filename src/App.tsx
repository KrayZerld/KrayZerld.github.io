import { useState } from 'react';
import { motion } from 'motion/react';
import { AstralBackdrop } from './components/AstralBackdrop';
import { AstralCanvas, type ActiveZodiac } from './components/AstralCanvas';
import { SunEmblem } from './components/SunEmblem';
import { ZodiacFooter } from './components/ZodiacFooter';
import { PROFILE } from './data/profile';

const EASE = [0.22, 1, 0.36, 1] as const;

export function App() {
  const [activeZodiac, setActiveZodiac] = useState<ActiveZodiac>(null);

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden">
      <AstralBackdrop />
      <AstralCanvas highlighted={activeZodiac} />

      {/* Balanced top breathing spacer for optical centering across mobile to 4K */}
      <div aria-hidden="true" className="h-[clamp(1.5rem,4vh,3.5rem)] shrink-0" />

      {/* Center frameless editorial identity axis */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center select-none">
        <div className="flex flex-col items-center">
          {/* Static anchor wrapper so Keplerian focus locks cleanly without entrance-animation offset */}
          <div data-sun-anchor="true" className="inline-flex items-center justify-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.95, ease: EASE }}
            >
              <SunEmblem alt={PROFILE.name} email={PROFILE.email} />
            </motion.div>
          </div>

          {/* Hero typography block (also provides optical safe-zone bounds for inner orbit clearance) */}
          <div data-hero-text="true" className="relative flex flex-col items-center">
            {/* Original-case signature eyebrow */}
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.14, ease: EASE }}
              className="mt-[clamp(1.75rem,3.4vh,3.4rem)] pl-[0.2em] font-light tracking-[0.2em] text-[#DCE4F4]/92"
              style={{
                fontSize: 'clamp(1.24rem, 1.35vw + 0.65rem, 2.5rem)',
                textShadow: '0 8px 28px rgba(4, 7, 16, 0.55)',
              }}
            >
              {PROFILE.name}
            </motion.p>

            {/* Hero focal centerpiece: "Shall We Dance" */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.24, ease: EASE }}
              className="mt-[clamp(0.55rem,1.25vh,1.35rem)] flex items-center gap-[clamp(0.95rem,2vw,2.4rem)]"
            >
              <span aria-hidden="true" className="hidden items-center gap-2 sm:flex">
                <span
                  className="h-px w-[clamp(34px,4.4vw,96px)]"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(245, 195, 10, 0) 0%, rgba(245, 195, 10, 0.65) 100%)',
                  }}
                />
                <span className="h-[4px] w-[4px] rotate-45 bg-[#F5C30A]/75 shadow-[0_0_8px_rgba(245,195,10,0.65)]" />
              </span>

              <h1
                className="font-editorial editorial-sheen px-2 font-normal italic leading-[1.08] tracking-[0.025em]"
                style={{
                  fontSize: 'clamp(3rem, 4.6vw + 1.05rem, 7.1rem)',
                  filter:
                    'drop-shadow(0 16px 46px rgba(4, 7, 16, 0.62)) drop-shadow(0 0 24px rgba(248, 243, 232, 0.12))',
                }}
              >
                {PROFILE.tagline}
              </h1>

              <span aria-hidden="true" className="hidden items-center gap-2 sm:flex">
                <span className="h-[4px] w-[4px] rotate-45 bg-[#F5C30A]/75 shadow-[0_0_8px_rgba(245,195,10,0.65)]" />
                <span
                  className="h-px w-[clamp(34px,4.4vw,96px)]"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(245, 195, 10, 0.65) 0%, rgba(245, 195, 10, 0) 100%)',
                  }}
                />
              </span>
            </motion.div>
          </div>
        </div>
      </main>

      <ZodiacFooter active={activeZodiac} onChange={setActiveZodiac} />
    </div>
  );
}

export default App;
