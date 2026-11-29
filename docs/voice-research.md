# Voice technology research for the shared issue desk

## What “smooth” voice interaction needs

The voice-led part of Apni Baat is the resident reporting an issue, filling in missing details, correcting the read-back, and hearing team updates. The coordinator and responder primarily need a clear queue and simple status controls; making every staff action voice-only would add complexity without improving the resident's main task.

A natural resident exchange needs quick speech recognition, turn-end detection, short spoken prompts, interruption handling, and reliable Hindi, English, and mixed Hindi-English performance in everyday noise. The current browser control offers Hindi and English locales; it has no dedicated Hinglish setting. A voice framework coordinates the pipeline, but the speech and conversation services connected to it determine much of the quality, cost, and privacy.

## Options

| Approach | Upside | Limits for Round 2 |
| --- | --- | --- |
| Browser speech APIs | Fastest key-free option for a guided demo; can speak each prompt and read a summary back. No separate voice server. | Speech recognition is not supported in every major browser; some browsers use a server-based recognizer and send audio to it. It is turn-based, so it does not feel like an always-on, interruptible conversation. |
| Pipecat + self-hosted SmallWebRTC | Realtime browser-to-server audio transport without a third-party calling account; the pipeline can be self-hosted and later swap transport providers. | Pipecat is orchestration and transport, not a ready speech model. We still need an STT model, conversation logic, and TTS. Local models mean more downloads, CPU/GPU needs, Docker complexity, and performance testing. |
| Hosted speech-to-speech provider | Potentially lower-latency, more conversational voice with less model hosting work. | Requires provider credentials, a server-side key, ongoing cost, and a fallback plan. It must remain optional if the hackathon app must start without a key. Never put a provider secret in frontend code. |

## Recommendation for this prototype

For the Round 2 prototype, start with guided resident turns: Mitra asks one short question, listens, asks for a missing building/area detail, and reads the issue back. The resident corrects it before it is shared with the community team. The coordinator then adds a simple written status/update, which the resident can read or hear in the app. Keep the voice interface behind a small replaceable adapter; do not add a realtime server pipeline unless browser speech fails the required language and reliability checks.

The guided browser speech recommendation is approved for the local prototype. Pipecat has not been selected. Check Hindi, English, and mixed-language accuracy in the demo browsers; before choosing a realtime provider, compare interruption handling, latency on mobile networks, noise handling, data retention, cost, and operation when the provider is unavailable.

## Consent and handling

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
