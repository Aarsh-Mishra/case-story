// Lets a resident report an issue by talking with Mitra.
import { useLocation } from 'react-router';
import { formatDate, issueCategoryLabel, type ReportDraft } from '../../models';
import { useConversation } from '../../logic/useConversation';
import { Button } from '../../components/ui/Button';
import { PageContainer } from '../../components/ui/PageContainer';
import { Surface } from '../../components/ui/Surface';
import { ConversationPanel } from '../../components/voice/ConversationPanel';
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

const yesOrNoLabels = {
  same_issue: { yes: 'Yes, same problem', no: 'No, different' },
  confirmation: { yes: 'Yes, send it', no: 'Change it' },
};

export function ReportConversation({ communityId, draft, setDraft, busy, onShare, onJoin, onReview, onClear }: ReportConversationProps) {
  const startTalking = Boolean(useLocation().state?.startTalking);
  const { voice, progress, similarIssue, reset } = useConversation({
    communityId, draft, setDraft, startTalking, onShare, onJoin, onCancel: onClear,
  });
  const { expects } = progress;
  const yesOrNo = expects === 'same_issue' || expects === 'confirmation' ? yesOrNoLabels[expects] : null;
  const waiting = busy || voice.phase === 'thinking';

  return <PageContainer width="narrow" className="py-4 sm:py-8">
    <ConversationPanel
      title="Talk to Mitra"
      introduction="Tap the microphone and say what is wrong and where. Mitra will ask if anything is missing."
      voice={voice}
      language={draft.language}
      onLanguage={(language) => setDraft({ ...draft, language })}
      busy={busy}
      yesOrNo={yesOrNo}
    >
      {progress.priority === 'emergency' && <EmergencyAdvice reason={progress.priorityReason} />}
      {similarIssue && <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">Existing issue: {issueCategoryLabel[similarIssue.category]} · {similarIssue.location || 'Location not provided'} · {similarIssue.reportCount === 1 ? '1 resident' : `${similarIssue.reportCount} residents`}</p>}
    </ConversationPanel>

    {draft.description && <Surface as="section" className="mt-3 p-4 sm:p-5" aria-label="Your report">
      <p className="text-sm leading-6">{draft.description}</p>
      <p className="mt-1 text-xs text-case-muted">{[issueCategoryLabel[draft.category], draft.location, draft.startedOn && `Since ${formatDate(draft.startedOn)}`].filter(Boolean).join(' · ')}</p>
      <div className="mt-3 flex gap-2">
        <Button variant="secondary" size="compact" disabled={waiting} onClick={() => void onReview()}>Edit details</Button>
        <Button variant="quiet" size="compact" disabled={waiting} onClick={reset}>Start over</Button>
      </div>
    </Surface>}
    <p className="mt-3 text-center text-xs text-case-muted">Speech is sent to a voice service to understand it. Apni Baat does not store recordings.</p>
  </PageContainer>;
}
