// Renders role-specific issue workspaces and filters.
import { useState } from 'react';
import type { MouseEvent } from 'react';
import { issueCategoryLabel, issueCategorySymbol, issueTitle, needsResident, statusLabel, type Community, type Issue, type IssueCategory, type IssueStatus } from '../../models';
import { Button } from '../../components/ui/Button';
import { PageContainer } from '../../components/ui/PageContainer';
import { inputClassName, interactiveRowClassName, Surface } from '../../components/ui/Surface';
import { IssueBadges } from './IssueBadges';
import { IssueNumbers } from './IssueNumbers';

type IssueFilter = 'all' | 'active' | IssueStatus;

type WorkspaceProps = {
  community: Community;
  issues: Issue[];
  busy: boolean;
  reportInProgress: boolean;
  onReport: () => void;
  onOpen: (id: string) => void;
  onTalk: () => void;
  onCreateInvite: (role: 'resident' | 'responder', specialty?: IssueCategory | null) => void;
};

export function Workspace({ community, issues, busy, reportInProgress, onReport, onOpen, onTalk, onCreateInvite }: WorkspaceProps) {
  const [filter, setFilter] = useState<IssueFilter>('all');
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState<IssueCategory | ''>('');
  const role = community.role;
  const filters: Array<[IssueFilter, string]> = role === 'resident'
    ? [['all', 'All'], ['active', 'Active'], ['resolved', 'Resolved']]
    : [['all', 'All statuses'], ...Object.entries(statusLabel) as Array<[IssueStatus, string]>];
  const waitingForResident = role === 'resident' ? issues.filter(needsResident) : [];
  const query = search.trim().toLocaleLowerCase();
  const visibleIssues = issues.filter((issue) => {
    const matchesStatus = filter === 'all'
      ? true
      : filter === 'active'
        ? issue.status !== 'resolved'
        : issue.status === filter;
    const matchesSearch = !query || [issue.title, issue.description, issue.location]
      .some((value) => value.toLocaleLowerCase().includes(query));
    return matchesStatus && matchesSearch;
  });
  const createInvite = (event: MouseEvent<HTMLButtonElement>, invitedRole: 'resident' | 'responder') => {
    // Close the menu so it does not cover the code or the issue list.
    event.currentTarget.closest('details')?.removeAttribute('open');
    onCreateInvite(invitedRole, invitedRole === 'responder' ? specialty || null : null);
  };

  return <PageContainer className="py-5 font-sans sm:py-10">
    <div className={`mb-5 flex items-center justify-between gap-3 sm:mb-8 ${role === 'resident' ? 'flex-wrap' : ''}`}>
      {role === 'resident'
        ? <div className="flex items-center gap-3"><img className="h-12 w-12 rounded-full object-cover object-top" src="/mitra.webp" alt="" /><div><p className="text-sm font-semibold text-case-muted">Hi, I’m Mitra.</p><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">What needs attention?</h1><p className="mt-1 text-sm text-case-muted">Speak in your own language.</p></div></div>
        : <h1 className="text-xl font-semibold tracking-tight sm:text-3xl">{role === 'coordinator' ? 'Community issues' : 'Assigned issues'}</h1>}
      {role === 'resident' && <Button size="large" className="w-full sm:w-auto" onClick={onReport}>{reportInProgress ? 'Continue report' : 'Tell Mitra'}</Button>}
      {role === 'responder' && issues.some((issue) => issue.status !== 'resolved' && issue.status !== 'needs_info') && <Button className="shrink-0" onClick={onTalk}>Talk to Mitra</Button>}
      {role === 'coordinator' && <details className="relative shrink-0 text-sm"><summary className="cursor-pointer list-none rounded-lg border border-case-line bg-case-paper px-3 py-2.5 font-semibold transition duration-150 hover:bg-case-canvas active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral motion-reduce:transition-none">Invite members</summary><div className="absolute right-0 z-10 mt-2 w-60 rounded-xl border border-case-line bg-case-paper p-1.5 shadow-lg"><button className="block w-full rounded-lg px-3 py-2.5 text-left transition duration-150 hover:bg-case-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-case-coral motion-reduce:transition-none" onClick={(event) => createInvite(event, 'resident')} disabled={busy}>Invite resident</button>
        <label className="mt-1 block border-t border-case-line px-3 pt-3 text-xs font-semibold">Responder’s work<select className={`${inputClassName} mt-1.5 font-normal`} value={specialty} onChange={(event) => setSpecialty(event.target.value as IssueCategory | '')}><option value="">Any work</option>{Object.entries(issueCategoryLabel).filter(([key]) => key !== 'other').map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <button className="block w-full rounded-lg px-3 py-2.5 text-left transition duration-150 hover:bg-case-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-case-coral motion-reduce:transition-none" onClick={(event) => createInvite(event, 'responder')} disabled={busy}>Invite responder</button></div></details>}
    </div>

    {waitingForResident.length > 0 && <section className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950" aria-label="Your team needs you">
      <p className="min-w-0 text-sm leading-6"><strong className="block">{waitingForResident.length === 1 ? 'Your team needs an answer' : `Your team needs ${waitingForResident.length} answers`}</strong>{issueTitle(waitingForResident[0])}</p>
      <Button className="shrink-0" onClick={onTalk}>Answer by voice</Button>
    </section>}

    {issues.length > 0 && <IssueNumbers role={role} issues={issues} />}

    {issues.length > 0 && <div role="group" className="mb-4 flex gap-2" aria-label="Filter issues">
      <label className="min-w-0 flex-1">
        <span className="sr-only">Search issues</span>
        <input className={inputClassName} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search issue or area" />
      </label>
      <label className="w-32 shrink-0 sm:w-56">
        <span className="sr-only">Filter by status</span>
        <select className={inputClassName} value={filter} onChange={(event) => setFilter(event.target.value as IssueFilter)}>
          {filters.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </div>}

    {visibleIssues.length
      ? <Surface className="overflow-hidden"><ul className="divide-y divide-case-line" aria-label="Issues">{visibleIssues.map((issue) => <li key={issue.id}><button className={`flex min-h-20 w-full flex-wrap items-center gap-x-3 gap-y-2 px-3 py-4 text-left sm:px-5 ${interactiveRowClassName}`} onClick={() => onOpen(issue.id)}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-green-50 text-xl text-green-800">{issueCategorySymbol[issue.category]}</span>
        <span className="min-w-0 flex-1"><strong className="block truncate text-sm font-semibold">{issueTitle(issue)}</strong><small className="mt-1 block truncate text-xs text-case-muted">{issue.location || 'Location not provided'}{issue.reportCount > 1 && ` · ${issue.reportCount} residents`} · Updated {formatRelative(issue.updatedAt)}</small></span>
        <span className="w-full pl-12 sm:w-auto sm:pl-0"><IssueBadges issue={issue} /></span>
      </button></li>)}</ul></Surface>
      : <p className="py-10 text-center text-sm text-case-muted">{issues.length === 0 ? role === 'resident' ? 'Your reports will appear here.' : 'No issues yet.' : search ? 'No issues match your search.' : filter === 'active' ? 'No active issues.' : filter === 'all' ? 'No issues yet.' : `No ${statusLabel[filter]} issues.`}</p>}
  </PageContainer>;
}

function formatRelative(value: string) {
  const hours = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3600000));
  if (hours < 1) return 'just now';
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
