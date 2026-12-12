// Defines application routes and the shared navigation shell.
import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router';
import { AuthScreen } from '../pages/auth/AuthScreen';
import { CommunitySetup } from '../pages/communities/CommunitySetup';
import { IssueConversation } from '../pages/issues/IssueConversation';
import { IssueDetail } from '../pages/issues/IssueDetail';
import { Workspace } from '../pages/issues/Workspace';
import { LandingPage } from '../pages/public/LandingPage';
import { ProfilePage } from '../pages/profile/ProfilePage';
import { ReportConversation } from '../pages/voice-intake/ReportConversation';
import { ReportReview } from '../pages/voice-intake/ReportReview';
import { BrandLink } from '../components/navigation/BrandLink';
import { HomeLink } from '../components/navigation/HomeLink';
import { ProfileLink } from '../components/navigation/ProfileLink';
import { PageContainer } from '../components/ui/PageContainer';
import { interactiveRowClassName } from '../components/ui/Surface';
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
        onTalk={() => story.talkAboutIssues()}
      />} />
      <Route path="/issues/new" element={<ReportConversation
        communityId={story.community.id}
        draft={story.draft}
        setDraft={story.setDraft}
        busy={story.busy}
        onShare={story.shareIssue}
        onJoin={story.joinSimilarIssue}
        onReview={story.reviewReport}
        onClear={story.clearReport}
      />} />
      <Route path="/issues/new/review" element={<ReportReview
        draft={story.draft}
        setDraft={story.setDraft}
        check={story.reportCheck}
        busy={story.busy}
        onBack={() => story.setReportStep('report')}
        onShare={story.shareIssue}
        onJoin={story.joinSimilarIssue}
        onOpenIssue={story.openIssue}
      />} />
      <Route path="/issues/talk" element={story.community.role === 'coordinator' ? <Navigate to="/issues" replace /> : <IssueConversation
        communityId={story.community.id}
        role={story.community.role}
        busy={story.busy}
        onSave={story.saveSpokenUpdate}
        onDone={story.goHome}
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
    onConfirm={story.confirmFixed}
    onTalk={() => story.talkAboutIssues(issue.id)}
  />;
}

function TopBar({ story }: { story: Story }) {
  const email = story.user?.email;
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setMenuOpen(false), [pathname]);
  if (!email) return null;

  return (
    <header className="border-b border-case-line bg-case-paper">
      <div className="mx-auto flex min-h-14 w-full max-w-6xl flex-wrap items-center justify-between px-4 sm:min-h-16 sm:px-6">
        <BrandLink />
        <button type="button" className={`grid h-11 w-11 place-items-center rounded-lg sm:hidden ${interactiveRowClassName}`} aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d={menuOpen ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16'} />
          </svg>
        </button>
        <nav className={`${menuOpen ? 'flex' : 'hidden'} w-full items-center gap-2 border-t border-case-line py-3 sm:flex sm:w-auto sm:gap-5 sm:border-0 sm:py-0`} aria-label="Main">
          <HomeLink to="/issues" />
          <ProfileLink email={email} />
          {story.community && (story.communities.length > 1
            ? <label className="flex items-center rounded-full bg-orange-50 px-2 py-2 text-xs text-case-ink"><span className="mr-2 h-2 w-2 rounded-full bg-case-sage" /><select
              className="max-w-32 rounded bg-transparent text-xs outline-none focus-visible:ring-2 focus-visible:ring-case-coral sm:max-w-48"
              aria-label="Switch community"
              value={story.community.id}
              onChange={(event) => void story.switchCommunity(event.target.value)}
              disabled={story.busy}
            >{story.communities.map((community) => <option key={community.id} value={community.id}>{community.name}</option>)}</select></label>
            : <span className="min-w-0 truncate rounded-full bg-orange-50 px-3 py-2 text-xs sm:max-w-none">{story.community.name}</span>)}
          <button className="ml-auto shrink-0 rounded-lg px-2 py-2 text-sm font-semibold text-case-muted transition duration-150 hover:bg-case-canvas hover:text-case-ink active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral motion-reduce:transform-none motion-reduce:transition-none sm:ml-0 sm:px-3" onClick={() => void story.signOut()}>Sign out</button>
        </nav>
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
