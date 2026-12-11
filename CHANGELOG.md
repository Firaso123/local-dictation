# Changelog

## v0.1.4 beta — 2026-12-11

- Unified input-source selector with microphone, browser tab, system/window audio, local media file, and direct HTTPS media URL.
- User-mediated screen sharing captures only audio for inference, supports pause/stop, releases all tracks on sharing end, and handles permission/no-audio/unsupported-browser errors.
- Mix stereo input to mono, reuse the existing transcription queue, endpoint detector, input meter, benchmarks and diagnostics.
- Direct URL import with CORS, credential-free fetch, HTTPS and content-type checks, 128 MiB cap, timeout and no app caching. No authenticated cloud API or YouTube downloader.
- Versioned application shell preserves existing model and runtime caches. No additional runtime packages.
- Added and rerun source-selection, capture-lifecycle, media import, audio graph and regression checks. Real screen picker and real-model inference remain unverified.

## v0.1.3 beta — 2026-12-11

Approved r4 test build promoted to a new version. Versioned shell cache; existing model/runtime caches remain intact. The launcher retains port 8766.

### Approved layout and media import

- Implement approved revision 5 layout: compact microphone toolbar, full-width speech settings with expandable help, adjustable and remembered editor height.
- Numeric max chunk (1–30 s, default 8) and pause sensitivity (100–5,000 ms, default 800); validate and clamp inputs.
- Conditional View original button, preserving access after a previous cleanup changed the transcript.
- Dynamic model-specific notes, collapsed by default, with original developer reference links and separately labeled application estimates.
- Audio/video import labeling and native audio-track decoding; clear errors for empty, damaged, unsupported, or video-only files. No new runtime dependencies.
- Update shell cache version; keep previous model/runtime caches and settings.


### Compact workspace improvements

- Compact microphone and recording toolbars, larger primary transcript, collapsed speech settings with live configuration summary, and compact performance cards.
- GPU option remains disabled with an explicit compatibility explanation and upstream issue link.
- New shell cache version; previous model downloads and preferences are preserved.

### Storage, microphone, benchmarking and diagnostics

- Visible in-editor animated activity row, distinct listening/processing/paused states and reduced-motion support.
- One storage selector: browser cache or application-folder model and runtime storage using standard-library Python localhost API. Separate install inventory, deletion, usage estimates and optional persistence.
- Confirmed reset control for app-owned data, models and runtime; leaves source code and unrelated data alone.
- Microphone selection, local input test/meter, device preferences and disconnect handling.
- Collapsible benchmark, installed models only, persistent live/controlled measurements and chunk-matched sample cap.
- Acoustic early endpoint detection with adjustable silence duration and fixed maximum chunk.
- Optional basic transcript cleanup, raw model output view/recovery.
- Collapsible browser-based diagnostics for hardware identification and transcription timings/queue/audio.
- Launcher port 8766 preserves the approved test build’s browser origin. No extra Python dependencies for runtime.

## v0.1.2 beta (published baseline)

- Initial activity indicator and clarified storage terminology/persistence feedback.

## v0.1.1 beta

- Disabled unverified GPU inference, versioned offline shell, retained editor selection/scroll, rejected silent benchmark samples.

## v0.1.0 beta

- Initial four-model local English speech recognition application.
