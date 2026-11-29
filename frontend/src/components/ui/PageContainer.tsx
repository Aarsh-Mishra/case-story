// Provides the shared responsive page width and spacing.
import type { HTMLAttributes } from 'react';

type PageWidth = 'wide' | 'narrow' | 'form';

interface PageContainerProps extends HTMLAttributes<HTMLElement> {
  width?: PageWidth;
}

const widths: Record<PageWidth, string> = {
  wide: 'max-w-6xl',
  narrow: 'max-w-2xl',
  form: 'max-w-lg',
};

export function PageContainer({ width = 'wide', className = '', ...props }: PageContainerProps) {
  return <main {...props} className={`mx-auto w-full px-4 sm:px-6 ${widths[width]} ${className}`} />;
}
