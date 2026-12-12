// Runs Mitra's spoken loop: listen, get a reply, speak it, and listen again.
import { useEffect, useRef, useState } from 'react';
import { isVoiceServiceAvailable } from '../crud/voice';
import type { LanguageCode } from '../models';
import { canListenWithBrowser, canRecord, listenWithBrowser, listenWithRecording, type Listening } from './listen';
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
  onWords: (text: string, spokenLanguage: LanguageCode | null) => Promise<VoiceReply>;
}

export function useVoiceLoop(options: VoiceLoopOptions) {
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [problem, setProblem] = useState('');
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
    setSpeaking(false);
    setPhase('listening');
    const recording = useService.current && canRecord();
    try {
      const nextListening = recording ? await listenWithRecording(setSpeaking) : listenWithBrowser(latest.current.languageCode);
      if (current !== action.current) {
        nextListening.cancel();
        return;
      }
      listening.current = nextListening;
      const result = await nextListening.heard;
      if (current !== action.current) return;
      listening.current = null;
      if (result.text) {
        await answer(result.text, result.languageCode);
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

  async function answer(text: string, spokenLanguage: LanguageCode | null = null) {
    const current = startAction();
    setProblem('');
    setPhase('thinking');
    if (text) addMessage(latest.current.speaker, text);

    try {
      const reply = await latest.current.onWords(text, spokenLanguage);
      if (current !== action.current) return;
      addMessage('mitra', reply.text);
      setPhase('speaking');
      await speak(reply.text, reply.languageCode, useService.current);
      if (current !== action.current) return;

      const next = reply.finish ? await reply.finish() : 'listen';
      if (current !== action.current) return;
      if (next === 'continue') await answer('');
      else if (next === 'listen' && handsFree.current) await listen(current);
      else setPhase('idle');
    } catch {
      if (current !== action.current) return;
      setProblem('I can’t reply right now. Your words are saved. Check your connection and try again.');
      setPhase('idle');
    }
  }

  function addMessage(speaker: VoiceMessage['speaker'], text: string) {
    setMessages((current) => [...current, { speaker, text }]);
  }

  function clear() {
    startAction();
    setMessages([]);
    setProblem('');
    setPhase('idle');
  }

  return {
    phase, messages, speaking, problem, pressMicrophone, clear,
    chooseAnswer: (text: string) => void answer(text),
    sendText: (text: string) => {
      handsFree.current = false;
      void answer(text);
    },
  };
}

export type VoiceLoop = ReturnType<typeof useVoiceLoop>;
