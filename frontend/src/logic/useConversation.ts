// Keeps the report up to date while a resident talks with Mitra.
import { useRef, useState } from 'react';
import { takeTurn } from '../crud/voice';
import { languageCodeOf, type ConversationState, type LanguageCode, type ReportDraft, type SimilarIssue } from '../models';
import { useVoiceLoop, type VoiceReply } from './useVoiceLoop';

interface ConversationOptions {
  communityId: string;
  draft: ReportDraft;
  setDraft: (draft: ReportDraft) => void;
  startTalking: boolean;
  onShare: (draft: ReportDraft) => Promise<void>;
  onJoin: (issueId: string, draft: ReportDraft) => Promise<void>;
  onCancel: () => void;
}

type ConversationProgress = Omit<ConversationState, 'draft'>;

const newProgress: ConversationProgress = {
  expects: 'problem',
  priority: 'normal',
  priorityReason: null,
  locationSkipped: false,
  declinedIssueId: null,
};

export function useConversation({ communityId, draft, setDraft, startTalking, onShare, onJoin, onCancel }: ConversationOptions) {
  const [progress, setProgress] = useState(newProgress);
  const [similarIssue, setSimilarIssue] = useState<SimilarIssue | null>(null);
  const latest = useRef({ draft, progress });
  latest.current.draft = draft;

  const voice = useVoiceLoop({
    languageCode: languageCodeOf(draft.language), speaker: 'resident', startTalking,
    expectsShortAnswer: progress.expects !== 'problem', onWords: replyTo,
  });

  async function replyTo(text: string, spokenLanguage: LanguageCode | null): Promise<VoiceReply> {
    const { draft: currentDraft, progress: currentProgress } = latest.current;
    // Follow the resident's language while they describe the problem. Short answers are unreliable.
    const languageCode = currentProgress.expects === 'problem' && spokenLanguage || languageCodeOf(currentDraft.language);
    const turn = await takeTurn(communityId, text, languageCode, { ...currentProgress, draft: currentDraft });

    const { draft: nextDraft, ...nextProgress } = turn.state;
    latest.current = { draft: nextDraft, progress: nextProgress };
    setDraft(nextDraft);
    setProgress(nextProgress);
    setSimilarIssue(turn.similarIssue);

    const reply = { text: turn.reply, languageCode: turn.languageCode };
    if (turn.action === 'listen') return reply;
    return {
      ...reply,
      finish: async () => {
        if (turn.action === 'share') await onShare(nextDraft);
        else if (turn.action === 'join' && turn.similarIssue) await onJoin(turn.similarIssue.id, nextDraft);
        else reset();
        return 'stop';
      },
    };
  }

  function reset() {
    voice.clear();
    latest.current.progress = newProgress;
    setProgress(newProgress);
    setSimilarIssue(null);
    onCancel();
  }

  return { voice, progress, similarIssue, reset };
}
