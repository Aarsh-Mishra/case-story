// Counts the issues a person can see, for the numbers on their home page.
import { issueCategoryLabel, needsResident, type Issue, type IssueCategory, type Role } from '../models';

export interface IssueNumber {
  label: string;
  count: number;
  // Stands out when the count is above zero.
  needsAttention?: boolean;
}

export function countForRole(role: Role, issues: Issue[]): IssueNumber[] {
  const count = (matches: (issue: Issue) => boolean) => issues.filter(matches).length;
  const overdue = { label: 'Overdue', count: count((issue) => issue.isOverdue), needsAttention: true };
  const confirmed = { label: 'Confirmed fixed', count: count((issue) => Boolean(issue.confirmedAt)) };

  if (role === 'coordinator') {
    return [
      { label: 'Open', count: count(isOpen) },
      { label: 'Not assigned', count: count((issue) => isOpen(issue) && !issue.assignedResponderMembershipId), needsAttention: true },
      overdue,
      confirmed,
    ];
  }
  if (role === 'responder') {
    return [
      { label: 'To do', count: count(isWithTeam) },
      overdue,
      { label: 'Waiting for resident', count: count(needsResident) },
      confirmed,
    ];
  }
  return [
    { label: 'Being worked on', count: count(isWithTeam) },
    { label: 'Needs your answer', count: count(needsResident), needsAttention: true },
    confirmed,
  ];
}

export function countOpenByCategory(issues: Issue[]): IssueNumber[] {
  const openIssues = issues.filter(isOpen);
  return (Object.keys(issueCategoryLabel) as IssueCategory[])
    .map((category) => ({
      label: issueCategoryLabel[category],
      count: openIssues.filter((issue) => issue.category === category).length,
    }))
    .filter((item) => item.count > 0)
    .sort((first, second) => second.count - first.count);
}

function isOpen(issue: Issue) {
  return issue.status !== 'resolved';
}

function isWithTeam(issue: Issue) {
  return isOpen(issue) && !needsResident(issue);
}
