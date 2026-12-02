import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

export function AstralBackdrop() {
  const [pointerEnabled, setPointerEnabled] = useState(false);
  const [pointerVisible, setPointerVisible] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const glowX = useSpring(rawX, { stiffness: 56, damping: 24, mass: 0.9 });
  const glowY = useSpring(rawY, { stiffness: 56, damping: 24, mass: 0.9 });

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const sync = () => {
      setPointerEnabled(finePointer.matches && !reducedMotion.matches);
    };

    sync();
    finePointer.addEventListener('change', sync);
    reducedMotion.addEventListener('change', sync);

    return () => {
      finePointer.removeEventListener('change', sync);
      reducedMotion.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!pointerEnabled) return;

    const handleMove = (event: PointerEvent) => {
      rawX.set(event.clientX);
      rawY.set(event.clientY);
      setPointerVisible(true);
    };

    const handleLeave = () => {
      setPointerVisible(false);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('pointerleave', handleLeave);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerleave', handleLeave);
    };
  }, [pointerEnabled, rawX, rawY]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#090D18]"
    >
      {/* Deep twilight zenith wash */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(125% 92% at 50% -6%, rgba(40, 52, 104, 0.44) 0%, rgba(15, 22, 46, 0.16) 40%, rgba(9, 13, 24, 0) 68%)',
        }}
      />

      {/* Subtle diagonal galactic band aligned with the ecliptic roll (-10.5deg) */}
      <div
        className="absolute top-1/2 left-1/2 h-[34vmax] w-[135vmax] -translate-x-1/2 -translate-y-1/2 -rotate-[11deg] mix-blend-screen"
        style={{
          background:
            'radial-gradient(ellipse closest-side at 50% 50%, rgba(124, 114, 232, 0.11) 0%, rgba(164, 96, 188, 0.06) 44%, rgba(64, 88, 186, 0.025) 74%, rgba(9, 13, 24, 0) 100%)',
        }}
      />

      {/* Orb 1: Upper-left Warm Rose-Amber Nebula (pure rose-violet bridge, zero olive cast) */}
      <div
        className="astral-orb-one absolute -top-[22vh] -left-[14vw] h-[68vmax] w-[68vmax] mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle closest-side, rgba(232, 146, 86, 0.15) 0%, rgba(178, 76, 126, 0.115) 36%, rgba(112, 52, 142, 0.075) 66%, rgba(9, 13, 24, 0) 100%)',
        }}
      />

      {/* Orb 2: Lower-right Balanced Astral Indigo & Twilight Violet */}
      <div
        className="astral-orb-two absolute -right-[14vw] -bottom-[24vh] h-[74vmax] w-[74vmax] mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle closest-side, rgba(102, 108, 238, 0.24) 0%, rgba(132, 86, 234, 0.14) 46%, rgba(62, 104, 214, 0.055) 74%, rgba(9, 13, 24, 0) 100%)',
        }}
      />

      {/* Orb 3: Upper-right Violet Starlight Veil */}
      <div
        className="astral-orb-three absolute top-[2vh] right-[2vw] h-[56vmax] w-[56vmax] mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle closest-side, rgba(154, 88, 240, 0.155) 0%, rgba(96, 98, 224, 0.09) 50%, rgba(9, 13, 24, 0) 100%)',
        }}
      />

      {/* Orb 4: Lower-left Pisces Deep Indigo-Sapphire glow */}
      <div
        className="astral-orb-two absolute -bottom-[22vh] -left-[4vw] h-[58vmax] w-[58vmax] mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle closest-side, rgba(74, 108, 236, 0.185) 0%, rgba(122, 68, 214, 0.11) 52%, rgba(9, 13, 24, 0) 100%)',
        }}
      />

      {/* Subtle central warm-indigo ambient lift behind the astrolabe */}
      <div
        className="absolute top-1/2 left-1/2 h-[48vmax] w-[48vmax] -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle closest-side, rgba(245, 195, 10, 0.048) 0%, rgba(146, 128, 238, 0.068) 48%, rgba(9, 13, 24, 0) 100%)',
        }}
      />

      {/* Soft damped cursor-following starlight halo (desktop fine pointer only) */}
      {pointerEnabled && (
        <motion.div
          className="fixed top-0 left-0 mix-blend-screen will-change-transform"
          style={{
            width: 'clamp(360px, 32vmax, 720px)',
            height: 'clamp(360px, 32vmax, 720px)',
            x: glowX,
            y: glowY,
            translateX: '-50%',
            translateY: '-50%',
            background:
              'radial-gradient(circle closest-side, rgba(250, 204, 72, 0.115) 0%, rgba(168, 85, 247, 0.06) 46%, rgba(99, 102, 241, 0.022) 74%, rgba(9, 13, 24, 0) 100%)',
          }}
          animate={{ opacity: pointerVisible ? 1 : 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        />
      )}

      {/* Editorial vignette to anchor 4K screen edges */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(88% 88% at 50% 48%, rgba(9, 13, 24, 0) 48%, rgba(4, 7, 15, 0.54) 100%)',
        }}
      />

      {/* Fine film grain layer to prevent color banding across 4K displays */}
      <div className="astral-grain absolute inset-0 opacity-[0.04] mix-blend-soft-light" />
    </div>
  );
}
