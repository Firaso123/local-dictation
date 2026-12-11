# Local Dictation

**v0.1.3 beta** · Open source · Local AI · Offline-capable · No-code · Privacy-first

## About the project

Local Dictation is an open-source, local-first application designed to simplify the use, evaluation and optimization of AI-powered speech recognition models.

The project provides an intuitive environment for downloading, running, testing, comparing and tuning speech recognition models without requiring programming knowledge, complex configurations or paid APIs.

Beyond everyday dictation, Local Dictation aims to serve as an accessible experimentation and benchmarking platform, enabling users to evaluate model performance, monitor relevant KPIs and optimize transcription settings according to their hardware capabilities and individual requirements.

## Project objectives

- **Run:** Easily download and execute speech recognition models.
- **Test:** Experiment with different models, configurations and transcription parameters.
- **Compare:** Benchmark models under comparable conditions.
- **Tune:** Optimize transcription settings for accuracy, responsiveness and computational efficiency.
- **Monitor:** Track performance indicators, processing speed, latency and resource consumption wherever supported.
- **Simplify:** Provide an intuitive interface with minimal dependencies and no programming requirements.
- **Protect privacy:** Perform AI inference locally without relying on external inference services.
- **Operate offline:** Enable independent operation after the required models and runtime components have been downloaded.

## Current implementation

One browser application, four English-only Whisper models, local inference with Transformers.js 3.8.1 and CPU/WASM. No account, API key, paid API, or additional Python packages. Models and the runtime are downloaded separately on first use; the ZIP does not contain model weights.

## Quick start (Windows)

1. Extract the entire ZIP into a new writable folder. Do not run it directly from the ZIP.
2. Install Python 3.9 or later if not already installed (https://www.python.org/downloads/). No `pip install` is necessary.
3. Double-click `START-WINDOWS.bat`. Leave its console window open. The launcher opens **http://localhost:8766/**. This preserves the origin used by the approved test build. Earlier published versions used 8765, so browser data from that port is separate.
4. Open in Chrome or Edge, select Tiny.en, CPU and Application folder, then click **Download & load**. Keep the internet connected until loading completes. The local launcher may take time to finish a large download before the next progress update.
5. Choose the microphone (permission may be needed for device names), test its input level, stop the test, then start dictating. Export any important transcript before resetting.

macOS/Linux: `python3 launch.py`. To change the port: `python launch.py --port 8766`. The launcher binds to IPv4 loopback only. Do not double-click `index.html` directly; microphone, service workers and storage need localhost or trusted HTTPS.

## Storage — one app, two choices

- **Application folder** (default with the local launcher): downloads approved model files into `models/<organization>/<model>/` and the pinned Transformers.js/WASM runtime into `runtime/`. Actual stored bytes and installed model count are displayed. A model is considered installed when the required files exist and a successful load has been recorded. No model files are uploaded to GitHub. Downloads are staged in temporary files and atomically renamed after size checks; this is not cryptographic model verification.
- **Browser cache**: stores model weights in per-model Cache Storage caches. The shared runtime is cached separately by the service worker. Site usage and quota are estimates, not physical free disk space. `Request persistent storage` asks the browser to protect this origin from routine automatic eviction; the browser can decline. A denial does not stop download or inference.
- Switching modes unloads the model; it does not migrate or delete downloads. Remove acts on the selected model and storage mode. When both locations contain the same model, their measurements are tracked separately.
- Preferences, transcript drafts, original model output and performance records remain in browser localStorage for the current origin/profile, including when model files are in the application folder. Export important text as TXT before moving the folder.
- Static HTTPS hosting (including GitHub Pages) does not need Python, but only Browser cache is available there. The launcher API is not meant to be exposed publicly.
- **Reset application data & models** asks for confirmation, deletes accessible app-managed model and runtime files in both storage locations (if the local launcher is accessible), clears app-owned browser settings, original/output drafts and benchmark history, unloads the model, and reloads. The app shell, source code, unrelated site data, browser permissions, exported TXT files and data in other browser origins/profiles are not removed. Close other copies/tabs before resetting. The browser's persistence permission itself is controlled by the browser.

## Dictation

- Choose the microphone, or System default. Test microphone shows the live dBFS level without transcribing. Device labels may be hidden until permission is granted; hot-plug behavior depends on the browser and OS.
- Max chunk: enter 1–30 seconds (default 8). With end-of-speech detection enabled, the application also submits audio after the entered silence duration (100–5,000 ms, default 800). This is a lightweight amplitude-based speech detector, not a neural VAD or sentence parser. Noise, quiet voices and long hesitation can cause false detection. Disable it for fixed-duration chunks.
- Animated dots inside the editor distinguish listening and processing; paused uses static dots and idle hides the indicator. Reduced-motion preferences intentionally disable animation while retaining visible status text.
- Optional Basic cleanup removes common fillers and immediately repeated alphabetic words. It is not contextual self-correction and may remove intentional repetitions; it is OFF by default. `View original` is available when cleanup is enabled or a previous cleanup changed the transcript. It shows model output before cleanup; replacing the editor requires confirmation and overwrites manual edits.
- Imported audio/video files are decoded in memory using the browser’s native audio-track decoder; the visual track is ignored. WAV, AAC-in-MP4, and Opus-in-WebM were verified using real Chromium decoding of synthetic tone fixtures. Other formats/codecs vary by browser. Unsupported, damaged, video-only or empty files report errors. No FFmpeg is required to run the application. Large media can use substantial RAM. Pause flushes buffered speech; Stop drains queued audio. The editor remains editable, and Copy / Export TXT / Clear continue to work.

## Benchmark and Advanced Diagnostics

Benchmark is collapsed by default; only successfully installed models in the selected storage mode appear. One installed model is enough. Normal transcription automatically records the latest performance per model; controlled benchmarking uses the same audio clip (up to the selected maximum chunk, potentially shorter if only a short clip was recorded) for each selected/installed model after a warm-up. Select a file or capture at least one second of non-silent audio first. Latest results persist per model, storage mode and backend. Old controlled results may be based on different audio or settings; rerun all installed models on the same clip for a fair comparison. Synthetic test values are not included in the delivered app.

Score = clamp(round(100 × audio duration / inference time), 1, 100). Uncapped real-time factor = audio duration / inference duration. 100% is real-time or faster; 50% is half real-time throughput. Queue delay, decoding and capture are not part of this score.

Advanced Diagnostics is collapsible and shows logical CPU cores, approximate browser-reported RAM where available, WebGPU API presence, active CPU backend, input level, detected speech, current chunk, pending chunks/seconds (including active), last audio/inference duration, submission-to-editor latency and real-time factor. It does NOT measure system-wide CPU utilization, free RAM, per-model RAM, GPU utilization or VRAM. WebGPU remains disabled pending real-model correctness tests. No third-party Python packages are used at runtime.

## Supported models and languages

| Model | Architecture | Language | Native streaming | Parameters | Approx. q8 weights | Suggested system RAM |
|---|---|---|---|---:|---:|---:|
| Whisper Tiny.en | Whisper | English | No | 39 M | 41 MB | 4 GB |
| Whisper Base.en | Whisper | English | No | 74 M | 77 MB | 4–8 GB |
| Whisper Small.en | Whisper | English | No | 244 M | 249 MB | 8 GB |
| Whisper Medium.en | Whisper | English | No | 769 M | 776 MB | 16 GB |

Figures are planning estimates, not certified minimums. Tokenizers and shared runtime add space. The actual model sizes and CPU performance depend on the files and browser. Medium may exceed browser memory limits.

## Deployment flexibility

Local Dictation is designed as a local-first, browser-based application with flexible deployment options:

- Local execution on personal computers.
- Offline operation after the required components have been downloaded.
- GitHub Pages and static web hosting.
- VPS and cloud infrastructure.
- Self-hosted private or enterprise environments.

Regardless of the hosting environment, the current architecture performs AI inference directly on the user's device, minimizing server-side computational requirements and preserving audio privacy. Remote web hosting requires HTTPS for microphone access and service workers. The optional local launcher uses Python 3 and its standard library; static hosting does not require Python on the user's device.

### Web hosting / GitHub Pages

The repository is ready for static HTTPS hosting. The repository owner can enable Pages in **Settings → Pages → Build and deployment → Deploy from a branch → main → / (root) → Save**. Expected URL: https://firaso123.github.io/local-dictation/ (not verified live). Python is not needed for the hosted version. Browser storage is separate for different origins. Application-folder storage is only available through the localhost launcher.

## Offline checklist

1. In each storage mode, download and load a model while online. Record a short sample.
2. Close the page, keep the same launcher port and browser profile, disconnect the internet, reopen, load the installed model and record again.
3. For folder mode, keep the complete `models/` and `runtime/` directories next to the application. Browser cache mode requires the shared runtime and model cache to remain available. On a new browser profile, folder-mode model files should remain available, but this real-runtime workflow has not yet been validated.
4. If the shell is stale, reopen normally after the service worker updates. Do not clear site data unless you intend to delete browser-cached models and drafts.

## Testing and privacy

See `TESTING.md` for exact test results, limitations and the local acceptance checklist. Real-model end-to-end testing is outstanding because outbound model/CDN downloads and Chromium navigation were blocked in the test environment. The project owner reported successful local testing of the r4 candidate on 11 December 2026; this is a beta release, not a fully validated production release.

Speech audio is processed in the browser. The folder launcher serves and downloads model/runtime assets, not speech. Model downloads contact Hugging Face and runtime downloads contact jsDelivr. No speech data is intentionally sent to these servers. Local drafts are not encrypted. Model revisions are fetched from upstream main, as in the original app. No speech files are written to the project folder automatically.

Application source: MIT (LICENSE). Runtime and models retain upstream licenses. See https://huggingface.co/docs/transformers.js/v3.8.1/index and model links in the UI.

### Workspace layout
Compact microphone and recording controls share the top area. Four full-width speech controls sit directly above the editor; Help expands explanations. Use the resize handle or − / + to adjust editor height; your preference is saved locally. Hardware & model notes are collapsed by default and update with the selected model, separating OpenAI reference specifications from this app’s planning estimates. WebGPU remains disabled pending real-model correctness validation for q8 decoding.

## Future development

Local Dictation is intended to evolve beyond its initial English-only implementation and Whisper-based architecture.

Future development may include:

- Additional speech recognition models and architectures.
- Multilingual transcription, depending on model capabilities.
- Native streaming and low-latency speech recognition.
- Expanded benchmarking and performance KPIs.
- Advanced hardware and resource diagnostics.
- Configurable speech detection and audio processing.
- Optional intelligent transcript correction.
- Further improvements to flexible local model storage and management.
- Broader hardware compatibility and GPU acceleration.
- Optional server-side inference and additional deployment configurations.

The long-term vision is to provide a unified, lightweight and accessible platform for local speech recognition, experimentation and performance optimization.

**Local AI. Measurable performance. Simple operation.**
