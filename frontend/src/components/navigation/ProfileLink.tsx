import { Link } from 'react-router';

interface ProfileLinkProps {
  email: string;
}

export function ProfileLink({ email }: ProfileLinkProps) {
  return <Link
    className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange-100 text-sm font-semibold text-case-ink transition-colors hover:bg-orange-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral"
    to="/profile"
    aria-label="Profile"
    title="Profile"
  >
    {email.charAt(0).toUpperCase()}
  </Link>;
}
