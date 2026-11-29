// Renders role-specific issue workspaces and filters.
import { useState } from 'react';
import { statusLabel, type Community, type Issue, type IssueStatus } from '../../models';
import { Button } from '../../components/ui/Button';
import { PageContainer } from '../../components/ui/PageContainer';
import { inputClassName, interactiveRowClassName, Surface } from '../../components/ui/Surface';

type IssueFilter = 'all' | 'active' | IssueStatus;

type WorkspaceProps = {
  community: Community;
  issues: Issue[];
  busy: boolean;
  reportInProgress: boolean;
  onReport: () => void;
  onOpen: (id: string) => void;
  onCreateInvite: (role: 'resident' | 'responder') => void;
};

export function Workspace({ community, issues, busy, reportInProgress, onReport, onOpen, onCreateInvite }: WorkspaceProps) {
  const [filter, setFilter] = useState<IssueFilter>('all');
  const [search, setSearch] = useState('');
  const role = community.role;
  const filters: Array<[IssueFilter, string]> = role === 'resident'
    ? [['all', 'All'], ['active', 'Active'], ['resolved', 'Resolved']]
    : [['all', 'All statuses'], ...Object.entries(statusLabel) as Array<[IssueStatus, string]>];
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
  return <PageContainer className="py-8 font-sans sm:py-10">
    <div className="mb-7 flex flex-wrap items-center justify-between gap-4 sm:mb-8">
      {role === 'resident'
        ? <div className="flex items-center gap-3"><img className="h-12 w-12 rounded-full object-cover object-top" src="/mitra.webp" alt="" /><div><p className="text-sm font-semibold text-case-muted">Hi, I’m Mitra.</p><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">What needs attention?</h1><p className="mt-1 text-sm text-case-muted">Speak in Hindi or English.</p></div></div>
        : <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{role === 'coordinator' ? 'Community issues' : 'Assigned issues'}</h1>}
      {role === 'resident' && <Button size="large" onClick={onReport}>{reportInProgress ? 'Continue report' : 'Tell Mitra'}</Button>}
      {role === 'coordinator' && <details className="relative text-sm"><summary className="cursor-pointer list-none rounded-lg border border-case-line bg-case-paper px-4 py-3 font-semibold transition duration-150 hover:bg-case-canvas active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral motion-reduce:transition-none">Invite members</summary><div className="absolute right-0 z-10 mt-2 w-44 rounded-xl border border-case-line bg-case-paper p-1.5 shadow-lg"><button className="block w-full rounded-lg px-3 py-2.5 text-left transition duration-150 hover:bg-case-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-case-coral motion-reduce:transition-none" onClick={() => onCreateInvite('resident')} disabled={busy}>Invite resident</button><button className="block w-full rounded-lg px-3 py-2.5 text-left transition duration-150 hover:bg-case-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-case-coral motion-reduce:transition-none" onClick={() => onCreateInvite('responder')} disabled={busy}>Invite responder</button></div></details>}
    </div>

    {issues.length > 0 && <div role="group" className="mb-4 flex flex-col gap-2 sm:flex-row" aria-label="Filter issues">
      <label className="min-w-0 flex-1">
        <span className="sr-only">Search issues</span>
        <input className={inputClassName} type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search issue or area" />
      </label>
      <label>
        <span className="sr-only">Filter by status</span>
        <select className={`${inputClassName} sm:w-56`} value={filter} onChange={(event) => setFilter(event.target.value as IssueFilter)}>
          {filters.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </div>}

    {visibleIssues.length
      ? <Surface className="overflow-hidden"><ul className="divide-y divide-case-line">{visibleIssues.map((issue) => <li key={issue.id}><button className={`flex min-h-20 w-full items-center gap-3 px-3 py-4 text-left sm:px-5 ${interactiveRowClassName}`} onClick={() => onOpen(issue.id)}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-green-50 text-xl text-green-800">{issue.category === 'water_supply' ? '≈' : '⌁'}</span>
        <span className="min-w-0 flex-1"><strong className="block truncate text-sm font-semibold">{issue.title || 'Community issue'}</strong><small className="mt-1 block truncate text-xs text-case-muted">{issue.location || 'Location not provided'} · Updated {formatRelative(issue.updatedAt)}</small></span>
        <span className={`whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-semibold ${statusColor[issue.status]}`}>{statusLabel[issue.status]}</span>
      </button></li>)}</ul></Surface>
      : <p className="py-10 text-center text-sm text-case-muted">{issues.length === 0 ? role === 'resident' ? 'Your reports will appear here.' : 'No issues yet.' : search ? 'No issues match your search.' : filter === 'active' ? 'No active issues.' : filter === 'all' ? 'No issues yet.' : `No ${statusLabel[filter]} issues.`}</p>}
  </PageContainer>;
}

const statusColor = {
  submitted: 'bg-amber-50 text-amber-800',
  acknowledged: 'bg-green-50 text-green-800',
  in_progress: 'bg-sky-50 text-sky-800',
  needs_info: 'bg-amber-50 text-amber-800',
  resolved: 'bg-emerald-50 text-emerald-800',
};

function formatRelative(value: string) {
  const hours = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3600000));
  if (hours < 1) return 'just now';
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
