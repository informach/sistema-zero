import { describe, expect, test } from 'bun:test'
import {
  changeMathBoard,
  describeMathBoard,
  type MathBoardToken,
  readMathBoard,
} from '../src/components/activity-library/math-board-state'

describe('representação matemática com peças', () => {
  test('cinco peças cabem na mesma fila e uma mudança de posição conserva a coleção', () => {
    let tokens: readonly MathBoardToken[] = []
    for (let i = 0; i < 5; i++)
      tokens = changeMathBoard(tokens, { type: 'add', shape: 'circle', color: 'teal' })
    expect(tokens.map((t) => t.x)).toEqual([0, 1, 2, 3, 4])
    expect(new Set(tokens.map((t) => t.y)).size).toBe(1)
    const moved = changeMathBoard(tokens, { type: 'move', id: 5, x: 7, y: 4 })
    expect(moved.length).toBe(5)
    expect(moved.map((t) => t.id)).toEqual(tokens.map((t) => t.id))
    expect(tokens[4]?.y).toBe(0)
  })
  test('o limite da malha não joga uma peça para outra fila', () => {
    const initial = readMathBoard([
      { id: 1, shape: 'square', color: 'amber', x: 11, y: 2, rotation: 0 },
    ])
    const edge = changeMathBoard(initial, { type: 'move', id: 1, x: 12, y: 2 })
    expect(edge[0]?.x).toBe(11)
    expect(edge[0]?.y).toBe(2)
    const rotated = changeMathBoard(edge, { type: 'rotate', id: 1 })
    expect(rotated[0]?.rotation).toBe(1)
    expect(rotated[0]?.shape).toBe('square')
    expect(describeMathBoard(rotated)).toContain('girado 45 graus')
  })
  test('um rascunho inválido não injeta formas, coordenadas ou coleções sem limite', () => {
    const valid = { id: 1, shape: 'moon', color: 'blue', x: 0, y: 0, rotation: 0 }
    expect(readMathBoard([valid])).toHaveLength(1)
    expect(readMathBoard([{ ...valid, x: -1 }])).toEqual([])
    expect(readMathBoard([{ ...valid, shape: 'script' }])).toEqual([])
    expect(readMathBoard([valid, valid])).toEqual([])
    expect(readMathBoard(Array(33).fill(valid))).toEqual([])
    expect(
      changeMathBoard([valid] as readonly MathBoardToken[], { type: 'remove', id: 1 }),
    ).toEqual([])
  })
  test('três blocos de três símbolos podem permanecer na mesma linha', () => {
    let tokens: readonly MathBoardToken[] = []
    for (let i = 0; i < 9; i++)
      tokens = changeMathBoard(tokens, {
        type: 'add',
        shape: i % 3 === 0 ? 'sun' : 'moon',
        color: 'blue',
      })
    expect(tokens.map((token) => token.x)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
    expect(tokens.every((token) => token.y === 0)).toBe(true)
  })
  test('mover não esconde uma peça embaixo de outra', () => {
    let tokens: readonly MathBoardToken[] = []
    for (let i = 0; i < 2; i++)
      tokens = changeMathBoard(tokens, { type: 'add', shape: 'circle', color: 'teal' })
    expect(changeMathBoard(tokens, { type: 'move', id: 2, x: 0, y: 0 })).toEqual(tokens)
    expect(readMathBoard([{ ...tokens[0] }, { ...tokens[1], x: 0, y: 0 }])).toEqual([])
  })
  test('adicionar a um rascunho válido não produz uma identidade recusada ao reabrir', () => {
    const tokens = readMathBoard([
      { id: 1_000_000, shape: 'square', color: 'amber', x: 0, y: 0, rotation: 0 },
    ])
    const next = changeMathBoard(tokens, { type: 'add', shape: 'sun', color: 'teal' })
    expect(next).toHaveLength(2)
    expect(readMathBoard(next)).toEqual(next)
  })
})
