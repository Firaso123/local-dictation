# Local Dictation — v0.1.4 beta

## Review status

Based on the exact v0.1.3 ZIP derived from the r4 build approved by the project owner after local testing on 11 December 2026. The project owner approved the v0.1.4 test build for publication. Approval does not establish that all real-device acceptance checks were executed. The owner reported that the tested model worked well; individual hardware, browser and offline cases were not separately documented. The launcher retains port 8766. No model or runtime weights are bundled.

## Executed checks

| Test | Result | Scope |
|---|---|---|
| JavaScript syntax (`app`, `core`, `worker`, `sw`, `capture`) | Pass | Actual source |
| Python compilation | Pass | Actual launcher |
| Node tests: RMS, silence, endpoint thresholds, fixed chunk, cleanup, number validation, capture hints, media URL/type validation | 7/7 pass | Actual core functions |
| Node tests: shell upgrade, preserved caches, offline cache and API bypass, direct media cache bypass, stereo-to-mono worklet | 4/4 pass | Simulated service-worker / worklet host |
| Python launcher HTTP integration tests | 4/4 pass | Actual loopback HTTP server; upstream downloads simulated |
| Approved workspace: editor size/position, GPU disabled, full-width numeric settings, expandable help, conditional original button, dynamic model notes | Pass | Chromium, isolated UI simulation |
| Desktop Chromium UI rendering and activity animation | Pass | Actual markup, styles and app logic, mocked browser platform/inference |
| Microphone dropdown, device selection, local input meter | Pass | Mock audio devices and samples |
| Early submission, pause/resume/stop, correction, original recovery | Pass | Simulated audio and model output |
| Audio and video transcription workflow | Pass | Simulated decoding and inference |
| Actual native media decoding: WAV, MP4/AAC, WebM/Opus | 3/3 pass | Actual Chromium Web Audio decoder and resampler; synthetic audio (not AI inference) |
| Error handling: video without audio, corrupt file, empty file | 3/3 pass | Actual Chromium decode path |
| Benchmark installed-only list, saved records, mode switching and removal | Pass | Simulated model/cache/backend |
| Persistence denied feedback and reset | Pass | Mock storage API; actual launcher deletion separately verified |
| Reduced-motion and mobile layout | Pass | Chromium, 390 px viewport |
| Browser tab audio selection, start, pause/resume, external Stop sharing, audio-only source, track cleanup | Pass | Actual UI logic with simulated getDisplayMedia and inference |
| System/window capture, explicit stop and queue drain | Pass | Simulated display stream and inference |
| No shared audio, denied permission, wrong surface, unsupported browser | Pass | Simulated browser picker/API |
| Direct media URL import, benchmark reuse, HTTPS validation, HTML rejection, CORS errors, HTTP errors, size cap via header, omitted credentials/referrer/cache | Pass | Mock fetch responses and model output |
| Native audio graph and stream cleanup | Pass | Real Chromium Web Audio ScriptProcessor path with a synthetic stereo MediaStream; not real display capture |
| Mobile layouts for all five source modes | Pass | Chromium, isolated UI simulation |
| Page JavaScript errors | None in isolated desktop workflow | Actual UI logic with mock platform |

### Important limits

- The actual OS/browser sharing picker, capture from YouTube/Google Drive/OneDrive, real system/window audio availability, and direct media fetch from a real remote server have not been verified. This environment still returns `ERR_BLOCKED_BY_ADMINISTRATOR` for Chromium localhost navigation. Simulated picker tests exercise the application logic, not the browser permission UI. The native graph test used a real synthetic audio stream and the ScriptProcessor fallback; the AudioWorklet processor's mono/stereo conversion was separately unit-tested, not executed through the real worklet loader. Authenticated cloud-file APIs are not implemented.

- Chromium was blocked from navigating to localhost or external URLs by environment policy (`ERR_BLOCKED_BY_ADMINISTRATOR`). The browser tests therefore used an isolated page with the actual UI source, mock storage, microphone/audio and inference APIs, and a simulated reload. They are not end-to-end integration tests of the production worker.
- The Python test client could reach the actual local HTTP server. API tests covered file storage and inventory, atomic handling of interrupted downloads, cached reuse, removal and reset, runtime storage, unknown models, cross-origin and host checks, and symlink rejection. Remote asset data was simulated.
- External DNS/network access to Hugging Face and jsDelivr was unavailable to the test process. Real Whisper downloads, actual inference quality, actual runtime/ONNX asset compatibility, physical microphone selection and unplugging, real browser persistence decisions, service-worker registration/update and full offline inference remain unverified. No real performance values were measured.
- Browser-only live system utilization and exact RAM/VRAM usage are intentionally excluded. The diagnostics section exposes only available browser telemetry and measured timings.
- PWA installation, clipboard permissions, native TXT export and actual Windows batch execution still need local acceptance testing. The existing controls remain present.

## Developer checks (optional)

From the extracted folder:

```sh
node --test tests/test_core.mjs tests/test_sw.cjs
python -m unittest discover -s tests
```

The optional isolated UI check uses Playwright and Chromium (development test tools only, never needed to run the application). Set `CHROMIUM` to the executable location if necessary; screenshots default to the system temporary directory or `DICTATION_TEST_OUTPUT`.

```sh
python tests/browser_ui_check.py
# Optional native decoding check; requires ffmpeg for generating test fixtures only
python tests/media_decode_check.py
python tests/audio_graph_check.py
```

## Local acceptance checklist

- [ ] Extract the ZIP; start `START-WINDOWS.bat`; verify footer `v0.1.4 beta` at `http://localhost:8766/`.
- [ ] Select Application folder and download Tiny.en. Verify files appear under `models/` and `runtime/`; load completes, installed count is one.
- [ ] Test microphone selection and level with two physical inputs; stop the test. Try denying permission and unplugging the active device.
- [ ] Check compact microphone/recording controls and the enlarged editor. Change the four speech settings directly above the editor; expand Help, resize the editor, and check model-specific notes for each model.
- [ ] Start microphone; verify animated dots are visible, and status changes while processing. Pause, resume and stop. Check manual editor selection and scrolling during appended output.
- [ ] Set maximum chunk to 15 seconds, enable endpoint detection at 800 ms, speak for approximately 3–5 seconds, then pause. Verify audio submits before 15 seconds. Disable endpoint detection and compare. Test other numeric sensitivity and duration values, silence and noise.
- [ ] Try basic cleanup on filler words/repetitions, view original, restore after confirming. Check normal editing, Copy, Export TXT and Clear.
- [ ] Transcribe a short WAV or MP3, then an MP4 and WebM video with speech. Confirm video without audio fails clearly. Verify diagnostics show input/chunk/queue/inference timing as appropriate, and no fabricated system utilization.
- [ ] Expand benchmark; verify only installed models are shown, latest live results populate, and a controlled run works with a single installed model. Install a second model and run a fair comparison with the same audio. Reopen to check persistence.
- [ ] Switch to Browser cache. Check independent model inventory and download/load. Try requesting persistence; a refusal should not prevent use. Remove the selected cache model; confirm folder files remain. Repeat removal in folder mode.
- [ ] In each mode, fully load a model while online, close/reopen, disconnect the internet, and repeat transcription. Verify actual offline inference rather than relying on the shell indicator.
- [ ] After exporting important text, press Reset. Verify confirmation; all app-managed downloads, drafts, settings and performance history at the current origin and folder are cleared. Source files and external exports remain. Check cancel leaves data intact.
- [ ] Check the console for errors. Record actual benchmark rates and browser/device/OS versions. Report any failed scenario in the issue tracker.

## New v0.1.4 acceptance checks

- [ ] In Chrome or Edge, open an authorized English video in another tab. Load a model, select Browser tab, click Share tab audio and enable audio in the picker. Play the video; verify the dBFS meter, transcription, queue and benchmark sample. Test Pause / Resume, Stop, and the browser's own Stop sharing button. Verify capture indicator disappears and no tracks remain active.
- [ ] Repeat with Google Drive and OneDrive video player pages. No app login should be needed beyond your existing browser session.
- [ ] Test system/window audio with a supported browser and OS; check that sharing audio is offered. Verify the app handles a missing audio track and permission denial without leaving sharing active.
- [ ] Select Direct media URL and try an authorized CORS-enabled HTTPS MP3 or MP4 link under 128 MiB. Verify decoding and transcription; try a normal player URL or a CORS-restricted link and check the explanatory failure.
- [ ] Return to microphone and local media-file input; verify the previous v0.1.3 workflows.
- [ ] Verify the same browser origin still sees prior cached models and settings. If using a separate extracted folder, copy your existing models/runtime directories; do not use Reset solely to refresh the application shell.
