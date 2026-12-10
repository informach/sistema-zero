import { describe, expect, test } from 'bun:test'
import { parseLessonBlock } from '../src/lib/lesson-block-content'
import type { LessonBlockView } from '../src/lib/types'

/**
 * O bloco do Pinta no parser dos blocos da aula (achado do aceite C5 da Escola). O modelo completo
 * da professora (`pinta-lesson-model`, a forma que o Admin publica) não tinha `id`/`name` no topo e
 * o parser devolvia `null`: o bloco sumia da aula em casa e no tablet, e a aula pedia "Envie o seu
 * desenho" sem o editor. A régua é a do core (a mesma do Members e do manifesto).
 */
const sha = 'e'.repeat(64)
const model = {
  kind: 'pinta-lesson-model',
  version: 1,
  formatVersion: 8,
  sha256: sha,
  bytes: 512,
  root: { id: 'modelo-da-professora', name: 'Modelo da professora', kind: 'pixel-sprite' },
  contentFingerprint: `v1:${'f'.repeat(64)}`,
  storageRef: `r2priv:admin/pinta-lesson-models/${sha}.pinta-lesson.gz`,
}
const block = (content: Record<string, unknown>): LessonBlockView =>
  ({
    id: 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1',
    kind: 'pinta',
    sortOrder: 0,
    content: { kind: 'pinta', ...content },
  }) as unknown as LessonBlockView
const kept = (content: Record<string, unknown>) => parseLessonBlock(block(content)) !== null

describe('o bloco do Pinta na aula', () => {
  test('o modelo completo da professora fica na aula', () => {
    expect(kept({ initialAsset: model })).toBe(true)
    expect(kept({ initialAsset: model, chain: 'farol', allowTools: ['lapis'] })).toBe(true)
    expect(parseLessonBlock(block({ initialAsset: model }))?.content).toMatchObject({
      kind: 'pinta',
      initialAsset: model,
    })
  })

  test('o modelo torto ou na galeria continua fora (a régua do core)', () => {
    expect(kept({ initialAsset: { ...model, version: 2 } })).toBe(false)
    expect(kept({ initialAsset: { ...model, storageRef: 'https://x.test/a.gz' } })).toBe(false)
    expect(kept({ initialAsset: model, gallery: { minItems: 1, maxItems: 2 } })).toBe(false)
    expect(kept({ initialAsset: model, chain: 3 })).toBe(false)
  })

  test('o desenho legado segue igual; `null` fora da galeria continua fora', () => {
    expect(kept({ initialAsset: { id: 'a', name: 'A', kind: 'pixel-sprite' } })).toBe(true)
    expect(kept({ initialAsset: { id: 'a', kind: 'pixel-sprite' } })).toBe(false)
    expect(kept({ initialAsset: null })).toBe(false)
  })
})
