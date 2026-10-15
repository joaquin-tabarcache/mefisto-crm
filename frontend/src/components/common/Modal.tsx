import React, { useCallback, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export interface ModalProps {
  /** Whether the dialog is mounted. When false the component renders nothing. */
  open: boolean;
  /** Called on Escape, on backdrop click, and by the caller's own close controls. */
  onClose: () => void;
  /** id of the element that names the dialog (the visible <h2>/<h3>). Generated when omitted. */
  labelledBy?: string;
  /** id of the element that describes the dialog. */
  describedBy?: string;
  /** Tailwind max-width class for the panel. Defaults to `max-w-md`. */
  maxWidthClass?: string;
  /** Extra classes appended to the panel. */
  panelClassName?: string;
  /** Disable closing when the dimmed backdrop is clicked. Defaults to true. */
  closeOnBackdrop?: boolean;
  children: React.ReactNode;
}

/**
 * Accessible dialog: focus trap, Escape to close, `aria-modal`, focus restore and
 * body scroll lock — the modal contract AGENTS.md §5 asks for.
 *
 * Rendered through a portal so callers can keep the dialog markup co-located with
 * the view that owns it without fighting overflow or stacking contexts.
 */
export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  labelledBy,
  describedBy,
  maxWidthClass = 'max-w-md',
  panelClassName,
  closeOnBackdrop = true,
  children,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const generatedId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const labelId = labelledBy ?? `modal-label-${generatedId}`;

  // Keep the latest onClose without re-running the effect on every render.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const focusables = useCallback((): HTMLElement[] => {
    const panel = panelRef.current;
    if (!panel) return [];
    return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
      (el) => el.offsetWidth > 0 || el.offsetHeight > 0 || el === document.activeElement
    );
  }, []);

  useEffect(() => {
    if (!open) return;

    previouslyFocused.current = (document.activeElement as HTMLElement) ?? null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move focus into the dialog on the next frame, once the portal is painted.
    const raf = window.requestAnimationFrame(() => {
      const [first] = focusables();
      (first ?? panelRef.current)?.focus({ preventScroll: true });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;

      const nodes = focusables();
      const panel = panelRef.current;
      if (!panel) return;
      if (nodes.length === 0) {
        event.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }

      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('keydown', handleKeyDown, true);
      document.body.style.overflow = previousOverflow;
      previouslyFocused.current?.focus?.({ preventScroll: true });
    };
  }, [open, focusables]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs animate-overlay-in"
      onMouseDown={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={`relative my-auto w-full bg-[var(--card)] border border-[var(--line)] rounded-2xl shadow-xl animate-modal-in focus:outline-none ${maxWidthClass}${
          panelClassName ? ` ${panelClassName}` : ''
        }`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
};
