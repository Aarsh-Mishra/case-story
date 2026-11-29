// Provides consistent navigation to the signed-in home.
import { LinkButton } from '../ui/LinkButton';

interface HomeLinkProps {
  to: string;
}

export function HomeLink({ to }: HomeLinkProps) {
  return <LinkButton
    variant="secondary"
    size="compact"
    className="gap-1.5 text-xs sm:gap-2 sm:text-sm"
    to={to}
    aria-label="Home"
  >
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z" />
    </svg>
    Home
  </LinkButton>;
}
