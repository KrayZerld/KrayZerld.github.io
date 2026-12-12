import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { AnimatePresence, m } from 'motion/react';
import { AlertCircle, Check } from 'lucide-react';
import sunEmblem from '../assets/sun-emblem.webp';
import { useHoverIntent } from '../hooks/useHoverIntent';

interface SunEmblemProps {
  alt: string;
  email: string;
}

type CopyState = 'idle' | 'copied' | 'failed';

function legacyCopy(text: string): boolean {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';

  const prevActive = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  document.body.appendChild(textarea);

  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
    prevActive?.focus({ preventScroll: true });
  }
}

export function SunEmblem({ alt, email }: SunEmblemProps) {
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const [announcement, announce] = useState<{ id: number; text: string } | null>(null);
  const [scrollable, setScrollable] = useState(false);
  const [below, setBelow] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);

  const buttonRef = useRef<HTMLButtonElement>(null);
  const calloutRef = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<'left' | 'right' | 'center'>('center');
  const copyRequest = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastPointerTypeRef = useRef<string>('mouse');
  const copiedTimerRef = useRef<number | null>(null);

  const clearCopiedTimer = useCallback(() => {
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = null;
    }
  }, []);

  const handleOutsideInteract = useCallback(() => {
    copyRequest.current++;
    clearCopiedTimer();
    setCopyState('idle');
  }, [clearCopiedTimer]);

  const {
    hovered,
    clearTimers,
    clearHover,
    handlePointerEnter,
    handlePointerLeave,
    handleFocus,
    handleBlur,
  } = useHoverIntent<'callout'>({
    containerRef,
    onOutsideInteract: handleOutsideInteract,
  });

  const showCallout = hovered === 'callout' || copyState !== 'idle';

  useLayoutEffect(() => {
    const anchor = containerRef.current;
    const wrapper = calloutRef.current;
    const bubble = wrapper?.querySelector<HTMLElement>('.bp-callout');
    if (!showCallout || !anchor || !wrapper || !bubble) return;
    const measure = () => {
      const rect = anchor.getBoundingClientRect();
      const available = document.documentElement.clientWidth;
      const margin = 8;
      const viewportHeight = window.innerHeight;
      const topSpace = rect.top;
      const bottomSpace = viewportHeight - rect.bottom;
      // The vertical stem contributes to height only in the stacked layout.
      const stem = wrapper.querySelector<HTMLElement>('.mail-stem');
      const maxHeight = Math.max(1, viewportHeight - 2 * margin - (stem?.offsetHeight ?? 0));
      bubble.style.maxHeight = maxHeight + 'px';
      setScrollable(bubble.scrollHeight > bubble.clientHeight);
      const position = window.getComputedStyle(wrapper);
      const inset = parseFloat(below ? position.top : position.bottom);
      const gap = Number.isFinite(inset) ? Math.max(0, inset - anchor.offsetHeight) : 0;
      const needed = wrapper.offsetHeight + gap + margin;
      const useBottom = topSpace < needed && bottomSpace > topSpace;
      setBelow(useBottom);
      // Let the callout overlap the emblem when neither side fits.
      const shift = useBottom ? Math.min(0, bottomSpace - needed) : Math.max(0, needed - topSpace);
      wrapper.style.transform = `translateY(${shift}px)`;
      const required = bubble.offsetWidth + 28 + 24;
      if (available - rect.left - rect.width * 0.74 >= required) setPlacement('right');
      else if (rect.left + rect.width * 0.26 >= required) setPlacement('left');
      else setPlacement('center');
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(wrapper);
    observer?.observe(bubble);
    observer?.observe(anchor);
    window.addEventListener('scroll', measure, true);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('resize', measure);
    };
  }, [showCallout, copyState, placement, below]);

  useEffect(() => {
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (calloutRef.current?.contains(document.activeElement)) {
        // Restore first so clearHover also clears the synchronous focus event.
        buttonRef.current?.focus({ preventScroll: true });
      }
      clearHover();
      handleOutsideInteract();
    };
    document.addEventListener('keydown', dismiss);
    return () => {
      copyRequest.current++;
      document.removeEventListener('keydown', dismiss);
    };
  }, [clearHover, handleOutsideInteract]);

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    lastPointerTypeRef.current = event.pointerType;
  }, []);

  const onButtonPointerEnter = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      handlePointerEnter('callout', event);
    },
    [handlePointerEnter],
  );

  const onButtonFocus = useCallback(
    (event: FocusEvent<HTMLButtonElement>) => {
      handleFocus('callout', event);
    },
    [handleFocus],
  );

  const copyToClipboard = useCallback(async () => {
    clearTimers();
    if (lastPointerTypeRef.current === 'touch') {
      clearHover();
    }

    const request = ++copyRequest.current;
    let ok = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(email);
        ok = true;
      } catch {
        if (request !== copyRequest.current) return;
        ok = legacyCopy(email);
      }
    } else {
      ok = legacyCopy(email);
    }

    if (request !== copyRequest.current) return;
    clearCopiedTimer();

    if (ok) {
      setCopyState('copied');
      announce({ id: request, text: `Copied email address ${email}` });
      setRippleKey((k) => k + 1);
      copiedTimerRef.current = window.setTimeout(() => {
        setCopyState('idle');
        copiedTimerRef.current = null;
      }, 2000);
    } else {
      setCopyState('failed');
      announce({ id: request, text: `Unable to copy automatically. Select or activate mailto link for ${email}` });
    }
  }, [clearCopiedTimer, clearHover, clearTimers, email]);

  useEffect(() => {
    return () => {
      clearCopiedTimer();
    };
  }, [clearCopiedTimer]);

  const isFailed = copyState === 'failed';
  const interactive = isFailed || scrollable;

  return (
    <div
      ref={containerRef}
      className="relative inline-flex items-center justify-center select-none"
      style={{
        width: 'clamp(138px, 18.5vmin, 272px)',
        height: 'clamp(138px, 18.5vmin, 272px)',
      }}
    >
      {/* Persistent polite live region so screen readers reliably announce copy outcome */}
      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement && <span key={announcement.id}>{announcement.text}</span>}
      </span>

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

      {/* Interactive Solar Emblem (click to copy email) */}
      <m.button
        ref={buttonRef}
        type="button"
        onPointerDown={handlePointerDown}
        onClick={copyToClipboard}
        onPointerEnter={onButtonPointerEnter}
        onPointerLeave={handlePointerLeave}
        onFocus={onButtonFocus}
        onBlur={handleBlur}
        aria-label={`${alt} — Copy email address ${email}`}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.965 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="group focus-visible:ring-bp-sun relative flex h-full w-full cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2"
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
          width={544}
          height={544}
          decoding="sync"
          fetchPriority="high"
          draggable={false}
          className="relative block h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.025]"
          style={{
            filter: 'drop-shadow(0 12px 26px rgba(3, 9, 22, 0.5))',
          }}
        />
      </m.button>

      {/* Outer static positioning wrapper keeps CSS centering isolated from Motion transforms */}
      <div
        ref={calloutRef}
        inert={!showCallout}
        data-placement={placement}
        data-below={below}
        onPointerEnter={interactive ? onButtonPointerEnter : undefined}
        onPointerLeave={interactive ? handlePointerLeave : undefined}
        className={`mail-bubble absolute bottom-[118%] left-1/2 z-30 w-max -translate-x-1/2 ${
          interactive ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <AnimatePresence>
          {showCallout && (
            <m.div
              key="callout"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{
                duration: 0.22,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mail-content flex flex-col items-center"
            >
              {/* Desktop (sm+): 45° Blueprint Diagonal Leader Line & Anchor Square */}
              <svg
                aria-hidden="true"
                viewBox="0 0 28 28"
                className="mail-leader mt-[9px] hidden h-7 w-7 shrink-0"
              >
                <rect x="1.5" y="23.5" width="3" height="3" fill="var(--color-bp-sun)" />
                <polyline
                  points="3,25 21,7 28,7"
                  fill="none"
                  stroke="var(--color-bp-sun)"
                  strokeWidth="1"
                />
              </svg>

              <div
                className={`bp-callout text-callout overflow-y-auto overscroll-contain max-w-[calc(100vw-3rem)] px-3.5 py-1.5 font-mono tracking-[0.06em] break-all tabular-nums ${
                  isFailed ? 'select-text' : ''
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {copyState === 'copied' && (
                    <m.span
                      key="copied"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                      className="text-bp-sun inline-flex max-w-full flex-wrap items-center justify-center gap-1.5"
                    >
                      <Check className="h-[1em] w-[1em] shrink-0" strokeWidth={2.2} />
                      <span>COPIED</span>
                      <span className="text-bp-ink-soft">{email}</span>
                    </m.span>
                  )}

                  {copyState === 'failed' && (
                    <m.span
                      key="failed"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 text-amber-300"
                    >
                      <AlertCircle className="h-[1em] w-[1em] shrink-0" strokeWidth={2.1} />
                      <span>COPY FAILED</span>
                      <a
                        href={`mailto:${email}`}
                        className="text-bp-ink decoration-bp-sun/70 hover:text-bp-sun focus-visible:ring-bp-sun underline underline-offset-4 transition-colors select-text focus-visible:ring-1 focus-visible:outline-none"
                      >
                        {email}
                      </a>
                    </m.span>
                  )}

                  {copyState === 'idle' && (
                    <m.span
                      key="email"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                      className="text-bp-ink inline-flex max-w-full flex-wrap items-center justify-center gap-1.5"
                    >
                      <span className="text-bp-sun">MAIL //</span>
                      <span>{email}</span>
                    </m.span>
                  )}
                </AnimatePresence>
              </div>

              {/* Mobile (< sm): Centered 12 o'clock vertical short leader & anchor square */}
              <span aria-hidden="true" className="mail-stem flex flex-col items-center">
                <span className="bg-bp-sun h-3.5 w-px" />
                <span className="bg-bp-sun h-1.5 w-1.5" />
              </span>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      {/* Crisp expanding blueprint circle ripple on copy */}
      <AnimatePresence>
        {rippleKey > 0 && (
          <m.span
            key={rippleKey}
            aria-hidden="true"
            initial={{ opacity: 0.85, scale: 0.92 }}
            animate={{ opacity: 0, scale: 1.62 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="border-bp-sun pointer-events-none absolute inset-[4%] rounded-full border"
          />
        )}
      </AnimatePresence>
    </div>
  );
}
