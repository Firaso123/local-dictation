# Changelog

## v0.1.1 — proposed critical review fixes

- Temporarily disable WebGPU (including worker guard) while q8 decoder correctness is unverified on v3.8.1.
- Version the app shell, fetch fresh install assets, retire obsolete shell caches while preserving models/runtime.
- Attempt service-worker client claim after hard reload; allow CPU setup if offline control is unavailable, with a warning.
- Preserve the active editor selection and scroll when appending speech.
- Reject silent samples for microphone/file benchmarks; require at least one second for a saved microphone sample.

Real-model and browser regression validation remains required.

## v0.1.0 — initial public beta

- Four downloadable English-only Whisper models with browser caching.
- Microphone dictation, audio-file transcription, editable transcript, TXT export.
- CPU/WebAssembly and optional WebGPU inference.
- Measured real-time throughput comparison and hardware guidance.
- Offline-capable PWA and local Python launcher.

End-to-end browser, inference and offline tests remain pending.
