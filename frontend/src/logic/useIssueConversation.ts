// Talks through waiting issues with a worker or resident and saves what they confirm.
import { useRef, useState } from 'react';
import { talkAboutIssues } from '../crud/voice';
import { languageCodeOf, type IssueConversationState, type ReportLanguage, type SpokenUpdate } from '../models';
import { readLanguage, saveLanguage } from '../storage/languageStorage';
import { useVoiceLoop, type VoiceReply } from './useVoiceLoop';

interface IssueConversationOptions {
  communityId: string;
  speaker: 'resident' | 'worker';
  issueId: string | null;
  startTalking: boolean;
  onSave: (update: SpokenUpdate) => Promise<boolean>;
}

export function useIssueConversation({ communityId, speaker, issueId, startTalking, onSave }: IssueConversationOptions) {
  const [language, setLanguage] = useState<ReportLanguage>(readLanguage);
  const [finished, setFinished] = useState(false);
  const [state, setState] = useState<IssueConversationState>({
    issueId, finishedIssueIds: [], expects: 'update', status: null, message: '',
  });
  const latestState = useRef(state);

  const voice = useVoiceLoop({
    languageCode: languageCodeOf(language), speaker, startTalking,
    expectsShortAnswer: state.expects === 'fixed' || state.expects === 'confirmation', onWords: replyTo,
  });

  function changeLanguage(nextLanguage: ReportLanguage) {
    setLanguage(nextLanguage);
    saveLanguage(nextLanguage);
  }

  async function replyTo(text: string): Promise<VoiceReply> {
    const turn = await talkAboutIssues(communityId, text, languageCodeOf(language), latestState.current);
    const reply = { text: turn.reply, languageCode: turn.languageCode };
    const { update } = turn;
    if (turn.action !== 'save' || !update) {
      showState(turn.state);
      setFinished(turn.action === 'stop');
      return turn.action === 'stop' ? { ...reply, finish: async () => 'stop' } : reply;
    }
    return {
      ...reply,
      finish: async () => {
        // Stay on this issue when saving fails, so the speaker can say yes again.
        if (!await onSave(update)) return 'stop';
        showState(turn.state);
        return 'continue';
      },
    };
  }

  function showState(nextState: IssueConversationState) {
    latestState.current = nextState;
    setState(nextState);
  }

  return { voice, state, finished, language, changeLanguage };
}
