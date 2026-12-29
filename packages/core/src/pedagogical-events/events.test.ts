import { expect, test } from 'bun:test'
import { emptyPensaBoard, pensaBoardNode } from '../pensa'
import { eventBands, pedagogicalCreationEventKey, pensaHasContent } from '.'

test('correlação não confunde conta adulta, perfil, geração nem revisão', () => {
  const common = {
    subjectKind: 'adult_account' as const,
    subjectId: crypto.randomUUID(),
    generation: '2026-01-01T00:00:00.000000Z',
    tool: 'pensa' as const,
    itemId: crypto.randomUUID(),
    revision: 1,
  }
  expect(pedagogicalCreationEventKey(common)).toBe(
    pedagogicalCreationEventKey({ ...common, itemId: common.itemId.toUpperCase() }),
  )
  expect(pedagogicalCreationEventKey(common)).not.toBe(
    pedagogicalCreationEventKey({ ...common, subjectKind: 'learner_profile' }),
  )
  expect(pedagogicalCreationEventKey(common)).not.toBe(
    pedagogicalCreationEventKey({ ...common, revision: 2 }),
  )
  expect(pedagogicalCreationEventKey(common)).not.toBe(
    pedagogicalCreationEventKey({ ...common, generation: '2026-02-01T00:00:00.000000Z' }),
  )
})
test('faixa de evento preserva cronológica e efetiva; não usa retrato de outro dia', () => {
  const snapshot = { computedOn: '2026-12-11', band: 'construtor', ageBand: 'faisca' }
  expect(eventBands(snapshot, '2026-12-11', false)).toEqual({
    effectiveBand: 'construtor',
    chronologicalBand: 'faisca',
  })
  expect(eventBands(snapshot, '2026-12-12', false)).toEqual({
    effectiveBand: null,
    chronologicalBand: null,
  })
  expect(eventBands(undefined, '2026-12-11', false)).toEqual({
    effectiveBand: null,
    chronologicalBand: null,
  })
  expect(eventBands(undefined, '2026-12-11', true)).toEqual({
    effectiveBand: 'realizador',
    chronologicalBand: 'realizador',
  })
})
test('Pensa: título e agrupamento vazio não equivalem a pensamento registrado', () => {
  const document = emptyPensaBoard()
  expect(pensaHasContent(document)).toBe(false)
  expect(pensaHasContent({ ...document, nodes: [pensaBoardNode('group')] })).toBe(false)
  expect(
    pensaHasContent({
      ...document,
      nodes: [{ ...pensaBoardNode('text'), text: 'Minha ideia para o caminho.' }],
    }),
  ).toBe(true)
})
