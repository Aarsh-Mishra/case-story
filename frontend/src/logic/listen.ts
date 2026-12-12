// Listens to a person with a recording or the browser's speech recognition.
import type { LanguageCode } from '../models';

// A recording still needs the speech service. The browser returns text itself.
export type Speech = { audio: Blob } | { text: string };

export interface Listening {
  // Resolves with empty text when nothing was said.
  speech: Promise<Speech>;
  finish: () => void;
  cancel: () => void;
}

const checkEveryMs = 50;
// Short enough to catch a quick yes.
const shortestSpeechMs = 100;
const silenceAfterSpeechMs = 1400;
const waitForSpeechMs = 8000;
// The speech service accepts up to 30 seconds.
const longestRecordingMs = 28_000;

export async function listenWithRecording(onSpeaking: (speaking: boolean) => void): Promise<Listening> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  const meter = createSpeechMeter(stream);
  let elapsed = 0;
  let speechMs = 0;
  let silenceMs = 0;
  let finishedByHand = false;

  const stop = () => {
    if (recorder.state !== 'inactive') recorder.stop();
  };
  const timer = window.setInterval(() => {
    const speaking = meter.isSpeaking();
    onSpeaking(speaking);
    elapsed += checkEveryMs;
    if (speaking) speechMs += checkEveryMs;
    silenceMs = speaking ? 0 : silenceMs + checkEveryMs;

    const finishedSpeaking = speechMs >= shortestSpeechMs && silenceMs >= silenceAfterSpeechMs;
    const saidNothing = speechMs < shortestSpeechMs && elapsed >= waitForSpeechMs;
    if (finishedSpeaking || saidNothing || elapsed >= longestRecordingMs) stop();
  }, checkEveryMs);

  const speech = new Promise<Speech>((resolve) => {
    recorder.ondataavailable = (event) => chunks.push(event.data);
    recorder.onstop = () => {
      window.clearInterval(timer);
      stream.getTracks().forEach((track) => track.stop());
      meter.close();
      // A quiet voice may miss the meter, so trust the resident when they press Done.
      if (speechMs < shortestSpeechMs && !finishedByHand) resolve({ text: '' });
      else resolve({ audio: new Blob(chunks, { type: recorder.mimeType }) });
    };
  });
  recorder.start();

  return {
    speech,
    finish: () => { finishedByHand = true; stop(); },
    cancel: () => { speechMs = 0; stop(); },
  };
}

// Compares each moment with the quietest recent sound, so steady background noise is ignored.
function createSpeechMeter(stream: MediaStream) {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  context.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  const recentLevels: number[] = [];

  return {
    isSpeaking: () => {
      analyser.getFloatTimeDomainData(samples);
      const level = Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
      recentLevels.push(level);
      if (recentLevels.length > 80) recentLevels.shift();
      return level > Math.max(0.012, Math.min(...recentLevels) * 2.5);
    },
    close: () => void context.close(),
  };
}

interface SpeechRecognitionLike {
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

function browserRecognition() {
  const speechWindow = window as SpeechWindow;
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
}

export function canListenWithBrowser() {
  return Boolean(browserRecognition());
}

export function canRecord() {
  return Boolean(navigator.mediaDevices) && 'MediaRecorder' in window;
}

export function listenWithBrowser(languageCode: LanguageCode): Listening {
  const Recognition = browserRecognition();
  if (!Recognition) throw new Error('Voice is unavailable in this browser.');
  const recognizer = new Recognition();
  recognizer.lang = languageCode;
  let text = '';

  const speech = new Promise<Speech>((resolve, reject) => {
    recognizer.onresult = (event) => {
      text = Array.from(event.results, (result) => result[0]?.transcript.trim()).filter(Boolean).join(' ');
    };
    recognizer.onerror = (event) => {
      if (event?.error !== 'no-speech' && event?.error !== 'aborted') reject(new Error('The browser could not listen.'));
    };
    recognizer.onend = () => resolve({ text });
  });
  recognizer.start();
  return { speech, finish: () => recognizer.stop(), cancel: () => recognizer.abort() };
}
