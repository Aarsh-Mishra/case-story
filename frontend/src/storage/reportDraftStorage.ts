// Stores and restores the unfinished report draft for this tab.
import { languages, type IssueCategory, type ReportDraft, type ReportStep } from '../models';

interface SavedReportDraft {
  communityId: string;
  draft: ReportDraft;
  step: ReportStep;
}

const storagePrefix = 'apni-baat-report-draft:';
const categories: IssueCategory[] = [
  'water_supply', 'cleaning_waste', 'electrical_lighting', 'lift_maintenance', 'general_repair', 'other',
];

export function readReportDraft(userId: string, communityId: string): SavedReportDraft | null {
  // Scope the tab-local draft to its owner; never restore it in another community.
  const key = storagePrefix + userId;
  try {
    const value = sessionStorage.getItem(key);
    if (!value) return null;

    const saved = JSON.parse(value) as SavedReportDraft;
    if (saved.communityId !== communityId || !isSavedDraft(saved)) {
      sessionStorage.removeItem(key);
      return null;
    }
    return saved;
  } catch {
    clearReportDraft(userId);
    return null;
  }
}

export function saveReportDraft(userId: string, communityId: string, draft: ReportDraft, step: ReportStep) {
  try {
    sessionStorage.setItem(storagePrefix + userId, JSON.stringify({ communityId, draft, step }));
  } catch {
    // Keep the report usable in memory when browser storage is unavailable.
  }
}

export function clearReportDraft(userId: string) {
  try {
    sessionStorage.removeItem(storagePrefix + userId);
  } catch {
    // Storage may be unavailable in some browser modes.
  }
}

function isSavedDraft(value: SavedReportDraft): boolean {
  return Boolean(value)
    && typeof value.communityId === 'string'
    && typeof value.draft?.description === 'string'
    && typeof value.draft?.title === 'string'
    && typeof value.draft?.location === 'string'
    && typeof value.draft?.startedOn === 'string'
    && categories.includes(value.draft?.category)
    && Object.values(languages).some((language) => language.name === value.draft?.language)
    && (value.step === 'report' || value.step === 'review');
}
