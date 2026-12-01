import { describe, expect, test } from 'bun:test'

import { openScene, stepScene } from './engine'
import { isSceneState, type SceneStart } from './state'

describe('o arquivo e as publicações são cópias', () => {
  test('exportar fotografa a cor daquele momento; importar cria projeto independente', () => {
    const start: SceneStart = { scene: 'copy-vs-original' }
    let state = stepScene(start, openScene(start), { type: 'export-file' })
    state = stepScene(start, state, { type: 'recolor', side: 'lesson', color: 'verde' })
    state = stepScene(start, state, { type: 'import-file' })
    expect(state.copies.lessonColor).toBe('verde')
    expect(state.copies.fileColor).toBe('azul')
    expect(state.copies.studioColor).toBe('azul')
    expect(state.evidence.discoveries).toContain('independent')
    expect(isSceneState(JSON.parse(JSON.stringify(state)))).toBe(true)
  })
})
