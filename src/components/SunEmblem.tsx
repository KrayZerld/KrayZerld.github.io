import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Mail } from 'lucide-react';
import sunEmblem from '../assets/sun-emblem.jpg';

interface SunEmblemProps {
  alt: string;
  email: string;
}

const HOVER_OPEN_DELAY_MS = 450;
const HOVER_CLOSE_DELAY_MS = 140;

export function SunEmblem({ alt, email }: SunEmblemProps) {
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);

  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  const showBubble = bubbleOpen || copied;

  const clearHoverTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const handleMouseEnter = useCallback(() => {
    clearHoverTimers();
    openTimerRef.current = window.setTimeout(() => {
      setBubbleOpen(true);
      openTimerRef.current = null;
    }, HOVER_OPEN_DELAY_MS);
  }, [clearHoverTimers]);

  const handleMouseLeave = useCallback(() => {
    clearHoverTimers();
    closeTimerRef.current = window.setTimeout(() => {
      setBubbleOpen(false);
      closeTimerRef.current = null;
    }, HOVER_CLOSE_DELAY_MS);
  }, [clearHoverTimers]);

  const handleFocus = useCallback(() => {
    clearHoverTimers();
    setBubbleOpen(true);
  }, [clearHoverTimers]);

  const handleBlur = useCallback(() => {
    clearHoverTimers();
    setBubbleOpen(false);
  }, [clearHoverTimers]);

  const copyToClipboard = useCallback(async () => {
    clearHoverTimers();
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = email;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopied(true);
    setRippleKey((k) => k + 1);
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
    }
    copiedTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copiedTimerRef.current = null;
    }, 2000);
  }, [clearHoverTimers, email]);

  useEffect(() => {
    return () => {
      clearHoverTimers();
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, [clearHoverTimers]);

  return (
    <div
      data-sun-anchor="true"
      className="relative inline-flex items-center justify-center select-none"
      style={{
        width: 'clamp(112px, 13.5vmin, 206px)',
        height: 'clamp(112px, 13.5vmin, 206px)',
      }}
    >
      {/* Side glass email bubble on sm+/4K with deliberate 450ms hover pause and unhurried 420ms fade */}
      <AnimatePresence>
        {showBubble && (
          <motion.div
            key={copied ? 'copied' : 'email'}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{
              duration: copied ? 0.24 : 0.42,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="glass-tooltip pointer-events-none absolute bottom-[calc(100%+16px)] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-2 sm:top-1/2 sm:bottom-auto sm:left-[calc(100%+20px)] sm:translate-x-0 sm:-translate-y-1/2"
          >
            <span
              className="flex items-center gap-2 tracking-[0.04em]"
              style={{
                fontSize: 'clamp(0.76rem, 0.42vw + 0.58rem, 0.94rem)',
                color: copied ? '#F5C30A' : '#EEF2FA',
              }}
            >
              {copied ? (
                <>
                  <Check className="h-[1.05em] w-[1.05em] shrink-0 text-[#F5C30A]" strokeWidth={2} />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Mail className="h-[1.05em] w-[1.05em] shrink-0 text-[#F5C30A]/85" strokeWidth={1.65} />
                  <span>{email}</span>
                </>
              )}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Wide diffused solar corona melting into the Astral Dusk nebula */}
      <div
        aria-hidden="true"
        className="corona-pulse pointer-events-none absolute -inset-[44%] rounded-full mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle, rgba(248, 196, 36, 0.28) 0%, rgba(224, 114, 52, 0.11) 38%, rgba(129, 140, 248, 0.06) 62%, rgba(9, 13, 24, 0) 76%)',
          filter: 'blur(24px)',
        }}
      />

      {/* Subtle golden pulse ripple on copy */}
      <AnimatePresence>
        {rippleKey > 0 && (
          <motion.span
            key={rippleKey}
            aria-hidden="true"
            initial={{ opacity: 0.65, scale: 0.96 }}
            animate={{ opacity: 0, scale: 1.55 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              boxShadow: '0 0 0 1.5px rgba(245, 195, 10, 0.55), 0 0 32px rgba(245, 195, 10, 0.35)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Interactive circular eclipse medallion (click to copy email) */}
      <motion.button
        type="button"
        onClick={copyToClipboard}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        aria-label={`${alt} — Copy email address ${email}`}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="group relative h-full w-full cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#F5C30A]/60"
      >
        {/* Tight inner eclipse rim glow (soft halo, zero hard border) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[5%] rounded-full opacity-85 transition-opacity duration-500 group-hover:opacity-100"
          style={{
            background:
              'radial-gradient(circle, rgba(245, 195, 10, 0.42) 56%, rgba(245, 195, 10, 0.12) 75%, rgba(9, 13, 24, 0) 100%)',
            filter: 'blur(9px)',
          }}
        />

        <div
          className="relative h-full w-full overflow-hidden rounded-full bg-[#282222]"
          style={{
            boxShadow:
              '0 24px 64px rgba(4, 7, 16, 0.68), 0 0 42px rgba(245, 195, 10, 0.22), inset 0 0 20px rgba(9, 13, 24, 0.48)',
          }}
        >
          <img
            src={sunEmblem}
            alt={alt}
            width={720}
            height={720}
            decoding="async"
            draggable={false}
            className="block h-full w-full scale-[1.02] object-cover transition-transform duration-700 ease-out group-hover:scale-[1.055]"
          />

          {/* Soft radial rim feathering so the warm charcoal edge blends seamlessly */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(9, 13, 24, 0) 68%, rgba(9, 13, 24, 0.48) 100%)',
            }}
          />
        </div>
      </motion.button>
    </div>
  );
}
