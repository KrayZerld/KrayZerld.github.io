import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check } from 'lucide-react';
import sunEmblem from '../assets/sun-emblem.png';

interface SunEmblemProps {
  alt: string;
  email: string;
}

const HOVER_OPEN_DELAY_MS = 140;
const HOVER_CLOSE_DELAY_MS = 140;

export function SunEmblem({ alt, email }: SunEmblemProps) {
  const [calloutOpen, setCalloutOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const lastPointerTypeRef = useRef<string>('mouse');
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  const showCallout = calloutOpen || copied;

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

  const clearCopiedTimer = useCallback(() => {
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = null;
    }
  }, []);

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    lastPointerTypeRef.current = event.pointerType;
  }, []);

  const handleMouseEnter = useCallback(() => {
    if (lastPointerTypeRef.current === 'touch') return;
    clearHoverTimers();
    openTimerRef.current = window.setTimeout(() => {
      setCalloutOpen(true);
      openTimerRef.current = null;
    }, HOVER_OPEN_DELAY_MS);
  }, [clearHoverTimers]);

  const handleMouseLeave = useCallback(() => {
    if (lastPointerTypeRef.current === 'touch') return;
    clearHoverTimers();
    closeTimerRef.current = window.setTimeout(() => {
      setCalloutOpen(false);
      closeTimerRef.current = null;
    }, HOVER_CLOSE_DELAY_MS);
  }, [clearHoverTimers]);

  const handleFocus = useCallback(
    (event: FocusEvent<HTMLButtonElement>) => {
      if (!event.currentTarget.matches(':focus-visible')) return;
      clearHoverTimers();
      setCalloutOpen(true);
    },
    [clearHoverTimers],
  );

  const handleBlur = useCallback(() => {
    clearHoverTimers();
    setCalloutOpen(false);
  }, [clearHoverTimers]);

  const copyToClipboard = useCallback(async () => {
    clearHoverTimers();
    if (lastPointerTypeRef.current === 'touch') {
      setCalloutOpen(false);
    }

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
    clearCopiedTimer();
    copiedTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copiedTimerRef.current = null;
    }, 2000);
  }, [clearCopiedTimer, clearHoverTimers, email]);

  useEffect(() => {
    const handleOutside = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        clearHoverTimers();
        clearCopiedTimer();
        setCalloutOpen(false);
        setCopied(false);
      }
    };

    document.addEventListener('pointerdown', handleOutside);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      clearHoverTimers();
      clearCopiedTimer();
    };
  }, [clearCopiedTimer, clearHoverTimers]);

  return (
    <div
      ref={containerRef}
      className="relative inline-flex items-center justify-center select-none"
      style={{
        width: 'clamp(138px, 18.5vmin, 272px)',
        height: 'clamp(138px, 18.5vmin, 272px)',
      }}
    >
      {/* Slowly rotating cyanotype azimuth compass ring */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 260"
        className="compass-ring pointer-events-none absolute -inset-[22%] h-[144%] w-[144%]"
      >
        <circle
          cx="130"
          cy="130"
          r="116"
          fill="none"
          stroke="rgba(238, 243, 251, 0.32)"
          strokeWidth="0.95"
          strokeDasharray="3 5"
        />
        <circle
          cx="130"
          cy="130"
          r="102"
          fill="none"
          stroke="rgba(245, 195, 10, 0.48)"
          strokeWidth="0.9"
        />
        {/* Cardinal white ticks */}
        <g stroke="rgba(238, 243, 251, 0.68)" strokeWidth="1.05">
          <line x1="130" y1="6" x2="130" y2="16" />
          <line x1="130" y1="244" x2="130" y2="254" />
          <line x1="6" y1="130" x2="16" y2="130" />
          <line x1="244" y1="130" x2="254" y2="130" />
        </g>
        {/* Diagonal solar-yellow ticks */}
        <g stroke="rgba(245, 195, 10, 0.72)" strokeWidth="1">
          <line x1="212" y1="48" x2="218" y2="42" />
          <line x1="48" y1="212" x2="42" y2="218" />
          <line x1="48" y1="48" x2="42" y2="42" />
          <line x1="212" y1="212" x2="218" y2="218" />
        </g>
      </svg>

      {/* Outer static positioning wrapper keeps CSS centering isolated from Framer Motion transforms */}
      <div className="pointer-events-none absolute bottom-[118%] left-1/2 z-30 -translate-x-1/2 sm:bottom-[112%] sm:left-[74%] sm:translate-x-0">
        <AnimatePresence>
          {showCallout && (
            <motion.div
              key="callout"
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{
                duration: 0.22,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="flex flex-col items-center sm:flex-row sm:items-start"
            >
              {/* Desktop (sm+): 45° Blueprint Diagonal Leader Line & Anchor Square */}
              <svg
                aria-hidden="true"
                viewBox="0 0 28 28"
                className="mt-[9px] hidden h-7 w-7 shrink-0 sm:block"
              >
                <rect x="1.5" y="23.5" width="3" height="3" fill="var(--bp-sun)" />
                <polyline
                  points="3,25 21,7 28,7"
                  fill="none"
                  stroke="var(--bp-sun)"
                  strokeWidth="1"
                />
              </svg>

              <div
                className="bp-callout max-w-[calc(100vw-3rem)] px-3.5 py-1.5 font-mono-tech tracking-[0.06em] whitespace-nowrap sm:-ml-px"
                style={{
                  fontSize: 'clamp(0.75rem, 0.24vw + 0.58rem, 0.94rem)',
                }}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {copied ? (
                    <motion.span
                      key="copied"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-flex items-center gap-1.5 text-[var(--bp-sun)]"
                    >
                      <Check className="h-[1em] w-[1em] shrink-0" strokeWidth={2.2} />
                      <span>COPIED</span>
                      <span className="text-[var(--bp-ink-soft)]">{email}</span>
                    </motion.span>
                  ) : (
                    <motion.span
                      key="email"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-flex items-center gap-1.5 text-[var(--bp-ink)]"
                    >
                      <span className="text-[var(--bp-sun)]">MAIL //</span>
                      <span>{email}</span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              {/* Mobile (< sm): Centered 12 o'clock vertical short leader & anchor square */}
              <span aria-hidden="true" className="flex flex-col items-center sm:hidden">
                <span className="h-3.5 w-px bg-[var(--bp-sun)]" />
                <span className="h-1.5 w-1.5 bg-[var(--bp-sun)]" />
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Crisp expanding blueprint circle ripple on copy */}
      <AnimatePresence>
        {rippleKey > 0 && (
          <motion.span
            key={rippleKey}
            aria-hidden="true"
            initial={{ opacity: 0.85, scale: 0.92 }}
            animate={{ opacity: 0, scale: 1.62 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-[4%] rounded-full border border-[var(--bp-sun)]"
          />
        )}
      </AnimatePresence>

      {/* Interactive Solar Emblem (click to copy email) */}
      <motion.button
        type="button"
        onPointerDown={handlePointerDown}
        onClick={copyToClipboard}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        aria-label={`${alt} — Copy email address ${email}`}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.965 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="group relative flex h-full w-full cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--bp-sun)]"
      >
        {/* Subtle photographic solar exposure lift */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[14%] rounded-full opacity-45 transition-opacity duration-300 group-hover:opacity-80"
          style={{
            background:
              'radial-gradient(circle closest-side, rgba(245, 195, 10, 0.22) 0%, rgba(245, 195, 10, 0.05) 50%, rgba(8, 21, 44, 0) 76%)',
          }}
        />

        <img
          src={sunEmblem}
          alt={alt}
          width={720}
          height={720}
          decoding="async"
          draggable={false}
          className="relative block h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.025]"
          style={{
            filter: 'drop-shadow(0 12px 26px rgba(3, 9, 22, 0.5))',
          }}
        />
      </motion.button>
    </div>
  );
}
