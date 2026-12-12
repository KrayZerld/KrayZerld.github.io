import {
  memo,
  useEffect,
  useRef,
  type RefObject,
} from 'react';
import { AnimatePresence, m } from 'motion/react';
import { PROFILE } from '../data/profile';
import type { ActiveHighlight } from './AstralCanvas';

type BadgeId = Exclude<ActiveHighlight, null>;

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

interface FooterBadgeProps {
  id: BadgeId;
  label: string;
  sign: string;
  locked: boolean;
  onClick: () => void;
}

const FooterBadge = memo(function FooterBadge({
  id,
  label,
  sign,
  locked,
  onClick,
}: FooterBadgeProps) {
  const accentColor = id === 'pisces' ? 'var(--color-bp-cyan)' : 'var(--color-bp-sun)';
  const tooltipId = `zodiac-tooltip-${id}`;

  return (
    <span className="relative inline-flex items-center justify-center">
      {/* Outer static positioning wrapper keeps mobile centering isolated from motion transforms */}
      <span className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 z-30 -translate-x-1/2 sm:bottom-[calc(100%+12px)] sm:left-[78%] sm:translate-x-0">
        <AnimatePresence>
          {locked && (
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
        data-zodiac={id === 'stars' ? undefined : id}
        data-active={locked ? 'true' : 'false'}
        onClick={onClick}
        aria-label={sign}
        aria-pressed={locked}
        aria-describedby={locked ? tooltipId : undefined}
        className={id === 'stars'
          ? "cursor-pointer uppercase outline-none transition-colors focus-visible:ring-1 focus-visible:ring-bp-sun aria-pressed:text-bp-sun"
          : "bp-zodiac-btn focus-visible:ring-bp-sun inline-flex cursor-pointer items-center justify-center px-[0.6em] py-[0.38em] outline-none focus-visible:ring-1"}
      >
        {id === 'stars' ? sign : id === 'pisces' ? (
          <PiscesIcon className="h-[1.18em] w-[1.18em]" />
        ) : (
          <GeminiIcon className="h-[1.18em] w-[1.18em]" />
        )}
      </button>
    </span>
  );
});

interface ZodiacFooterProps {
  active: ActiveHighlight;
  onChange: (next: ActiveHighlight) => void;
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
  const badgesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    const outside = (event: PointerEvent) => {
      if (!badgesRef.current?.contains(event.target as Node)) onChange(null);
    };
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onChange(null);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', dismiss);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', dismiss);
    };
  }, [active, onChange]);

  const { powered, by, connector, pisces, gemini } = PROFILE.footer;

  return (
    <m.footer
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

      {/* Bottom-Center: Powered By ♓ & ♊ (click to lock easter egg tooltips) */}
      <div ref={badgesRef} className="text-bp-ink-soft flex items-center justify-center gap-2 font-mono tracking-[0.12em] tabular-nums">
        <FooterBadge
          id="stars"
          sign={powered.text}
          label={powered.label}
          locked={active === 'stars'}
          onClick={() => onChange(active === 'stars' ? null : 'stars')}
        />
        <span className="uppercase">{by}</span>

        <FooterBadge
          id="pisces"
          sign={pisces.sign}
          label={pisces.label}
          locked={active === 'pisces'}
          onClick={() => onChange(active === 'pisces' ? null : 'pisces')}
        />

        <span className="font-editorial text-bp-ink-soft text-[1.15em] italic">{connector}</span>

        <FooterBadge
          id="gemini"
          sign={gemini.sign}
          label={gemini.label}
          locked={active === 'gemini'}
          onClick={() => onChange(active === 'gemini' ? null : 'gemini')}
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
