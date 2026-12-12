/**
 * Bloco CONHEÇA A AULA (11/12/2026) — domínio, borda e progresso.
 *
 * É a experiência guiada do ambiente da aula: conteúdo, não atividade. Nunca trava a
 * conclusão; a marca gravada é o próprio tema, conferido contra o bloco.
 */
import { describe, expect, it } from 'bun:test'
import { CONHECA_TEMAS, type LearningAnswers } from '@sistemazero/core/learning'
import type { LessonBlock } from '../../src/domain/course/course'
import { isCompletionGatingBlock, LESSON_BLOCK_KINDS } from '../../src/domain/course/lesson-block'
import { prepareLearningProgress } from '../../src/domain/learning/activity-preparation'
import { LessonBlockContentSchema } from '../../src/interfaces/http/dtos'

function varianteDaBorda(): {
  properties?: { tema?: { anyOf?: { const?: string }[] } }
  required?: string[]
  additionalProperties?: boolean
} {
  const variantes = (LessonBlockContentSchema as { anyOf?: unknown[] }).anyOf ?? []
  const achada = variantes.find(
    (v) =>
      (v as { properties?: { kind?: { const?: unknown } } }).properties?.kind?.const === 'conheca',
  )
  if (!achada) throw new Error('a borda não conhece o Conheça a aula')
  return achada as ReturnType<typeof varianteDaBorda>
}

const bloco = (tema: (typeof CONHECA_TEMAS)[number]): LessonBlock => ({
  id: '00000000-0000-4000-8000-000000000001',
  lessonId: '00000000-0000-4000-8000-000000000002',
  kind: 'conheca',
  sortOrder: 0,
  content: { kind: 'conheca', tema },
  contentRevision: 'r1',
})
const entrada = (answers: LearningAnswers, positionSeconds: number | null = null) => ({
  revision: 'r1',
  answers,
  hintsUsed: 0,
  positionSeconds,
})
const opcoes = { materialCriterion: false, at: new Date('2026-12-11T12:00:00Z') }

describe('bloco Conheça a aula', () => {
  it('continua conhecido e NUNCA trava a conclusão da aula', () => {
    expect(LESSON_BLOCK_KINDS).toContain('conheca')
    expect(isCompletionGatingBlock({ kind: 'conheca', tema: 'video' })).toBe(false)
  })

  it('a borda aceita só os temas do core e nada além do tema', () => {
    const v = varianteDaBorda()
    expect(v.required).toContain('tema')
    const temas = (v.properties?.tema?.anyOf ?? []).map((t) => t.const)
    expect(temas.sort()).toEqual([...CONHECA_TEMAS].sort())
    expect(v.additionalProperties).toBe(false)
  })

  it('o progresso guarda o próprio tema, e só ele', () => {
    const feito = prepareLearningProgress(bloco('jogo'), entrada({ conheca: 'jogo' }), opcoes)
    expect(feito.state).toBe('ready')
    expect(feito.progress.answers).toEqual({ conheca: 'jogo' })
    expect(() =>
      prepareLearningProgress(bloco('jogo'), entrada({ conheca: 'video' }), opcoes),
    ).toThrow('O Conheça a aula só guarda que foi feito.')
    expect(() =>
      prepareLearningProgress(bloco('jogo'), entrada({ conheca: 'jogo', extra: 1 }), opcoes),
    ).toThrow('O Conheça a aula só guarda que foi feito.')
    expect(() =>
      prepareLearningProgress(bloco('jogo'), entrada({ conheca: 'jogo' }, 3), opcoes),
    ).toThrow('O Conheça a aula só guarda que foi feito.')
  })
})
