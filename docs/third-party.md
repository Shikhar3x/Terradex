# Third-party components

The [MIT license](../LICENSE) covers original TerraDex code. External software, fonts, voice models, and hosted services retain their own terms. Review upstream notices before distributing a build. Dependency versions are pinned in [package-lock.json](../package-lock.json).

## Speech

The [voice build script](../scripts/voice-assets.mjs) generates a browser worker and copies WebAssembly files into `public/voice`. These generated files are excluded from Git.

- The worker uses [Piper TTS Web](https://github.com/Mintplex-Labs/piper-tts-web) and [ONNX Runtime Web](https://github.com/microsoft/onnxruntime).
- [Piper WASM](https://github.com/diffusion-studio/piper-wasm) includes phonemization components built using [eSpeak NG](https://github.com/espeak-ng/espeak-ng). Check the upstream licenses, including GPL terms, for any binaries you redistribute.
- English speech models are downloaded separately. See the [Lessac model card](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/lessac/medium/MODEL_CARD) and [Ryan model card](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ryan/medium/MODEL_CARD).

## Interface

[Lucide](https://lucide.dev/license) supplies interface icons. [Fontsource](https://fontsource.org/) packages Fredoka, Nunito and IBM Plex Mono. The globe, category illustrations and dinosaur mascot are project artwork. The mascot was created with generative image tools.

## Hosted services

Self-hosters provide their own accounts for [OpenAI](https://openai.com/policies/), [Clerk](https://clerk.com/legal) and [MongoDB Atlas](https://www.mongodb.com/legal). Optional article lookups link to [Wikipedia](https://en.wikipedia.org/). A link to a related article does not independently verify an identification.
