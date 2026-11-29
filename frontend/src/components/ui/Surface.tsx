// Provides the shared bordered surface treatment.
import type { HTMLAttributes } from 'react';

interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  as?: 'div' | 'section';
}

export function Surface({ as: Element = 'div', className = '', ...props }: SurfaceProps) {
  return <Element {...props} className={`rounded-2xl border border-case-line bg-case-paper shadow-sm ${className}`} />;
}

export const inputClassName = 'min-h-11 w-full rounded-lg border border-case-line bg-case-paper px-3 text-sm text-case-ink placeholder:text-case-muted transition duration-150 focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none';

export const interactiveRowClassName = 'transition duration-150 hover:bg-case-canvas active:translate-y-px active:bg-orange-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-case-coral motion-reduce:transition-none';
