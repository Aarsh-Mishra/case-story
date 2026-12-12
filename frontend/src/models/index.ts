// Defines frontend data types and display labels.
export type Role = 'resident' | 'coordinator' | 'responder';
export type LanguageCode = keyof typeof languages;
export type ReportLanguage = typeof languages[LanguageCode]['name'];
export type ReportStep = 'report' | 'review';
export type IssueStatus = 'submitted' | 'acknowledged' | 'in_progress' | 'needs_info' | 'resolved';
export type IssuePriority = 'normal' | 'urgent' | 'emergency';
export type IssueCategory = 'water_supply' | 'cleaning_waste' | 'electrical_lighting' | 'lift_maintenance' | 'general_repair' | 'other';

// The languages Mitra can understand and speak.
export const languages = {
  'hi-IN': { name: 'Hindi', label: 'हिन्दी' },
  'en-IN': { name: 'English', label: 'English' },
  'bn-IN': { name: 'Bengali', label: 'বাংলা' },
  'gu-IN': { name: 'Gujarati', label: 'ગુજરાતી' },
  'kn-IN': { name: 'Kannada', label: 'ಕನ್ನಡ' },
  'ml-IN': { name: 'Malayalam', label: 'മലയാളം' },
  'mr-IN': { name: 'Marathi', label: 'मराठी' },
  'od-IN': { name: 'Odia', label: 'ଓଡ଼ିଆ' },
  'pa-IN': { name: 'Punjabi', label: 'ਪੰਜਾਬੀ' },
  'ta-IN': { name: 'Tamil', label: 'தமிழ்' },
  'te-IN': { name: 'Telugu', label: 'తెలుగు' },
} as const;

export function languageCodeOf(language: ReportLanguage) {
  const codes = Object.keys(languages) as LanguageCode[];
  return codes.find((code) => languages[code].name === language) ?? 'hi-IN';
}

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
  specialty: IssueCategory | null;
  openIssues: number;
  isSuggested: boolean;
}

export interface ReportDraft {
  category: IssueCategory;
  title: string;
  description: string;
  location: string;
  startedOn: string;
  language: ReportLanguage;
}

export interface SimilarIssue {
  id: string;
  category: IssueCategory;
  location: string | null;
  status: IssueStatus;
  createdAt: string;
  reportCount: number;
  alreadyFollowing: boolean;
}

export interface ReportCheck {
  isClear: boolean;
  category: IssueCategory;
  priority: IssuePriority;
  priorityReason: string | null;
  location: string | null;
  startedOn: string | null;
  similarIssue: SimilarIssue | null;
}

export interface Heard {
  text: string;
  languageCode: LanguageCode | null;
}

export interface ConversationState {
  draft: ReportDraft;
  expects: 'problem' | 'location' | 'same_issue' | 'confirmation';
  priority: IssuePriority;
  priorityReason: string | null;
  locationSkipped: boolean;
  declinedIssueId: string | null;
}

export interface ConversationTurn {
  reply: string;
  languageCode: LanguageCode;
  action: 'listen' | 'share' | 'join' | 'cancel';
  state: ConversationState;
  similarIssue: SimilarIssue | null;
}

export interface IssueConversationState {
  issueId: string | null;
  finishedIssueIds: string[];
  expects: 'update' | 'fixed' | 'reason' | 'reply' | 'confirmation';
  status: IssueStatus | null;
  message: string;
}

export interface SpokenUpdate {
  issueId: string;
  status: 'in_progress' | 'needs_info' | 'resolved' | 'confirmed' | null;
  message: string;
}

export interface IssueConversationTurn {
  reply: string;
  languageCode: LanguageCode;
  action: 'listen' | 'save' | 'stop';
  state: IssueConversationState;
  update: SpokenUpdate | null;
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
  priority: IssuePriority;
  priorityReason: string | null;
  dueAt: string;
  isOverdue: boolean;
  reportCount: number;
  confirmedAt: string | null;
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

// A resident answers the team's question or confirms that the repair worked.
export function needsResident(issue: Issue) {
  return issue.status === 'needs_info' || (issue.status === 'resolved' && !issue.confirmedAt);
}

export function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

export const statusLabel: Record<IssueStatus, string> = {
  submitted: 'Submitted',
  acknowledged: 'Acknowledged',
  in_progress: 'In progress',
  needs_info: 'Needs info',
  resolved: 'Resolved',
};

export const priorityLabel: Record<IssuePriority, string> = {
  normal: 'Normal',
  urgent: 'Urgent',
  emergency: 'Emergency',
};

export const issueCategorySymbol: Record<IssueCategory, string> = {
  water_supply: '≈',
  cleaning_waste: '♲',
  electrical_lighting: '⌁',
  lift_maintenance: '⇅',
  general_repair: '⚒',
  other: '•',
};

export const issueCategoryLabel: Record<IssueCategory, string> = {
  water_supply: 'Water supply',
  cleaning_waste: 'Cleaning & waste',
  electrical_lighting: 'Electrical & lighting',
  lift_maintenance: 'Lift',
  general_repair: 'General repair',
  other: 'Other',
};
