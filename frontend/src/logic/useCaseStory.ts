// Coordinates frontend session, community, issue, and report state.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import * as authCrud from '../crud/auth';
import * as communityCrud from '../crud/communities';
import * as issueCrud from '../crud/issues';
import type { Community, InvitationPreview, Issue, IssueCategory, IssuePriority, IssueStatus, ReportCheck, ReportDraft, ReportStep, SpokenUpdate, TeamMember, User } from '../models';
import { allowSound } from './speak';
import { readLanguage, saveLanguage } from '../storage/languageStorage';
import { clearReportDraft, readReportDraft, saveReportDraft } from '../storage/reportDraftStorage';

const refreshIntervalMs = 4000;

function createDraft(): ReportDraft {
  return {
    category: 'other',
    title: '',
    description: '',
    location: '',
    startedOn: '',
    language: readLanguage(),
  };
}

export function useCaseStory() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [community, setCommunity] = useState<Community | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [draft, setDraft] = useState<ReportDraft>(createDraft);
  const [reportStep, setReportStepState] = useState<ReportStep>('report');
  const [reportCheck, setReportCheck] = useState<ReportCheck | null>(null);
  const [draftStorageReady, setDraftStorageReady] = useState(false);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invitationPreview, setInvitationPreview] = useState<InvitationPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const actionVersion = useRef(0);

  // Use the same language the next time this person talks with Mitra.
  useEffect(() => saveLanguage(draft.language), [draft.language]);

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
      setDraft(createDraft());
      setReportStepState('report');
      return null;
    }

    setIssues(await issueCrud.listIssues(activeCommunity.id));
    setMembers(activeCommunity.role === 'coordinator'
      ? await communityCrud.listTeamMembers(activeCommunity.id)
      : []);
    const savedDraft = readReportDraft(activeUser.id, activeCommunity.id);
    setDraft(savedDraft?.draft ?? createDraft());
    setReportStepState(savedDraft?.step ?? 'report');
    setDraftStorageReady(true);
    return activeCommunity;
  }, []);

  useEffect(() => {
    void loadWorkspace().catch(() => setUser(null)).finally(() => setSessionReady(true));
  }, [loadWorkspace]);

  // Keep every open screen current so residents and the team see each other's updates.
  useEffect(() => {
    if (!user || !community) return;
    const communityId = community.id;
    const issueId = selectedIssue?.id;
    let stopped = false;
    let loading = false;

    async function refresh() {
      if (loading || document.hidden) return;
      loading = true;
      const version = actionVersion.current;
      try {
        const [nextIssues, nextIssue] = await Promise.all([
          issueCrud.listIssues(communityId),
          issueId ? issueCrud.getIssue(issueId) : null,
        ]);
        // Ignore a slow refresh that began before the user's latest action.
        if (stopped || version !== actionVersion.current) return;
        setIssues(nextIssues);
        if (nextIssue) setSelectedIssue(nextIssue);
      } catch {
        // Keep showing the last loaded data and try again on the next refresh.
      } finally {
        loading = false;
      }
    }

    const timer = window.setInterval(() => void refresh(), refreshIntervalMs);
    const refreshNow = () => void refresh();
    document.addEventListener('visibilitychange', refreshNow);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshNow);
    };
  }, [user?.id, community?.id, selectedIssue?.id]);

  async function act(work: () => Promise<void>): Promise<boolean> {
    actionVersion.current += 1;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await work();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong.');
      return false;
    } finally {
      actionVersion.current += 1;
      setBusy(false);
    }
  }

  async function openWorkspace(nextUser: User) {
    const activeCommunity = await loadWorkspace(nextUser);
    navigate(activeCommunity ? '/issues' : '/community', { replace: true });
  }

  async function signIn(email: string, password: string) {
    await act(async () => {
      const result = await authCrud.signIn(email, password);
      await openWorkspace(result.user);
    });
  }

  async function signUp(email: string, password: string) {
    await act(async () => {
      const result = await authCrud.signUp(email, password);
      await openWorkspace(result.user);
    });
  }

  async function signOut() {
    await act(async () => {
      await authCrud.signOut();
      if (user) clearReportDraft(user.id);
      setUser(null);
      setCommunity(null);
      setReportCheck(null);
      setDraft(createDraft());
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
      setDraft(createDraft());
      setReportStepState('report');
      setReportCheck(null);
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
        ? await communityCrud.listTeamMembers(issue.communityId, issue.category)
        : []);
    });
  }

  async function reviewReport() {
    if (!community) return;
    await act(async () => {
      // Review still works when suggestions are unavailable.
      const check = await issueCrud.checkReport(community.id, draft).catch(() => null);
      if (check && !check.isClear) {
        throw new Error('I didn’t understand that. Please say what is wrong and where it is.');
      }
      if (check) setDraft(fillDraft(draft, reportCheck, check));
      setReportCheck(check);
      setReportStep('review');
    });
  }

  async function joinSimilarIssue(issueId: string, report = draft) {
    await act(async () => {
      const issue = await issueCrud.joinIssue(issueId, report);
      finishReport(issue, 'You will see every update to this issue here.');
      await refreshIssues();
    });
  }

  function finishReport(issue: Issue, message: string) {
    if (user) clearReportDraft(user.id);
    setDraft(createDraft());
    setReportStepState('report');
    setReportCheck(null);
    setSelectedIssue(issue);
    setNotice(message);
    navigate(`/issues/${issue.id}`);
  }

  async function shareIssue(report = draft) {
    if (!community) return;
    await act(async () => {
      const result = await issueCrud.createIssue(community.id, report);
      finishReport(result.issue, 'Your issue was shared with the community team.');
      await refreshIssues();
    });
  }

  function clearReport() {
    setDraft(createDraft());
    setReportCheck(null);
    setReportStepState('report');
    navigate('/issues/new');
  }

  async function updateStatus(status: IssueStatus, message: string) {
    if (!selectedIssue) return false;
    return act(async () => {
      setSelectedIssue(await issueCrud.updateIssueStatus(selectedIssue.id, status, message));
      setNotice('The issue timeline has been updated.');
      await refreshIssues();
    });
  }

  async function postIssueUpdate(message: string) {
    if (!selectedIssue) return false;
    return act(async () => {
      setSelectedIssue(await issueCrud.addIssueUpdate(selectedIssue.id, message));
      setNotice('Your update was added to the issue history.');
      await refreshIssues();
    });
  }

  async function confirmFixed() {
    if (!selectedIssue) return;
    await act(async () => {
      setSelectedIssue(await issueCrud.confirmIssueFixed(selectedIssue.id));
      setNotice('Thank you. Your team knows the problem is fixed.');
      await refreshIssues();
    });
  }

  async function saveSpokenUpdate({ issueId, status, message }: SpokenUpdate) {
    return act(async () => {
      if (status === 'confirmed') await issueCrud.confirmIssueFixed(issueId);
      else if (status) await issueCrud.updateIssueStatus(issueId, status, message);
      else await issueCrud.addIssueUpdate(issueId, message);
      await refreshIssues();
    });
  }

  // Start with one issue when its page is open, or with the most important one.
  function talkAboutIssues(issueId: string | null = null) {
    allowSound();
    setSelectedIssue(null);
    navigate('/issues/talk', { state: { startTalking: true, issueId } });
  }

  async function assignResponder(memberId: string) {
    if (!selectedIssue) return;
    await act(async () => {
      setSelectedIssue(await issueCrud.assignIssue(selectedIssue.id, memberId || null));
      setMembers(await communityCrud.listTeamMembers(selectedIssue.communityId, selectedIssue.category));
      setNotice('Responder assignment saved.');
      await refreshIssues();
    });
  }

  async function changePriority(priority: IssuePriority) {
    if (!selectedIssue) return;
    await act(async () => {
      setSelectedIssue(await issueCrud.changeIssuePriority(selectedIssue.id, priority));
      setNotice('Issue priority saved.');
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

  async function createInvite(role: 'resident' | 'responder', specialty: IssueCategory | null = null) {
    if (!community) return;
    await act(async () => {
      const result = await communityCrud.createInvitation(community.id, role, specialty);
      await navigator.clipboard?.writeText(result.invitationCode).catch(() => undefined);
      setNotice(`Invite code: ${result.invitationCode} — copy it before leaving this screen.`);
    });
  }

  function startReport() {
    allowSound();
    if (isEmptyDraft(draft)) {
      setDraft(createDraft());
      setReportStepState('report');
      navigate('/issues/new', { state: { startTalking: true } });
      return;
    }
    navigate(reportStep === 'review' ? '/issues/new/review' : '/issues/new', { state: { startTalking: true } });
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
    // Session and messages
    user, sessionReady, busy, error, notice, signIn, signUp, signOut, goHome, dismissMessage,
    // Community and team
    communities, community, members, invitationPreview, switchCommunity, createCommunity, acceptInvite, previewInvite, createInvite,
    // Issues
    issues, selectedIssue, openIssue, loadIssue, updateStatus, postIssueUpdate, confirmFixed, assignResponder, changePriority,
    saveSpokenUpdate, talkAboutIssues,
    // Report
    draft, setDraft, reportStep, setReportStep, reportCheck, reportInProgress: !isEmptyDraft(draft),
    startReport, reviewReport, shareIssue, joinSimilarIssue, clearReport,
  };
}

// Fill gaps from the latest speech, but keep anything the resident wrote or chose.
function fillDraft(draft: ReportDraft, previous: ReportCheck | null, next: ReportCheck): ReportDraft {
  const categoryUntouched = draft.category === 'other' || draft.category === previous?.category;
  const locationUntouched = !draft.location.trim() || draft.location === previous?.location;
  const dateUntouched = !draft.startedOn || draft.startedOn === previous?.startedOn;
  return {
    ...draft,
    category: categoryUntouched ? next.category : draft.category,
    location: locationUntouched ? next.location ?? '' : draft.location,
    startedOn: dateUntouched ? next.startedOn ?? '' : draft.startedOn,
  };
}

function isEmptyDraft(draft: ReportDraft) {
  return !draft.description.trim()
    && !draft.title.trim()
    && !draft.location.trim()
    && !draft.startedOn
    && draft.category === 'other';
}

export type CaseStory = ReturnType<typeof useCaseStory>;
