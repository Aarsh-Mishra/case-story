import { useState } from 'react';
import { statusLabel, type Community, type Issue } from '../../models';

type IssueFilter = 'all' | 'open' | 'resolved' | 'needs_info';

type WorkspaceProps = {
  community: Community;
  communities: Community[];
  issues: Issue[];
  busy: boolean;
  onReport: () => void;
  onOpen: (id: string) => void;
  onCreateInvite: (role: 'resident' | 'responder') => void;
};

export function Workspace({ community, communities, issues, busy, onReport, onOpen, onCreateInvite }: WorkspaceProps) {
  const [filter, setFilter] = useState<IssueFilter>('all');
  const role = community.role;
  const visibleIssues = filter === 'all'
    ? issues
    : filter === 'open'
      ? issues.filter((issue) => issue.status !== 'resolved')
      : issues.filter((issue) => issue.status === filter);
  const title = role === 'resident' ? 'Your community, in the loop.' : role === 'coordinator' ? 'The team issue desk.' : 'Your assigned work.';
  const intro = role === 'resident'
    ? 'Tell Mitra what needs attention. You’ll review the details before they reach your team.'
    : role === 'coordinator'
      ? 'A clear queue for the things your community needs to take care of.'
      : 'Updates you post here are visible to the resident who reported the issue.';

  return <main className="workspace-page page-width">
    <div className="workspace-heading">
      <div>
        <p className="eyebrow">{role === 'resident' ? 'Good to have you here' : role === 'coordinator' ? 'Coordinator workspace' : 'Responder workspace'}</p>
        <h1>{title}</h1><p className="muted">{intro}</p>
      </div>
      {role === 'resident' && <button className="primary-button report-button" onClick={onReport}><span className="mic-icon">◖</span> Tell Mitra what happened</button>}
    </div>

    {role === 'coordinator' && <div className="queue-toolbar">
      <div className="queue-label"><span className="queue-mark">▤</span><div><strong>Community queue</strong><small>{issues.length} {issues.length === 1 ? 'issue' : 'issues'} to follow</small></div></div>
      <div className="invite-actions"><button className="secondary-button" onClick={() => onCreateInvite('resident')} disabled={busy}>＋ Invite resident</button><button className="secondary-button" onClick={() => onCreateInvite('responder')} disabled={busy}>＋ Invite responder</button></div>
    </div>}

    {role !== 'resident' && <div className="filter-bar" aria-label="Filter issues">
      {([
        ['all', 'All issues', issues.length],
        ['open', 'Open', issues.filter((issue) => issue.status !== 'resolved').length],
        ['needs_info', 'Needs info', issues.filter((issue) => issue.status === 'needs_info').length],
        ['resolved', 'Resolved', issues.filter((issue) => issue.status === 'resolved').length],
      ] as const).map(([value, label, count]) => <button
        key={value}
        type="button"
        className={filter === value ? 'filter-current' : 'subtle-filter'}
        aria-pressed={filter === value}
        onClick={() => setFilter(value)}
      >{label} <b>{count}</b></button>)}
    </div>}

    {visibleIssues.length
      ? <div className="issue-list">{visibleIssues.map((issue) => <button className="issue-row" key={issue.id} onClick={() => onOpen(issue.id)}>
        <span className={`issue-symbol ${issue.status === 'resolved' ? 'resolved' : ''}`}>{issue.category === 'water_supply' ? '≈' : '⌁'}</span>
        <span className="issue-row-main"><strong>{issue.title}</strong><small>{issue.location} <span>·</span> Updated {formatRelative(issue.updatedAt)}</small></span>
        <span className={`status-pill ${issue.status}`}>{statusLabel[issue.status]}</span><span className="row-arrow">→</span>
      </button>)}</div>
      : <div className="empty-state">
        <div className="empty-art"><span className="empty-sun"/><span className="empty-bowl">⌁</span></div>
        <p className="eyebrow">A fresh start</p>
        <h2>{role === 'resident' ? 'Nothing to follow just yet.' : filter === 'all' ? 'Your queue is clear for now.' : `No ${filter === 'needs_info' ? 'issues waiting for details' : filter + ' issues'} right now.`}</h2>
        <p>{role === 'resident' ? 'If something around your community needs attention, Mitra is ready to listen.' : filter === 'all' ? 'New community reports will show up here once a resident shares them.' : 'Try another filter to see more of the queue.'}</p>
        {role === 'resident' && <button className="text-action" onClick={onReport}>Tell Mitra about an issue <span>→</span></button>}
      </div>}

    <footer className="workspace-footer"><span>Private to {community.name}</span><span>{communities.length > 1 ? 'Switch community' : 'Same issue. One shared history.'}</span></footer>
  </main>;
}

function formatRelative(value: string) {
  const hours = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3600000));
  if (hours < 1) return 'just now';
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
