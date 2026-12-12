// Shows issue history and role-appropriate issue actions.
import { issueCategoryLabel, issueCategorySymbol, issueTitle, needsResident, type Issue, type IssuePriority, type Role, type TeamMember } from '../../models';
import { Button } from '../../components/ui/Button';
import { PageContainer } from '../../components/ui/PageContainer';
import { Surface } from '../../components/ui/Surface';
import { EmergencyAdvice } from '../voice-intake/ReportSuggestions';
import { IssueBadges, StatusBadge } from './IssueBadges';
import { ConfirmFixed, ReopenAction, ReplyAction, TeamActions } from './IssueActions';
import { TriageControls } from './TriageControls';

type IssueDetailProps = {
  issue: Issue;
  role: Role;
  members: TeamMember[];
  busy: boolean;
  onAssign: (id: string) => void;
  onPriority: (priority: IssuePriority) => void;
  onStatus: (status: Issue['status'], message: string) => Promise<boolean>;
  onMessage: (message: string) => Promise<boolean>;
  onConfirm: () => Promise<void>;
  onTalk: () => void;
};

export function IssueDetail({ issue, role, members, busy, onAssign, onPriority, onStatus, onMessage, onConfirm, onTalk }: IssueDetailProps) {
  const assignedMember = members.find((member) => member.id === issue.assignedResponderMembershipId);
  const canManage = (role === 'coordinator' || role === 'responder') && issue.status !== 'resolved';
  const canReply = role === 'resident' && issue.status === 'needs_info';
  const canReopen = (role === 'resident' || role === 'coordinator') && issue.status === 'resolved';
  const canTalk = (role === 'responder' && canManage && issue.status !== 'needs_info') || (role === 'resident' && needsResident(issue));
  const hasAside = canManage || canReply || canReopen;
  const showEmergency = issue.priority === 'emergency' && issue.status !== 'resolved';
  const actions = { issue, busy, onStatus, onMessage };

  return <PageContainer className="py-6 sm:py-10">
    <div className={hasAside ? 'grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_20rem]' : 'grid gap-y-6'}>
      <header className={`flex flex-wrap items-start gap-4 border-b border-case-line pb-6 ${hasAside ? 'lg:col-span-2' : ''}`}>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-green-50 text-2xl text-green-800">{issueCategorySymbol[issue.category]}</span>
        <div className="min-w-0 flex-1"><p className="text-xs font-medium uppercase tracking-wide text-case-muted">{issueCategoryLabel[issue.category]}</p><h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{issueTitle(issue)}</h1><p className="mt-2 text-sm text-case-muted">⌖ {issue.location || 'Location not provided'}</p>{issue.startedOn && <p className="mt-1 text-sm text-case-muted">Problem began {formatDate(issue.startedOn)}</p>}<p className="mt-1 text-sm text-case-muted">Reported {formatDateTime(issue.createdAt)}</p>{issue.reportCount > 1 && <p className="mt-1 text-sm text-case-muted">Reported by {issue.reportCount} residents</p>}{role === 'coordinator' && assignedMember && <p className="mt-1 text-sm text-case-muted">Assigned to {assignedMember.label}</p>}</div>
        <IssueBadges issue={issue} />
      </header>

      {hasAside && <aside className="space-y-3 lg:col-start-2 lg:row-start-2">
        {canTalk && <Button size="large" className="w-full" onClick={onTalk}>{role === 'responder' ? 'Update by voice' : 'Answer by voice'}</Button>}
        {canManage && <Surface className="space-y-4 p-5"><h2 className="text-base font-semibold">{role === 'coordinator' ? 'Manage issue' : 'Update resident'}</h2>
          {role === 'coordinator' && <TriageControls issue={issue} members={members} busy={busy} onAssign={onAssign} onPriority={onPriority} />}
          <TeamActions {...actions} role={role} />
        </Surface>}
        {canReply && <Surface className="p-5"><ReplyAction {...actions} /></Surface>}
        {canReopen && <Surface className="p-5">
          {role === 'resident' && !issue.confirmedAt && <ConfirmFixed busy={busy} onConfirm={onConfirm} />}
          <ReopenAction {...actions} />
        </Surface>}
      </aside>}

      <article className={hasAside ? 'lg:col-start-1 lg:row-start-2' : ''}>
        {showEmergency && (role === 'resident'
          ? <EmergencyAdvice reason={issue.priorityReason} />
          : <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-950" role="alert">{issue.priorityReason ?? 'Marked as an emergency'}</p>)}
        <section className="border-b border-case-line py-5 sm:py-6"><h2 className="mb-2 text-base font-semibold">What was reported</h2><p className="max-w-3xl text-base leading-7 text-case-muted">{issue.description}</p></section>
        <section className="pt-6"><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold tracking-tight">Updates</h2><span className="text-right text-xs text-case-muted">Private to your team and you</span></div>
          <ol aria-label="Issue updates" className="mt-6 space-y-6">{(issue.events ?? []).map((event) => <li className="flex gap-3" key={event.id}><span aria-hidden="true" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-case-sage"/><div className="min-w-0 flex-1"><div className="flex flex-wrap justify-between gap-x-3 gap-y-1"><strong className="text-sm">{eventLabel(event)}</strong><time dateTime={event.createdAt} className="text-xs text-case-muted">{formatDateTime(event.createdAt)}</time></div>{event.message && <p className="mt-1 text-sm leading-6 text-case-muted">{event.message}</p>}{event.type === 'status_changed' && event.newStatus && <div className="mt-2"><StatusBadge status={event.newStatus} /></div>}</div></li>)}</ol>
        </section>
      </article>
    </div>
  </PageContainer>;
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

function eventLabel(event: NonNullable<Issue['events']>[number]) {
  if (event.type === 'created') return 'Issue reported';
  if (event.type === 'report_joined') return 'Another resident reported this';
  if (event.type === 'resident_confirmed') return 'Resident confirmed it is fixed';
  if (event.type === 'priority_changed') return 'Priority updated';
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
