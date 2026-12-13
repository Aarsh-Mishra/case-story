# Voice technology research for the shared issue desk

**History only.** This was written for Round 2. The app now uses Sarvam for the whole conversation; see [Progress and handoff](progress.md).

## What “smooth” voice interaction needs

The voice-led part of the product vision is the resident reporting an issue and correcting it before sharing. In the prototype, the resident uses browser recognition to create a transcript and browser speech synthesis reads back the report during review. Issue timeline updates are text. Coordinators and responders use a clear queue and simple status controls.

A natural resident exchange needs quick speech recognition, turn-end detection, short spoken prompts, interruption handling, and reliable Hindi, English, and mixed Hindi-English performance in everyday noise. The current browser control offers Hindi and English locales; it has no dedicated Hinglish setting. A voice framework coordinates the pipeline, but the speech and conversation services connected to it determine much of the quality, cost, and privacy.

## Options

| Approach | Upside | Limits for Round 2 |
| --- | --- | --- |
| Browser speech APIs | Fastest key-free option for a guided demo; can speak each prompt and read a summary back. No separate voice server. | Speech recognition is not supported in every major browser; some browsers use a server-based recognizer and send audio to it. It is turn-based, so it does not feel like an always-on, interruptible conversation. |
| Pipecat + self-hosted SmallWebRTC | Realtime browser-to-server audio transport without a third-party calling account; the pipeline can be self-hosted and later swap transport providers. | Pipecat is orchestration and transport, not a ready speech model. We still need an STT model, conversation logic, and TTS. Local models mean more downloads, CPU/GPU needs, Docker complexity, and performance testing. |
| Hosted speech-to-speech provider | Potentially lower-latency, more conversational voice with less model hosting work. | Requires provider credentials, a server-side key, ongoing cost, and a fallback plan. It must remain optional if the hackathon app must start without a key. Never put a provider secret in frontend code. |

## Current choice

The finale build uses Sarvam through the Apni Baat API. See the voice rows in [Decisions](decisions.md). The notes below describe the earlier Round 2 prototype.

## Round 2 recommendation

The Round 2 prototype uses browser speech recognition for resident capture and browser speech synthesis for report read-back on review. It does not generate follow-up questions or speak issue timeline updates. The browser microphone permission prompt is controlled by the browser; raw audio is not sent to the Apni Baat API.

The user confirmed that Hindi and English real voice flows work in their local browser. This does not establish support or accuracy across other browsers or mixed-language speech. Pipecat has not been selected. Further browser validation and provider evaluation are future work, only if the product needs it.

## Round 2 consent and handling

- Let the browser request microphone access when the resident starts speaking.
- Explain that a browser recognizer may process speech through its own service; behavior varies by browser.
- Keep microphone audio out of the Apni Baat API and database.
- Let the user review and correct recognized text before it is saved.
- Explain clearly when speech support is missing; the prototype's first report step remains voice-only.
- Do not claim offline/private local recognition unless that exact browser and model path has been verified.

## Sources

- [Pipecat: choosing a transport](https://docs.pipecat.ai/client/concepts/choosing-a-transport) — SmallWebRTC, hosted transports, server/client pairing, and key handling.
- [MDN: SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) — browser support is limited and some recognizers are server-based.
- [MDN: using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API) — on-device mode requires supported browser features and language packs.
