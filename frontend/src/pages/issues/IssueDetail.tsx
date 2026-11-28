import { useState } from 'react';
import { issueCategoryLabel, statusLabel, type Issue, type Role, type TeamMember } from '../../models';

type IssueDetailProps = {
  issue: Issue;
  role: Role;
  members: TeamMember[];
  busy: boolean;
  onBack: () => void;
  onAssign: (id: string) => void;
  onStatus: (status: Issue['status'], message: string) => void;
  onMessage: (message: string) => void;
};

export function IssueDetail({ issue, role, members, busy, onBack, onAssign, onStatus, onMessage }: IssueDetailProps) {
  const [message, setMessage] = useState('');
  const [resolutionMessage, setResolutionMessage] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const nextStatus = role === 'responder' ? 'resolved' : issue.status === 'submitted' ? 'acknowledged' : 'in_progress';
  const defaultMessage = nextStatus === 'resolved'
    ? 'The parking area leak has been repaired. Thank you for reporting it.'
    : nextStatus === 'in_progress'
      ? 'Maintenance is checking the water line today.'
      : 'We’ve received this report and will assign the right person.';

  return <main className="detail-page page-width">
    <button className="back-button" onClick={onBack}>← <span>{role === 'resident' ? 'Your issues' : 'Issue queue'}</span></button>
    <div className="detail-layout">
      <article className="detail-main">
        <div className="detail-heading">
          <span className={`issue-symbol large ${issue.status === 'resolved' ? 'resolved' : ''}`}>≈</span>
          <div><p className="eyebrow">{issueCategoryLabel[issue.category]} · {formatDate(issue.createdAt)}</p><h1>{issue.title}</h1><p className="muted">⌖ &nbsp;{issue.location}</p></div>
          <span className={`status-pill ${issue.status}`}>{statusLabel[issue.status]}</span>
        </div>
        <div className="detail-description"><p className="eyebrow">What was reported</p><p>{issue.description}</p></div>
        <section className="timeline-section">
          <div className="section-title"><div><p className="eyebrow">One shared history</p><h2>Updates</h2></div><span className="history-lock">◈ Private to the community team and reporter</span></div>
          <div className="timeline">{(issue.events ?? []).map((event) => <div className="timeline-item" key={event.id}>
            <span className={`timeline-dot ${event.type === 'status_changed' && event.newStatus === 'resolved' ? 'resolved' : ''}`}/>
            <div className="timeline-entry"><div className="timeline-meta"><strong>{eventLabel(event, role)}</strong><time>{formatDateTime(event.createdAt)}</time></div>
              {event.message && <p>{event.message}</p>}
              {event.type === 'status_changed' && event.newStatus && <span className={`status-pill compact ${event.newStatus}`}>{statusLabel[event.newStatus]}</span>}
            </div>
          </div>)}</div>
        </section>
      </article>

      <aside className="detail-aside">
        <div className="aside-card"><p className="eyebrow">Issue status</p><div className="current-status"><span className={`status-dot ${issue.status}`}/><strong>{statusLabel[issue.status]}</strong></div>
          <p className="aside-copy">{issue.status === 'resolved' ? 'This issue has been marked resolved by the team.' : role === 'resident' ? 'You’ll see each team update here.' : 'Status changes are added to the resident-visible timeline.'}</p>
          {issue.assignedResponderMembershipId && <div className="assigned-chip"><span className="avatar small-avatar">M</span><span><small>Assigned to</small><strong>Maintenance</strong></span></div>}
        </div>
        {role === 'coordinator' && issue.status !== 'resolved' && <div className="aside-card coordinator-actions">
          <p className="eyebrow">Coordinator actions</p>
          <label>Assign to<select value={issue.assignedResponderMembershipId ?? ''} onChange={(event) => onAssign(event.target.value)} disabled={busy}><option value="">Choose a responder</option>{members.map((member) => <option key={member.id} value={member.id}>{member.label}</option>)}</select></label>
          <label>Update for the resident<textarea rows={3} value={message} onChange={(event) => setMessage(event.target.value)} placeholder={defaultMessage}/></label>
          <button className="primary-button full-button" disabled={busy || !issue.assignedResponderMembershipId} onClick={() => onStatus(nextStatus, message || defaultMessage)}>{nextStatus === 'acknowledged' ? 'Acknowledge issue' : 'Post progress update'} <span>→</span></button>
          <p className="micro-note">The update will appear in the resident’s history.</p>
        </div>}
        {role === 'responder' && issue.status !== 'resolved' && <div className="aside-card coordinator-actions">
          <p className="eyebrow">Responder update</p>
          <label>Progress note<textarea rows={3} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Share what the team has done so far." /></label>
          <button className="secondary-button full-button" disabled={busy || !message.trim()} onClick={() => { onMessage(message.trim()); setMessage(''); }}>Post progress update <span>→</span></button>
          <label>Resolution note<textarea rows={3} value={resolutionMessage} onChange={(event) => setResolutionMessage(event.target.value)} placeholder={defaultMessage}/></label>
          <button className="primary-button full-button" disabled={busy} onClick={() => onStatus('resolved', resolutionMessage.trim() || defaultMessage)}>Mark as resolved <span>✓</span></button>
          <p className="micro-note">Both updates appear in the resident’s issue history.</p>
        </div>}
        {role === 'resident' && issue.status === 'needs_info' && <div className="aside-card coordinator-actions">
          <p className="eyebrow">Reply to your team</p>
          <label>Your reply<textarea rows={3} value={replyMessage} onChange={(event) => setReplyMessage(event.target.value)} placeholder="Add the details your team requested." /></label>
          <button className="primary-button full-button" disabled={busy || !replyMessage.trim()} onClick={() => { onMessage(replyMessage.trim()); setReplyMessage(''); }}>Send reply <span>→</span></button>
        </div>}
        {role === 'resident' && issue.status !== 'resolved' && <div className="aside-card reassurance"><span>◈</span><p>Your report is visible to your coordinator and assigned team. Other residents can’t see it.</p></div>}
        {role === 'resident' && issue.status === 'resolved' && <div className="aside-card resolved-card"><span className="resolved-check">✓</span><p><strong>That’s one less thing to worry about.</strong><br/>Your community team marked this issue resolved.</p></div>}
      </aside>
    </div>
  </main>;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

function eventLabel(event: NonNullable<Issue['events']>[number], role: Role) {
  if (event.type === 'created') return role === 'resident' ? 'You shared this issue' : 'Resident shared an issue';
  if (event.type === 'assignment_changed') return 'Coordinator updated the assignment';
  if (event.type === 'status_changed') return event.newStatus === 'resolved' ? 'Responder marked this resolved' : event.actorRole === 'coordinator' ? 'Coordinator posted an update' : 'Responder posted an update';
  return event.actorRole === 'resident' ? 'Resident replied' : 'Team posted an update';
}
