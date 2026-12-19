import { build } from 'esbuild'
import { copyFile, mkdir } from 'node:fs/promises'
const dir = 'public/voice'
await mkdir(dir, { recursive: true })
await Promise.all([
  ...['ort-wasm-simd.wasm', 'ort-wasm.wasm'].map((name) =>
    copyFile('node_modules/onnxruntime-web/dist/' + name, dir + '/' + name),
  ),
  ...['piper_phonemize.wasm', 'piper_phonemize.data'].map((name) =>
    copyFile('node_modules/@diffusionstudio/piper-wasm/build/' + name, dir + '/' + name),
  ),
  build({
    entryPoints: ['lib/speech.worker.ts'],
    outfile: dir + '/piper.js',
    external: ['fs', 'path'],
    bundle: true,
    minify: true,
    platform: 'browser',
    target: 'es2022',
    format: 'esm',
    legalComments: 'eof',
  }),
])
