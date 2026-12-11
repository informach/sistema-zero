import { expect, test } from 'bun:test'
import { PensaBoardDocumentSchema } from '@sistemazero/core/pensa'
import { faiscaStarterBoard } from './faiscaStarterBoard'

test('o quadro inicial da Faísca é válido e traz Quem, Onde e a ordem do que acontece', () => {
  const board = faiscaStarterBoard()
  expect(PensaBoardDocumentSchema.safeParse(board).success).toBe(true)
  const groups = board.nodes.filter((node) => node.kind === 'group').map((node) => node.text)
  expect(groups).toEqual(['Quem?', 'Onde?', 'O que acontece?'])
  const acontece = board.nodes.find((node) => node.text === 'O que acontece?')
  const passos = board.nodes.filter((node) => node.groupId === acontece?.id)
  expect(passos.map((node) => node.text)).toEqual(['Primeiro', 'Depois', 'No final'])
  expect(board.links).toHaveLength(2)
})

test('cada quadro novo tem identidades próprias', () => {
  const a = faiscaStarterBoard()
  const b = faiscaStarterBoard()
  expect(a.nodes[0]?.id).not.toBe(b.nodes[0]?.id)
})
