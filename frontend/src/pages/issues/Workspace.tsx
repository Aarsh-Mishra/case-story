import { useState } from 'react';
import { statusLabel, type Community, type Issue } from '../../models';

type IssueFilter = 'all' | 'open' | 'resolved' | 'needs_info';

type WorkspaceProps = {
  community: Community;
  issues: Issue[];
  busy: boolean;
  onReport: () => void;
  onOpen: (id: string) => void;
  onCreateInvite: (role: 'resident' | 'responder') => void;
};

export function Workspace({ community, issues, busy, onReport, onOpen, onCreateInvite }: WorkspaceProps) {
  const [filter, setFilter] = useState<IssueFilter>('all');
  const role = community.role;
  const visibleIssues = filter === 'all'
    ? issues
    : filter === 'open'
      ? issues.filter((issue) => issue.status !== 'resolved')
      : issues.filter((issue) => issue.status === filter);
  return <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-4xl flex-col px-4 py-10 sm:px-6 sm:py-16">
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div><p className="mb-1 text-xs font-semibold text-case-muted">{role === 'resident' ? 'Your issues' : role === 'coordinator' ? 'Coordinator' : 'Responder'}</p>
        <h1 className="text-2xl font-semibold">{role === 'resident' ? 'Your reports' : role === 'coordinator' ? 'Community issues' : 'Assigned issues'}</h1></div>
      {role === 'resident' && <button className="min-h-11 rounded-lg bg-case-coral px-4 text-sm font-semibold text-white" onClick={onReport}>+ Report an issue</button>}
    </div>

    {role === 'coordinator' && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-case-line bg-case-paper p-3">
      <span className="text-sm text-case-muted">{issues.length} {issues.length === 1 ? 'issue' : 'issues'}</span>
      <div className="flex gap-2"><button className="rounded-md border border-case-line px-3 py-2 text-xs" onClick={() => onCreateInvite('resident')} disabled={busy}>Invite resident</button><button className="rounded-md border border-case-line px-3 py-2 text-xs" onClick={() => onCreateInvite('responder')} disabled={busy}>Invite responder</button></div>
    </div>}

    {role !== 'resident' && <div className="mb-3 flex flex-wrap gap-2" aria-label="Filter issues">
      {([
        ['all', 'All issues', issues.length],
        ['open', 'Open', issues.filter((issue) => issue.status !== 'resolved').length],
        ['needs_info', 'Needs info', issues.filter((issue) => issue.status === 'needs_info').length],
        ['resolved', 'Resolved', issues.filter((issue) => issue.status === 'resolved').length],
      ] as const).map(([value, label, count]) => <button
        key={value}
        type="button"
        className={`rounded-full border px-3 py-2 text-xs ${filter === value ? 'border-case-ink bg-case-ink text-white' : 'border-case-line bg-case-paper text-case-muted'}`}
        aria-pressed={filter === value}
        onClick={() => setFilter(value)}
      >{label} <span className="ml-1 opacity-70">{count}</span></button>)}
    </div>}

    {visibleIssues.length
      ? <div className="divide-y divide-case-line overflow-hidden rounded-xl border border-case-line bg-case-paper">{visibleIssues.map((issue) => <button className="flex min-h-20 w-full items-center gap-3 px-3 py-4 text-left hover:bg-case-canvas sm:px-5" key={issue.id} onClick={() => onOpen(issue.id)}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-green-50 text-xl text-green-800">{issue.category === 'water_supply' ? '≈' : '⌁'}</span>
        <span className="min-w-0 flex-1"><strong className="block truncate text-sm font-semibold">{issue.title}</strong><small className="mt-1 block truncate text-xs text-case-muted">{issue.location} · {formatRelative(issue.updatedAt)}</small></span>
        <span className={`whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-semibold ${statusColor[issue.status]}`}>{statusLabel[issue.status]}</span>
      </button>)}</div>
      : <div className="rounded-xl border border-dashed border-case-line bg-case-paper px-5 py-12 text-center"><h2 className="text-lg font-semibold">{role === 'resident' ? 'No reports yet' : filter === 'all' ? 'No issues yet' : `No ${filter === 'needs_info' ? 'issues waiting for details' : filter + ' issues'}`}</h2><p className="mt-2 text-sm text-case-muted">{role === 'resident' ? 'Report a community issue to get started.' : 'New reports will appear here.'}</p>{role === 'resident' && <button className="mt-5 rounded-lg bg-case-coral px-4 py-3 text-sm font-semibold text-white" onClick={onReport}>Report an issue</button>}</div>}

    <footer className="mt-6 text-xs text-case-muted">Private to {community.name}</footer>
  </main>;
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
