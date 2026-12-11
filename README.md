# Local Dictation — English

**v0.1.2 beta** · Open source · Local inference · No API key

Browser-based English-only speech recognition powered by quantized Whisper and Transformers.js 3.8.1. Audio is processed on your device. Internet is required for initial runtime and model downloads.

## Features
- Microphone dictation with pause/resume, adjustable chunks and a live listening/transcribing indicator that stays outside the saved transcript
- Audio file transcription, editable transcript, copy and TXT export
- Selectable English-only models, download progress, cache management
- CPU (WebAssembly); WebGPU temporarily disabled pending real-model validation
- Measured real-time throughput comparison on your own hardware
- Installable, offline-capable progressive web app (PWA)

## Choose a model

| Model | Parameters | Approx. q8 weights | Suggested system RAM |
|---|---:|---:|---:|
| Tiny.en | 39 M | 41 MB | 4 GB |
| Base.en | 74 M | 77 MB | 4–8 GB |
| Small.en | 244 M | 249 MB | 8 GB |
| Medium.en | 769 M | 776 MB | 16 GB |

These are indicative planning estimates, not certified minimums. Runtime and tokenizer files add storage. Start with Base.en on CPU; use Tiny.en if performance is poor.

## Quick start (Windows)
1. Use **Code → Download ZIP** on this repository and extract the complete ZIP.
2. Install Python 3 if necessary (https://www.python.org/downloads/). No additional packages required.
3. Double-click `START-WINDOWS.bat`. Keep the console open and use Chrome or Edge at http://localhost:8765/.
4. Choose Whisper Base.en and CPU, click **Download & load**, allow the files to finish, then start the microphone or select a file.
5. For offline use, keep the same browser profile and URL. Request persistent storage. Disconnect the internet, reload, load the cached model and try a recording.

On macOS/Linux: run `python3 launch.py` from the extracted directory. The server listens only on 127.0.0.1 and serves static files; inference runs in the browser. Do not double-click index.html: file:// cannot provide normal service-worker caching.

## Web hosting / GitHub Pages
The repository is ready for static HTTPS hosting. The repository owner can enable Pages in **Settings → Pages → Build and deployment → Deploy from a branch → main → / (root) → Save**. Expected URL: https://firaso123.github.io/local-dictation/ (not verified live). Python is not needed for the hosted version. If your browser offers Install app, use it or the browser menu. Mobile devices need a trusted HTTPS host. Browser storage is separate for different origins.

## Benchmark
Choose a short English audio file, or record a clip first. Install models individually, select CPU and click Benchmark installed models. Each gets the same first 15 seconds (or first non-silent microphone chunk of at least one second), a warm-up, and a timed transcription. Score = clamp(round(100 × audio duration / inference time), 1, 100). Uncapped rate shows speeds above real time. Download, load, capture, queue and decoding time are excluded. Results are session-only. A score of 50% means twice the audio duration to compute. This is throughput, not end-to-end live latency or recognition accuracy. Keep the same audio, browser, device and backend for fair comparisons; close competing applications.

## Browser storage
The Local storage section reports estimated usage and the total quota for this site in the current browser profile. Request persistent storage asks the browser to protect site data against automatic eviction under storage pressure. The browser may decline; granting persistence does not change the model location, guarantee permanent retention, or prevent manual clearing. Models remain in browser Cache Storage. Application-folder storage is a proposed future feature.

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
