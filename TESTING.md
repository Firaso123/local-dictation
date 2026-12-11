# v0.1.1 regression checklist

Test on a fresh browser profile and an existing v0.1.0 installation. Use a short English speech recording with a known transcript. Do not mark the beta stable solely on a stub or a syntax check.

| Test | Expected result |
|---|---|
| CPU load and transcribe | Tiny.en and Base.en download and return intelligible English |
| WebGPU | UI option disabled; worker rejects webgpu before importing runtime |
| Upgrade from v0.1.0 | Normal reload after new service worker activation shows v0.1.1; old shell removed; cached model and draft preserved |
| Hard reload | App attempts to claim client; if still uncontrolled, warning appears but CPU model load remains possible |
| Offline reload | After controlled online model load and transcription, disconnect internet and reload normally; cached CPU model and inference work |
| Edit during recording | Select a range in middle of text; incoming chunk appends without changing selection or editor scroll |
| Silence | First silent mic chunk does not seed benchmark; next non-silent chunk of at least 1 s does |
| Silent file | Benchmark rejects a silent first sample |
| Benchmark | Same audio and CPU backend for all tested models; report score and rate |
| Remove model | Only selected model cache removed; unrelated models remain |
| Windows launcher | Opens localhost and serves required assets |

RMS silence detection is an amplitude heuristic, not true VAD. Verify with a quiet room and a low-volume speaker. Benchmark clip duration matching, VAD and cancellation are deferred to v0.2.0.

Run `node --test tests/review.test.cjs` for focused stub checks. These do not replace browser, model, GPU or offline testing.
