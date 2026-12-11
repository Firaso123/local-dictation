# Local Dictation

**v0.1.2 beta** · Open source · Local AI · Offline-capable · No-code · Privacy-first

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

The current implementation focuses on English speech recognition using quantized Whisper models powered by Transformers.js 3.8.1 and WebAssembly.

Users can download and run different models, transcribe microphone recordings or audio files, adjust transcription settings and benchmark inference performance on their own hardware. Internet access is required for initial model and runtime downloads. The application is in beta; see the validation limitations below.

## Features
- Microphone dictation with pause/resume, adjustable chunks and a live listening/transcribing indicator that stays outside the saved transcript
- Audio file transcription, editable transcript, copy and TXT export
- Selectable English-only models, download progress, cache management
- CPU (WebAssembly); WebGPU temporarily disabled pending real-model validation
- Measured real-time throughput comparison on your own hardware
- Installable, offline-capable progressive web app (PWA)

## Supported models and languages

| Model | Architecture | Language | Native streaming | Parameters | Approx. q8 weights | Suggested system RAM |
|---|---|---|---|---:|---:|---:|
| Whisper Tiny.en | Whisper | English | No | 39 M | 41 MB | 4 GB |
| Whisper Base.en | Whisper | English | No | 74 M | 77 MB | 4–8 GB |
| Whisper Small.en | Whisper | English | No | 244 M | 249 MB | 8 GB |
| Whisper Medium.en | Whisper | English | No | 769 M | 776 MB | 16 GB |

These are indicative planning estimates, not certified minimums. Runtime and tokenizer files add storage. Start with Base.en on CPU; use Tiny.en if performance is poor.

## Quick start (Windows)
1. Use **Code → Download ZIP** on this repository and extract the complete ZIP.
2. Install Python 3 if necessary (https://www.python.org/downloads/). No additional packages required.
3. Double-click `START-WINDOWS.bat`. Keep the console open and use Chrome or Edge at http://localhost:8765/.
4. Choose Whisper Base.en and CPU, click **Download & load**, allow the files to finish, then start the microphone or select a file.
5. For offline use, keep the same browser profile and URL. Request persistent storage. Disconnect the internet, reload, load the cached model and try a recording.

On macOS/Linux: run `python3 launch.py` from the extracted directory. The server listens only on 127.0.0.1 and serves static files; inference runs in the browser. Do not double-click index.html: file:// cannot provide normal service-worker caching.

## Deployment flexibility

Local Dictation is designed as a local-first, browser-based application with flexible deployment options:

- Local execution on personal computers.
- Offline operation after the required components have been downloaded.
- GitHub Pages and static web hosting.
- VPS and cloud infrastructure.
- Self-hosted private or enterprise environments.

Regardless of the hosting environment, the current architecture performs AI inference directly on the user's device, minimizing server-side computational requirements and preserving audio privacy. Remote web hosting requires HTTPS for microphone access and service workers. The optional local launcher uses Python 3 and its standard library; static hosting does not require Python on the user's device.

### Web hosting / GitHub Pages
The repository is ready for static HTTPS hosting. The repository owner can enable Pages in **Settings → Pages → Build and deployment → Deploy from a branch → main → / (root) → Save**. Expected URL: https://firaso123.github.io/local-dictation/ (not verified live). Python is not needed for the hosted version. If your browser offers Install app, use it or the browser menu. Mobile devices need a trusted HTTPS host. Browser storage is separate for different origins.

## Model storage management
The Local storage section reports estimated usage and the total quota for this site in the current browser profile. Request persistent storage asks the browser to protect site data against automatic eviction under storage pressure. The browser may decline; granting persistence does not change the model location, guarantee permanent retention, or prevent manual clearing. Models remain in browser Cache Storage. Application-folder storage is a proposed future feature.

## Benchmarking and KPIs
Choose a short English audio file, or record a clip first. Install models individually, select CPU and click Benchmark installed models. Each gets the same first 15 seconds (or first non-silent microphone chunk of at least one second), a warm-up, and a timed transcription. Score = clamp(round(100 × audio duration / inference time), 1, 100). Uncapped rate shows speeds above real time. Download, load, capture, queue and decoding time are excluded. Results are session-only. A score of 50% means twice the audio duration to compute. This is throughput, not end-to-end live latency or recognition accuracy. Keep the same audio, browser, device and backend for fair comparisons; close competing applications.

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
- Flexible local model storage and management.
- Broader hardware compatibility and GPU acceleration.
- Optional server-side inference and additional deployment configurations.

The long-term vision is to provide a unified, lightweight and accessible platform for local speech recognition, experimentation and performance optimization.

**Local AI. Measurable performance. Simple operation.**

## Limitations and privacy
- English-only Whisper models do not reliably reject non-English inputs; they may hallucinate. Review text.
- Microphone dictation is chunk-based. Sentence boundaries may be inaccurate and queues can grow on slow devices. Audio files are decoded in memory; use modest-sized files and browser-supported codecs.
- Model weights use origin-specific Cache Storage; browsers may evict them. App shell and runtime use a service worker. Different hardware backends may require a one-time online runtime fetch. Test offline before relying on it. Removing models does not remove shared runtime files. WebGPU is temporarily disabled because the q8 decoder issue was closed by a v4 upstream change (https://github.com/huggingface/transformers.js/issues/1317; https://github.com/huggingface/transformers.js/pull/1382), while this app still uses v3.8.1. GPU support requires separate real-model validation. If CPU loading fails, try a smaller model. After a hard reload, normal reload may be required to restore runtime caching; CPU loading is no longer blocked solely by missing service-worker control.
- Approximate q8 model sizes cover main encoder and merged decoder; the medium variant uses Xenova's repository. Actual memory varies significantly.
- Transcript drafts are stored in browser localStorage, not encrypted application storage. Clear the editor/site data if necessary.
- Inference is designed to be local, but model/runtime downloads contact Hugging Face and jsDelivr. No speech data is intentionally sent to them.
- Beta status: full model download, audio permissions, WebGPU inference and offline reload have not been tested end-to-end. See the regression checklist in `TESTING.md`. Application shell caches must be versioned for each release; the next normal reload after an update uses the new shell.

## License and dependencies
Application source: MIT (see LICENSE). Third-party libraries and downloaded model files retain their own licenses; see upstream repositories. Models are not bundled in this repository.

- https://github.com/openai/whisper
- https://huggingface.co/docs/transformers.js/v3.8.1/index
- https://huggingface.co/docs/transformers.js/v3.8.1/api/env
- https://huggingface.co/onnx-community/whisper-tiny.en/tree/main/onnx
- https://huggingface.co/onnx-community/whisper-base.en/tree/main/onnx
- https://huggingface.co/onnx-community/whisper-small.en/tree/main/onnx
- https://huggingface.co/Xenova/whisper-medium.en/tree/main/onnx
