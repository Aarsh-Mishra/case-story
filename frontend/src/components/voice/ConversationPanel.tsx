// Shows a spoken conversation with Mitra and its microphone, buttons, and text box.
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { languages, type ReportLanguage } from '../../models';
import type { VoiceLoop, VoicePhase } from '../../logic/useVoiceLoop';
import { Button } from '../ui/Button';
import { inputClassName, Surface } from '../ui/Surface';

interface ConversationPanelProps {
  title: string;
  introduction: string;
  voice: VoiceLoop;
  language: ReportLanguage;
  onLanguage: (language: ReportLanguage) => void;
  busy: boolean;
  // Shows buttons when Mitra asks a yes-or-no question.
  yesOrNo: { yes: string; no: string } | null;
  children?: ReactNode;
}

const microphoneLabel: Record<VoicePhase, string> = {
  idle: 'Start speaking',
  listening: 'Done speaking',
  thinking: 'Thinking…',
  speaking: 'Tap to reply',
};

export function ConversationPanel({ title, introduction, voice, language, onLanguage, busy, yesOrNo, children }: ConversationPanelProps) {
  const { phase, messages, speaking, problem } = voice;
  const [typedText, setTypedText] = useState('');
  const lastMessage = useRef<HTMLLIElement>(null);
  const waiting = busy || phase === 'thinking';

  useEffect(() => {
    lastMessage.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [messages.length]);

  const sendTypedText = (event: FormEvent) => {
    event.preventDefault();
    if (!typedText.trim()) return;
    voice.sendText(typedText.trim());
    setTypedText('');
  };

  return <Surface as="section" className="p-4 sm:p-7">
    <div className="flex items-center gap-3">
      <img className="h-12 w-12 rounded-full object-cover object-top" src="/mitra.webp" alt="" />
      <h1 className="min-w-0 flex-1 text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
      <select
        className="min-h-11 rounded-lg border border-case-line bg-case-paper px-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-case-coral"
        aria-label="Choose your language"
        value={language}
        onChange={(event) => onLanguage(event.target.value as ReportLanguage)}
      >{Object.values(languages).map(({ name, label }) => <option key={name} value={name}>{label}</option>)}</select>
    </div>

    {messages.length === 0
      ? <p className="py-6 text-center text-sm leading-6 text-case-muted">{introduction}</p>
      : <ol className="my-4 max-h-72 space-y-3 overflow-y-auto" aria-label="Conversation" aria-live="polite">
        {messages.map((message, index) => <li key={index} ref={index === messages.length - 1 ? lastMessage : undefined} className={message.speaker === 'mitra' ? 'mr-8' : 'ml-8 text-right'}>
          <p className={`inline-block rounded-2xl px-4 py-2.5 text-left text-sm leading-6 ${message.speaker === 'mitra' ? 'bg-case-canvas' : 'bg-orange-100'}`}><span className="sr-only">{message.speaker === 'mitra' ? 'Mitra: ' : 'You: '}</span>{message.text}</p>
        </li>)}
      </ol>}

    {children}

    <div className="mt-4 flex flex-col items-center gap-3">
      <button
        type="button"
        className={`flex h-28 w-28 flex-col items-center justify-center rounded-full border-8 p-2 text-center text-xs font-semibold leading-tight text-white shadow-sm transition duration-150 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-ink disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none ${phase === 'listening' ? 'bg-red-700' : 'bg-case-coral'} ${speaking && phase === 'listening' ? 'border-red-300' : 'border-orange-100'}`}
        aria-pressed={phase === 'listening'}
        disabled={waiting}
        onClick={voice.pressMicrophone}
      ><MicrophoneIcon />{microphoneLabel[phase]}</button>
      {phase === 'listening' && <p className="text-sm text-case-muted" role="status">Listening…</p>}
      {problem && <p className="text-center text-sm text-red-700" role="alert">{problem}</p>}
      {voice.retry && <Button variant="secondary" onClick={voice.retry}>Try again</Button>}
      {yesOrNo && <div className="flex gap-2">
        <Button disabled={waiting} onClick={() => voice.chooseAnswer('हां')}>{yesOrNo.yes}</Button>
        <Button variant="secondary" disabled={waiting} onClick={() => voice.chooseAnswer('नहीं')}>{yesOrNo.no}</Button>
      </div>}
    </div>

    <form className="mt-4 flex gap-2" onSubmit={sendTypedText}>
      <input className={inputClassName} aria-label="Type to Mitra" placeholder="Or type here" maxLength={1200} value={typedText} onChange={(event) => setTypedText(event.target.value)} />
      <Button type="submit" variant="secondary" disabled={waiting || !typedText.trim()}>Send</Button>
    </form>
  </Surface>;
}

function MicrophoneIcon() {
  return <svg className="mb-1 h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="9" y="2" width="6" height="12" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8" />
  </svg>;
}
