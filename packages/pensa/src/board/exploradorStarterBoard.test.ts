import { expect, test } from 'bun:test'
import { PensaBoardDocumentSchema } from '@sistemazero/core/pensa'
import { exploradorStarterBoard } from './exploradorStarterBoard'

test('o quadro inicial do Explorador é válido: história em três partes, o que precisa e os passos', () => {
  const board = exploradorStarterBoard()
  expect(PensaBoardDocumentSchema.safeParse(board).success).toBe(true)
  const groups = board.nodes.filter((node) => node.kind === 'group').map((node) => node.text)
  expect(groups).toEqual(['Começo', 'Acontece', 'Final', 'Do que preciso', 'Meus passos'])
  const passos = board.nodes.find((node) => node.text === 'Meus passos')
  expect(
    board.nodes
      .filter((node) => node.groupId === passos?.id)
      .map((node) => node.text)
      .at(-1),
  ).toBe('3. Conferir: ficou como eu queria?')
  expect(board.links).toHaveLength(2)
  expect(board.nodes.some((node) => node.text === 'O que eu quero fazer')).toBe(true)
})
