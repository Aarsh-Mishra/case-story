// Contains HTTP requests for speech and Mitra's conversation.
import { api, repeatIfLost, request } from './api';
import type { ConversationState, ConversationTurn, Heard, IssueConversationState, IssueConversationTurn, LanguageCode } from '../models';

export async function isVoiceServiceAvailable() {
  const result = await api<{ isAvailable: boolean }>('/api/v1/voice/status');
  return result.isAvailable;
}

// Detects the language when none is given.
export async function transcribe(audio: Blob, languageCode: LanguageCode | null) {
  const query = languageCode ? `?languageCode=${languageCode}` : '';
  return repeatIfLost(() => api<Heard>(`/api/v1/voice/transcriptions${query}`, {
    method: 'POST',
    headers: { 'content-type': audio.type },
    body: audio,
    signal: AbortSignal.timeout(15_000),
  }));
}

export async function createSpeech(text: string, languageCode: LanguageCode) {
  const response = await request('/api/v1/voice/speech', {
    method: 'POST',
    body: JSON.stringify({ text, languageCode }),
    signal: AbortSignal.timeout(12_000),
  });
  return response.blob();
}

export async function takeTurn(communityId: string, text: string, languageCode: LanguageCode, state: ConversationState) {
  return repeatIfLost(() => api<ConversationTurn>(`/api/v1/communities/${communityId}/conversation`, {
    method: 'POST',
    body: JSON.stringify({ text, languageCode, state }),
    signal: AbortSignal.timeout(15_000),
  }));
}

export async function talkAboutIssues(
  communityId: string, text: string, languageCode: LanguageCode, state: IssueConversationState,
) {
  return repeatIfLost(() => api<IssueConversationTurn>(`/api/v1/communities/${communityId}/issue-conversation`, {
    method: 'POST',
    body: JSON.stringify({ text, languageCode, state }),
    signal: AbortSignal.timeout(15_000),
  }));
}
