'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

// ============================================================================
// PROTOTYPE PICKER CHROME (VERBATIM FROM PICKER.md)
// Hard Rule 4: The picker is chrome, not a contestant.
// Do NOT restyle with project tokens, brand colors, or project fonts.
// ============================================================================

const PROTO_PICKER_CSS = `
.proto-picker {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2147483647;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border-radius: 999px;
  background: rgba(10, 10, 10, 0.82);
  -webkit-backdrop-filter: blur(12px) saturate(1.4);
  backdrop-filter: blur(12px) saturate(1.4);
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.08) inset,
    0 8px 24px rgba(0, 0, 0, 0.24),
    0 2px 6px rgba(0, 0, 0, 0.12);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  font-size: 13px;
  line-height: 1;
  -webkit-font-smoothing: antialiased;
  user-select: none;
  -webkit-user-select: none;
}

.proto-picker-highlight {
  position: absolute;
  top: 4px;
  left: 0;
  height: 28px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  will-change: transform;
}

/* The slide is enabled only after first paint (data-ready), so load doesn't animate. */
.proto-picker[data-ready] .proto-picker-highlight {
  transition:
    transform 250ms cubic-bezier(0.23, 1, 0.32, 1),
    width 250ms cubic-bezier(0.23, 1, 0.32, 1);
}

@media (prefers-reduced-motion: reduce) {
  .proto-picker[data-ready] .proto-picker-highlight { transition: none; }
}

.proto-picker-item {
  position: relative; /* sits above the highlight */
  display: flex;
  align-items: center;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: rgba(255, 255, 255, 0.55);
  font: inherit;
  cursor: pointer;
  transition: color 150ms ease-out;
}

.proto-picker-item:hover {
  color: rgba(255, 255, 255, 0.85);
}

.proto-picker-item:active {
  transform: scale(0.97);
}

.proto-picker-item:focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.4);
  outline-offset: 2px;
}

.proto-picker-item[data-active] {
  color: #fff;
}

.proto-picker-divider {
  width: 1px;
  height: 16px;
  margin: 0 4px;
  background: rgba(255, 255, 255, 0.12);
}

.proto-picker-replay {
  padding: 0 10px;
  font-size: 14px;
}

.proto-picker[data-position="top"] {
  bottom: auto;
  top: 24px;
}
`;

export interface ProtoVariantMeta {
  id: string;
  label: string;
}

export interface ProtoPickerProps {
  variants: ReadonlyArray<ProtoVariantMeta | string>;
  activeIndex: number;
  onSelect: (index: number) => void;
  onReplay?: () => void;
  showReplay?: boolean;
  position?: 'bottom' | 'top';
  syncUrl?: boolean;
}

const urlListeners = new Set<() => void>();

function subscribeUrlVariant(callback: () => void): () => void {
  urlListeners.add(callback);
  if (typeof window !== 'undefined') {
    window.addEventListener('popstate', callback);
  }
  return () => {
    urlListeners.delete(callback);
    if (typeof window !== 'undefined') {
      window.removeEventListener('popstate', callback);
    }
  };
}

function readUrlVariantIndex(variantCount: number): number {
  if (typeof window === 'undefined' || variantCount <= 0) return 0;
  const raw = parseInt(
    new URLSearchParams(window.location.search).get('v') ?? '',
    10
  );
  if (Number.isNaN(raw) || raw < 1 || raw > variantCount) return 0;
  return raw - 1;
}

function writeUrlVariantIndex(index: number): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.set('v', String(index + 1));
  window.history.replaceState(null, '', url.toString());
  urlListeners.forEach((fn) => fn());
}

/**
 * Idiomatic React 19 URL-persisted variant controller (?v=1|2|3) with keyed remounting
 * so switching variants or pressing R / replay cleanly re-runs entrance animations.
 */
export function useProtoVariantPicker(variantCount: number) {
  const activeIndex = useSyncExternalStore(
    subscribeUrlVariant,
    () => readUrlVariantIndex(variantCount),
    () => 0
  );
  const [replayNonce, setReplayNonce] = useState(0);

  const selectVariant = useCallback(
    (index: number) => {
      if (index < 0 || index >= variantCount) return;
      writeUrlVariantIndex(index);
      setReplayNonce((n) => n + 1);
    },
    [variantCount]
  );

  const replay = useCallback(() => {
    setReplayNonce((n) => n + 1);
  }, []);

  return {
    activeIndex,
    mountKey: `${activeIndex}-${replayNonce}`,
    selectVariant,
    replay,
  };
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function ProtoPicker({
  variants,
  activeIndex,
  onSelect,
  onReplay,
  showReplay = Boolean(onReplay),
  position = 'bottom',
  syncUrl = true,
}: ProtoPickerProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const highlightRef = useRef<HTMLSpanElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const variantCount = variants.length;
  const safeIndex =
    variantCount > 0 ? Math.min(Math.max(activeIndex, 0), variantCount - 1) : 0;

  const moveHighlight = useCallback(() => {
    const highlight = highlightRef.current;
    const el = itemRefs.current[safeIndex];
    if (!highlight || !el) return;
    highlight.style.width = `${el.offsetWidth}px`;
    highlight.style.transform = `translateX(${el.offsetLeft}px)`;
  }, [safeIndex]);

  const handleSelect = useCallback(
    (index: number) => {
      if (index < 0 || index >= variantCount) return;
      if (syncUrl) {
        writeUrlVariantIndex(index);
      }
      onSelect(index);
    },
    [variantCount, syncUrl, onSelect]
  );

  const moveHighlightRef = useRef(moveHighlight);
  useIsomorphicLayoutEffect(() => {
    moveHighlightRef.current = moveHighlight;
    moveHighlight();
  }, [moveHighlight, variants]);

  // Enable the slide transition only after first paint (double rAF), so load does not animate.
  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      moveHighlightRef.current();
      raf2 = window.requestAnimationFrame(() => {
        navRef.current?.setAttribute('data-ready', '');
      });
    });

    const onResize = () => moveHighlightRef.current();
    window.addEventListener('resize', onResize);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(onResize).catch(() => {});
    }

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Global keyboard shortcuts: 1-N, ArrowLeft/ArrowRight, R (ignored inside editable fields or with modifiers).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= variantCount) {
        handleSelect(num - 1);
      } else if (e.key === 'ArrowRight') {
        handleSelect((safeIndex + 1) % variantCount);
      } else if (e.key === 'ArrowLeft') {
        handleSelect((safeIndex - 1 + variantCount) % variantCount);
      } else if ((e.key === 'r' || e.key === 'R') && showReplay && onReplay) {
        onReplay();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [variantCount, safeIndex, handleSelect, showReplay, onReplay]);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: PROTO_PICKER_CSS }} />
      <nav
        ref={navRef}
        className="proto-picker"
        aria-label="Prototype variants"
        data-position={position === 'top' ? 'top' : undefined}
      >
        <span className="proto-picker-highlight" ref={highlightRef} aria-hidden="true" />
        {variants.map((variant, idx) => {
          const key = typeof variant === 'string' ? `${idx}-${variant}` : variant.id;
          const label = typeof variant === 'string' ? variant : variant.label;
          const isActive = idx === safeIndex;
          return (
            <button
              key={key}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              type="button"
              className="proto-picker-item"
              data-active={isActive ? '' : undefined}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => handleSelect(idx)}
            >
              {label}
            </button>
          );
        })}
        {showReplay && onReplay && (
          <>
            <span className="proto-picker-divider" aria-hidden="true" />
            <button
              type="button"
              className="proto-picker-item proto-picker-replay"
              aria-label="Replay animation (R)"
              onClick={onReplay}
            >
              ↻
            </button>
          </>
        )}
      </nav>
    </>
  );
}
