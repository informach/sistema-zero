import { describe, expect, test } from 'bun:test'
import {
  type ContentPlanRead,
  choicesPayload,
  initialChoices,
} from '../src/app/admin/oficinas/content-plan-dialog'

const read = (plan: ContentPlanRead['plan']): ContentPlanRead => ({
  sessionId: 's',
  lessonId: 'l',
  stale: false,
  plan,
  published: {
    lessonId: 'l',
    structureRevision: 'rev-2',
    sections: [
      { id: 'a', title: 'Abertura' },
      { id: 'b', title: 'Construir' },
      { id: 'c', title: 'Parte nova' },
    ],
  },
})

describe('diálogo do plano do encontro', () => {
  test('sem plano, todas as partes começam obrigatórias', () => {
    expect(initialChoices(read(null))).toEqual({ a: 'required', b: 'required', c: 'required' })
  })

  test('com plano, a parte nova da aula começa fora e a escolha volta na ordem da aula', () => {
    const current = read({
      lessonId: 'l',
      structureRevision: 'rev-1',
      pinnedAt: '2026-12-05T00:00:00.000Z',
      parts: [
        { sectionId: 'b', title: 'Construir', purpose: 'enrichment' },
        { sectionId: 'a', title: 'Abertura', purpose: 'required' },
      ],
    })
    const choices = initialChoices(current)
    expect(choices).toEqual({ a: 'required', b: 'enrichment', c: 'out' })
    expect(choicesPayload(current, { ...choices, c: 'enrichment' })).toEqual([
      { sectionId: 'a', purpose: 'required' },
      { sectionId: 'b', purpose: 'enrichment' },
      { sectionId: 'c', purpose: 'enrichment' },
    ])
  })
})
