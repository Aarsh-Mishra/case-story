// Provides navigation to the signed-in profile.
import { Link } from 'react-router';
import { interactiveRowClassName } from '../ui/Surface';

interface ProfileLinkProps {
  email: string;
}

export function ProfileLink({ email }: ProfileLinkProps) {
  return <Link
    className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-orange-100 text-sm font-semibold text-case-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral ${interactiveRowClassName}`}
    to="/profile"
    aria-label="Profile"
    title="Profile"
  >
    {email.charAt(0).toUpperCase()}
  </Link>;
}
