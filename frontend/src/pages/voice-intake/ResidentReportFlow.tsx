import { useEffect, useRef, useState } from 'react';
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { issueCategoryLabel, type IssueCategory, type ReportDraft, type ReportStep } from '../../models';
import './ResidentReportFlow.css';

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
  const [correction, setCorrection] = useState('');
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

  const applyCorrection = () => {
    const revised = correction.trim();
    if (!revised) return;
    const description = /\bkal\b/i.test(draft.description)
      ? draft.description.replace(/\bkal\b/gi, revised)
      : `${draft.description} ${revised}`;
    update('description', description);
    setCorrection('');
  };

  return <main className="resident-report-flow page-width">
    <div className="flow-navigation">
      <button className="flow-back" onClick={step === 'review' ? () => setStep('report') : onCancel}>
        <span aria-hidden="true">←</span> {step === 'review' ? 'Back to report' : 'Back to home'}
      </button>
      <div className="flow-progress" aria-label={`Step ${step === 'report' ? '1' : '2'} of 2`}>
        <span className={step === 'report' ? 'active' : 'complete'}>1</span><i />
        <span className={step === 'review' ? 'active' : ''}>2</span>
      </div>
    </div>

    {step === 'report' ? <div className="voice-layout">
      <section className="voice-content">
        <p className="voice-eyebrow">Tell Mitra</p>
        <h1>What needs<br />attention?</h1>
        <p className="voice-intro">Speak in your language. You can review and correct the details before sharing.</p>

        <div className="language-picker" aria-label="Choose your language">
          {(['Hindi', 'Hinglish', 'English'] as const).map((language) => <button
            key={language}
            type="button"
            className={draft.language === language ? 'selected' : ''}
            aria-pressed={draft.language === language}
            onClick={() => update('language', language)}
          >{language}</button>)}
        </div>

        <form className="voice-form" onSubmit={review}>
          <label className="voice-field">
            <span>What happened?</span>
            <textarea
              rows={3}
              maxLength={1200}
              value={draft.description}
              onChange={(event) => update('description', event.target.value)}
              placeholder="For example: Hamare parking area mein paani leak ho raha hai…"
              required
            />
          </label>

          <div className="voice-record-row">
            <button
              type="button"
              className={`voice-record-button${listening ? ' listening' : ''}`}
              aria-pressed={listening}
              onClick={listening ? stopListening : startListening}
            ><span className="voice-record-icon" aria-hidden="true">{listening ? '■' : '●'}</span>{listening ? 'Stop listening' : 'Tap to speak'}</button>
            <span>{SpeechRecognitionCtor ? 'Speech may need correction' : 'Type if speech is unavailable'}</span>
          </div>

          <label className="microphone-note">
            <input type="checkbox" checked={consented} onChange={(event) => setConsented(event.target.checked)} />
            <span>Some browsers send speech to their recognition service. Case Story does not store microphone audio.</span>
          </label>

          <label className="voice-field compact-field">
            <span>Where is it?</span>
            <input value={draft.location} onChange={(event) => update('location', event.target.value)} required maxLength={180} placeholder="Parking area, near a landmark" />
          </label>
          <div className="voice-field-pair">
            <label className="voice-field">
              <span>Issue type</span>
              <select value={draft.category} onChange={(event) => update('category', event.target.value as IssueCategory)}>
                {issueCategories.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <label className="voice-field">
              <span>Short title</span>
              <input value={draft.title} onChange={(event) => update('title', event.target.value)} required minLength={4} maxLength={120} placeholder="Water leak in parking" />
            </label>
          </div>

          {voiceError && <p className="voice-error" role="alert">{voiceError}</p>}
          <button className="voice-primary" disabled={busy}>{busy ? 'Please wait…' : 'Review before sharing'} <span aria-hidden="true">→</span></button>
          <button type="button" className="fill-example" onClick={() => setDraft({
            category: 'water_supply',
            title: 'Water leak in parking area',
            description: 'Hamare parking area mein paani leak ho raha hai. Yeh kal se shuru hua.',
            location: 'Near column by bay 12, parking area',
            language: 'Hinglish',
          })}>Fill the demo example</button>
        </form>
      </section>

      <aside className="voice-visual" aria-label="Live report preview">
        <div className="visual-halo" />
        <div className="visual-phone">
          <div className="phone-speaker" />
          <div className="phone-header"><img className="mitra-mark" src="/mitra.webp" alt="" /><div><strong>Mitra</strong><small>Your community helper</small></div></div>
          <p className="phone-greeting">Hi, I’m Mitra.<br />What needs attention?</p>
          <div className="phone-wave" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
          <p className="phone-label">{listening ? 'Listening…' : draft.description ? 'Here’s what I heard' : 'Ready when you are'}</p>
          <div className="phone-transcript">{draft.description || 'Your words will appear here.'}</div>
          {draft.location && <div className="phone-location">⌖ {draft.location}</div>}
          <div className="phone-home-indicator" />
        </div>
        <div className="visual-caption"><span className="caption-dot" /> Your report stays a private draft until you share it.</div>
      </aside>
    </div> : <div className="review-layout">
      <div className="review-intro">
        <p className="voice-eyebrow">Check before sharing</p>
        <h1>Is this right?</h1>
        <p>Make sure your community team gets the correct details.</p>
      </div>
      <section className="review-panel" aria-label="Review your issue">
        <div className="review-panel-heading"><span className="review-category">{issueCategoryLabel[draft.category]}</span><span className="private-draft">Private draft</span></div>
        <h2>{draft.title || 'Your community issue'}</h2>
        <p className="review-description">{draft.description || 'Your report will appear here.'}</p>
        <div className="review-detail-row"><span>Location</span><strong>{draft.location || 'Add a nearby landmark'}</strong></div>
        <div className="review-detail-row"><span>Language</span><strong>{draft.language}</strong></div>
        <div className="review-correction">
          <button type="button" className="hear-summary" onClick={readBack}>▷ &nbsp;Hear summary</button>
          <label><span className="sr-only">Correct a detail</span><input value={correction} onChange={(event) => setCorrection(event.target.value)} placeholder="Correct a detail, e.g. parso" /></label>
          <button type="button" className="correction-update" onClick={applyCorrection}>Update</button>
        </div>
      </section>
      <div className="share-note"><span aria-hidden="true">✓</span><p><strong>Only the community team will see this report.</strong><br />Other residents won’t see your issue.</p></div>
      <div className="review-actions">
        <button type="button" className="edit-report" onClick={() => setStep('report')}>Edit details</button>
        <button type="button" className="voice-primary" onClick={onShare} disabled={busy}>{busy ? 'Sharing…' : 'Share with my community team'} <span aria-hidden="true">→</span></button>
      </div>
    </div>}
  </main>;
}
