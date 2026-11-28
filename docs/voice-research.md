# Voice technology research

## What “smooth” voice interaction needs

A natural exchange needs quick speech recognition, turn-end detection, short spoken prompts, interruption handling, and reliable Hindi/Hinglish performance in everyday noise. A voice framework coordinates the pipeline, but the speech and conversation services connected to it determine much of the quality, cost, and privacy.

## Options

| Approach | Upside | Limits for Round 2 |
| --- | --- | --- |
| Browser speech APIs | Fastest key-free option for a guided demo; can speak each prompt and read a summary back. No separate voice server. | Speech recognition is not supported in every major browser; some browsers use a server-based recognizer and send audio to it. It is turn-based, so it does not feel like an always-on, interruptible conversation. |
| Pipecat + self-hosted SmallWebRTC | Realtime browser-to-server audio transport without a third-party calling account; the pipeline can be self-hosted and later swap transport providers. | Pipecat is orchestration and transport, not a ready speech model. We still need an STT model, conversation logic, and TTS. Local models mean more downloads, CPU/GPU needs, Docker complexity, and performance testing. |
| Hosted speech-to-speech provider | Potentially lower-latency, more conversational voice with less model hosting work. | Requires provider credentials, a server-side key, ongoing cost, and a fallback plan. It must remain optional if the hackathon app must start without a key. Never put a provider secret in frontend code. |

## Recommendation for this prototype

For a small, reliable Round 2 flow, start with guided turns: Mitra speaks a short question, listens once, asks for the location if it is missing, and reads the final details back. The resident can correct the draft before a database write. Keep the voice interface behind a replaceable service boundary so a later approved Pipecat pipeline can replace it without redesigning the screen flow.

This recommendation is **not approval to implement**. Pipecat has not been selected. Before choosing a realtime provider, compare Hindi/Hinglish accuracy, interruption handling, latency on mobile networks, noise handling, data retention, cost, and operation when the provider is unavailable.

## Consent and handling

- Ask before enabling microphone capture.
- Explain that a browser recognizer may process speech through its own service; behavior varies by browser.
- Keep microphone audio out of the Case Story API and database.
- Let the user review and correct recognized text before it is saved.
- Preserve a typed fallback when speech support is missing or declined.
- Do not claim offline/private local recognition unless that exact browser and model path has been verified.

## Sources

- [Pipecat: choosing a transport](https://docs.pipecat.ai/client/concepts/choosing-a-transport) — SmallWebRTC, hosted transports, server/client pairing, and key handling.
- [MDN: SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) — browser support is limited and some recognizers are server-based.
- [MDN: using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API) — on-device mode requires supported browser features and language packs.
