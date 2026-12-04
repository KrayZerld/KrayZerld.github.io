import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import { AnimatePresence, m } from 'motion/react';
import { PROFILE } from '../data/profile';
import { useHoverIntent } from '../hooks/useHoverIntent';
import type { ActiveZodiac } from './AstralCanvas';

type ZodiacId = Exclude<ActiveZodiac, null>;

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
  id: ZodiacId;
  label: string;
  sign: string;
  shown: boolean;
  locked: boolean;
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerEnter: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerLeave: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onFocus: (event: FocusEvent<HTMLButtonElement>) => void;
  onBlur: () => void;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}

const ZodiacBadge = memo(function ZodiacBadge({
  id,
  label,
  sign,
  shown,
  locked,
  onPointerDown,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  onClick,
}: ZodiacBadgeProps) {
  const accentColor = id === 'pisces' ? 'var(--color-bp-cyan)' : 'var(--color-bp-sun)';
  const tooltipId = `zodiac-tooltip-${id}`;

  return (
    <span className="relative inline-flex items-center justify-center">
      {/* Outer static positioning wrapper keeps mobile centering isolated from motion transforms */}
      <span className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 z-30 -translate-x-1/2 sm:bottom-[calc(100%+12px)] sm:left-[78%] sm:translate-x-0">
        <AnimatePresence>
          {shown && (
            <m.span
              id={tooltipId}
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
                className="bp-callout text-callout px-3 py-1 font-mono tracking-[0.08em] whitespace-nowrap tabular-nums sm:-ml-px"
                style={{
                  borderColor: accentColor,
                  color: accentColor,
                }}
              >
                {label}
              </span>

              {/* Mobile (< sm): Centered vertical short leader & anchor square */}
              <span aria-hidden="true" className="flex flex-col items-center sm:hidden">
                <span className="h-2.5 w-px" style={{ backgroundColor: accentColor }} />
                <span className="h-1 w-1" style={{ backgroundColor: accentColor }} />
              </span>
            </m.span>
          )}
        </AnimatePresence>
      </span>

      <button
        type="button"
        data-zodiac={id}
        data-active={shown ? 'true' : 'false'}
        onPointerDown={onPointerDown}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onFocus={onFocus}
        onBlur={onBlur}
        onClick={onClick}
        aria-label={sign}
        aria-pressed={locked}
        aria-describedby={shown ? tooltipId : undefined}
        className="bp-zodiac-btn focus-visible:ring-bp-sun inline-flex cursor-pointer items-center justify-center px-[0.6em] py-[0.38em] outline-none focus-visible:ring-1"
      >
        {id === 'pisces' ? (
          <PiscesIcon className="h-[1.18em] w-[1.18em]" />
        ) : (
          <GeminiIcon className="h-[1.18em] w-[1.18em]" />
        )}
      </button>
    </span>
  );
});

interface ZodiacFooterProps {
  onChange: (next: ActiveZodiac) => void;
  telemetryRef: RefObject<HTMLSpanElement | null>;
  azRef: RefObject<HTMLSpanElement | null>;
  radRef: RefObject<HTMLSpanElement | null>;
}

export function ZodiacFooter({
  onChange,
  telemetryRef,
  azRef,
  radRef,
}: ZodiacFooterProps) {
  const footerRef = useRef<HTMLElement>(null);
  const lastPointerTypeRef = useRef<string>('mouse');
  const [lockedZodiac, setLockedZodiac] = useState<ActiveZodiac>(null);

  const handleOutsideInteract = useCallback(() => {
    setLockedZodiac(null);
  }, []);

  const {
    hovered,
    clearTimers,
    clearHover,
    handlePointerEnter,
    handlePointerLeave,
    handleFocus,
    handleBlur,
  } = useHoverIntent<ZodiacId>({
    containerRef: footerRef,
    onOutsideInteract: handleOutsideInteract,
  });

  const displayedZodiac: ActiveZodiac = hovered ?? lockedZodiac;

  useEffect(() => {
    onChange(displayedZodiac);
  }, [displayedZodiac, onChange]);

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    lastPointerTypeRef.current = event.pointerType;
  }, []);

  const handleBadgePointerEnter = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      const id = event.currentTarget.dataset.zodiac as ZodiacId | undefined;
      if (id) handlePointerEnter(id, event);
    },
    [handlePointerEnter],
  );

  const handleBadgeFocus = useCallback(
    (event: FocusEvent<HTMLButtonElement>) => {
      const id = event.currentTarget.dataset.zodiac as ZodiacId | undefined;
      if (id) handleFocus(id, event);
    },
    [handleFocus],
  );

  const handleBadgeClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      const id = event.currentTarget.dataset.zodiac as ZodiacId | undefined;
      if (!id) return;
      clearTimers();
      if (lastPointerTypeRef.current === 'touch') {
        clearHover();
      }
      setLockedZodiac((prev) => (prev === id ? null : id));
    },
    [clearHover, clearTimers],
  );

  const { prefix, connector, pisces, gemini } = PROFILE.footer;

  return (
    <m.footer
      ref={footerRef}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.75, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="text-hud relative z-20 grid grid-cols-1 items-center gap-3 px-8 pt-4 pb-8 select-none sm:px-12 sm:pb-10 md:grid-cols-[1fr_auto_1fr] md:px-14 md:pb-11"
    >
      {/* Bottom-Left: Live Orbital Ephemeris Readout (initial text populated by AstralCanvas) */}
      <div className="text-bp-ink-soft hidden items-center gap-2.5 overflow-hidden font-mono tracking-[0.08em] tabular-nums md:flex">
        <span className="border-bp-line text-bp-cyan shrink-0 border px-1.5 py-0.5">SYS</span>
        <span ref={telemetryRef} className="truncate" />
      </div>

      {/* Bottom-Center: Powered By ♓ & ♊ (hover preview / click lock easter egg tooltips) */}
      <div className="text-bp-ink-soft flex items-center justify-center gap-2 font-mono tracking-[0.12em] tabular-nums">
        <span className="uppercase">{prefix}</span>

        <ZodiacBadge
          id="pisces"
          sign={pisces.sign}
          label={pisces.label}
          shown={displayedZodiac === 'pisces'}
          locked={lockedZodiac === 'pisces'}
          onPointerDown={handlePointerDown}
          onPointerEnter={handleBadgePointerEnter}
          onPointerLeave={handlePointerLeave}
          onFocus={handleBadgeFocus}
          onBlur={handleBlur}
          onClick={handleBadgeClick}
        />

        <span className="font-editorial text-bp-ink-soft text-[1.15em] italic">{connector}</span>

        <ZodiacBadge
          id="gemini"
          sign={gemini.sign}
          label={gemini.label}
          shown={displayedZodiac === 'gemini'}
          locked={lockedZodiac === 'gemini'}
          onPointerDown={handlePointerDown}
          onPointerEnter={handleBadgePointerEnter}
          onPointerLeave={handlePointerLeave}
          onFocus={handleBadgeFocus}
          onBlur={handleBlur}
          onClick={handleBadgeClick}
        />
      </div>

      {/* Bottom-Right: Live Polar Cursor Coordinates relative to Solar Origin */}
      <div className="text-bp-ink-soft hidden items-center justify-end gap-2 font-mono tracking-[0.08em] tabular-nums md:flex">
        <span>AZ</span>
        <span ref={azRef} className="text-bp-ink" />
        <span className="opacity-35">|</span>
        <span>R</span>
        <span ref={radRef} className="text-bp-ink" />
      </div>
    </m.footer>
  );
}
