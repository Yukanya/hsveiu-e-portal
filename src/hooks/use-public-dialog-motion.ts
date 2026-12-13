'use client';

import { useCallback, useLayoutEffect, useRef, useState, type MouseEvent, type TransitionEvent } from 'react';

export function usePublicDialogMotion(isOpen: boolean, closeNow: () => void) {
  const [phase, setPhase] = useState<'static' | 'open' | 'closing'>('static');
  const overlay = useRef<HTMLDivElement>(null);
  const closing = phase === 'closing';

  const closeImmediately = useCallback(() => {
    setPhase('static');
    closeNow();
  }, [closeNow]);

  // Keep the dialog mounted (and focus trapped) until the overlay finishes fading.
  useLayoutEffect(() => {
    if (!isOpen || !closing || !overlay.current) return;
    const duration = parseFloat(getComputedStyle(overlay.current).transitionDuration);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(closeImmediately, duration ? (reduced ? 160 : 250) : 0);
    return () => window.clearTimeout(timer);
  }, [isOpen, closing, closeImmediately]);

  function requestClose(event: MouseEvent) {
    if (event.detail === 0) closeImmediately();
    else setPhase('closing');
  }

  const overlayProps = {
    ref: overlay,
    'data-motion': phase === 'static' ? undefined : 'pointer',
    'data-phase': phase,
    onClickCapture(event: MouseEvent) {
      if (closing) {
        event.stopPropagation();
        event.preventDefault();
      }
    },
    onClick(event: MouseEvent) {
      if (event.target === event.currentTarget) requestClose(event);
    },
    onTransitionEnd(event: TransitionEvent<HTMLDivElement>) {
      if (closing && event.target === event.currentTarget && event.propertyName === 'opacity'
        && getComputedStyle(event.currentTarget).opacity === '0') closeImmediately();
    },
  };

  return {
    openFromPointer: (pointer: boolean) => setPhase(pointer ? 'open' : 'static'),
    requestClose,
    closeImmediately,
    overlayProps,
  };
}
