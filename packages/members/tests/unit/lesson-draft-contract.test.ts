import { describe, expect, test } from 'bun:test'
import { deepStrictEqual } from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import {
  draftCommand,
  parsePublishedLessonBlock,
} from '../../src/interfaces/http/lesson-draft.dtos'

const bloco = (activity: unknown) => ({
  expectedRevision: randomUUID(),
  operationId: randomUUID(),
  change: {
    type: 'block' as const,
    block: {
      id: randomUUID(),
      content: {
        kind: 'interactive',
        title: 'Faça o Dino aparecer',
        instructions: 'Crie o Dino e ligue o desenho.',
        hints: [],
        required: true,
        activity,
      },
    },
  },
})

describe('contrato do rascunho interativo', () => {
  test('salva a experimentação sem alterar sua cena', () => {
    const result = draftCommand(bloco({ type: 'experimentation', scene: 'spawn' }) as never)
    if (result.change.type !== 'block') throw new Error('Mudança inesperada')
    expect(result.change.block.content.activity).toEqual({
      type: 'experimentation',
      scene: 'spawn',
    })
  })

  test('recusa demonstração, pergunta isolada e cena desconhecida', () => {
    for (const activity of [
      { type: 'demonstration', scene: 'world' },
      { type: 'question' },
      { type: 'experimentation', scene: 'cena-que-nao-existe' },
    ]) {
      expect(() => draftCommand(bloco(activity) as never)).toThrow(ValidationError)
    }
  })
})

test('publicação do Pensa usa a validação canônica, inclusive quando o envelope é aceito', () => {
  expect(parsePublishedLessonBlock({ kind: 'pensa', initialBoard: null })).toEqual({
    kind: 'pensa',
    initialBoard: null,
  })
  expect(() => parsePublishedLessonBlock({ kind: 'pensa', initialBoard: {} })).toThrow(
    ValidationError,
  )
  expect(() =>
    parsePublishedLessonBlock({
      kind: 'pensa',
      initialBoard: {
        version: 1,
        title: 'Ideia',
        nodes: [],
        links: [{ id: randomUUID(), from: randomUUID(), to: randomUUID(), label: '' }],
      },
    }),
  ).toThrow(ValidationError)
})

test('a fronteira de publicação aceita o quarto momento e recusa o quinto', () => {
  const rodada = (total: number) =>
    bloco({
      type: 'faisca-game',
      momentos: Array.from({ length: total }, (_, i) => ({
        key: `parte-${i + 1}`,
        title: `Parte ${i + 1}`,
        interaction: { kind: 'faisca_game', version: 1 },
      })),
    }).change.block.content
  const quatro = rodada(4)
  deepStrictEqual(parsePublishedLessonBlock(quatro), quatro)
  expect(() => parsePublishedLessonBlock(rodada(5))).toThrow(ValidationError)
})
