import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';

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
 * Accessible dialog backed by Radix UI primitives:
 * - Focus trap and focus restore
 * - Escape key to close
 * - Body scroll lock
 * - Correct ARIA roles (role="dialog", aria-modal="true")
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
  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity duration-200 animate-in fade-in" />
        <DialogPrimitive.Content
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          onPointerDownOutside={(e) => {
            if (!closeOnBackdrop) {
              e.preventDefault();
            }
          }}
          onEscapeKeyDown={() => onClose()}
          className={`fixed left-[50%] top-[50%] z-50 grid w-full translate-x-[-50%] translate-y-[-50%] border border-[var(--line)] bg-[var(--card)] p-6 shadow-xl duration-200 rounded-2xl animate-in fade-in zoom-in-95 focus:outline-none text-[var(--ink)] max-h-[90vh] overflow-y-auto ${maxWidthClass}${
            panelClassName ? ` ${panelClassName}` : ''
          }`}
        >
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
