import { expect, test } from 'bun:test'
import { PensaBoardDocumentSchema } from '@sistemazero/core/pensa'
import { construtorStarterBoard } from './construtorStarterBoard'

test('o quadro inicial do Construtor é válido: projeto em três colunas, mapa das fases, ficha e origem', () => {
  const board = construtorStarterBoard()
  expect(PensaBoardDocumentSchema.safeParse(board).success).toBe(true)
  const grupos = board.nodes.filter((node) => node.kind === 'group')
  expect(grupos.map((node) => node.text)).toEqual(['A fazer', 'Fazendo', 'Feito', 'Mapa das fases'])
  const naColuna = (nome: string) =>
    board.nodes.filter((node) => node.groupId === grupos.find((g) => g.text === nome)?.id)
  expect(naColuna('A fazer')).toHaveLength(3)
  expect(naColuna('Fazendo').map((node) => node.text)).toEqual(['A chave abre a porta'])
  expect(naColuna('Feito')).toHaveLength(1)
  expect(naColuna('Mapa das fases')).toHaveLength(3)
  expect(board.links).toHaveLength(2)
  expect(board.nodes.some((node) => node.text.startsWith('Ficha do herói'))).toBe(true)
  expect(board.nodes.some((node) => node.text.startsWith('De onde veio'))).toBe(true)
})
