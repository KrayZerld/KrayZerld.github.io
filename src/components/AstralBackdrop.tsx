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
            'radial-gradient(125% 95% at 50% -5%, rgba(36, 48, 92, 0.42) 0%, rgba(9, 13, 24, 0) 64%)',
        }}
      />

      {/* Orb 1: Warm Dusk Amber & Rose-Gold Corona bridge (eliminates yellow+blue muddy olive cast) */}
      <div
        className="astral-orb-one absolute -top-[14vh] -left-[10vw] h-[64vmax] w-[64vmax] rounded-full mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle, rgba(248, 184, 62, 0.20) 0%, rgba(214, 102, 58, 0.14) 28%, rgba(138, 52, 104, 0.11) 52%, rgba(9, 13, 24, 0) 74%)',
          filter: 'blur(42px)',
        }}
      />

      {/* Orb 2: Luminous Astral Indigo & Twilight Violet nebula (right / lower-right) */}
      <div
        className="astral-orb-two absolute -right-[12vw] -bottom-[20vh] h-[74vmax] w-[74vmax] rounded-full mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle, rgba(106, 110, 248, 0.34) 0%, rgba(139, 92, 246, 0.21) 36%, rgba(59, 130, 246, 0.08) 58%, rgba(9, 13, 24, 0) 74%)',
          filter: 'blur(46px)',
        }}
      />

      {/* Orb 3: Upper-right Violet Starlight Veil */}
      <div
        className="astral-orb-three absolute top-[6vh] right-[6vw] h-[52vmax] w-[52vmax] rounded-full mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle, rgba(168, 85, 247, 0.19) 0%, rgba(99, 102, 241, 0.12) 40%, rgba(9, 13, 24, 0) 72%)',
          filter: 'blur(44px)',
        }}
      />

      {/* Orb 4: Lower-left Pisces Deep Sea-Blue glow */}
      <div
        className="astral-orb-two absolute -bottom-[16vh] left-[4vw] h-[50vmax] w-[50vmax] rounded-full mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle, rgba(56, 118, 242, 0.22) 0%, rgba(124, 58, 237, 0.10) 42%, rgba(9, 13, 24, 0) 72%)',
          filter: 'blur(42px)',
        }}
      />

      {/* Subtle central warm-indigo ambient lift behind the astrolabe */}
      <div
        className="absolute top-1/2 left-1/2 h-[44vmax] w-[44vmax] -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle, rgba(245, 195, 10, 0.075) 0%, rgba(129, 140, 248, 0.07) 42%, rgba(9, 13, 24, 0) 72%)',
          filter: 'blur(34px)',
        }}
      />

      {/* Soft damped cursor-following starlight halo (desktop fine pointer only) */}
      {pointerEnabled && (
        <motion.div
          className="fixed top-0 left-0 rounded-full mix-blend-screen will-change-transform"
          style={{
            width: 'clamp(340px, 30vmax, 640px)',
            height: 'clamp(340px, 30vmax, 640px)',
            x: glowX,
            y: glowY,
            translateX: '-50%',
            translateY: '-50%',
            background:
              'radial-gradient(circle, rgba(250, 204, 72, 0.14) 0%, rgba(168, 85, 247, 0.08) 36%, rgba(9, 13, 24, 0) 70%)',
            filter: 'blur(26px)',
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
            'radial-gradient(88% 88% at 50% 48%, rgba(9, 13, 24, 0) 46%, rgba(4, 7, 15, 0.58) 100%)',
        }}
      />

      {/* Fine film grain layer to prevent color banding across 4K displays */}
      <div className="astral-grain absolute inset-0 opacity-[0.04] mix-blend-soft-light" />
    </div>
  );
}
