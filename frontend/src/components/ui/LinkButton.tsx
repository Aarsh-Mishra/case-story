// Styles navigation links to match the shared button variants.
import { Link } from 'react-router';
import type { LinkProps } from 'react-router';

type LinkButtonVariant = 'primary' | 'secondary' | 'quiet';
type LinkButtonSize = 'compact' | 'regular' | 'large';

interface LinkButtonProps extends LinkProps {
  variant?: LinkButtonVariant;
  size?: LinkButtonSize;
  className?: string;
}

const variants: Record<LinkButtonVariant, string> = {
  primary: 'bg-case-coral text-white hover:bg-case-coral-hover',
  secondary: 'border border-case-line bg-case-paper text-case-ink hover:bg-case-canvas',
  quiet: 'text-case-muted hover:bg-case-canvas hover:text-case-ink',
};

const sizes: Record<LinkButtonSize, string> = {
  compact: 'min-h-9 px-3',
  regular: 'min-h-11 px-4',
  large: 'min-h-12 px-5',
};

export function LinkButton({ variant = 'primary', size = 'regular', className = '', ...props }: LinkButtonProps) {
  return <Link
    {...props}
    className={`inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold transition duration-150 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral motion-reduce:transform-none motion-reduce:transition-none ${sizes[size]} ${variants[variant]} ${className}`}
  />;
}
