// Shows safety advice and a matching issue before a report is shared.
import { issueCategoryLabel, statusLabel, type ReportCheck } from '../../models';
import { Button } from '../../components/ui/Button';

interface ReportSuggestionsProps {
  check: ReportCheck;
  busy: boolean;
  onJoin: (issueId: string) => void;
  onOpen: (issueId: string) => void;
}

export function ReportSuggestions({ check, busy, onJoin, onOpen }: ReportSuggestionsProps) {
  const similar = check.similarIssue;

  return <>
    {check.priority === 'emergency' && <EmergencyAdvice reason={check.priorityReason} />}
    {similar && <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950" aria-label="Matching issue">
      <h2 className="text-base font-semibold">{similar.alreadyFollowing ? 'You already reported this' : 'Is this the same problem?'}</h2>
      <p className="mt-1 text-sm leading-6">
        {issueCategoryLabel[similar.category]} · {similar.location || 'Location not provided'} · {statusLabel[similar.status]}
      </p>
      <p className="text-sm leading-6">{similar.reportCount === 1 ? 'Reported by 1 resident' : `Reported by ${similar.reportCount} residents`}</p>
      {similar.alreadyFollowing
        ? <Button variant="secondary" className="mt-3 w-full" onClick={() => onOpen(similar.id)}>View that issue</Button>
        : <>
          <Button className="mt-3 w-full" disabled={busy} onClick={() => onJoin(similar.id)}>Yes, add my report to it</Button>
          <p className="mt-2 text-xs leading-5">Residents following that issue will see what you said. If it is a different problem, share below.</p>
        </>}
    </section>}
  </>;
}

export function EmergencyAdvice({ reason }: { reason: string | null }) {
  return <section className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-950" role="alert">
    <h2 className="text-base font-semibold">{reason ?? 'This may be an emergency'}</h2>
    <p className="mt-1 text-sm leading-6">If anyone is in danger, call <a className="font-semibold underline" href="tel:112">112</a> or your building security now. Apni Baat does not call for you.</p>
  </section>;
}
