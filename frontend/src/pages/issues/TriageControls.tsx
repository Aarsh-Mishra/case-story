// Lets a coordinator assign a responder and correct the issue priority.
import { issueCategoryLabel, priorityLabel, type Issue, type IssuePriority, type TeamMember } from '../../models';
import { Button } from '../../components/ui/Button';
import { inputClassName } from '../../components/ui/Surface';

interface TriageControlsProps {
  issue: Issue;
  members: TeamMember[];
  busy: boolean;
  onAssign: (memberId: string) => void;
  onPriority: (priority: IssuePriority) => void;
}

export function TriageControls({ issue, members, busy, onAssign, onPriority }: TriageControlsProps) {
  const suggested = issue.assignedResponderMembershipId ? undefined : members.find((member) => member.isSuggested);

  return <>
    <label className="block text-sm font-semibold">Assign to
      <select className={`${inputClassName} mt-2`} value={issue.assignedResponderMembershipId ?? ''} onChange={(event) => onAssign(event.target.value)} disabled={busy}>
        <option value="">Choose responder</option>
        {members.map((member) => <option key={member.id} value={member.id}>{member.label} · {workSummary(member)}</option>)}
      </select>
    </label>
    {suggested && <div className="rounded-lg bg-green-50 p-3 text-green-950">
      <p className="break-words text-sm">Best match: <strong>{suggested.label}</strong></p>
      <p className="mt-0.5 text-xs">{workSummary(suggested)}</p>
      <Button variant="secondary" size="compact" className="mt-2 w-full" disabled={busy} onClick={() => onAssign(suggested.id)}>Assign best match</Button>
    </div>}
    <label className="block text-sm font-semibold">Priority
      <select className={`${inputClassName} mt-2`} value={issue.priority} onChange={(event) => onPriority(event.target.value as IssuePriority)} disabled={busy}>
        {Object.entries(priorityLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>
  </>;
}

function workSummary(member: TeamMember) {
  const work = member.specialty ? issueCategoryLabel[member.specialty] : 'Any work';
  return `${work}, ${member.openIssues} open`;
}
