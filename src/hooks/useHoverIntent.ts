import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';

interface UseHoverIntentOptions {
  containerRef: RefObject<HTMLElement | null>;
  openDelayMs?: number;
  closeDelayMs?: number;
  onOutsideInteract?: () => void;
}

export function useHoverIntent<T extends string>({
  containerRef,
  openDelayMs = 140,
  closeDelayMs = 140,
  onOutsideInteract,
}: UseHoverIntentOptions) {
  const [hovered, setHovered] = useState<T | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const outsideCallbackRef = useRef(onOutsideInteract);

  useEffect(() => {
    outsideCallbackRef.current = onOutsideInteract;
  }, [onOutsideInteract]);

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
    (target: T) => {
      clearTimers();
      openTimerRef.current = window.setTimeout(() => {
        setHovered(target);
        openTimerRef.current = null;
      }, openDelayMs);
    },
    [clearTimers, openDelayMs],
  );

  const scheduleClose = useCallback(() => {
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => {
      setHovered(null);
      closeTimerRef.current = null;
    }, closeDelayMs);
  }, [clearTimers, closeDelayMs]);

  const handlePointerEnter = useCallback(
    (target: T, event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType !== 'mouse') return;
      scheduleOpen(target);
    },
    [scheduleOpen],
  );

  const handlePointerLeave = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType !== 'mouse') return;
      scheduleClose();
    },
    [scheduleClose],
  );

  const handleFocus = useCallback(
    (target: T, event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.matches(':focus-visible')) return;
      clearTimers();
      setHovered(target);
    },
    [clearTimers],
  );

  const handleBlur = useCallback(() => {
    clearTimers();
    setHovered(null);
  }, [clearTimers]);

  const clearHover = useCallback(() => {
    clearTimers();
    setHovered(null);
  }, [clearTimers]);

  useEffect(() => {
    const handleOutside = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        clearHover();
        outsideCallbackRef.current?.();
      }
    };

    document.addEventListener('pointerdown', handleOutside);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      clearTimers();
    };
  }, [clearHover, clearTimers, containerRef]);

  return {
    hovered,
    clearTimers,
    clearHover,
    handlePointerEnter,
    handlePointerLeave,
    handleFocus,
    handleBlur,
  };
}
