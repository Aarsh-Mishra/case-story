// Shows an issue's status, priority, and shared-report labels.
import { priorityLabel, statusLabel, type Issue, type IssueStatus } from '../../models';

const badgeClassName = 'whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold';

const statusColor: Record<IssueStatus, string> = {
  submitted: 'bg-amber-50 text-amber-800',
  acknowledged: 'bg-green-50 text-green-800',
  in_progress: 'bg-sky-50 text-sky-800',
  needs_info: 'bg-amber-50 text-amber-800',
  resolved: 'bg-emerald-50 text-emerald-800',
};

export function StatusBadge({ status }: { status: IssueStatus }) {
  return <span className={`${badgeClassName} ${statusColor[status]}`}>{statusLabel[status]}</span>;
}

export function IssueBadges({ issue }: { issue: Issue }) {
  const isActive = issue.status !== 'resolved';

  return <span className="flex flex-wrap items-center gap-1.5 sm:justify-end">
    {isActive && issue.priority === 'emergency' && <span className={`${badgeClassName} bg-red-700 text-white`}>{priorityLabel.emergency}</span>}
    {isActive && issue.priority === 'urgent' && <span className={`${badgeClassName} bg-orange-100 text-orange-900`}>{priorityLabel.urgent}</span>}
    {issue.isOverdue && <span className={`${badgeClassName} bg-red-50 text-red-800`}>Overdue</span>}
    <StatusBadge status={issue.status} />
    {!isActive && (issue.confirmedAt
      ? <span className={`${badgeClassName} bg-green-700 text-white`}>Confirmed by resident</span>
      : <span className={`${badgeClassName} bg-amber-50 text-amber-800`}>Waiting for resident</span>)}
  </span>;
}
