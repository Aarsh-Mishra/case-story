// Provides the shared styled button.
import type { ButtonHTMLAttributes } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'selected';
type ButtonSize = 'compact' | 'regular' | 'large';
type ButtonShape = 'rounded' | 'pill';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
}

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-case-coral text-white hover:bg-case-coral-hover',
  secondary: 'border border-case-line bg-case-paper text-case-ink hover:bg-case-canvas',
  quiet: 'text-case-muted hover:bg-case-canvas hover:text-case-ink',
  selected: 'bg-case-paper text-case-ink shadow-sm hover:bg-case-paper',
};

const sizes: Record<ButtonSize, string> = {
  compact: 'min-h-9 px-3',
  regular: 'min-h-11 px-4',
  large: 'min-h-12 px-5',
};

const shapes: Record<ButtonShape, string> = {
  rounded: 'rounded-lg',
  pill: 'rounded-full',
};

export function Button({ variant = 'primary', size = 'regular', shape = 'rounded', className = '', type = 'button', ...props }: ButtonProps) {
  return <button
    {...props}
    type={type}
    className={`inline-flex items-center justify-center gap-2 text-sm font-semibold transition duration-150 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none ${sizes[size]} ${shapes[shape]} ${variants[variant]} ${className}`}
  />;
}
