import { describe, expect, test } from 'bun:test'
import type { ParentLessonNotes } from '@sistemazero/core/learning/lesson-learner-notes'
import { anotacaoMaisRecente, conversa, conversaDaCrianca } from '../src/lib/conversa'
import { FALHOU, lido } from '../src/lib/home-data'

type Note = ParentLessonNotes['notes'][number]

function note(kind: Note['kind'], updatedAt: string, extra: Partial<Note> = {}): Note {
  return {
    lessonId: '11111111-aaaa-4111-8111-111111111111',
    lessonTitle: 'A chave muda o curso',
    courseTitle: 'Cadê Todo Mundo?',
    sectionTitle: null,
    kind,
    text: 'Troquei a chave de lugar e o barco virou.',
    spoken: false,
    updatedAt,
    ...extra,
  }
}

const HIGHLIGHT = {
  kind: 'sections' as const,
  skill: 'testar' as const,
  count: 2,
  lessonTitle: 'O farol acende',
}

describe('Para conversar hoje', () => {
  test('a reflexão cita a aula e o curso', () => {
    expect(conversa('Theo', [note('reflexao', '2026-12-14T10:00:00.000Z')], null)).toEqual({
      citacao: 'Troquei a chave de lugar e o barco virou.',
      origem: 'Theo contou na aula “A chave muda o curso”, de Cadê Todo Mundo?',
      pergunta: 'o que você testou depois de mudar?',
    })
  })

  test('a previsão e o "suponho" são o diário antes de testar', () => {
    for (const kind of ['previsao', 'aprendi_suponho'] as const) {
      const result = conversa(
        'Sofia',
        [note(kind, '2026-12-14T10:00:00.000Z', { courseTitle: 'Desafio do Primeiro Jogo' })],
        null,
      )
      expect(result?.origem).toBe(
        'O que Sofia supôs no diário, antes de testar · Desafio do Primeiro Jogo',
      )
      expect(result?.pergunta).toBe('o teste confirmou o que você achava?')
    }
  })

  test('os outros "aprendi" são a última aula do curso', () => {
    for (const kind of ['aprendi', 'aprendi_sei', 'aprendi_verificar'] as const) {
      const result = conversa(
        'Sofia',
        [note(kind, '2026-12-14T10:00:00.000Z', { courseTitle: 'A Chave do Farol' })],
        null,
      )
      expect(result?.origem).toBe('O que Sofia contou na última aula de A Chave do Farol')
      expect(result?.pergunta).toBe('o que foi mais difícil de fazer funcionar?')
    }
  })

  test('escolhe a mais recente, sem confiar na ordem', () => {
    const antiga = note('reflexao', '2026-12-01T10:00:00.000Z', { text: 'antiga' })
    const nova = note('aprendi', '2026-12-14T10:00:00.000Z', { text: 'nova' })
    expect(anotacaoMaisRecente([antiga, nova])?.text).toBe('nova')
    expect(conversa('Theo', [antiga, nova], HIGHLIGHT)?.citacao).toBe('nova')
  })

  test('sem anotação, o destaque das habilidades; sem nada, o bloco sai', () => {
    const result = conversa('Theo', [], HIGHLIGHT)
    expect(result?.citacao).toBeNull()
    expect(result?.origem).toContain('“O farol acende”')
    expect(conversa('Theo', [], null)).toBeNull()
    expect(conversa('Theo', null, null)).toBeNull()
  })

  test('a leitura que falhou conta como ausente', () => {
    expect(conversaDaCrianca({ name: 'Theo', notes: FALHOU, stats: FALHOU })).toBeNull()
    expect(
      conversaDaCrianca({
        name: 'Theo',
        notes: FALHOU,
        stats: lido({ skills: { week: [], month: [], highlight: HIGHLIGHT } }),
      })?.citacao,
    ).toBeNull()
    expect(
      conversaDaCrianca({
        name: 'Theo',
        notes: lido([note('reflexao', '2026-12-14T10:00:00.000Z')]),
        stats: FALHOU,
      })?.pergunta,
    ).toBe('o que você testou depois de mudar?')
  })

  test('o texto não tem travessão', () => {
    const textos = (['reflexao', 'previsao', 'aprendi'] as const).flatMap((kind) => {
      const result = conversa('Theo', [note(kind, '2026-12-14T10:00:00.000Z')], null)
      return [result?.origem, result?.pergunta]
    })
    expect(textos.some((texto) => texto?.includes('—'))).toBe(false)
  })
})
