// Remembers the language a person uses to talk about issues.
import { languages, type ReportLanguage } from '../models';

const storageKey = 'apni-baat-language';

export function readLanguage(): ReportLanguage {
  try {
    const saved = localStorage.getItem(storageKey);
    return Object.values(languages).find((language) => language.name === saved)?.name ?? 'Hindi';
  } catch {
    return 'Hindi';
  }
}

export function saveLanguage(language: ReportLanguage) {
  try {
    localStorage.setItem(storageKey, language);
  } catch {
    // The choice still works until the page closes.
  }
}
