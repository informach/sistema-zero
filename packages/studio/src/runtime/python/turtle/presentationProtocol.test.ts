import { describe, expect, test } from 'bun:test'
import {
  readTurtlePresentationBatch,
  readTurtlePresentationKey,
  TURTLE_PRESENTATION_LIMITS,
  TurtlePresentationError,
} from './presentationProtocol'

const sprite = {
  op: 'sprite',
  id: 1,
  shape: 'turtle',
  x: 10,
  y: -20,
  heading: 90,
  size: 10,
  color: '#22C55E',
  visible: true,
  ring: null,
  label: 'Jogador 1',
}
/** Uma lista com buracos (o `postMessage` preserva listas esparsas). */
const holed = (length: number, last: unknown) => {
  const list: unknown[] = new Array(length)
  list[length - 1] = last
  return list
}
const batch = (operations: unknown[], extra: Record<string, unknown> = {}) => ({
  version: 1,
  layer: 3,
  operations,
  ...extra,
})

describe('lote da camada da partida no Turtle', () => {
  test('aceita as operações conhecidas e normaliza a cor', () => {
    const read = readTurtlePresentationBatch(
      batch([
        sprite,
        { op: 'stroke', id: 2, color: '#ff0000', width: 3, points: [[0, 0]] },
        { op: 'stroke-remove', id: 9 },
        { op: 'sprite-remove', id: 8 },
        { op: 'hud', lines: ['Pontos: 2'] },
        { op: 'notice', text: null },
        { op: 'view', zoom: 2, x: 5, y: 5 },
      ]),
    )
    expect(read.layer).toBe(3)
    expect(read.operations).toHaveLength(7)
    expect(read.operations[0]).toMatchObject({ op: 'sprite', color: '#22c55e' })
    // O texto JSON passa pelo mesmo validador.
    expect(readTurtlePresentationBatch(JSON.stringify(batch([sprite]))).operations).toHaveLength(1)
  })

  const invalid: [string, unknown][] = [
    ['versão', batch([], { version: 2 })],
    ['camada zero', batch([], { layer: 0 })],
    ['campo a mais no lote', batch([], { extra: true })],
    ['operação desconhecida', batch([{ op: 'pixels', data: 'AAAA' }])],
    ['campo a mais na operação', batch([{ ...sprite, callback: 'x' }])],
    ['forma desconhecida', batch([{ ...sprite, shape: 'star' }])],
    ['cor inválida', batch([{ ...sprite, color: 'red' }])],
    ['número infinito', batch([{ ...sprite, x: Number.POSITIVE_INFINITY }])],
    ['coordenada fora do limite', batch([{ ...sprite, y: 10 ** 7 }])],
    ['id negativo', batch([{ ...sprite, id: -1 }])],
    ['id fracionário', batch([{ ...sprite, id: 1.5 }])],
    ['linha sem pontos', batch([{ op: 'stroke', id: 2, color: '#000000', width: 1, points: [] }])],
    [
      'ponto com três números',
      batch([{ op: 'stroke', id: 2, color: '#000000', width: 1, points: [[1, 2, 3]] }]),
    ],
    ['placar comprido', batch([{ op: 'hud', lines: ['a'.repeat(81)] }])],
    ['placar com linhas demais', batch([{ op: 'hud', lines: ['a', 'b', 'c', 'd', 'e'] }])],
    ['texto com controle', batch([{ op: 'notice', text: 'a\nb' }])],
    ['aproximação inválida', batch([{ op: 'view', zoom: 3, x: 0, y: 0 }])],
    [
      'operações demais',
      batch(Array.from({ length: TURTLE_PRESENTATION_LIMITS.operations + 1 }, () => sprite)),
    ],
    ['JSON ilegível', '{"version":'],
    ['lista de operações com buraco', batch(holed(2, sprite))],
    [
      'linha com buraco',
      batch([{ op: 'stroke', id: 2, color: '#000000', width: 1, points: holed(2, [0, 0]) }]),
    ],
    ['placar com buraco', batch([{ op: 'hud', lines: holed(2, 'a') }])],
  ]
  for (const [name, raw] of invalid)
    test(`recusa ${name}`, () => {
      expect(() => readTurtlePresentationBatch(raw)).toThrow(TurtlePresentationError)
    })

  test('recusa um lote grande demais antes de ler', () => {
    const points = Array.from({ length: TURTLE_PRESENTATION_LIMITS.strokePoints }, () => [
      12345.6789, -12345.6789,
    ])
    const big = batch(
      Array.from({ length: 8 }, (_, index) => ({
        op: 'stroke',
        id: index + 1,
        color: '#000000',
        width: 1,
        points,
      })),
    )
    expect(JSON.stringify(big).length).toBeGreaterThan(TURTLE_PRESENTATION_LIMITS.batchChars)
    expect(() => readTurtlePresentationBatch(big)).toThrow('grande demais')
    expect(() => readTurtlePresentationBatch(JSON.stringify(big))).toThrow('grande demais')
  })

  test('tecla devolvida pelo quadro', () => {
    expect(readTurtlePresentationKey({ key: 'ArrowLeft', down: true })).toEqual({
      key: 'ArrowLeft',
      down: true,
    })
    expect(readTurtlePresentationKey({ key: ' ', down: false })).toEqual({ key: ' ', down: false })
    expect(readTurtlePresentationKey({ key: '', down: true })).toBeUndefined()
    expect(readTurtlePresentationKey({ key: 'a'.repeat(25), down: true })).toBeUndefined()
    expect(readTurtlePresentationKey({ key: '\u0007', down: true })).toBeUndefined()
    expect(readTurtlePresentationKey({ key: 'a', down: 'sim' })).toBeUndefined()
  })
})
