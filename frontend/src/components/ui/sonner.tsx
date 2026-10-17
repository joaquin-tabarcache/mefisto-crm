import * as React from 'react';
import { Toaster as Sonner, toast } from 'sonner';
import { useCrmStore } from '../../store/crmStore';

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const theme = useCrmStore((s) => s.theme);

  return (
    <Sonner
      theme={theme as 'light' | 'dark'}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            'group toast group-[.toaster]:bg-[var(--card)] group-[.toaster]:text-[var(--ink)] group-[.toaster]:border-[var(--line)] group-[.toaster]:shadow-lg font-sans text-xs',
          description: 'group-[.toast]:text-[var(--muted)]',
          actionButton:
            'group-[.toast]:bg-[var(--blue)] group-[.toast]:text-white font-medium text-xs',
          cancelButton:
            'group-[.toast]:bg-[var(--subtle)] group-[.toast]:text-[var(--ink)] font-medium text-xs',
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
