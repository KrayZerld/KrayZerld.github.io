import { useState } from 'react';
import { motion } from 'motion/react';
import { AstralBackdrop } from './components/AstralBackdrop';
import { AstralCanvas } from './components/AstralCanvas';
import { PlanetaryOrbits, type ActiveZodiac } from './components/PlanetaryOrbits';
import { SunEmblem } from './components/SunEmblem';
import { ZodiacFooter } from './components/ZodiacFooter';
import { PROFILE } from './data/profile';

const EASE = [0.22, 1, 0.36, 1] as const;

export function App() {
  const [activeZodiac, setActiveZodiac] = useState<ActiveZodiac>(null);

  return (
    <div className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden">
      <AstralBackdrop />
      <AstralCanvas />
      <PlanetaryOrbits highlighted={activeZodiac} />

      {/* Balanced top breathing spacer for optical centering across mobile to 4K */}
      <div aria-hidden="true" className="h-[clamp(1.5rem,4vh,3.5rem)] shrink-0" />

      {/* Center frameless editorial identity axis */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center select-none">
        <div className="flex flex-col items-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.95, ease: EASE }}
          >
            <SunEmblem alt={PROFILE.name} email={PROFILE.email} />
          </motion.div>

          {/* Original-case signature eyebrow (~1 : 2.6 golden ratio against centerpiece) */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.14, ease: EASE }}
            className="mt-[clamp(1.75rem,3.4vh,3.2rem)] font-light tracking-[0.18em] text-[#D8E1F2]/90 pl-[0.18em]"
            style={{
              fontSize: 'clamp(1.22rem, 1.3vw + 0.65rem, 2.2rem)',
              textShadow: '0 8px 28px rgba(4, 7, 16, 0.45)',
            }}
          >
            {PROFILE.name}
          </motion.p>

          {/* Hero focal centerpiece: "Shall We Dance" */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.24, ease: EASE }}
            className="mt-[clamp(0.55rem,1.2vh,1.2rem)] flex items-center gap-[clamp(0.85rem,1.8vw,2rem)]"
          >
            <span
              aria-hidden="true"
              className="hidden h-px w-[clamp(26px,3.2vw,58px)] sm:block"
              style={{
                background:
                  'linear-gradient(90deg, rgba(245, 195, 10, 0) 0%, rgba(245, 195, 10, 0.45) 100%)',
              }}
            />
            <h1
              className="font-editorial editorial-sheen px-1 italic font-normal leading-[1.08] tracking-[0.025em]"
              style={{
                fontSize: 'clamp(2.85rem, 4.35vw + 1.1rem, 5.95rem)',
                filter: 'drop-shadow(0 14px 44px rgba(4, 7, 16, 0.56))',
              }}
            >
              {PROFILE.tagline}
            </h1>
            <span
              aria-hidden="true"
              className="hidden h-px w-[clamp(26px,3.2vw,58px)] sm:block"
              style={{
                background:
                  'linear-gradient(90deg, rgba(245, 195, 10, 0.45) 0%, rgba(245, 195, 10, 0) 100%)',
              }}
            />
          </motion.div>
        </div>
      </main>

      <ZodiacFooter active={activeZodiac} onChange={setActiveZodiac} />
    </div>
  );
}

export default App;
