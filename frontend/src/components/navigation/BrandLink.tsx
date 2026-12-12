// Shows the Apni Baat mark as a link to the first page.
import { Link } from 'react-router';

export function BrandLink() {
  return <Link to="/" className="flex items-center gap-2.5 rounded-lg font-bold tracking-tight text-case-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral">
    <span className="grid h-8 w-8 place-items-center rounded-xl rounded-bl-sm bg-case-coral text-xs text-white">ab</span>
    <span>apni baat</span>
  </Link>;
}
