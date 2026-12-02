import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Mail } from 'lucide-react';
import sunEmblem from '../assets/sun-emblem.png';

interface SunEmblemProps {
  alt: string;
  email: string;
}

const HOVER_OPEN_DELAY_MS = 160;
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
      className="relative inline-flex items-center justify-center select-none"
      style={{
        width: 'clamp(124px, 15.2vmin, 248px)',
        height: 'clamp(124px, 15.2vmin, 248px)',
      }}
    >
      {/* Side glass email bubble on sm+/4K with responsive hover reveal */}
      <AnimatePresence>
        {showBubble && (
          <motion.div
            key={copied ? 'copied' : 'email'}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.97 }}
            transition={{
              duration: copied ? 0.22 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="glass-tooltip pointer-events-none absolute bottom-[calc(100%+16px)] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-2 sm:top-1/2 sm:bottom-auto sm:left-[calc(100%+22px)] sm:translate-x-0 sm:-translate-y-1/2"
          >
            <span
              className="flex items-center gap-2 tracking-[0.04em]"
              style={{
                fontSize: 'clamp(0.8rem, 0.44vw + 0.58rem, 1.04rem)',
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

      {/* Wide diffused solar corona melting organically into the deep astral sky (zero live blur) */}
      <div
        aria-hidden="true"
        className="corona-pulse pointer-events-none absolute -inset-[58%] rounded-full mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle closest-side, rgba(248, 198, 42, 0.145) 0%, rgba(232, 146, 56, 0.068) 36%, rgba(164, 96, 188, 0.03) 64%, rgba(9, 13, 24, 0) 100%)',
        }}
      />

      {/* Subtle golden pulse ripple on copy */}
      <AnimatePresence>
        {rippleKey > 0 && (
          <motion.span
            key={rippleKey}
            aria-hidden="true"
            initial={{ opacity: 0.72, scale: 0.88 }}
            animate={{ opacity: 0, scale: 1.55 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-[8%] rounded-full"
            style={{
              boxShadow: '0 0 0 1.5px rgba(245, 195, 10, 0.6), 0 0 36px rgba(245, 195, 10, 0.38)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Frameless suspended golden Sun Emblem (click to copy email) */}
      <motion.button
        type="button"
        onClick={copyToClipboard}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        aria-label={`${alt} — Copy email address ${email}`}
        whileHover={{ scale: 1.045 }}
        whileTap={{ scale: 0.965 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        className="group relative flex h-full w-full cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#F5C30A]/60"
      >
        {/* Warm core atmospheric bloom behind the rays (no hard circular edge) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[16%] rounded-full opacity-65 mix-blend-screen transition-opacity duration-500 group-hover:opacity-95"
          style={{
            background:
              'radial-gradient(circle closest-side, rgba(250, 206, 64, 0.18) 0%, rgba(245, 195, 10, 0.075) 46%, rgba(245, 195, 10, 0.015) 74%, rgba(9, 13, 24, 0) 100%)',
          }}
        />

        {/* Delicate dark nebula cushion behind the inner disc so the rays stay crisp and luminous */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[14%] rounded-full"
          style={{
            background:
              'radial-gradient(circle closest-side, rgba(9, 13, 24, 0.48) 0%, rgba(9, 13, 24, 0.22) 64%, rgba(9, 13, 24, 0) 100%)',
          }}
        />

        <img
          src={sunEmblem}
          alt={alt}
          width={720}
          height={720}
          decoding="async"
          draggable={false}
          className="relative block h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          style={{
            filter:
              'drop-shadow(0 0 12px rgba(245, 195, 10, 0.2)) drop-shadow(0 10px 26px rgba(4, 7, 16, 0.54))',
          }}
        />
      </motion.button>
    </div>
  );
}
