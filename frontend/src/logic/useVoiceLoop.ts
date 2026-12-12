// Runs Mitra's spoken loop: listen, get a reply, speak it, and listen again.
import { useEffect, useRef, useState } from 'react';
import { ConnectionError } from '../crud/api';
import { isVoiceServiceAvailable, transcribe } from '../crud/voice';
import type { Heard, LanguageCode } from '../models';
import { canListenWithBrowser, canRecord, listenWithBrowser, listenWithRecording, type Listening, type Speech } from './listen';
import { allowSound, speak, stopSpeaking } from './speak';

export type VoicePhase = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface VoiceMessage {
  speaker: 'mitra' | 'resident' | 'worker';
  text: string;
}

export interface VoiceReply {
  text: string;
  languageCode: LanguageCode;
  // Runs after the reply is spoken. Return 'continue' to ask for Mitra's next question.
  finish?: () => Promise<'continue' | 'stop'>;
}

interface VoiceLoopOptions {
  languageCode: LanguageCode;
  speaker: 'resident' | 'worker';
  startTalking: boolean;
  // A word like "नहीं" is too short to detect its language, so the speech service is told which one to expect.
  expectsShortAnswer: boolean;
  onWords: (text: string, spokenLanguage: LanguageCode | null) => Promise<VoiceReply>;
}

export function useVoiceLoop(options: VoiceLoopOptions) {
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [problem, setProblem] = useState('');
  const [retry, setRetry] = useState<(() => void) | null>(null);
  // Each new action takes the next number, so replies to older actions are ignored.
  const action = useRef(0);
  const listening = useRef<Listening | null>(null);
  const useService = useRef(false);
  // Typing turns this off so the microphone never opens by surprise.
  const handsFree = useRef(false);
  const latest = useRef(options);
  latest.current = options;

  useEffect(() => {
    const current = action.current;
    void isVoiceServiceAvailable()
      .then((available) => { useService.current = available; })
      .catch(() => undefined)
      .then(() => {
        // After a reload the browser blocks sound, so wait for a tap.
        const canPlaySound = navigator.userActivation?.hasBeenActive ?? false;
        if (options.startTalking && canPlaySound && current === action.current) {
          handsFree.current = true;
          void answer('');
        }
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
    handsFree.current = true;
    if (messages.length) void listen(startAction());
    else void answer('');
  }

  async function listen(current: number) {
    setProblem('');
    setRetry(null);
    setSpeaking(false);
    setPhase('listening');
    try {
      const nextListening = useService.current && canRecord()
        ? await listenWithRecording(setSpeaking)
        : listenWithBrowser(latest.current.languageCode);
      if (current !== action.current) {
        nextListening.cancel();
        return;
      }
      listening.current = nextListening;
      const speech = await nextListening.speech;
      if (current !== action.current) return;
      listening.current = null;
      await understand(speech, current);
    } catch (cause) {
      if (current !== action.current) return;
      pause(cause instanceof DOMException && cause.name === 'NotAllowedError'
        ? 'Allow the microphone in your browser, or type below.'
        : 'I can’t listen right now. You can type below.');
    }
  }

  async function understand(speech: Speech, current: number) {
    setPhase('thinking');
    const { expectsShortAnswer, languageCode } = latest.current;
    let heard: Heard;
    try {
      heard = 'audio' in speech ? await transcribe(speech.audio, expectsShortAnswer ? languageCode : null) : { text: speech.text, languageCode: null };
    } catch (cause) {
      if (current !== action.current) return;
      if (cause instanceof ConnectionError) {
        pause('The connection is slow or lost. I kept your recording.', () => void understand(speech, startAction()));
      } else if (canListenWithBrowser()) {
        // Continue with the browser when the speech service fails.
        useService.current = false;
        pause('I missed that. Tap the microphone and say it once more.');
      } else {
        pause('I can’t understand speech right now. You can type below.');
      }
      return;
    }
    if (current !== action.current) return;
    if (heard.text) await answer(heard.text, heard.languageCode);
    else pause('I didn’t hear anything. Tap the microphone to try again, or type below.');
  }

  function pause(message: string, tryAgain: (() => void) | null = null) {
    listening.current = null;
    setProblem(message);
    setRetry(() => tryAgain);
    setPhase('idle');
  }

  async function answer(text: string, spokenLanguage: LanguageCode | null = null) {
    if (text) addMessage(latest.current.speaker, text);
    await reply(text, spokenLanguage);
  }

  async function reply(text: string, spokenLanguage: LanguageCode | null) {
    const current = startAction();
    setProblem('');
    setRetry(null);
    setPhase('thinking');
    try {
      const nextReply = await latest.current.onWords(text, spokenLanguage);
      if (current !== action.current) return;
      addMessage('mitra', nextReply.text);
      setPhase('speaking');
      await speak(nextReply.text, nextReply.languageCode, useService.current);
      if (current !== action.current) return;

      const next = nextReply.finish ? await nextReply.finish() : 'listen';
      if (current !== action.current) return;
      if (next === 'continue') await answer('');
      else if (next === 'listen' && handsFree.current) await listen(current);
      else setPhase('idle');
    } catch {
      if (current !== action.current) return;
      pause('I can’t reply right now. Your words are safe.', () => void reply(text, spokenLanguage));
    }
  }

  function addMessage(speaker: VoiceMessage['speaker'], text: string) {
    setMessages((current) => [...current, { speaker, text }]);
  }

  function clear() {
    startAction();
    setMessages([]);
    setProblem('');
    setRetry(null);
    setPhase('idle');
  }

  return {
    phase, messages, speaking, problem, retry, pressMicrophone, clear,
    chooseAnswer: (text: string) => void answer(text),
    sendText: (text: string) => {
      handsFree.current = false;
      void answer(text);
    },
  };
}

export type VoiceLoop = ReturnType<typeof useVoiceLoop>;
