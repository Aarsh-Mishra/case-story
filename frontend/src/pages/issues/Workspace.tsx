import { useState } from 'react';
import { statusLabel, type Community, type Issue } from '../../models';

type IssueFilter = 'all' | 'open' | 'resolved';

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
  const role = community.role;
  const visibleIssues = filter === 'all'
    ? issues
    : filter === 'open'
      ? issues.filter((issue) => issue.status !== 'resolved')
      : issues.filter((issue) => issue.status === 'resolved');
  return <main className="mx-auto w-full max-w-5xl px-4 py-8 font-sans sm:px-6 sm:py-12">
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      {role === 'resident'
        ? <div className="flex items-center gap-3"><img className="h-12 w-12 rounded-full object-cover object-top" src="/mitra.webp" alt="" /><div><p className="text-sm font-semibold">Hi, I’m Mitra.</p><h1 className="text-xl font-semibold">What needs attention?</h1><p className="mt-1 text-xs text-case-muted">Speak in Hindi, Hinglish, or English.</p></div></div>
        : <h1 className="text-xl font-semibold">{role === 'coordinator' ? 'Community issues' : 'Assigned issues'}</h1>}
      {role === 'resident' && <button className="min-h-12 rounded-lg bg-case-coral px-5 text-sm font-semibold text-white transition duration-150 hover:bg-orange-700 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral motion-reduce:transition-none" onClick={onReport}>{reportInProgress ? 'Continue report' : 'Tell Mitra'}</button>}
      {role === 'coordinator' && <details className="relative text-sm"><summary className="cursor-pointer list-none rounded-lg border border-case-line bg-case-paper px-3 py-2.5 transition-colors hover:bg-case-canvas active:bg-orange-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-case-coral">Invite members</summary><div className="absolute right-0 z-10 mt-2 w-44 rounded-lg border border-case-line bg-white p-1 shadow-lg"><button className="block w-full rounded px-3 py-2 text-left transition-colors hover:bg-case-canvas active:bg-orange-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-case-coral" onClick={() => onCreateInvite('resident')} disabled={busy}>Invite resident</button><button className="block w-full rounded px-3 py-2 text-left transition-colors hover:bg-case-canvas active:bg-orange-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-case-coral" onClick={() => onCreateInvite('responder')} disabled={busy}>Invite responder</button></div></details>}
    </div>

    {role !== 'resident' && issues.length > 0 && <div role="group" className="mb-3 flex gap-1 border-b border-case-line" aria-label="Filter issues">
      {([
        ['all', 'All'],
        ['open', 'Open'],
        ['resolved', 'Resolved'],
      ] as const).map(([value, label]) => <button
        key={value}
        type="button"
        className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors duration-150 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral motion-reduce:transition-none ${filter === value ? 'border-case-coral text-case-ink' : 'border-transparent text-case-muted'}`}
        aria-pressed={filter === value}
        onClick={() => setFilter(value)}
      >{label}</button>)}
    </div>}

    {visibleIssues.length
      ? <ul className="divide-y divide-case-line overflow-hidden rounded-xl border border-case-line bg-case-paper">{visibleIssues.map((issue) => <li key={issue.id}><button className="flex min-h-20 w-full items-center gap-3 px-3 py-4 text-left transition-colors duration-150 hover:bg-case-canvas active:bg-orange-50 active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-case-coral motion-reduce:transition-none sm:px-5" onClick={() => onOpen(issue.id)}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-green-50 text-xl text-green-800">{issue.category === 'water_supply' ? '≈' : '⌁'}</span>
        <span className="min-w-0 flex-1"><strong className="block truncate text-sm font-semibold">{issue.title || 'Community issue'}</strong><small className="mt-1 block truncate text-xs text-case-muted">{issue.location || 'Location not provided'} · {formatRelative(issue.updatedAt)}</small></span>
        <span className={`whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-semibold ${statusColor[issue.status]}`}>{statusLabel[issue.status]}</span>
      </button></li>)}</ul>
      : <p className="py-10 text-center text-sm text-case-muted">{role === 'resident' ? 'Your reports will appear here.' : filter === 'all' ? 'No issues yet.' : `No ${filter} issues.`}</p>}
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
