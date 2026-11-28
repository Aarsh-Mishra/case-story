import { useEffect } from 'react';
import { Link, Navigate, Route, Routes, useParams } from 'react-router';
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
  if (!story.sessionReady) {
    return <main className="mx-auto max-w-lg px-5 py-20 text-sm text-case-muted">Opening your community workspace…</main>;
  }

  if (!story.user) {
    return <AuthScreen onLogin={story.signIn} onSignup={story.signUp} busy={story.busy} error={story.error} />;
  }

  return (
    <div className="min-h-screen bg-case-canvas text-case-ink">
      <TopBar story={story} />
      <GlobalMessage story={story} />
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
    return <main className="mx-auto max-w-lg px-5 py-20">
      {story.busy
        ? <p className="text-sm text-case-muted">Loading issue…</p>
        : <><h1 className="text-2xl font-semibold">Issue not available</h1><button className="mt-4 text-sm font-semibold text-green-800" onClick={story.goHome}>Back to your issues →</button></>}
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
    <header className="flex min-h-16 items-center justify-between border-b border-case-line bg-case-paper px-4 sm:px-7">
      <Link className="flex items-center gap-2.5 font-bold tracking-tight text-case-ink" to="/issues" aria-label="Case Story home">
        <span className="grid h-8 w-8 place-items-center rounded-xl rounded-bl-sm bg-case-coral text-xs text-white">cs</span>
        <span>case story</span>
      </Link>
      <div className="flex items-center gap-2 sm:gap-5">
        {story.community && (story.communities.length > 1
          ? <label className="flex items-center rounded-full bg-orange-50 px-2 py-2 text-xs text-case-ink"><span className="mr-2 h-2 w-2 rounded-full bg-case-sage" /><select
            className="max-w-32 bg-transparent text-xs outline-none sm:max-w-48"
            aria-label="Switch community"
            value={story.community.id}
            onChange={(event) => void story.switchCommunity(event.target.value)}
            disabled={story.busy}
          >{story.communities.map((community) => <option key={community.id} value={community.id}>{community.name}</option>)}</select></label>
          : <span className="max-w-32 truncate rounded-full bg-orange-50 px-3 py-2 text-xs sm:max-w-none">{story.community.name}</span>)}
        <div className="flex items-center gap-2 text-xs text-case-muted">
          <span className="hidden max-w-48 truncate sm:inline">{email}</span>
          <button className="px-1 py-2 font-semibold hover:text-case-ink" onClick={() => void story.signOut()}>Sign out</button>
        </div>
      </div>
    </header>
  );
}

function GlobalMessage({ story }: { story: Story }) {
  const message = story.error || story.notice;
  if (!message) return null;

  const isError = Boolean(story.error);
  return <div className={`fixed left-1/2 top-20 z-20 flex w-[min(600px,calc(100%-2rem))] -translate-x-1/2 items-center justify-between rounded-lg border px-4 py-3 text-sm shadow-lg ${isError ? 'border-red-200 bg-red-50 text-red-900' : 'border-green-200 bg-green-50 text-green-900'}`} role={isError ? 'alert' : 'status'}>
    {message}<button className="ml-3 text-lg" onClick={story.dismissMessage} aria-label="Dismiss">×</button>
  </div>;
}
