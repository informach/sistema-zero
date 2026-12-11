import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'
import * as playback from '@sistemazero/core/learning/voice'
import * as legacy from '../src/learning/scene/voz'

test('text narration stays small when bundled for a browser without a scene', async () => {
  const result = await Bun.build({
    entrypoints: [fileURLToPath(new URL('./fixtures/voice-playback-browser.ts', import.meta.url))],
    target: 'browser',
    minify: true,
  })
  expect(result.success).toBe(true)
  expect(result.outputs).toHaveLength(1)
  // Narrating a platform instruction must not load the game catalog or scene engine.
  expect(result.outputs[0]!.size).toBeLessThan(16 * 1024)
})

test('the existing authoring entry and the playback entry share their voice bindings', () => {
  expect(playback.filaDeVoz).toBe(legacy.filaDeVoz)
  expect(playback.roteiroDoZappy).toBe(legacy.roteiroDoZappy)
  expect(playback.normalizarRoteiroDoZappy).toBe(legacy.normalizarRoteiroDoZappy)
  expect(playback.textoFalado).toBe(legacy.textoFalado)
  expect(playback.isZappySpeechText).toBe(legacy.isZappySpeechText)
  expect(playback.chaveDeVoz).toBe(legacy.chaveDeVoz)
  expect(playback.VOZ_LIMITS).toBe(legacy.VOZ_LIMITS)
})
