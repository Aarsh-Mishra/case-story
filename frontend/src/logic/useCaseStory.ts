// Coordinates frontend session, community, issue, and report state.
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import * as authCrud from '../crud/auth';
import * as communityCrud from '../crud/communities';
import * as issueCrud from '../crud/issues';
import type { Community, InvitationPreview, Issue, IssueStatus, ReportDraft, ReportStep, TeamMember, User } from '../models';
import { clearReportDraft, readReportDraft, saveReportDraft } from '../storage/reportDraftStorage';

const emptyDraft: ReportDraft = {
  category: 'other',
  title: '',
  description: '',
  location: '',
  startedOn: '',
  language: 'English',
};

export function useCaseStory() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [community, setCommunity] = useState<Community | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [draft, setDraft] = useState<ReportDraft>(emptyDraft);
  const [reportStep, setReportStepState] = useState<ReportStep>('report');
  const [draftStorageReady, setDraftStorageReady] = useState(false);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invitationPreview, setInvitationPreview] = useState<InvitationPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!draftStorageReady || !user || !community) return;
    if (isEmptyDraft(draft)) {
      clearReportDraft(user.id);
    } else {
      saveReportDraft(user.id, community.id, draft, reportStep);
    }
  }, [draft, reportStep, draftStorageReady, user?.id, community?.id]);

  const loadWorkspace = useCallback(async (nextUser?: User) => {
    setDraftStorageReady(false);
    const session = await authCrud.getSession();
    const activeUser = nextUser ?? session.user;
    const list = session.memberships.map((item) => ({
      id: item.communityId,
      name: item.communityName,
      type: item.communityType,
      role: item.role,
    }));
    const activeCommunity = list[0] ?? null;

    setUser(activeUser);
    setCommunities(list);
    setCommunity(activeCommunity);

    if (!activeCommunity) {
      setIssues([]);
      setMembers([]);
      setDraft(emptyDraft);
      setReportStepState('report');
      return null;
    }

    setIssues(await issueCrud.listIssues(activeCommunity.id));
    setMembers(activeCommunity.role === 'coordinator'
      ? await communityCrud.listTeamMembers(activeCommunity.id)
      : []);
    const savedDraft = readReportDraft(activeUser.id, activeCommunity.id);
    setDraft(savedDraft?.draft ?? emptyDraft);
    setReportStepState(savedDraft?.step ?? 'report');
    setDraftStorageReady(true);
    return activeCommunity;
  }, []);

  useEffect(() => {
    void loadWorkspace().catch(() => setUser(null)).finally(() => setSessionReady(true));
  }, [loadWorkspace]);

  async function act(work: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await work();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  async function signIn(email: string, password: string) {
    await act(async () => {
      const result = await authCrud.signIn(email, password);
      const activeCommunity = await loadWorkspace(result.user);
      navigate(activeCommunity ? '/issues' : '/community', { replace: true });
    });
  }

  async function signUp(email: string, password: string) {
    await act(async () => {
      const result = await authCrud.signUp(email, password);
      const activeCommunity = await loadWorkspace(result.user);
      navigate(activeCommunity ? '/issues' : '/community', { replace: true });
    });
  }

  async function signOut() {
    await act(async () => {
      await authCrud.signOut();
      if (user) clearReportDraft(user.id);
      setUser(null);
      setCommunity(null);
      setDraft(emptyDraft);
      setReportStepState('report');
      setDraftStorageReady(false);
      navigate('/', { replace: true });
    });
  }

  async function refreshIssues() {
    if (community) setIssues(await issueCrud.listIssues(community.id));
  }

  async function switchCommunity(communityId: string) {
    const nextCommunity = communities.find((item) => item.id === communityId);
    if (!nextCommunity || nextCommunity.id === community?.id) return;

    await act(async () => {
      const nextIssues = await issueCrud.listIssues(nextCommunity.id);
      const nextMembers = nextCommunity.role === 'coordinator'
        ? await communityCrud.listTeamMembers(nextCommunity.id)
        : [];

      if (user) clearReportDraft(user.id);
      setDraft(emptyDraft);
      setReportStepState('report');
      setCommunity(nextCommunity);
      setSelectedIssue(null);
      setIssues(nextIssues);
      setMembers(nextMembers);
      setDraftStorageReady(true);
      navigate('/issues', { replace: true });
      setNotice(`Switched to ${nextCommunity.name}.`);
    });
  }

  function openIssue(id: string) {
    navigate(`/issues/${id}`);
  }

  async function loadIssue(id: string) {
    await act(async () => {
      const issue = await issueCrud.getIssue(id);
      setSelectedIssue(issue);
      setMembers(community?.role === 'coordinator'
        ? await communityCrud.listTeamMembers(issue.communityId)
        : []);
    });
  }

  async function shareIssue() {
    if (!community) return;
    await act(async () => {
      const result = await issueCrud.createIssue(community.id, draft);
      if (user) clearReportDraft(user.id);
      setDraft(emptyDraft);
      setReportStepState('report');
      setNotice('Your issue was shared with the community team.');
      setSelectedIssue(await issueCrud.getIssue(result.issue.id));
      navigate(`/issues/${result.issue.id}`);
      await refreshIssues();
    });
  }

  function clearTranscript() {
    setDraft((current) => ({ ...current, description: '' }));
    setReportStepState('report');
    navigate('/issues/new');
  }

  async function updateStatus(status: IssueStatus, message: string) {
    if (!selectedIssue) return;
    await act(async () => {
      setSelectedIssue(await issueCrud.updateIssueStatus(selectedIssue.id, status, message));
      setNotice('The issue timeline has been updated.');
      await refreshIssues();
    });
  }

  async function postIssueUpdate(message: string) {
    if (!selectedIssue) return;
    await act(async () => {
      setSelectedIssue(await issueCrud.addIssueUpdate(selectedIssue.id, message));
      setNotice('Your update was added to the issue history.');
      await refreshIssues();
    });
  }

  async function assignResponder(memberId: string) {
    if (!selectedIssue) return;
    await act(async () => {
      setSelectedIssue(await issueCrud.assignIssue(selectedIssue.id, memberId || null));
      setNotice('Responder assignment saved.');
      await refreshIssues();
    });
  }

  async function createCommunity(name: string, type: string) {
    await act(async () => {
      await communityCrud.createCommunity(name, type);
      setNotice('Community created. You are its coordinator.');
      await loadWorkspace();
      navigate('/issues');
    });
  }

  async function acceptInvite(code: string) {
    await act(async () => {
      await communityCrud.acceptInvitation(code);
      setInvitationPreview(null);
      await loadWorkspace();
      navigate('/issues');
    });
  }

  async function previewInvite(code: string) {
    setInvitationPreview(null);
    await act(async () => {
      setInvitationPreview(await communityCrud.previewInvitation(code));
    });
  }

  async function createInvite(role: 'resident' | 'responder') {
    if (!community) return;
    await act(async () => {
      const result = await communityCrud.createInvitation(community.id, role);
      await navigator.clipboard?.writeText(result.invitationCode).catch(() => undefined);
      setNotice(`Invite code: ${result.invitationCode} — copy it before leaving this screen.`);
    });
  }

  function startReport() {
    if (isEmptyDraft(draft)) {
      setDraft(emptyDraft);
      setReportStepState('report');
      navigate('/issues/new');
      return;
    }
    navigate(reportStep === 'review' ? '/issues/new/review' : '/issues/new');
  }

  function goHome() {
    setSelectedIssue(null);
    navigate('/issues');
  }

  function setReportStep(step: ReportStep) {
    setReportStepState(step);
    navigate(step === 'review' ? '/issues/new/review' : '/issues/new');
  }

  function dismissMessage() {
    setError('');
    setNotice('');
  }

  return {
    user, communities, community, issues, selectedIssue, draft, setDraft, members, invitationPreview, sessionReady,
    busy, error, notice, signIn, signUp, signOut, switchCommunity, openIssue, loadIssue, shareIssue, updateStatus, postIssueUpdate,
    assignResponder, createCommunity, acceptInvite, previewInvite, createInvite, startReport, clearTranscript, goHome,
    dismissMessage, setReportStep,
    reportStep,
    reportInProgress: !isEmptyDraft(draft),
  };
}

function isEmptyDraft(draft: ReportDraft) {
  return !draft.description.trim()
    && !draft.title.trim()
    && !draft.location.trim()
    && !draft.startedOn
    && draft.category === 'other'
    && draft.language === 'English';
}

export type CaseStory = ReturnType<typeof useCaseStory>;
