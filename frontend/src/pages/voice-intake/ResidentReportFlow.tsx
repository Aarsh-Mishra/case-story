import { useEffect, useRef, useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { issueCategoryLabel, type IssueCategory, type ReportDraft, type ReportStep } from '../../models';

const issueCategories: Array<[IssueCategory, string]> = Object.entries(issueCategoryLabel) as Array<[IssueCategory, string]>;

interface SpeechRecognitionResultLike extends ArrayLike<{ transcript: string }> {
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

interface ResidentReportFlowProps {
  draft: ReportDraft;
  setDraft: Dispatch<SetStateAction<ReportDraft>>;
  step: ReportStep;
  setStep: (step: ReportStep) => void;
  onShare: () => void;
  onClearTranscript: () => void;
  busy: boolean;
}

export function ResidentReportFlow({ draft, setDraft, step, setStep, onShare, onClearTranscript, busy }: ResidentReportFlowProps) {
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [transcriptNotice, setTranscriptNotice] = useState('');
  const recognizerRef = useRef<SpeechRecognitionLike | null>(null);
  const recognitionActiveRef = useRef(false);
  const descriptionAtStartRef = useRef('');
  const speechWindow = window as SpeechRecognitionWindow;
  const SpeechRecognitionCtor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;

  useEffect(() => () => {
    recognizerRef.current?.stop();
    window.speechSynthesis?.cancel();
  }, []);

  const update = <K extends keyof ReportDraft>(key: K, value: ReportDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const startListening = () => {
    setVoiceError('');
    setTranscriptNotice('');
    if (!SpeechRecognitionCtor) {
      setVoiceError('Voice reporting is unavailable in this browser. Open Apni Baat in a browser with speech recognition.');
      return;
    }

    const recognizer = new SpeechRecognitionCtor();
    recognizerRef.current = recognizer;
    descriptionAtStartRef.current = draft.description.trim();
    recognizer.lang = draft.language === 'Hindi' ? 'hi-IN' : 'en-IN';
    recognizer.interimResults = false;
    recognizer.maxAlternatives = 1;
    recognizer.onresult = (event) => {
      const spokenText = Array.from(event.results, (result) => result[0]?.transcript.trim())
        .filter((text): text is string => Boolean(text))
        .join(' ');
      if (!spokenText) return;

      setDraft((current) => ({
        ...current,
        description: [descriptionAtStartRef.current, spokenText].filter(Boolean).join(' '),
      }));
    };
    recognizer.onerror = () => {
      recognitionActiveRef.current = false;
      setVoiceError('I couldn’t catch that. Try again or correct the transcript during review.');
      setListening(false);
    };
    recognizer.onend = () => {
      recognitionActiveRef.current = false;
      setListening(false);
    };

    try {
      recognizer.start();
      recognitionActiveRef.current = true;
      setListening(true);
    } catch {
      recognitionActiveRef.current = false;
      setVoiceError('I couldn’t start listening. Check microphone access and try again.');
      setListening(false);
    }
  };

  const stopListening = () => {
    recognizerRef.current?.stop();
    setListening(false);
  };

  const clearTranscript = () => {
    const recognizer = recognizerRef.current;
    if (recognizer) {
      recognizer.onresult = null;
      recognizer.onerror = null;
      recognizer.onend = null;
      if (recognitionActiveRef.current) recognizer.abort();
      recognitionActiveRef.current = false;
      recognizerRef.current = null;
    }
    setListening(false);
    setVoiceError('');
    setTranscriptNotice('Transcript cleared. Start speaking to try again.');
    onClearTranscript();
  };

  const readBack = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const startedOn = draft.startedOn ? ` The problem began on ${formatDate(draft.startedOn)}.` : '';
    const summary = `${draft.title || 'Community issue'}. ${draft.description}. Location: ${draft.location}.${startedOn}`;
    const utterance = new SpeechSynthesisUtterance(summary);
    utterance.lang = draft.language === 'Hindi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.speak(utterance);
  };

  const review = (event: FormEvent) => {
    event.preventDefault();
    if (draft.description.trim().length < 4) {
      setVoiceError('Add a few words about what happened.');
      return;
    }
    setVoiceError('');
    setStep('review');
  };

  return <main className="mx-auto w-full max-w-2xl px-4 py-4 sm:px-6 sm:py-8">
    <div className={`mb-5 flex items-center ${step === 'review' ? 'justify-between' : 'justify-end'}`}>
      {step === 'review' && <button className="py-2 text-sm font-medium text-case-muted transition-colors hover:text-case-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-case-coral" onClick={() => setStep('report')}>
        <span aria-hidden="true">←</span> Back to report
      </button>}
      <div className="text-xs font-medium text-case-muted" aria-label={`Step ${step === 'report' ? '1' : '2'} of 2`}>
        Step {step === 'report' ? '1' : '2'} of 2
      </div>
    </div>

    {step === 'report' ? <section className="rounded-2xl border border-case-line bg-case-paper p-5 shadow-sm sm:p-6">
        <div className="mb-3 flex items-center gap-3">
          <img className="h-10 w-10 rounded-full object-cover object-top" src="/mitra.webp" alt="" />
          <div><strong className="block text-sm">Mitra</strong><span className="text-xs text-case-muted">Your community helper</span></div>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">What needs attention?</h1>
        <p className="mb-3 mt-1 text-sm text-case-muted">Speak in Hindi or English. Your browser may process speech to create a transcript.</p>

        <div role="group" className="mb-3 inline-flex gap-1 rounded-full border border-case-line bg-case-canvas p-1" aria-label="Choose your language">
          {(['Hindi', 'English'] as const).map((language) => <button
            key={language}
            type="button"
            className={`rounded-full px-3 py-2 text-xs transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral motion-reduce:transition-none ${draft.language === language ? 'bg-case-coral font-semibold text-white' : 'text-case-muted'}`}
            aria-pressed={draft.language === language}
            onClick={() => update('language', language)}
          >{language}</button>)}
        </div>

        <form className="space-y-4" onSubmit={review}>
          {SpeechRecognitionCtor ? <div className="flex flex-col items-center gap-3">
            {listening
              ? <button type="button" className="flex h-32 w-32 flex-col items-center justify-center gap-1 rounded-full border-8 border-orange-100 bg-red-700 p-2 text-center text-sm font-semibold leading-tight text-white shadow-sm transition hover:scale-[1.02] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-ink motion-reduce:transition-none" aria-pressed="true" onClick={stopListening}><MicrophoneIcon /><span className="whitespace-nowrap">Stop speaking</span></button>
              : <button type="button" className="flex h-32 w-32 flex-col items-center justify-center gap-1 rounded-full border-8 border-orange-100 bg-case-coral p-2 text-center text-sm font-semibold leading-tight text-white shadow-sm transition hover:scale-[1.02] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-ink motion-reduce:transition-none" aria-pressed="false" onClick={startListening}><MicrophoneIcon /><span className="whitespace-nowrap">Start speaking</span></button>}
            {draft.description && <button type="button" className="rounded px-3 py-2 text-sm font-semibold text-case-muted transition-colors hover:text-case-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral" onClick={clearTranscript}>Clear transcript</button>}
          </div> : <p className="text-center text-sm text-case-muted">Voice reporting is unavailable in this browser. Open Apni Baat in a browser with speech recognition.</p>}

          {voiceError && <p className="text-sm text-red-700" role="alert">{voiceError}</p>}
          {transcriptNotice && <p className="text-center text-sm text-case-muted" role="status">{transcriptNotice}</p>}
          {draft.description && <p className="rounded-lg bg-case-canvas p-4 text-sm leading-6" aria-live="polite"><span className="mb-1 block text-xs font-semibold text-case-muted">Transcript</span>{draft.description}</p>}
          <button className="mx-auto flex min-h-12 w-full max-w-sm items-center justify-center gap-3 rounded-lg bg-case-coral px-4 text-center text-sm font-semibold text-white transition duration-150 hover:bg-orange-700 active:scale-[0.99] disabled:opacity-60 motion-reduce:transition-none" disabled={busy || !draft.description.trim()}><span>{busy ? 'Please wait…' : 'Continue to review'}</span><span aria-hidden="true">→</span></button>
        </form>
    </section> : <div>
      <form className="space-y-3 sm:space-y-4" onSubmit={(event) => { event.preventDefault(); onShare(); }}>
        <div className="mb-3 sm:mb-5">
          <h1 className="text-3xl font-semibold tracking-tight">Review and share</h1>
        </div>
        <section className="space-y-3 rounded-2xl border border-case-line bg-case-paper p-4 shadow-sm sm:space-y-4 sm:p-7" aria-label="Review your issue">
          <label className="block text-sm font-semibold">What happened?<textarea className="mt-1.5 min-h-20 w-full rounded-lg border border-case-line bg-white p-2.5 text-sm font-normal leading-6 focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20 sm:mt-2 sm:min-h-24 sm:p-3" rows={2} maxLength={1200} value={draft.description} onChange={(event) => update('description', event.target.value)} required /></label>
          <label className="block text-sm font-semibold">Short title <span className="font-normal text-case-muted">Optional</span><input className="mt-1.5 w-full rounded-lg border border-case-line bg-white p-2.5 text-sm font-normal focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20 sm:mt-2 sm:p-3" value={draft.title} onChange={(event) => update('title', event.target.value)} minLength={4} maxLength={120} placeholder="e.g. Water leak in parking" /></label>
          <label className="block text-sm font-semibold">Where is it? <span className="font-normal text-case-muted">Optional</span><input className="mt-1.5 w-full rounded-lg border border-case-line bg-white p-2.5 text-sm font-normal focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20 sm:mt-2 sm:p-3" value={draft.location} onChange={(event) => update('location', event.target.value)} minLength={2} maxLength={180} placeholder="Area or nearby landmark" /></label>
          <label className="block text-sm font-semibold"><span className="flex items-center justify-between">When did the problem begin?<span className="text-xs font-normal text-case-muted">Optional if unsure</span></span><input className="mt-1.5 w-full rounded-lg border border-case-line bg-white p-2.5 text-sm font-normal focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20 sm:mt-2 sm:p-3" type="date" max={dateInputValue(new Date())} value={draft.startedOn} onChange={(event) => update('startedOn', event.target.value)} /></label>
          <label className="block text-sm font-semibold">Issue type<select className="mt-1.5 w-full rounded-lg border border-case-line bg-white p-2.5 text-sm font-normal focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20 sm:mt-2 sm:p-3" value={draft.category} onChange={(event) => update('category', event.target.value as IssueCategory)}>{issueCategories.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <button type="button" className="text-sm font-semibold text-green-800 transition-colors hover:text-green-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral" onClick={readBack}>Hear report</button>
          <p className="border-t border-case-line pt-3 text-xs text-case-muted">Only your community team will see this report.</p>
        </section>
        <div className="flex items-center justify-between gap-3">
          <button type="submit" className="min-h-12 w-full rounded-lg bg-case-coral px-4 text-sm font-semibold text-white transition duration-150 hover:bg-orange-700 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-case-coral disabled:opacity-60 motion-reduce:transition-none" disabled={busy}>{busy ? 'Sharing…' : 'Share with my community team'} →</button>
        </div>
      </form>
    </div>}
  </main>;
}

function MicrophoneIcon() {
  return <svg className="mb-1 h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="9" y="2" width="6" height="12" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8" />
  </svg>;
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

function dateInputValue(value: Date) {
  return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-');
}
