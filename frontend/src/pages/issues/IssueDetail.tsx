// Shows issue history and role-appropriate issue actions.
import { issueCategoryLabel, issueTitle, statusLabel, type Issue, type Role, type TeamMember } from '../../models';
import { PageContainer } from '../../components/ui/PageContainer';
import { inputClassName, Surface } from '../../components/ui/Surface';
import { ReopenAction, ReplyAction, TeamActions } from './IssueActions';

type IssueDetailProps = {
  issue: Issue;
  role: Role;
  members: TeamMember[];
  busy: boolean;
  onAssign: (id: string) => void;
  onStatus: (status: Issue['status'], message: string) => Promise<boolean>;
  onMessage: (message: string) => Promise<boolean>;
};

export function IssueDetail({ issue, role, members, busy, onAssign, onStatus, onMessage }: IssueDetailProps) {
  const assignedMember = members.find((member) => member.id === issue.assignedResponderMembershipId);
  const canManage = (role === 'coordinator' || role === 'responder') && issue.status !== 'resolved';
  const canReply = role === 'resident' && issue.status === 'needs_info';
  const canReopen = (role === 'resident' || role === 'coordinator') && issue.status === 'resolved';
  const hasAside = canManage || canReply || canReopen;
  const actions = { issue, busy, onStatus, onMessage };

  return <PageContainer className="py-6 sm:py-10">
    <div className={hasAside ? 'grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_20rem]' : 'grid gap-y-6'}>
      <header className={`flex flex-wrap items-start gap-4 border-b border-case-line pb-6 ${hasAside ? 'lg:col-span-2' : ''}`}>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-green-50 text-2xl text-green-800">≈</span>
        <div className="min-w-0 flex-1"><p className="text-xs font-medium uppercase tracking-wide text-case-muted">{issueCategoryLabel[issue.category]}</p><h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{issueTitle(issue)}</h1><p className="mt-2 text-sm text-case-muted">⌖ {issue.location || 'Location not provided'}</p>{issue.startedOn && <p className="mt-1 text-sm text-case-muted">Problem began {formatDate(issue.startedOn)}</p>}<p className="mt-1 text-sm text-case-muted">Reported {formatDateTime(issue.createdAt)}</p>{role === 'coordinator' && assignedMember && <p className="mt-1 text-sm text-case-muted">Assigned to {assignedMember.label}</p>}</div>
        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusColor[issue.status]}`}>{statusLabel[issue.status]}</span>
      </header>

      {hasAside && <aside className="space-y-3 lg:col-start-2 lg:row-start-2">
        {canManage && <Surface className="space-y-4 p-5"><h2 className="text-base font-semibold">{role === 'coordinator' ? 'Manage issue' : 'Update resident'}</h2>
          {role === 'coordinator' && <label className="block text-sm font-semibold">Assign to<select className={`${inputClassName} mt-2`} value={issue.assignedResponderMembershipId ?? ''} onChange={(event) => onAssign(event.target.value)} disabled={busy}><option value="">Choose responder</option>{members.map((member) => <option key={member.id} value={member.id}>{member.label}</option>)}</select></label>}
          <TeamActions {...actions} role={role} />
        </Surface>}
        {canReply && <Surface className="p-5"><ReplyAction {...actions} /></Surface>}
        {canReopen && <Surface className="p-5"><ReopenAction {...actions} /></Surface>}
      </aside>}

      <article className={hasAside ? 'lg:col-start-1 lg:row-start-2' : ''}>
        <section className="border-b border-case-line py-5 sm:py-6"><h2 className="mb-2 text-base font-semibold">What was reported</h2><p className="max-w-3xl text-base leading-7 text-case-muted">{issue.description}</p></section>
        <section className="pt-6"><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold tracking-tight">Updates</h2><span className="text-right text-xs text-case-muted">Private to your team and you</span></div>
          <ol aria-label="Issue updates" className="mt-6 space-y-6">{(issue.events ?? []).map((event) => <li className="flex gap-3" key={event.id}><span aria-hidden="true" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-case-sage"/><div className="min-w-0 flex-1"><div className="flex flex-wrap justify-between gap-x-3 gap-y-1"><strong className="text-sm">{eventLabel(event, role)}</strong><time dateTime={event.createdAt} className="text-xs text-case-muted">{formatDateTime(event.createdAt)}</time></div>{event.message && <p className="mt-1 text-sm leading-6 text-case-muted">{event.message}</p>}{event.type === 'status_changed' && event.newStatus && <span className={`mt-2 inline-block rounded-full px-2 py-1 text-xs ${statusColor[event.newStatus]}`}>{statusLabel[event.newStatus]}</span>}</div></li>)}</ol>
        </section>
      </article>
    </div>
  </PageContainer>;
}

const statusColor = {
  submitted: 'bg-amber-50 text-amber-800',
  acknowledged: 'bg-green-50 text-green-800',
  in_progress: 'bg-sky-50 text-sky-800',
  needs_info: 'bg-amber-50 text-amber-800',
  resolved: 'bg-emerald-50 text-emerald-800',
};

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

function eventLabel(event: NonNullable<Issue['events']>[number], role: Role) {
  if (event.type === 'created') return role === 'resident' ? 'You shared this issue' : 'Resident shared an issue';
  if (event.type === 'assignment_changed') return 'Coordinator updated the assignment';
  const actor = event.actorRole === 'resident' ? 'Resident' : event.actorRole === 'coordinator' ? 'Coordinator' : 'Responder';
  if (event.type === 'status_changed') {
    if (event.oldStatus === 'resolved') return `${actor} reopened this issue`;
    if (event.newStatus === 'resolved') return `${actor} marked this resolved`;
    if (event.newStatus === 'needs_info') return `${actor} asked for details`;
    return event.actorRole === 'resident' ? 'Resident replied' : `${actor} posted an update`;
  }
  return event.actorRole === 'resident' ? 'Resident replied' : 'Team posted an update';
}
