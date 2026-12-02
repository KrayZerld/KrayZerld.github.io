import { useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PROFILE } from '../data/profile';
import type { ActiveZodiac } from './AstralCanvas';

const HOVER_OPEN_DELAY_MS = 150;
const HOVER_CLOSE_DELAY_MS = 140;

function PiscesIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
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
      strokeWidth={1.75}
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
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onFocus: () => void;
  onBlur: () => void;
  onToggle: () => void;
}

function ZodiacBadge({
  id,
  label,
  sign,
  active,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  onToggle,
}: ZodiacBadgeProps) {
  return (
    <span className="relative inline-flex items-center justify-center">
      <AnimatePresence>
        {active && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="glass-tooltip pointer-events-none absolute bottom-[calc(100%+12px)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3.5 py-1.5 tracking-[0.05em] text-[#F5C30A]"
            style={{
              fontSize: 'clamp(0.76rem, 0.42vw + 0.56rem, 0.96rem)',
            }}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>

      <button
        type="button"
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        onFocus={onFocus}
        onBlur={onBlur}
        onClick={onToggle}
        aria-label={`${sign} — ${label}`}
        aria-pressed={active}
        className={`inline-flex cursor-pointer items-center justify-center rounded-full p-1.5 transition-all duration-300 outline-none hover:bg-white/[0.06] focus-visible:ring-1 focus-visible:ring-[#F5C30A]/60 ${
          active ? 'bg-[#F5C30A]/12' : 'zodiac-hint bg-white/[0.025]'
        }`}
        style={{
          color: active ? '#F5C30A' : 'rgba(226, 234, 248, 0.88)',
          filter: active
            ? 'drop-shadow(0 0 10px rgba(245, 195, 10, 0.65))'
            : 'drop-shadow(0 0 6px rgba(196, 214, 255, 0.22))',
          transform: active ? 'translateY(-1px) scale(1.06)' : 'translateY(0) scale(1)',
        }}
      >
        {id === 'pisces' ? (
          <PiscesIcon className="h-[1.24em] w-[1.24em]" />
        ) : (
          <GeminiIcon className="h-[1.24em] w-[1.24em]" />
        )}
      </button>
    </span>
  );
}

interface ZodiacFooterProps {
  active: ActiveZodiac;
  onChange: (next: ActiveZodiac) => void;
}

export function ZodiacFooter({ active, onChange }: ZodiacFooterProps) {
  const footerRef = useRef<HTMLElement>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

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
      clearTimers();
      openTimerRef.current = window.setTimeout(() => {
        onChange(target);
        openTimerRef.current = null;
      }, HOVER_OPEN_DELAY_MS);
    },
    [clearTimers, onChange],
  );

  const scheduleClose = useCallback(() => {
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => {
      onChange(null);
      closeTimerRef.current = null;
    }, HOVER_CLOSE_DELAY_MS);
  }, [clearTimers, onChange]);

  const openImmediately = useCallback(
    (target: Exclude<ActiveZodiac, null>) => {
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
      transition={{ duration: 0.85, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-10 flex items-center justify-center pb-[clamp(1.6rem,3.8vh,3.4rem)] pt-4 select-none"
    >
      <p
        className="inline-flex items-center gap-[0.44em] font-light tracking-[0.1em] text-[#B4C0D8]/85"
        style={{
          fontSize: 'clamp(0.82rem, 0.48vw + 0.58rem, 1.12rem)',
        }}
      >
        <span>{prefix}</span>

        <ZodiacBadge
          id="pisces"
          sign={pisces.sign}
          label={pisces.label}
          active={active === 'pisces'}
          onMouseEnter={() => scheduleOpen('pisces')}
          onMouseLeave={scheduleClose}
          onFocus={() => openImmediately('pisces')}
          onBlur={closeImmediately}
          onToggle={() => toggleImmediately('pisces')}
        />

        <span className="font-editorial text-[1.15em] italic text-[#B4C0D8]/75">
          {connector}
        </span>

        <ZodiacBadge
          id="gemini"
          sign={gemini.sign}
          label={gemini.label}
          active={active === 'gemini'}
          onMouseEnter={() => scheduleOpen('gemini')}
          onMouseLeave={scheduleClose}
          onFocus={() => openImmediately('gemini')}
          onBlur={closeImmediately}
          onToggle={() => toggleImmediately('gemini')}
        />
      </p>
    </motion.footer>
  );
}
