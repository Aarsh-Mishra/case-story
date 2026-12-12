// Defines application routes and the shared navigation shell.
import { useEffect } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router';
import { AuthScreen } from '../pages/auth/AuthScreen';
import { CommunitySetup } from '../pages/communities/CommunitySetup';
import { IssueDetail } from '../pages/issues/IssueDetail';
import { Workspace } from '../pages/issues/Workspace';
import { LandingPage } from '../pages/public/LandingPage';
import { ProfilePage } from '../pages/profile/ProfilePage';
import { ResidentReportFlow } from '../pages/voice-intake/ResidentReportFlow';
import { HomeLink } from '../components/navigation/HomeLink';
import { ProfileLink } from '../components/navigation/ProfileLink';
import { PageContainer } from '../components/ui/PageContainer';
import { useCaseStory } from '../logic/useCaseStory';
import type { Role } from '../models';

type Story = ReturnType<typeof useCaseStory>;

export default function AppRouter() {
  const story = useCaseStory();
  if (!story.sessionReady) {
    return <PageContainer width="form" className="py-20 text-sm text-case-muted">Opening your community workspace…</PageContainer>;
  }

  if (!story.user) {
    return <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<AuthScreen initialMode="login" onLogin={story.signIn} onSignup={story.signUp} busy={story.busy} error={story.error} />} />
      <Route path="/signup" element={<AuthScreen initialMode="signup" onLogin={story.signIn} onSignup={story.signUp} busy={story.busy} error={story.error} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>;
  }

  return (
    <div className="min-h-screen bg-case-canvas font-sans text-case-ink antialiased">
      <TopBar story={story} />
      <GlobalMessage story={story} />
      <AppRoutes story={story} />
    </div>
  );
}

function AppRoutes({ story }: { story: Story }) {
  if (!story.community) {
    return <Routes>
      <Route path="/profile" element={<ProfilePage user={story.user!} community={null} />} />
      <Route path="*" element={<CommunitySetup onCreate={story.createCommunity} onPreview={story.previewInvite} onAccept={story.acceptInvite} invitationPreview={story.invitationPreview} busy={story.busy} />} />
    </Routes>;
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/issues" replace />} />
      <Route path="/login" element={<Navigate to="/issues" replace />} />
      <Route path="/signup" element={<Navigate to="/issues" replace />} />
      <Route path="/community" element={<Navigate to="/issues" replace />} />
      <Route path="/profile" element={<ProfilePage user={story.user!} community={story.community} />} />
      <Route path="/issues" element={<Workspace
        community={story.community}
        issues={story.issues}
        busy={story.busy}
        reportInProgress={story.reportInProgress}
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
        onClearTranscript={story.clearTranscript}
        check={story.reportCheck}
        onReview={story.reviewReport}
        onJoin={story.joinSimilarIssue}
        onOpenIssue={story.openIssue}
        busy={story.busy}
      />} />
      <Route path="/issues/new/review" element={<ResidentReportFlow
        draft={story.draft}
        setDraft={story.setDraft}
        step="review"
        setStep={story.setReportStep}
        onShare={story.shareIssue}
        onClearTranscript={story.clearTranscript}
        check={story.reportCheck}
        onReview={story.reviewReport}
        onJoin={story.joinSimilarIssue}
        onOpenIssue={story.openIssue}
        busy={story.busy}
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
    return <PageContainer width="form" className="py-20">
      {story.busy
        ? <p className="text-sm text-case-muted">Loading issue…</p>
        : <h1 className="text-2xl font-semibold">Issue not available</h1>}
    </PageContainer>;
  }

  return <IssueDetail
    issue={issue}
    role={role}
    members={story.members}
    busy={story.busy}
    onAssign={story.assignResponder}
    onPriority={story.changePriority}
    onStatus={story.updateStatus}
    onMessage={story.postIssueUpdate}
  />;
}

function TopBar({ story }: { story: Story }) {
  const email = story.user?.email;
  if (!email) return null;

  return (
    <header className="border-b border-case-line bg-case-paper">
      <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5 font-bold tracking-tight text-case-ink">
          <span className="grid h-8 w-8 place-items-center rounded-xl rounded-bl-sm bg-case-coral text-xs text-white">ab</span>
          <span>apni baat</span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-5">
          <HomeLink to="/issues" />
          <ProfileLink email={email} />
          {story.community && (story.communities.length > 1
            ? <label className="flex items-center rounded-full bg-orange-50 px-2 py-2 text-xs text-case-ink"><span className="mr-2 h-2 w-2 rounded-full bg-case-sage" /><select
              className="max-w-16 rounded bg-transparent text-xs outline-none focus-visible:ring-2 focus-visible:ring-case-coral sm:max-w-48"
              aria-label="Switch community"
              value={story.community.id}
              onChange={(event) => void story.switchCommunity(event.target.value)}
              disabled={story.busy}
            >{story.communities.map((community) => <option key={community.id} value={community.id}>{community.name}</option>)}</select></label>
            : <span className="max-w-20 truncate rounded-full bg-orange-50 px-2 py-2 text-[11px] sm:max-w-none sm:px-3 sm:text-xs">{story.community.name}</span>)}
          <button className="rounded-lg px-2 py-2 text-xs font-semibold text-case-muted transition duration-150 hover:bg-case-canvas hover:text-case-ink active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral motion-reduce:transform-none motion-reduce:transition-none sm:px-3 sm:text-sm" onClick={() => void story.signOut()}>Sign out</button>
        </div>
      </div>
    </header>
  );
}

function GlobalMessage({ story }: { story: Story }) {
  const message = story.error || story.notice;
  if (!message) return null;

  const isError = Boolean(story.error);
  return <div className={`mx-auto mt-4 flex w-[calc(100%-2rem)] max-w-6xl items-center justify-between rounded-xl border px-4 py-3 text-sm ${isError ? 'border-red-200 bg-red-50 text-red-900' : 'border-green-200 bg-green-50 text-green-900'}`} role={isError ? 'alert' : 'status'}>
    {message}<button className="ml-3 rounded-lg px-2 py-1 text-lg transition duration-150 hover:bg-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral motion-reduce:transition-none" onClick={story.dismissMessage} aria-label="Dismiss">×</button>
  </div>;
}
