// Runs the spoken conversation between a resident and Mitra.
import { useEffect, useRef, useState } from 'react';
import { isVoiceServiceAvailable, takeTurn } from '../crud/voice';
import { languageCodeOf, type ConversationState, type LanguageCode, type ReportDraft, type SimilarIssue } from '../models';
import { canListenWithBrowser, canRecord, listenWithBrowser, listenWithRecording, type Listening } from './listen';
import { allowSound, speak, stopSpeaking } from './speak';

export type ConversationPhase = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface ConversationMessage {
  speaker: 'mitra' | 'resident';
  text: string;
}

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
  const [phase, setPhase] = useState<ConversationPhase>('idle');
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [progress, setProgress] = useState(newProgress);
  const [similarIssue, setSimilarIssue] = useState<SimilarIssue | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [problem, setProblem] = useState('');
  const latest = useRef({ draft, progress });
  // Each new action takes the next number, so replies to older actions are ignored.
  const action = useRef(0);
  const listening = useRef<Listening | null>(null);
  const useService = useRef(false);

  latest.current.draft = draft;

  useEffect(() => {
    const current = action.current;
    void isVoiceServiceAvailable()
      .then((available) => { useService.current = available; })
      .catch(() => undefined)
      .then(() => {
        // After a reload the browser blocks sound, so wait for the resident to tap.
        const canPlaySound = navigator.userActivation?.hasBeenActive ?? false;
        if (startTalking && canPlaySound && current === action.current) void answer('', true);
      });
    return () => { startAction(); };
  }, []);

  function startAction() {
    action.current += 1;
    listening.current?.cancel();
    listening.current = null;
    stopSpeaking();
    return action.current;
  }

  function pressMicrophone() {
    if (phase === 'listening') {
      listening.current?.finish();
      return;
    }
    allowSound();
    if (messages.length) void listen(startAction());
    else void answer('', true);
  }

  async function listen(current: number) {
    setProblem('');
    setSpeaking(false);
    setPhase('listening');
    const recording = useService.current && canRecord();
    try {
      const languageCode = languageCodeOf(latest.current.draft.language);
      const nextListening = recording ? await listenWithRecording(setSpeaking) : listenWithBrowser(languageCode);
      if (current !== action.current) {
        nextListening.cancel();
        return;
      }
      listening.current = nextListening;
      const result = await nextListening.heard;
      if (current !== action.current) return;
      listening.current = null;
      if (result.text) {
        await answer(result.text, true, result.languageCode);
        return;
      }
      stopListening('I didn’t hear anything. Tap the microphone to try again, or type below.');
    } catch (cause) {
      if (current !== action.current) return;
      if (cause instanceof DOMException && cause.name === 'NotAllowedError') {
        stopListening('Allow the microphone in your browser, or type below.');
      } else if (recording && canListenWithBrowser()) {
        // Continue with the browser when the speech service fails.
        useService.current = false;
        stopListening('I missed that. Tap the microphone and say it once more.');
      } else {
        stopListening('I can’t listen right now. You can type below.');
      }
    }
  }

  function stopListening(message: string) {
    listening.current = null;
    setProblem(message);
    setPhase('idle');
  }

  async function answer(text: string, keepListening: boolean, spokenLanguage: LanguageCode | null = null) {
    const current = startAction();
    const { draft: currentDraft, progress: currentProgress } = latest.current;
    // Follow the resident's language while they describe the problem. Short answers are unreliable.
    const languageCode = currentProgress.expects === 'problem' && spokenLanguage || languageCodeOf(currentDraft.language);
    setProblem('');
    setPhase('thinking');
    if (text) addMessage('resident', text);

    try {
      const turn = await takeTurn(communityId, text, languageCode, { ...currentProgress, draft: currentDraft });
      if (current !== action.current) return;
      const { draft: nextDraft, ...nextProgress } = turn.state;
      latest.current = { draft: nextDraft, progress: nextProgress };
      setDraft(nextDraft);
      setProgress(nextProgress);
      setSimilarIssue(turn.similarIssue);
      addMessage('mitra', turn.reply);

      setPhase('speaking');
      await speak(turn.reply, turn.languageCode, useService.current);
      if (current !== action.current) return;
      if (turn.action === 'share') await onShare(nextDraft);
      else if (turn.action === 'join' && turn.similarIssue) await onJoin(turn.similarIssue.id, nextDraft);
      else if (turn.action === 'cancel') reset();
      else if (keepListening) return await listen(current);
      setPhase('idle');
    } catch {
      if (current !== action.current) return;
      setProblem('I can’t reply right now. Your words are saved. Check your connection and try again.');
      setPhase('idle');
    }
  }

  function addMessage(speaker: ConversationMessage['speaker'], text: string) {
    setMessages((current) => [...current, { speaker, text }]);
  }

  function reset() {
    startAction();
    latest.current.progress = newProgress;
    setMessages([]);
    setProgress(newProgress);
    setSimilarIssue(null);
    setProblem('');
    setPhase('idle');
    onCancel();
  }

  return {
    phase, messages, progress, similarIssue, speaking, problem, pressMicrophone, reset,
    sendText: (text: string) => void answer(text, false),
  };
}
