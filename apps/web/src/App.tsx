import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { api, type Community, type Issue, type Role, type TeamMember, type User, statusLabel } from './api';

type View = 'home' | 'report' | 'review' | 'detail' | 'community';
type Language = 'Hindi' | 'Hinglish' | 'English';
interface Draft { category: string; title: string; description: string; location: string; language: Language; }

const demoAccounts = [
  { role: 'resident' as const, email: 'resident@case-story.local', label: 'Resident' },
  { role: 'coordinator' as const, email: 'coordinator@case-story.local', label: 'Coordinator' },
  { role: 'responder' as const, email: 'responder@case-story.local', label: 'Responder' },
];
const categories = [
  ['water_supply', 'Water supply'], ['cleaning_waste', 'Cleaning & waste'], ['electrical_lighting', 'Electrical & lighting'],
  ['lift_maintenance', 'Lift'], ['general_repair', 'General repair'], ['other', 'Other'],
];

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [community, setCommunity] = useState<Community | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [view, setView] = useState<View>('home');
  const [draft, setDraft] = useState<Draft>({ category: 'water_supply', title: '', description: '', location: '', language: 'Hinglish' });
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadWorkspace = useCallback(async (nextUser?: User) => {
    const session = await api<{ user: User; memberships: Array<{ communityId: string; communityName: string; communityType: string; role: Role }> }>('/api/v1/auth/me');
    const current = nextUser ?? session.user;
    setUser(current);
    const list: Community[] = session.memberships.map((membership) => ({ id: membership.communityId, name: membership.communityName, type: membership.communityType, role: membership.role }));
    setCommunities(list);
    if (list.length) {
      const active = list[0];
      setCommunity(active);
      const result = await api<{ issues: Issue[] }>(`/api/v1/communities/${active.id}/issues`);
      setIssues(result.issues);
      if (active.role === 'coordinator') {
        const team = await api<{ members: TeamMember[] }>(`/api/v1/communities/${active.id}/members`);
        setMembers(team.members);
      }
    } else {
      setCommunity(null);
      setIssues([]);
      setView('community');
    }
  }, []);

  useEffect(() => {
    void loadWorkspace().catch(() => setUser(null));
  }, [loadWorkspace]);

  const refreshIssues = useCallback(async () => {
    if (!community) return;
    const result = await api<{ issues: Issue[] }>(`/api/v1/communities/${community.id}/issues`);
    setIssues(result.issues);
  }, [community]);

  const act = async (work: () => Promise<void>) => {
    setBusy(true); setError(''); setNotice('');
    try { await work(); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  };

  async function signIn(email: string, password: string) {
    await act(async () => {
      const result = await api<{ user: User }>('/api/v1/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      setView('home'); await loadWorkspace(result.user);
    });
  }

  async function signOut() {
    await act(async () => { await api('/api/v1/auth/logout', { method: 'POST' }); setUser(null); setCommunity(null); setView('home'); });
  }

  const openIssue = async (id: string) => {
    await act(async () => {
      const issue = await api<Issue>(`/api/v1/issues/${id}`);
      setSelectedIssue(issue); setView('detail');
      if (community?.role === 'coordinator') {
        const team = await api<{ members: TeamMember[] }>(`/api/v1/communities/${community.id}/members`);
        setMembers(team.members);
      }
    });
  };

  async function shareIssue() {
    if (!community) return;
    await act(async () => {
      const result = await api<{ issue: Issue }>(`/api/v1/communities/${community.id}/issues`, { method: 'POST', body: JSON.stringify({ ...draft, shareWithCommunityTeam: true }) });
      setNotice('Your issue was shared with the community team.');
      const issue = await api<Issue>(`/api/v1/issues/${result.issue.id}`);
      setSelectedIssue(issue); setView('detail'); await refreshIssues();
    });
  }

  async function updateStatus(status: Issue['status'], message: string) {
    if (!selectedIssue) return;
    await act(async () => {
      const updated = await api<Issue>(`/api/v1/issues/${selectedIssue.id}/status`, { method: 'PATCH', body: JSON.stringify({ status, message }) });
      setSelectedIssue(updated); setNotice('The issue timeline has been updated.'); await refreshIssues();
    });
  }

  async function assignResponder(memberId: string) {
    if (!selectedIssue) return;
    await act(async () => {
      const updated = await api<Issue>(`/api/v1/issues/${selectedIssue.id}/assignment`, { method: 'PATCH', body: JSON.stringify({ responderMembershipId: memberId || null }) });
      setSelectedIssue(updated); setNotice('Responder assignment saved.'); await refreshIssues();
    });
  }

  async function createCommunity(name: string, type: string) {
    await act(async () => {
      await api('/api/v1/communities', { method: 'POST', body: JSON.stringify({ name, type }) });
      setNotice('Community created. You are its coordinator.'); await loadWorkspace(); setView('home');
    });
  }

  async function acceptInvite(code: string) {
    await act(async () => {
      await api('/api/v1/invitations/accept', { method: 'POST', body: JSON.stringify({ code }) });
      await loadWorkspace(); setView('home');
    });
  }

  async function createInvite(role: 'resident' | 'responder') {
    if (!community) return;
    await act(async () => {
      const result = await api<{ invitationCode: string }>(`/api/v1/communities/${community.id}/invitations`, { method: 'POST', body: JSON.stringify({ role, expiresInHours: 72 }) });
      await navigator.clipboard?.writeText(result.invitationCode).catch(() => undefined);
      setNotice(`Invite code: ${result.invitationCode} — copy it before leaving this screen.`);
    });
  }

  const currentRole = community?.role;
  const visibleIssues = useMemo(() => issues, [issues]);

  if (!user) return <AuthScreen onLogin={signIn} busy={busy} error={error} />;

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => { setView('home'); setSelectedIssue(null); }} aria-label="Case Story home"><span className="brand-mark">cs</span><span>case story</span></button>
      <div className="topbar-right">
        {community && <span className="community-pill"><span className="community-dot" />{community.name}</span>}
        <div className="account-menu">
          <span className="avatar">{user.email.slice(0, 1).toUpperCase()}</span><span className="account-email">{user.email}</span>
          <button className="quiet-button" onClick={() => void signOut()}>Sign out</button>
        </div>
      </div>
    </header>

    {(error || notice) && <div className={`global-message ${error ? 'is-error' : 'is-notice'}`} role={error ? 'alert' : 'status'}>{error || notice}<button onClick={() => { setError(''); setNotice(''); }} aria-label="Dismiss">×</button></div>}
    {busy && <div className="busy-line" />}

    {!community || view === 'community'
      ? <CommunitySetup onCreate={createCommunity} onAccept={acceptInvite} busy={busy} />
      : view === 'report' || view === 'review'
        ? <ReportFlow draft={draft} setDraft={setDraft} step={view} setStep={setView} onShare={shareIssue} busy={busy} onCancel={() => setView('home')} />
        : view === 'detail' && selectedIssue
          ? <IssueDetail issue={selectedIssue} role={currentRole!} members={members} busy={busy} onBack={() => setView('home')} onAssign={assignResponder} onStatus={updateStatus} />
          : <Workspace user={user} community={community} communities={communities} issues={visibleIssues} busy={busy} onReport={() => { setDraft({ category: 'water_supply', title: '', description: '', location: '', language: 'Hinglish' }); setView('report'); }} onOpen={openIssue} onCreateInvite={createInvite} />}
  </div>;
}

function AuthScreen({ onLogin, busy, error }: { onLogin: (email: string, password: string) => void; busy: boolean; error: string }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [localError, setLocalError] = useState('');
  const [working, setWorking] = useState(false);
  const message = localError || error;
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setWorking(true); setLocalError('');
    try {
      if (mode === 'signup') {
        const result = await api<{ user: User }>('/api/v1/auth/signup', { method: 'POST', body: JSON.stringify({ email, password }) });
        onLogin(result.user.email, password);
      } else onLogin(email, password);
    } catch (e) { setLocalError(e instanceof Error ? e.message : 'Could not sign in.'); }
    finally { setWorking(false); }
  };

  return <main className="auth-layout">
    <section className="auth-story">
      <div className="brand auth-brand"><span className="brand-mark">cs</span><span>case story</span></div>
      <div className="story-copy"><div className="mitra-orbit"><div className="mitra-face"><span className="hair"/><span className="eye left"/><span className="eye right"/><span className="smile"/></div><span className="sparkle">✦</span></div>
        <p className="eyebrow">A shared issue desk</p><h1>Tell your community.<br /><em>Stay in the loop.</em></h1>
        <p>Speak in Hindi, Hinglish, or English. Your team follows the same issue through to resolution.</p>
      </div>
      <div className="auth-footnote"><span className="tiny-lock">◈</span> Your report is shared with your community team only after you confirm.</div>
    </section>
    <section className="auth-panel">
      <div className="auth-card">
        <div className="mobile-brand brand"><span className="brand-mark">cs</span><span>case story</span></div>
        <p className="eyebrow">Welcome to your community</p><h2>{mode === 'login' ? 'Sign in' : 'Create your account'}</h2>
        <p className="muted">{mode === 'login' ? 'Pick up where your community left off.' : 'A simple place to report and follow shared issues.'}</p>
        <form onSubmit={(e) => void submit(e)} className="form-stack">
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" /></label>
          <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="At least 10 characters" /></label>
          {message && <p className="form-error" role="alert">{message}</p>}
          <button className="primary-button full-button" disabled={busy || working}>{working || busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <span>→</span></button>
        </form>
        <p className="switch-mode">{mode === 'login' ? 'New to Case Story?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setLocalError(''); }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
        <div className="demo-divider"><span>or explore the demo</span></div>
        <div className="demo-login-list">{demoAccounts.map((account) => <button key={account.role} className="demo-login" onClick={() => onLogin(account.email, 'case-story-demo')} disabled={busy}><span className={`role-dot ${account.role}`} /><span>{account.label}</span><small>Open demo</small><b>↗</b></button>)}</div>
        <p className="demo-hint">Local demo password: <code>case-story-demo</code></p>
      </div>
    </section>
  </main>;
}

function CommunitySetup({ onCreate, onAccept, busy }: { onCreate: (name: string, type: string) => void; onAccept: (code: string) => void; busy: boolean }) {
  const [tab, setTab] = useState<'create' | 'join'>('create'); const [name, setName] = useState(''); const [type, setType] = useState('apartment_society'); const [code, setCode] = useState('');
  return <main className="narrow-page setup-page"><p className="eyebrow">Your community workspace</p><h1>Where do you belong?</h1><p className="muted">Create a shared issue desk, or join one with an invitation code.</p>
    <div className="segmented"><button className={tab === 'create' ? 'active' : ''} onClick={() => setTab('create')}>Create community</button><button className={tab === 'join' ? 'active' : ''} onClick={() => setTab('join')}>Join with a code</button></div>
    {tab === 'create' ? <form className="panel form-stack" onSubmit={(e) => { e.preventDefault(); onCreate(name, type); }}><label>Community name<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} placeholder="e.g. Shanti Apartments" /></label><label>Community type<select value={type} onChange={(e) => setType(e.target.value)}><option value="apartment_society">Apartment society</option><option value="housing_group">Housing group</option><option value="village_community">Village community</option></select></label><button className="primary-button" disabled={busy}>Create workspace <span>→</span></button><p className="micro-note">You’ll be the first coordinator. Invite residents and responders next.</p></form> : <form className="panel form-stack" onSubmit={(e) => { e.preventDefault(); onAccept(code); }}><label>Invitation code<input value={code} onChange={(e) => setCode(e.target.value)} required placeholder="Paste your community code" /></label><button className="primary-button" disabled={busy}>Join community <span>→</span></button></form>}
  </main>;
}

function Workspace({ user, community, communities, issues, busy, onReport, onOpen, onCreateInvite }: { user: User; community: Community; communities: Community[]; issues: Issue[]; busy: boolean; onReport: () => void; onOpen: (id: string) => void; onCreateInvite: (role: 'resident' | 'responder') => void }) {
  const role = community.role;
  const title = role === 'resident' ? 'Your community, in the loop.' : role === 'coordinator' ? 'The team issue desk.' : 'Your assigned work.';
  const intro = role === 'resident' ? 'Tell Mitra what needs attention. You’ll review the details before they reach your team.' : role === 'coordinator' ? 'A clear queue for the things your community needs to take care of.' : 'Updates you post here are visible to the resident who reported the issue.';
  return <main className="workspace-page page-width">
    <div className="workspace-heading"><div><p className="eyebrow">{role === 'resident' ? 'Good to have you here' : role === 'coordinator' ? 'Coordinator workspace' : 'Responder workspace'}</p><h1>{title}</h1><p className="muted">{intro}</p></div>{role === 'resident' && <button className="primary-button report-button" onClick={onReport}><span className="mic-icon">◖</span> Tell Mitra what happened</button>}</div>
    {role === 'coordinator' && <div className="queue-toolbar"><div className="queue-label"><span className="queue-mark">▤</span><div><strong>Community queue</strong><small>{issues.length} {issues.length === 1 ? 'issue' : 'issues'} to follow</small></div></div><div className="invite-actions"><button className="secondary-button" onClick={() => onCreateInvite('resident')} disabled={busy}>＋ Invite resident</button><button className="secondary-button" onClick={() => onCreateInvite('responder')} disabled={busy}>＋ Invite responder</button></div></div>}
    {role !== 'resident' && <div className="filter-bar"><span className="filter-current">All issues</span><span className="subtle-filter">Open <b>{issues.filter((item) => item.status !== 'resolved').length}</b></span><span className="subtle-filter">Resolved <b>{issues.filter((item) => item.status === 'resolved').length}</b></span></div>}
    {issues.length ? <div className="issue-list">{issues.map((issue) => <button className="issue-row" key={issue.id} onClick={() => onOpen(issue.id)}><span className={`issue-symbol ${issue.status === 'resolved' ? 'resolved' : ''}`}>{issue.category === 'water_supply' ? '≈' : '⌁'}</span><span className="issue-row-main"><strong>{issue.title}</strong><small>{issue.location} <span>·</span> Updated {formatRelative(issue.updatedAt)}</small></span><span className={`status-pill ${issue.status}`}>{statusLabel[issue.status]}</span><span className="row-arrow">→</span></button>)}</div> : <div className="empty-state"><div className="empty-art"><span className="empty-sun"/><span className="empty-bowl">⌁</span></div><p className="eyebrow">A fresh start</p><h2>{role === 'resident' ? 'Nothing to follow just yet.' : 'Your queue is clear for now.'}</h2><p>{role === 'resident' ? 'If something around your community needs attention, Mitra is ready to listen.' : 'New community reports will show up here once a resident shares them.'}</p>{role === 'resident' && <button className="text-action" onClick={onReport}>Tell Mitra about an issue <span>→</span></button>}</div>}
    <footer className="workspace-footer"><span>Private to {community.name}</span><span>{communities.length > 1 ? 'Switch community' : 'Same issue. One shared history.'}</span></footer>
  </main>;
}

function ReportFlow({ draft, setDraft, step, setStep, onShare, busy, onCancel }: { draft: Draft; setDraft: (draft: Draft) => void; step: View; setStep: (step: View) => void; onShare: () => void; busy: boolean; onCancel: () => void }) {
  const [consented, setConsented] = useState(false); const [listening, setListening] = useState(false); const [voiceError, setVoiceError] = useState('');
  const [correction, setCorrection] = useState('');
  const recognizerRef = useRef<SpeechRecognitionLike | null>(null);
  const SpeechRecognitionCtor = (window as Window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition
    ?? (window as Window & { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;
  const speechAvailable = Boolean(SpeechRecognitionCtor);
  const update = <K extends keyof Draft,>(key: K, value: Draft[K]) => setDraft({ ...draft, [key]: value });

  const startListening = () => {
    setVoiceError('');
    if (!consented) { setVoiceError('Please confirm the microphone note before listening.'); return; }
    if (!SpeechRecognitionCtor) { setVoiceError('Speech recognition is not available in this browser. Type your report below.'); return; }
    const recognizer = new SpeechRecognitionCtor();
    recognizerRef.current = recognizer;
    recognizer.lang = draft.language === 'Hindi' ? 'hi-IN' : 'en-IN'; recognizer.interimResults = false; recognizer.maxAlternatives = 1;
    recognizer.onresult = (event) => update('description', `${draft.description}${draft.description ? ' ' : ''}${event.results[0][0].transcript}`);
    recognizer.onerror = () => { setVoiceError('I couldn’t catch that. Try again or type the detail.'); setListening(false); };
    recognizer.onend = () => setListening(false);
    setListening(true); recognizer.start();
  };

  const readBack = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const text = `${draft.title || 'Community issue'}. ${draft.description}. Location: ${draft.location}.`;
    const utterance = new SpeechSynthesisUtterance(text); utterance.lang = draft.language === 'Hindi' ? 'hi-IN' : 'en-IN'; window.speechSynthesis.speak(utterance);
  };

  const review = (event: FormEvent) => { event.preventDefault(); if (draft.description.trim().length < 4) { setVoiceError('Add a few words about what happened.'); return; } setVoiceError(''); setStep('review'); };
  const applyCorrection = () => {
    const revised = correction.trim();
    if (!revised) return;
    const description = /\bkal\b/i.test(draft.description)
      ? draft.description.replace(/\bkal\b/gi, revised)
      : `${draft.description} ${revised}`;
    update('description', description); setCorrection('');
  };

  return <main className="report-page page-width">
    <div className="flow-top"><button className="back-button" onClick={step === 'review' ? () => setStep('report') : onCancel}>← <span>{step === 'review' ? 'Back to report' : 'Back to home'}</span></button><div className="step-indicator"><span className={step === 'report' ? 'current' : 'done'}>1</span><i/><span className={step === 'review' ? 'current' : ''}>2</span></div></div>
    {step === 'report' ? <div className="report-grid"><section className="mitra-card"><div className="mitra-orbit small-orbit"><div className="mitra-face"><span className="hair"/><span className="eye left"/><span className="eye right"/><span className="smile"/></div><span className="sparkle">✦</span></div><p className="eyebrow">I’m listening</p><h1>What needs<br />attention?</h1><p>Say it your way. You can review and correct everything before sharing.</p><div className="language-select"><label htmlFor="language-choice">I’ll speak in</label><select id="language-choice" value={draft.language} onChange={(e) => update('language', e.target.value as Language)}><option>Hinglish</option><option>Hindi</option><option>English</option></select></div></section>
        <form className="report-form" onSubmit={review}><div className="form-heading"><p className="eyebrow">Your report</p><h2>Tell me a little more</h2><p className="muted">A few details help your team find the right place.</p></div>
          <label>What happened?<span className="field-hint">Speak or type. Your words stay here until you share.</span><textarea rows={4} maxLength={1200} value={draft.description} onChange={(e) => update('description', e.target.value)} placeholder="For example: Hamare parking area mein paani leak ho raha hai…" /></label>
          <div className="voice-control"><button type="button" className={`voice-button ${listening ? 'listening' : ''}`} onClick={listening ? () => { recognizerRef.current?.stop(); setListening(false); } : startListening} disabled={!speechAvailable && !consented}><span className="mic-icon">◖</span>{listening ? 'Stop listening' : 'Speak now'}</button><span>{speechAvailable ? 'Hindi, Hinglish, or English' : 'Speech isn’t available here'}</span></div>
          <label className="consent-line"><input type="checkbox" checked={consented} onChange={(e) => setConsented(e.target.checked)} /><span>Before listening, I understand this browser may send speech to its recognition service. Case Story does not store microphone audio.</span></label>
          {voiceError && <p className="form-error" role="alert">{voiceError}</p>}
          <div className="form-divider"/>
          <label>Issue type<select value={draft.category} onChange={(e) => update('category', e.target.value)}>{categories.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <label>Building, area, or nearby landmark<input value={draft.location} onChange={(e) => update('location', e.target.value)} required maxLength={180} placeholder="e.g. Parking area, near Block B" /></label>
          <label>Give it a short title<input value={draft.title} onChange={(e) => update('title', e.target.value)} required minLength={4} maxLength={120} placeholder="e.g. Water leak in parking area" /></label>
          <button className="primary-button full-button" disabled={busy}>Review with Mitra <span>→</span></button>
          <button type="button" className="example-button" onClick={() => setDraft({ category: 'water_supply', title: 'Water leak in the parking area', description: 'Hamare parking area mein paani leak ho raha hai. Yeh kal se shuru hua.', location: 'Parking area, near Block B', language: 'Hinglish' })}>Fill the demo example</button>
        </form></div>
    : <div className="review-wrap"><div className="review-heading"><p className="eyebrow">A careful read-back</p><h1>Did I get it right?</h1><p>Listen, read, and make any corrections. Nothing is shared until you confirm.</p></div><div className="review-card"><div className="review-card-head"><span className="review-icon">◌</span><div><small>{categoryLabel(draft.category)}</small><strong>{draft.title || 'Your community issue'}</strong></div><span className="review-status">Private draft</span></div><div className="review-copy"><p>{draft.description || 'Your report will appear here.'}</p><div className="location-chip">⌖ &nbsp;{draft.location || 'Add a location'}</div></div><div className="review-actions"><button className="secondary-button" onClick={readBack}>▷ &nbsp;Hear this summary</button><div className="correction-box"><input aria-label="Correct the start date" value={correction} onChange={(e) => setCorrection(e.target.value)} placeholder="Correct the date, e.g. parso" /><button className="text-action" onClick={applyCorrection}>Update</button></div></div></div><div className="share-confirm"><span className="confirm-check">✓</span><p><strong>When you share, the coordinator and assigned community team can see this issue.</strong><br />Other residents won’t see your report.</p></div><div className="review-footer"><button className="back-button" onClick={() => setStep('report')}>← Edit details</button><button className="primary-button" onClick={onShare} disabled={busy}>Share with my community team <span>→</span></button></div></div>}
  </main>;
}

function IssueDetail({ issue, role, members, busy, onBack, onAssign, onStatus }: { issue: Issue; role: Role; members: TeamMember[]; busy: boolean; onBack: () => void; onAssign: (id: string) => void; onStatus: (status: Issue['status'], message: string) => void }) {
  const [message, setMessage] = useState('');
  const nextStatus = role === 'responder' ? 'resolved' : issue.status === 'submitted' ? 'acknowledged' : 'in_progress';
  const defaultMessage = nextStatus === 'resolved' ? 'The parking area leak has been repaired. Thank you for reporting it.' : nextStatus === 'in_progress' ? 'Maintenance is checking the water line today.' : 'We’ve received this report and will assign the right person.';
  return <main className="detail-page page-width"><button className="back-button" onClick={onBack}>← <span>{role === 'resident' ? 'Your issues' : 'Issue queue'}</span></button><div className="detail-layout"><article className="detail-main"><div className="detail-heading"><span className={`issue-symbol large ${issue.status === 'resolved' ? 'resolved' : ''}`}>≈</span><div><p className="eyebrow">{categoryLabel(issue.category)} · {formatDate(issue.createdAt)}</p><h1>{issue.title}</h1><p className="muted">⌖ &nbsp;{issue.location}</p></div><span className={`status-pill ${issue.status}`}>{statusLabel[issue.status]}</span></div><div className="detail-description"><p className="eyebrow">What was reported</p><p>{issue.description}</p></div><section className="timeline-section"><div className="section-title"><div><p className="eyebrow">One shared history</p><h2>Updates</h2></div><span className="history-lock">◈ Private to the community team and reporter</span></div><div className="timeline">{(issue.events ?? []).map((event) => <div className="timeline-item" key={event.id}><span className={`timeline-dot ${event.type === 'status_changed' && event.newStatus === 'resolved' ? 'resolved' : ''}`}/><div className="timeline-entry"><div className="timeline-meta"><strong>{eventLabel(event, role)}</strong><time>{formatDateTime(event.createdAt)}</time></div>{event.message && <p>{event.message}</p>}{event.type === 'status_changed' && event.newStatus && <span className={`status-pill compact ${event.newStatus}`}>{statusLabel[event.newStatus]}</span>}</div></div>)}</div></section></article>
    <aside className="detail-aside"><div className="aside-card"><p className="eyebrow">Issue status</p><div className="current-status"><span className={`status-dot ${issue.status}`}/><strong>{statusLabel[issue.status]}</strong></div><p className="aside-copy">{issue.status === 'resolved' ? 'This issue has been marked resolved by the team.' : role === 'resident' ? 'You’ll see each team update here.' : 'Status changes are added to the resident-visible timeline.'}</p>{issue.assignedResponderMembershipId && <div className="assigned-chip"><span className="avatar small-avatar">M</span><span><small>Assigned to</small><strong>Maintenance</strong></span></div>}</div>
      {role === 'coordinator' && issue.status !== 'resolved' && <div className="aside-card coordinator-actions"><p className="eyebrow">Coordinator actions</p><label>Assign to<select value={issue.assignedResponderMembershipId ?? ''} onChange={(e) => onAssign(e.target.value)} disabled={busy}><option value="">Choose a responder</option>{members.map((member) => <option key={member.id} value={member.id}>{member.label}</option>)}</select></label><label>Update for the resident<textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={defaultMessage}/></label><button className="primary-button full-button" disabled={busy || !issue.assignedResponderMembershipId} onClick={() => onStatus(nextStatus, message || defaultMessage)}>{nextStatus === 'acknowledged' ? 'Acknowledge issue' : 'Post progress update'} <span>→</span></button><p className="micro-note">The update will appear in the resident’s history.</p></div>}
      {role === 'responder' && issue.status !== 'resolved' && <div className="aside-card coordinator-actions"><p className="eyebrow">Your update</p><label>Completion note<textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={defaultMessage}/></label><button className="primary-button full-button" disabled={busy} onClick={() => onStatus('resolved', message || defaultMessage)}>Mark as resolved <span>✓</span></button><p className="micro-note">The resident will see this note in their timeline.</p></div>}
      {role === 'resident' && issue.status !== 'resolved' && <div className="aside-card reassurance"><span>◈</span><p>Your report is visible to your coordinator and assigned team. Other residents can’t see it.</p></div>}
      {role === 'resident' && issue.status === 'resolved' && <div className="aside-card resolved-card"><span className="resolved-check">✓</span><p><strong>That’s one less thing to worry about.</strong><br/>Your community team marked this issue resolved.</p></div>}
    </aside></div></main>;
}

interface SpeechRecognitionLike { lang: string; interimResults: boolean; maxAlternatives: number; onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onerror: () => void; onend: () => void; start: () => void; stop: () => void; }

function categoryLabel(category: string) { return categories.find(([key]) => key === category)?.[1] ?? 'Community issue'; }
function formatDate(value: string) { return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
function formatDateTime(value: string) { return new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); }
function formatRelative(value: string) { const hours = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3600000)); return hours < 1 ? 'just now' : hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`; }
function eventLabel(event: NonNullable<Issue['events']>[number], role: Role) {
  if (event.type === 'created') return role === 'resident' ? 'You shared this issue' : 'Resident shared an issue';
  if (event.type === 'assignment_changed') return 'Coordinator updated the assignment';
  if (event.type === 'status_changed') return event.newStatus === 'resolved' ? 'Responder marked this resolved' : event.actorRole === 'coordinator' ? 'Coordinator posted an update' : 'Responder posted an update';
  return event.actorRole === 'resident' ? 'Resident replied' : 'Team posted an update';
}

export default App;
