# Local Dictation — v0.1.3 beta

## Review status

Based on the r4 build approved by the project owner after local testing on 11 December 2026. The owner reported that the tested model worked well; individual hardware, browser and offline cases were not separately documented. The launcher retains port 8766. No model or runtime weights are bundled.

## Executed checks

| Test | Result | Scope |
|---|---|---|
| JavaScript syntax (`app`, `core`, `worker`, `sw`, `capture`) | Pass | Actual source |
| Python compilation | Pass | Actual launcher |
| Node tests: RMS, silence, endpoint thresholds, fixed chunk, cleanup | 5/5 pass | Actual core functions |
| Node tests: shell upgrade, preserved model/runtime caches, offline shell/runtime cache and API bypass | 2/2 pass | Simulated service-worker environment |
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
| Page JavaScript errors | None in isolated desktop workflow | Actual UI logic with mock platform |

### Important limits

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
```

## Local acceptance checklist

- [ ] Extract the ZIP; start `START-WINDOWS.bat`; verify footer `v0.1.3 beta` at `http://localhost:8766/`.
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
