// Defines frontend data types and display labels.
export type Role = 'resident' | 'coordinator' | 'responder';
export type ReportLanguage = 'Hindi' | 'English';
export type ReportStep = 'report' | 'review';
export type IssueStatus = 'submitted' | 'acknowledged' | 'in_progress' | 'needs_info' | 'resolved';
export type IssueCategory = 'water_supply' | 'cleaning_waste' | 'electrical_lighting' | 'lift_maintenance' | 'general_repair' | 'other';

export interface User {
  id: string;
  email: string;
}

export interface Community {
  id: string;
  name: string;
  type: string;
  role: Role;
}

export interface CommunityMembership {
  communityId: string;
  communityName: string;
  communityType: string;
  role: Role;
}

export interface InvitationPreview {
  communityName: string;
  role: 'resident' | 'responder';
}

export interface TeamMember {
  id: string;
  role: Role;
  label: string;
}

export interface ReportDraft {
  category: IssueCategory;
  title: string;
  description: string;
  location: string;
  startedOn: string;
  language: ReportLanguage;
}

export interface IssueEvent {
  id: string;
  type: string;
  message: string | null;
  oldStatus: IssueStatus | null;
  newStatus: IssueStatus | null;
  createdAt: string;
  actorRole: Role | null;
}

export interface Issue {
  id: string;
  communityId: string;
  category: IssueCategory;
  title: string;
  description: string;
  location: string;
  startedOn: string | null;
  language: string;
  status: IssueStatus;
  assignedResponderMembershipId: string | null;
  createdAt: string;
  updatedAt: string;
  events?: IssueEvent[];
}

// Untitled reports use their opening words so people can tell them apart.
export function issueTitle(issue: Issue) {
  if (issue.title) return issue.title;
  return issue.description.length > 60 ? `${issue.description.slice(0, 57).trimEnd()}…` : issue.description;
}

export const statusLabel: Record<IssueStatus, string> = {
  submitted: 'Submitted',
  acknowledged: 'Acknowledged',
  in_progress: 'In progress',
  needs_info: 'Needs info',
  resolved: 'Resolved',
};

export const issueCategoryLabel: Record<IssueCategory, string> = {
  water_supply: 'Water supply',
  cleaning_waste: 'Cleaning & waste',
  electrical_lighting: 'Electrical & lighting',
  lift_maintenance: 'Lift',
  general_repair: 'General repair',
  other: 'Other',
};
