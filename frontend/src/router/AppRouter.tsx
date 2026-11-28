import { useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useParams } from 'react-router';
import { AuthScreen } from '../pages/auth/AuthScreen';
import { CommunitySetup } from '../pages/communities/CommunitySetup';
import { IssueDetail } from '../pages/issues/IssueDetail';
import { Workspace } from '../pages/issues/Workspace';
import { ResidentReportFlow } from '../pages/voice-intake/ResidentReportFlow';
import { useCaseStory } from '../logic/useCaseStory';
import type { Role } from '../models';

type Story = ReturnType<typeof useCaseStory>;

export default function AppRouter() {
  const story = useCaseStory();
  const { pathname } = useLocation();

  if (!story.sessionReady) {
    return <main className="narrow-page setup-page"><p className="muted">Opening your community workspace…</p></main>;
  }

  if (!story.user) {
    return <AuthScreen onLogin={story.signIn} onSignup={story.signUp} busy={story.busy} error={story.error} />;
  }

  const shellClass = pathname.startsWith('/issues/new')
    ? 'app-shell resident-flow-shell'
    : 'app-shell';

  return (
    <div className={shellClass}>
      <TopBar story={story} />
      <GlobalMessage story={story} />
      {story.busy && <div className="busy-line" />}
      <AppRoutes story={story} />
    </div>
  );
}

function AppRoutes({ story }: { story: Story }) {
  if (!story.community) {
    return <CommunitySetup onCreate={story.createCommunity} onAccept={story.acceptInvite} busy={story.busy} />;
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/issues" replace />} />
      <Route path="/login" element={<Navigate to="/issues" replace />} />
      <Route path="/community" element={<Navigate to="/issues" replace />} />
      <Route path="/issues" element={<Workspace
        community={story.community}
        issues={story.issues}
        busy={story.busy}
        onReport={story.startReport}
        onOpen={story.openIssue}
        onCreateInvite={story.createInvite}
      />} />
      <Route path="/issues/new" element={<ResidentReportFlow
        draft={story.draft}
        setDraft={story.setDraft}
        step="report"
        setStep={story.setReportStep}
        onShare={story.shareIssue}
        busy={story.busy}
        onCancel={story.goHome}
      />} />
      <Route path="/issues/new/review" element={<ResidentReportFlow
        draft={story.draft}
        setDraft={story.setDraft}
        step="review"
        setStep={story.setReportStep}
        onShare={story.shareIssue}
        busy={story.busy}
        onCancel={story.goHome}
      />} />
      <Route path="/issues/:issueId" element={<IssueRoute story={story} role={story.community.role} />} />
      <Route path="*" element={<Navigate to="/issues" replace />} />
    </Routes>
  );
}

function IssueRoute({ story, role }: { story: Story; role: Role }) {
  const { issueId } = useParams();
  const issue = story.selectedIssue?.id === issueId ? story.selectedIssue : null;

  useEffect(() => {
    if (issueId && !issue) void story.loadIssue(issueId);
  }, [issueId]);

  if (!issue) {
    return <main className="narrow-page setup-page">
      {story.busy
        ? <p className="muted">Loading issue…</p>
        : <><h1>Issue not available</h1><button className="text-action" onClick={story.goHome}>Back to your issues <span>→</span></button></>}
    </main>;
  }

  return <IssueDetail
    issue={issue}
    role={role}
    members={story.members}
    busy={story.busy}
    onBack={story.goHome}
    onAssign={story.assignResponder}
    onStatus={story.updateStatus}
    onMessage={story.postIssueUpdate}
  />;
}

function TopBar({ story }: { story: Story }) {
  const email = story.user?.email;
  if (!email) return null;

  return (
    <header className="topbar">
      <Link className="brand" to="/issues" aria-label="Case Story home">
        <span className="brand-mark">cs</span>
        <span>case story</span>
      </Link>
      <div className="topbar-right">
        {story.community && (story.communities.length > 1
          ? <label className="community-pill"><span className="community-dot" /><select
            className="community-switcher"
            aria-label="Switch community"
            value={story.community.id}
            onChange={(event) => void story.switchCommunity(event.target.value)}
            disabled={story.busy}
          >{story.communities.map((community) => <option key={community.id} value={community.id}>{community.name}</option>)}</select></label>
          : <span className="community-pill"><span className="community-dot" />{story.community.name}</span>)}
        <div className="account-menu">
          <span className="avatar">{email[0].toUpperCase()}</span>
          <span className="account-email">{email}</span>
          <button className="quiet-button" onClick={() => void story.signOut()}>Sign out</button>
        </div>
      </div>
    </header>
  );
}

function GlobalMessage({ story }: { story: Story }) {
  const message = story.error || story.notice;
  if (!message) return null;

  const isError = Boolean(story.error);
  return <div className={`global-message ${isError ? 'is-error' : 'is-notice'}`} role={isError ? 'alert' : 'status'}>
    {message}<button onClick={story.dismissMessage} aria-label="Dismiss">×</button>
  </div>;
}
