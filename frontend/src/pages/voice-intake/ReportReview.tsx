// Lets a resident check and edit a report before sharing it.
import { useEffect } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { formatDate, issueCategoryLabel, languageCodeOf, type IssueCategory, type ReportCheck, type ReportDraft } from '../../models';
import { speak, stopSpeaking } from '../../logic/speak';
import { Button } from '../../components/ui/Button';
import { PageContainer } from '../../components/ui/PageContainer';
import { inputClassName, Surface } from '../../components/ui/Surface';
import { ReportSuggestions } from './ReportSuggestions';

const issueCategories = Object.entries(issueCategoryLabel) as Array<[IssueCategory, string]>;

interface ReportReviewProps {
  draft: ReportDraft;
  setDraft: Dispatch<SetStateAction<ReportDraft>>;
  check: ReportCheck | null;
  busy: boolean;
  onBack: () => void;
  onShare: () => Promise<void>;
  onJoin: (issueId: string) => Promise<void>;
  onOpenIssue: (issueId: string) => void;
}

export function ReportReview({ draft, setDraft, check, busy, onBack, onShare, onJoin, onOpenIssue }: ReportReviewProps) {
  useEffect(() => stopSpeaking, []);

  const update = <K extends keyof ReportDraft>(key: K, value: ReportDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const readBack = () => {
    const startedOn = draft.startedOn ? formatDate(draft.startedOn) : '';
    const summary = [draft.description, draft.location, startedOn].filter(Boolean).join('. ');
    void speak(summary, languageCodeOf(draft.language), true);
  };

  return <PageContainer width="narrow" className="py-4 sm:py-8">
    <Button variant="quiet" size="compact" className="mb-3" onClick={onBack}><span aria-hidden="true">←</span> Back to Mitra</Button>
    <form className="space-y-3 sm:space-y-4" onSubmit={(event) => { event.preventDefault(); void onShare(); }}>
      <div className="mb-3 sm:mb-5">
        <h1 className="text-3xl font-semibold tracking-tight">Review and share</h1>
      </div>
      {check && <ReportSuggestions check={check} busy={busy} onJoin={(issueId) => void onJoin(issueId)} onOpen={onOpenIssue} />}
      <Surface as="section" className="space-y-3 p-4 sm:space-y-4 sm:p-7" aria-label="Review your issue">
        <label className="block text-sm font-semibold">What happened?<textarea className={`${inputClassName} mt-1.5 min-h-24 py-2.5 font-normal leading-6 sm:mt-2`} rows={2} maxLength={1200} value={draft.description} onChange={(event) => update('description', event.target.value)} required /></label>
        <label className="block text-sm font-semibold">Short title <span className="font-normal text-case-muted">Optional</span><input className={`${inputClassName} mt-1.5 font-normal sm:mt-2`} value={draft.title} onChange={(event) => update('title', event.target.value)} minLength={4} maxLength={120} placeholder="e.g. Water leak in parking" /></label>
        <label className="block text-sm font-semibold">Where is it? <span className="font-normal text-case-muted">Optional</span><input className={`${inputClassName} mt-1.5 font-normal sm:mt-2`} value={draft.location} onChange={(event) => update('location', event.target.value)} minLength={2} maxLength={180} placeholder="Area or nearby landmark" /></label>
        <label className="block text-sm font-semibold"><span className="flex items-center justify-between">When did the problem begin?<span className="text-xs font-normal text-case-muted">Optional if unsure</span></span><input className={`${inputClassName} mt-1.5 font-normal sm:mt-2`} type="date" max={dateInputValue(new Date())} value={draft.startedOn} onChange={(event) => update('startedOn', event.target.value)} /></label>
        <label className="block text-sm font-semibold">Issue type<select className={`${inputClassName} mt-1.5 font-normal sm:mt-2`} value={draft.category} onChange={(event) => update('category', event.target.value as IssueCategory)}>{issueCategories.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <Button variant="quiet" size="compact" type="button" onClick={readBack}>Hear report</Button>
        <p className="border-t border-case-line pt-3 text-xs text-case-muted">Only your community team will see this report.</p>
      </Surface>
      <div className="flex items-center justify-between gap-3">
        <Button size="large" className="w-full" type="submit" disabled={busy}>{busy ? 'Sharing…' : 'Share with my community team'} →</Button>
      </div>
    </form>
  </PageContainer>;
}

function dateInputValue(value: Date) {
  return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-');
}
