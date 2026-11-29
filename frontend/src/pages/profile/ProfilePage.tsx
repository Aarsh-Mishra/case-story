// Shows the signed-in account and active community role.
import type { Community, Role, User } from '../../models';
import { PageContainer } from '../../components/ui/PageContainer';
import { Surface } from '../../components/ui/Surface';

interface ProfilePageProps {
  user: User;
  community: Community | null;
}

const roleDetails: Record<Role, { label: string; description: string }> = {
  resident: {
    label: 'Resident',
    description: 'Report community issues and follow updates from your team.',
  },
  coordinator: {
    label: 'Coordinator',
    description: 'Review reports, assign responders, and share progress with residents.',
  },
  responder: {
    label: 'Responder',
    description: 'Work on assigned issues, post progress, and mark work resolved.',
  },
};

const communityTypes: Record<string, string> = {
  apartment_society: 'Apartment society',
  housing_group: 'Housing group',
  village_community: 'Village community',
};

export function ProfilePage({ user, community }: ProfilePageProps) {
  const role = community ? roleDetails[community.role] : null;

  return <PageContainer width="narrow" className="py-8 sm:py-12">
    <h1 className="mb-6 text-3xl font-semibold tracking-tight">Profile</h1>
    <Surface as="section" className="p-5 sm:p-7" aria-label="Your account">
      <div className="flex items-center gap-4 border-b border-case-line pb-5">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-orange-100 text-xl font-semibold text-case-ink" aria-hidden="true">
          {user.email.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold">{user.email}</h2>
          <p className="mt-1 text-sm text-case-muted">Apni Baat account</p>
        </div>
      </div>

      <dl className="divide-y divide-case-line">
        <div className="grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt className="text-sm text-case-muted">Community</dt>
          <dd className="text-sm font-medium">{community?.name ?? 'Not set up yet'}</dd>
        </div>
        {community && <div className="grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt className="text-sm text-case-muted">Community type</dt>
          <dd className="text-sm font-medium">{communityTypes[community.type] ?? community.type}</dd>
        </div>}
        <div className="grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt className="text-sm text-case-muted">Your role</dt>
          <dd className="text-sm font-medium">{role?.label ?? 'Not assigned yet'}</dd>
        </div>
      </dl>

      <div className="rounded-xl bg-case-canvas p-4">
        <h2 className="text-sm font-semibold">{role ? `As a ${role.label.toLowerCase()}` : 'Next step'}</h2>
        <p className="mt-1 text-sm leading-6 text-case-muted">
          {role?.description ?? 'Create a community or join one with an invitation to get started.'}
        </p>
      </div>
    </Surface>
  </PageContainer>;
}
