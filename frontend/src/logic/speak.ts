// Speaks Mitra's replies with the voice service or the browser.
import { createSpeech } from '../crud/voice';
import type { LanguageCode } from '../models';

// Reuse one player because phones allow sound only from a player started by a tap.
const player = new Audio();
const silence = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let finishSpeaking = () => {};

export function allowSound() {
  player.src = silence;
  void player.play().catch(() => undefined);
}

export function stopSpeaking() {
  player.pause();
  window.speechSynthesis?.cancel();
  finishSpeaking();
}

// Resolves when the reply ends or is stopped. It never fails because the reply is also on screen.
export async function speak(text: string, languageCode: LanguageCode, useService: boolean) {
  stopSpeaking();
  let stopped = false;
  const stoppedEarly = new Promise<void>((resolve) => {
    finishSpeaking = () => { stopped = true; resolve(); };
  });
  const speech = useService
    ? createSpeech(text, languageCode).then((audio) => stopped ? undefined : playAudio(audio))
    : speakWithBrowser(text, languageCode);
  await Promise.race([
    stoppedEarly,
    speech.catch(() => stopped ? undefined : speakWithBrowser(text, languageCode)),
  ]);
}

async function playAudio(audio: Blob) {
  const url = URL.createObjectURL(audio);
  try {
    player.src = url;
    const ended = new Promise<void>((resolve, reject) => {
      player.onended = () => resolve();
      player.onerror = () => reject(new Error('The reply could not be played.'));
    });
    await player.play();
    await ended;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function speakWithBrowser(text: string, languageCode: LanguageCode) {
  return new Promise<void>((resolve) => {
    if (!('speechSynthesis' in window)) return resolve();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = languageCode;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    // Some browsers never report the end, so continue after a generous reading time.
    window.setTimeout(resolve, 2000 + text.length * 90);
    window.speechSynthesis.speak(utterance);
  });
}
