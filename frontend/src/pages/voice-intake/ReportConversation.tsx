// Lets a resident report an issue by talking with Mitra.
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation } from 'react-router';
import { formatDate, issueCategoryLabel, languages, type ReportDraft, type ReportLanguage } from '../../models';
import { useConversation, type ConversationPhase } from '../../logic/useConversation';
import { Button } from '../../components/ui/Button';
import { PageContainer } from '../../components/ui/PageContainer';
import { inputClassName, Surface } from '../../components/ui/Surface';
import { EmergencyAdvice } from './ReportSuggestions';

interface ReportConversationProps {
  communityId: string;
  draft: ReportDraft;
  setDraft: (draft: ReportDraft) => void;
  busy: boolean;
  onShare: (draft: ReportDraft) => Promise<void>;
  onJoin: (issueId: string, draft: ReportDraft) => Promise<void>;
  onReview: () => Promise<void>;
  onClear: () => void;
}

const microphoneLabel: Record<ConversationPhase, string> = {
  idle: 'Start speaking',
  listening: 'Done speaking',
  thinking: 'Thinking…',
  speaking: 'Tap to reply',
};

export function ReportConversation({ communityId, draft, setDraft, busy, onShare, onJoin, onReview, onClear }: ReportConversationProps) {
  const startTalking = Boolean(useLocation().state?.startTalking);
  const conversation = useConversation({ communityId, draft, setDraft, startTalking, onShare, onJoin, onCancel: onClear });
  const { phase, messages, progress, similarIssue, speaking, problem } = conversation;
  const [typedText, setTypedText] = useState('');
  const lastMessage = useRef<HTMLLIElement>(null);
  const asksYesOrNo = progress.expects === 'same_issue' || progress.expects === 'confirmation';
  const waiting = busy || phase === 'thinking';

  useEffect(() => {
    lastMessage.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [messages.length]);

  const sendTypedText = (event: FormEvent) => {
    event.preventDefault();
    if (!typedText.trim()) return;
    conversation.sendText(typedText.trim());
    setTypedText('');
  };

  return <PageContainer width="narrow" className="py-4 sm:py-8">
    <Surface as="section" className="p-4 sm:p-7">
      <div className="flex items-center gap-3">
        <img className="h-12 w-12 rounded-full object-cover object-top" src="/mitra.webp" alt="" />
        <h1 className="min-w-0 flex-1 text-xl font-semibold tracking-tight sm:text-2xl">Talk to Mitra</h1>
        <select
          className="min-h-11 rounded-lg border border-case-line bg-case-paper px-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-case-coral"
          aria-label="Choose your language"
          value={draft.language}
          onChange={(event) => setDraft({ ...draft, language: event.target.value as ReportLanguage })}
        >{Object.values(languages).map(({ name, label }) => <option key={name} value={name}>{label}</option>)}</select>
      </div>

      {messages.length === 0
        ? <p className="py-6 text-center text-sm leading-6 text-case-muted">Tap the microphone and say what is wrong and where.<br />Mitra will ask if anything is missing.</p>
        : <ol className="my-4 max-h-72 space-y-3 overflow-y-auto" aria-label="Conversation" aria-live="polite">
          {messages.map((message, index) => <li key={index} ref={index === messages.length - 1 ? lastMessage : undefined} className={message.speaker === 'mitra' ? 'mr-8' : 'ml-8 text-right'}>
            <p className={`inline-block rounded-2xl px-4 py-2.5 text-left text-sm leading-6 ${message.speaker === 'mitra' ? 'bg-case-canvas' : 'bg-orange-100'}`}><span className="sr-only">{message.speaker === 'mitra' ? 'Mitra: ' : 'You: '}</span>{message.text}</p>
          </li>)}
        </ol>}

      {progress.priority === 'emergency' && <EmergencyAdvice reason={progress.priorityReason} />}
      {similarIssue && <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">Existing issue: {issueCategoryLabel[similarIssue.category]} · {similarIssue.location || 'Location not provided'} · {similarIssue.reportCount === 1 ? '1 resident' : `${similarIssue.reportCount} residents`}</p>}

      <div className="mt-4 flex flex-col items-center gap-3">
        <button
          type="button"
          className={`flex h-28 w-28 flex-col items-center justify-center rounded-full border-8 p-2 text-center text-xs font-semibold leading-tight text-white shadow-sm transition duration-150 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-ink disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none ${phase === 'listening' ? 'bg-red-700' : 'bg-case-coral'} ${speaking && phase === 'listening' ? 'border-red-300' : 'border-orange-100'}`}
          aria-pressed={phase === 'listening'}
          disabled={waiting}
          onClick={conversation.pressMicrophone}
        ><MicrophoneIcon />{microphoneLabel[phase]}</button>
        {phase === 'listening' && <p className="text-sm text-case-muted" role="status">Listening…</p>}
        {problem && <p className="text-center text-sm text-red-700" role="alert">{problem}</p>}
        {asksYesOrNo && <div className="flex gap-2">
          <Button disabled={waiting} onClick={() => conversation.sendText('हां')}>{progress.expects === 'same_issue' ? 'Yes, same problem' : 'Yes, send it'}</Button>
          <Button variant="secondary" disabled={waiting} onClick={() => conversation.sendText('नहीं')}>{progress.expects === 'same_issue' ? 'No, different' : 'Change it'}</Button>
        </div>}
      </div>

      <form className="mt-4 flex gap-2" onSubmit={sendTypedText}>
        <input className={inputClassName} aria-label="Type to Mitra" placeholder="Or type here" maxLength={1200} value={typedText} onChange={(event) => setTypedText(event.target.value)} />
        <Button type="submit" variant="secondary" disabled={waiting || !typedText.trim()}>Send</Button>
      </form>
    </Surface>

    {draft.description && <Surface as="section" className="mt-3 p-4 sm:p-5" aria-label="Your report">
      <p className="text-sm leading-6">{draft.description}</p>
      <p className="mt-1 text-xs text-case-muted">{[issueCategoryLabel[draft.category], draft.location, draft.startedOn && `Since ${formatDate(draft.startedOn)}`].filter(Boolean).join(' · ')}</p>
      <div className="mt-3 flex gap-2">
        <Button variant="secondary" size="compact" disabled={waiting} onClick={() => void onReview()}>Edit details</Button>
        <Button variant="quiet" size="compact" disabled={waiting} onClick={conversation.reset}>Start over</Button>
      </div>
    </Surface>}
    <p className="mt-3 text-center text-xs text-case-muted">Speech is sent to a voice service to understand it. Apni Baat does not store recordings.</p>
  </PageContainer>;
}

function MicrophoneIcon() {
  return <svg className="mb-1 h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="9" y="2" width="6" height="12" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8" />
  </svg>;
}
