import { useEffect, useRef, useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { issueCategoryLabel, type IssueCategory, type ReportDraft, type ReportStep } from '../../models';

const issueCategories: Array<[IssueCategory, string]> = Object.entries(issueCategoryLabel) as Array<[IssueCategory, string]>;

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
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
  onCancel: () => void;
  busy: boolean;
}

export function ResidentReportFlow({ draft, setDraft, step, setStep, onShare, onCancel, busy }: ResidentReportFlowProps) {
  const [consented, setConsented] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const recognizerRef = useRef<SpeechRecognitionLike | null>(null);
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
    if (!consented) {
      setVoiceError('Please read and accept the microphone note before listening.');
      return;
    }
    if (!SpeechRecognitionCtor) {
      setVoiceError('Speech recognition is unavailable in this browser. Type your report instead.');
      return;
    }

    const recognizer = new SpeechRecognitionCtor();
    recognizerRef.current = recognizer;
    recognizer.lang = draft.language === 'Hindi' ? 'hi-IN' : 'en-IN';
    recognizer.interimResults = false;
    recognizer.maxAlternatives = 1;
    recognizer.onresult = (event) => {
      const spokenText = event.results[0]?.[0]?.transcript?.trim();
      if (spokenText) setDraft((current) => ({
        ...current,
        description: `${current.description}${current.description ? ' ' : ''}${spokenText}`,
      }));
    };
    recognizer.onerror = () => {
      setVoiceError('I couldn’t catch that. Try again or type the detail.');
      setListening(false);
    };
    recognizer.onend = () => setListening(false);

    try {
      recognizer.start();
      setListening(true);
    } catch {
      setVoiceError('I couldn’t start listening. You can type your report instead.');
      setListening(false);
    }
  };

  const stopListening = () => {
    recognizerRef.current?.stop();
    setListening(false);
  };

  const readBack = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const summary = `${draft.title || 'Community issue'}. ${draft.description}. Location: ${draft.location}.`;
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
    <div className="mb-5 flex items-center justify-between">
      <button className="py-2 text-sm font-medium text-case-muted hover:text-case-ink" onClick={step === 'review' ? () => setStep('report') : onCancel}>
        <span aria-hidden="true">←</span> {step === 'review' ? 'Back to report' : 'Back to home'}
      </button>
      <div className="text-xs font-medium text-case-muted" aria-label={`Step ${step === 'report' ? '1' : '2'} of 2`}>
        Step {step === 'report' ? '1' : '2'} of 2
      </div>
    </div>

    {step === 'report' ? <section className="rounded-2xl border border-case-line bg-case-paper p-5 shadow-sm sm:p-8">
        <div className="mb-5 flex items-center gap-3">
          <img className="h-12 w-12 rounded-full object-cover object-top" src="/mitra.webp" alt="" />
          <div><strong className="block text-sm">Mitra</strong><span className="text-xs text-case-muted">Your community helper</span></div>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">What needs attention?</h1>
        <p className="mb-5 mt-2 text-sm text-case-muted">Tell us what happened. You can review it before sharing.</p>

        <div className="mb-4 inline-flex gap-1 rounded-full border border-case-line bg-case-canvas p-1" aria-label="Choose your language">
          {(['Hindi', 'Hinglish', 'English'] as const).map((language) => <button
            key={language}
            type="button"
            className={`rounded-full px-3 py-2 text-xs ${draft.language === language ? 'bg-case-coral font-semibold text-white' : 'text-case-muted'}`}
            aria-pressed={draft.language === language}
            onClick={() => update('language', language)}
          >{language}</button>)}
        </div>

        <form className="space-y-4" onSubmit={review}>
          <label className="block text-sm font-semibold">
            What happened?
            <textarea
              className="mt-2 min-h-28 w-full rounded-lg border border-case-line bg-white p-3 text-sm font-normal leading-6 focus:border-case-coral focus:outline-none focus:ring-2 focus:ring-case-coral/20"
              rows={3}
              maxLength={1200}
              value={draft.description}
              onChange={(event) => update('description', event.target.value)}
              placeholder="For example: Hamare parking area mein paani leak ho raha hai…"
              required
            />
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${listening ? 'border-case-coral bg-case-coral text-white' : 'border-orange-200 bg-orange-50 text-orange-900'}`}
              aria-pressed={listening}
              onClick={listening ? stopListening : startListening}
            >{listening ? 'Stop listening' : 'Tap to speak'}</button>
          </div>

          <label className="flex items-start gap-2 text-xs leading-5 text-case-muted">
            <input className="mt-1 h-4 w-4 accent-case-coral" type="checkbox" checked={consented} onChange={(event) => setConsented(event.target.checked)} />
            <span>Some browsers send speech to their recognition service. Case Story does not store audio.</span>
          </label>

          {voiceError && <p className="text-sm text-red-700" role="alert">{voiceError}</p>}
          <button className="flex min-h-12 w-full items-center justify-between rounded-lg bg-case-coral px-4 text-sm font-semibold text-white disabled:opacity-60" disabled={busy}>{busy ? 'Please wait…' : 'Continue to review'} <span aria-hidden="true">→</span></button>
        </form>
    </section> : <div>
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); onShare(); }}>
        <div className="mb-5">
          <h1 className="text-3xl font-semibold tracking-tight">Review and share</h1>
        </div>
        <section className="space-y-4 rounded-2xl border border-case-line bg-case-paper p-5 shadow-sm sm:p-7" aria-label="Review your issue">
          <label className="block text-sm font-semibold">What happened?<textarea className="mt-2 min-h-24 w-full rounded-lg border border-case-line bg-white p-3 text-sm font-normal leading-6" rows={3} maxLength={1200} value={draft.description} onChange={(event) => update('description', event.target.value)} required /></label>
          <label className="block text-sm font-semibold">Short title<input className="mt-2 w-full rounded-lg border border-case-line bg-white p-3 text-sm font-normal" value={draft.title} onChange={(event) => update('title', event.target.value)} required minLength={4} maxLength={120} placeholder="e.g. Water leak in parking" /></label>
          <label className="block text-sm font-semibold">Where is it?<input className="mt-2 w-full rounded-lg border border-case-line bg-white p-3 text-sm font-normal" value={draft.location} onChange={(event) => update('location', event.target.value)} required maxLength={180} placeholder="Area or nearby landmark" /></label>
          <label className="block text-sm font-semibold">Issue type<select className="mt-2 w-full rounded-lg border border-case-line bg-white p-3 text-sm font-normal" value={draft.category} onChange={(event) => update('category', event.target.value as IssueCategory)}>{issueCategories.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <button type="button" className="text-sm font-semibold text-green-800" onClick={readBack}>Hear report</button>
          <p className="border-t border-case-line pt-3 text-xs text-case-muted">Only your community team will see this report.</p>
        </section>
        <div className="flex items-center justify-between gap-3">
          <button type="button" className="py-3 text-sm font-semibold text-case-muted" onClick={() => setStep('report')}>← Back</button>
          <button type="submit" className="min-h-12 flex-1 rounded-lg bg-case-coral px-4 text-sm font-semibold text-white disabled:opacity-60" disabled={busy}>{busy ? 'Sharing…' : 'Share with my community team'} →</button>
        </div>
      </form>
    </div>}
  </main>;
}
