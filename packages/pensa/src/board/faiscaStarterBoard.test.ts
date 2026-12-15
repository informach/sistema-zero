import { expect, test } from 'bun:test'
import { PensaBoardDocumentSchema } from '@sistemazero/core/pensa'
import { faiscaSlots } from './faisca/model'
import { faiscaStarterBoard } from './faiscaStarterBoard'

test('o quadro inicial da Faísca é válido e traz os cinco lugares vazios', () => {
  const board = faiscaStarterBoard()
  expect(PensaBoardDocumentSchema.safeParse(board).success).toBe(true)
  const groups = board.nodes.filter((node) => node.kind === 'group').map((node) => node.text)
  expect(groups).toEqual(['Quem?', 'Onde?', 'Primeiro', 'Depois', 'No final'])
  expect(board.links).toHaveLength(0)
  const view = faiscaSlots(board)
  expect(view).not.toBeNull()
  expect(Object.values(view?.items ?? {}).every((item) => item === null)).toBe(true)
})

test('cada quadro novo tem identidades próprias', () => {
  const a = faiscaStarterBoard()
  const b = faiscaStarterBoard()
  expect(a.nodes[0]?.id).not.toBe(b.nodes[0]?.id)
})
