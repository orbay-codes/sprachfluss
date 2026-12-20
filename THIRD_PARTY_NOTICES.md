# Third-party notices

Local speech synthesis downloads files at runtime. Third-party model weights, runtime assets and browser voices are not bundled in this repository.

- **Piper voices** — [Thorsten](https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten/medium) and [Kerstin](https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/kerstin/medium). See each model card for terms.
- **Speech runtime** — [ONNX Runtime Web 1.22.0](https://www.npmjs.com/package/onnxruntime-web/v/1.22.0), [Piper WASM 1.0.0](https://www.npmjs.com/package/@diffusionstudio/piper-wasm/v/1.0.0) and [Piper TTS Web 1.0.4](https://www.npmjs.com/package/@mintplex-labs/piper-tts-web/v/1.0.4) from jsDelivr.
- **Meta MMS German text-to-speech (facebook/mms-tts-deu):** [model card](https://huggingface.co/facebook/mms-tts-deu), licensed under [Creative Commons Attribution–NonCommercial 4.0 International](https://creativecommons.org/licenses/by-nc/4.0/). The app requests the [Xenova ONNX conversion](https://huggingface.co/Xenova/mms-tts-deu), not the original checkpoint. The non-commercial restriction applies to use of the optional model; use a browser-provided voice instead if the restriction is incompatible with your purpose.
- **Transformers.js 2.17.2:** [package information](https://www.npmjs.com/package/@xenova/transformers), loaded at runtime from jsDelivr.
