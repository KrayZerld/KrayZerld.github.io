import {
  useCallback,
  useEffect,
  useRef,
  type FocusEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PROFILE } from '../data/profile';
import type { ActiveZodiac } from './AstralCanvas';

const HOVER_OPEN_DELAY_MS = 140;
const HOVER_CLOSE_DELAY_MS = 140;

function PiscesIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5.5 4c3.6 3.8 3.6 12.2 0 16" />
      <path d="M18.5 4c-3.6 3.8-3.6 12.2 0 16" />
      <path d="M4.5 12h15" />
    </svg>
  );
}

function GeminiIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 4.75c4.5 1.85 9.5 1.85 14 0" />
      <path d="M5 19.25c4.5-1.85 9.5-1.85 14 0" />
      <path d="M9.2 6.2v11.6" />
      <path d="M14.8 6.2v11.6" />
    </svg>
  );
}

interface ZodiacBadgeProps {
  id: 'pisces' | 'gemini';
  label: string;
  sign: string;
  active: boolean;
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onFocus: (event: FocusEvent<HTMLButtonElement>) => void;
  onBlur: () => void;
  onToggle: () => void;
}

function ZodiacBadge({
  id,
  label,
  sign,
  active,
  onPointerDown,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  onToggle,
}: ZodiacBadgeProps) {
  const accentColor = id === 'pisces' ? 'var(--bp-cyan)' : 'var(--bp-sun)';

  return (
    <span className="relative inline-flex items-center justify-center">
      {/* Outer static positioning wrapper keeps mobile centering isolated from motion transforms */}
      <span className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 z-30 -translate-x-1/2 sm:bottom-[calc(100%+12px)] sm:left-[78%] sm:translate-x-0">
        <AnimatePresence>
          {active && (
            <motion.span
              role="tooltip"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 3 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center sm:flex-row sm:items-start"
            >
              {/* Desktop (sm+): 45° Blueprint Diagonal Leader Line & Anchor Square */}
              <svg
                aria-hidden="true"
                viewBox="0 0 22 22"
                className="mt-[7px] hidden h-[1.45em] w-[1.45em] shrink-0 sm:block"
              >
                <rect x="1" y="18.5" width="2.5" height="2.5" fill={accentColor} />
                <polyline
                  points="2.25,19.75 15,7 22,7"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="1"
                />
              </svg>

              <span
                className="bp-callout px-3 py-1 font-mono-tech tracking-[0.08em] whitespace-nowrap sm:-ml-px"
                style={{
                  borderColor: accentColor,
                  color: accentColor,
                  fontSize: 'clamp(0.75rem, 0.24vw + 0.56rem, 0.92rem)',
                }}
              >
                {label}
              </span>

              {/* Mobile (< sm): Centered vertical short leader & anchor square */}
              <span aria-hidden="true" className="flex flex-col items-center sm:hidden">
                <span className="h-2.5 w-px" style={{ backgroundColor: accentColor }} />
                <span className="h-[4px] w-[4px]" style={{ backgroundColor: accentColor }} />
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </span>

      <button
        type="button"
        data-zodiac={id}
        data-active={active ? 'true' : 'false'}
        onPointerDown={onPointerDown}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        onFocus={onFocus}
        onBlur={onBlur}
        onClick={onToggle}
        aria-label={`${sign} — ${label}`}
        aria-pressed={active}
        className="bp-zodiac-btn inline-flex cursor-pointer items-center justify-center px-[0.6em] py-[0.38em] outline-none focus-visible:ring-1 focus-visible:ring-[var(--bp-sun)]"
      >
        {id === 'pisces' ? (
          <PiscesIcon className="h-[1.18em] w-[1.18em]" />
        ) : (
          <GeminiIcon className="h-[1.18em] w-[1.18em]" />
        )}
      </button>
    </span>
  );
}

interface ZodiacFooterProps {
  active: ActiveZodiac;
  onChange: (next: ActiveZodiac) => void;
  telemetryRef: RefObject<HTMLSpanElement | null>;
  azRef: RefObject<HTMLSpanElement | null>;
  radRef: RefObject<HTMLSpanElement | null>;
}

export function ZodiacFooter({
  active,
  onChange,
  telemetryRef,
  azRef,
  radRef,
}: ZodiacFooterProps) {
  const footerRef = useRef<HTMLElement>(null);
  const lastPointerTypeRef = useRef<string>('mouse');
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    lastPointerTypeRef.current = event.pointerType;
  }, []);

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleOpen = useCallback(
    (target: Exclude<ActiveZodiac, null>) => {
      if (lastPointerTypeRef.current === 'touch') return;
      clearTimers();
      openTimerRef.current = window.setTimeout(() => {
        onChange(target);
        openTimerRef.current = null;
      }, HOVER_OPEN_DELAY_MS);
    },
    [clearTimers, onChange],
  );

  const scheduleClose = useCallback(() => {
    if (lastPointerTypeRef.current === 'touch') return;
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => {
      onChange(null);
      closeTimerRef.current = null;
    }, HOVER_CLOSE_DELAY_MS);
  }, [clearTimers, onChange]);

  const openOnKeyboardFocus = useCallback(
    (target: Exclude<ActiveZodiac, null>, event: FocusEvent<HTMLButtonElement>) => {
      if (!event.currentTarget.matches(':focus-visible')) return;
      clearTimers();
      onChange(target);
    },
    [clearTimers, onChange],
  );

  const closeImmediately = useCallback(() => {
    clearTimers();
    onChange(null);
  }, [clearTimers, onChange]);

  const toggleImmediately = useCallback(
    (target: Exclude<ActiveZodiac, null>) => {
      clearTimers();
      onChange(active === target ? null : target);
    },
    [active, clearTimers, onChange],
  );

  useEffect(() => {
    const handleOutside = (event: PointerEvent) => {
      if (footerRef.current && !footerRef.current.contains(event.target as Node)) {
        closeImmediately();
      }
    };

    document.addEventListener('pointerdown', handleOutside);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      clearTimers();
    };
  }, [clearTimers, closeImmediately]);

  const { prefix, connector, pisces, gemini } = PROFILE.footer;

  return (
    <motion.footer
      ref={footerRef}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.75, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-20 grid grid-cols-1 items-center gap-3 px-8 pb-8 pt-4 select-none sm:px-12 sm:pb-10 md:grid-cols-[1fr_auto_1fr] md:px-14 md:pb-11"
      style={{
        fontSize: 'clamp(0.75rem, 0.28vw + 0.56rem, 0.96rem)',
      }}
    >
      {/* Bottom-Left: Live Orbital Ephemeris Readout */}
      <div className="hidden items-center gap-2.5 overflow-hidden font-mono-tech tracking-[0.08em] text-[var(--bp-ink-soft)] md:flex">
        <span className="shrink-0 border border-[var(--bp-line)] px-1.5 py-0.5 text-[var(--bp-cyan)]">
          SYS
        </span>
        <span ref={telemetryRef} className="truncate">
          WHERE STARS BEGIN TO DANCE
        </span>
      </div>

      {/* Bottom-Center: Powered By ♓ & ♊ (hover/click easter egg tooltips) */}
      <div className="flex items-center justify-center gap-2 font-mono-tech tracking-[0.12em] text-[var(--bp-ink-soft)]">
        <span className="uppercase">{prefix}</span>

        <ZodiacBadge
          id="pisces"
          sign={pisces.sign}
          label={pisces.label}
          active={active === 'pisces'}
          onPointerDown={handlePointerDown}
          onMouseEnter={() => scheduleOpen('pisces')}
          onMouseLeave={scheduleClose}
          onFocus={(event) => openOnKeyboardFocus('pisces', event)}
          onBlur={closeImmediately}
          onToggle={() => toggleImmediately('pisces')}
        />

        <span className="font-editorial text-[1.15em] italic text-[var(--bp-ink-soft)]">
          {connector}
        </span>

        <ZodiacBadge
          id="gemini"
          sign={gemini.sign}
          label={gemini.label}
          active={active === 'gemini'}
          onPointerDown={handlePointerDown}
          onMouseEnter={() => scheduleOpen('gemini')}
          onMouseLeave={scheduleClose}
          onFocus={(event) => openOnKeyboardFocus('gemini', event)}
          onBlur={closeImmediately}
          onToggle={() => toggleImmediately('gemini')}
        />
      </div>

      {/* Bottom-Right: Live Polar Cursor Coordinates relative to Solar Origin */}
      <div className="hidden items-center justify-end gap-2 font-mono-tech tracking-[0.08em] text-[var(--bp-ink-soft)] md:flex">
        <span>AZ</span>
        <span ref={azRef} className="text-[var(--bp-ink)]">
          000.0°
        </span>
        <span className="opacity-35">|</span>
        <span>R</span>
        <span ref={radRef} className="text-[var(--bp-ink)]">
          0.00 AU
        </span>
      </div>
    </motion.footer>
  );
}
