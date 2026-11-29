import { Link } from 'react-router';

interface HomeLinkProps {
  to: string;
}

export function HomeLink({ to }: HomeLinkProps) {
  return <Link
    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-case-line px-2 text-xs font-semibold text-case-ink transition-colors hover:bg-case-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral sm:gap-2 sm:px-3 sm:text-sm"
    to={to}
    aria-label="Home"
  >
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z" />
    </svg>
    Home
  </Link>;
}
