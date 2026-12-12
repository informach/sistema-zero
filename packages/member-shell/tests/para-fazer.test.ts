import { describe, expect, test } from 'bun:test'
import type { ActivityAttemptCard } from '@sistemazero/core/activity-attempts'
import type { LearnerActivitySuggestion } from '@sistemazero/core/activity-guidance'
import type { SchoolLearnerHomeActivityView } from '@sistemazero/core/institutions'
import {
  composeParaFazer,
  paraFazerCount,
  paraFazerDue,
  paraFazerHighlights,
  paraFazerState,
  paraFazerUnread,
} from '../src/lib/para-fazer'
import { PARA_FAZER_PATHS, readParaFazer } from '../src/server/para-fazer'

/** Marco B (B3): o "Para fazer" de casa (as três partes, só o pendente). */
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const escola: SchoolLearnerHomeActivityView = {
  activityId: id(1),
  institutionName: 'Escola Aurora',
  className: '5º ano B',
  kind: 'biblioteca_atividade',
  contentId: id(2),
  contentRevisionId: id(3),
  title: 'Placar com pontos e vidas',
  parentId: id(4),
  parentTitle: 'Biblioteca Escolar',
  number: null,
  dueAt: '2027-03-16T23:59:00.000Z',
  dueOn: '2027-03-16',
  mayContinueAtHome: true,
  teacherName: 'Prof. Rafael',
  unreadMessages: 1,
  receivedAt: '2027-03-10T12:00:00.000Z',
}
const sugestao = (
  n: number,
  state: LearnerActivitySuggestion['attempt'],
): LearnerActivitySuggestion => ({
  suggestionId: id(100 + n),
  libraryId: id(5),
  activityId: id(200 + n),
  revisionId: id(6),
  variantId: null,
  activityTitle: `Sugestão ${n}`,
  suggestedAt: '2027-03-01T12:00:00.000Z',
  attempt: state,
})
const tentativa = (n: number, state: ActivityAttemptCard['state']): ActivityAttemptCard => ({
  attemptId: id(300 + n),
  activityId: id(200 + n),
  libraryId: id(5),
  activityTitle: `Tentativa ${n}`,
  state,
  sharedSessionId: null,
  updatedAt: '2027-03-05T12:00:00.000Z',
})

describe('o Para fazer de casa', () => {
  test('os estados pendentes; o que terminou sai', () => {
    expect(paraFazerState(null)).toBe('nao-comecou')
    expect(paraFazerState('in_progress')).toBe('em-construcao')
    expect(paraFazerState('paused')).toBe('em-pausa')
    expect(paraFazerState('closed_pending_validation')).toBe('aguardando')
    expect(paraFazerState('completed')).toBeNull()
    expect(paraFazerState('abandoned')).toBeNull()
  })

  test('família sem as feitas; continuar sem repetir a sugestão; Realizador sem família', () => {
    const suggestions = [
      sugestao(1, null),
      sugestao(2, { attemptId: id(302), state: 'in_progress' }),
      sugestao(3, { attemptId: id(303), state: 'completed' }),
    ]
    const attempts = [
      tentativa(2, 'in_progress'),
      tentativa(9, 'paused'),
      tentativa(8, 'completed'),
    ]
    const view = composeParaFazer({ school: [escola], suggestions, attempts, withFamily: true })
    expect(view.family?.map((item) => [item.suggestion.activityTitle, item.state])).toEqual([
      ['Sugestão 1', 'nao-comecou'],
      ['Sugestão 2', 'em-construcao'],
    ])
    expect(view.continuing?.map((item) => [item.attempt.activityTitle, item.state])).toEqual([
      ['Tentativa 9', 'em-pausa'],
    ])
    expect([view.partial, paraFazerCount(view)]).toEqual([false, 4])
    expect(paraFazerHighlights(view).map((item) => item.kind)).toEqual([
      'escola',
      'familia',
      'familia',
    ])
    const adulto = composeParaFazer({ school: [], suggestions, attempts, withFamily: false })
    expect(adulto.family).toBeNull()
    // Sem a "Da família", a tentativa da sugestão volta para a "Continuar".
    expect(adulto.continuing?.map((item) => item.attempt.activityTitle)).toEqual([
      'Tentativa 2',
      'Tentativa 9',
    ])
  })

  test('o prazo e o recado em palavras', () => {
    expect(paraFazerDue('2027-03-16')).toBe('até terça, 16 de março')
    expect(paraFazerUnread(0)).toBeNull()
    expect(paraFazerUnread(2)).toBe('2 recados novos da professora')
  })

  test('o BFF lê as três partes; a que falha vira null e marca parcial', async () => {
    const pedidos: string[] = []
    const view = await readParaFazer(
      async (path) => {
        pedidos.push(path)
        if (path === PARA_FAZER_PATHS.school) return { status: 502, body: null }
        if (path === PARA_FAZER_PATHS.suggestions)
          return {
            status: 200,
            body: { suggestions: [sugestao(1, null)], nextCursor: null, hasMore: false },
          }
        return { status: 200, body: [tentativa(9, 'in_progress')] }
      },
      { withFamily: true },
    )
    expect(pedidos.sort()).toEqual(Object.values(PARA_FAZER_PATHS).sort())
    expect([view.school, view.family?.length, view.continuing?.length, view.partial]).toEqual([
      null,
      1,
      1,
      true,
    ])
    const semFamilia = await readParaFazer(
      async (path) => {
        expect(path === PARA_FAZER_PATHS.suggestions).toBe(false)
        return path === PARA_FAZER_PATHS.school
          ? { status: 200, body: { activities: [escola] } }
          : { status: 200, body: [] }
      },
      { withFamily: false },
    )
    expect([semFamilia.school?.length, semFamilia.family, semFamilia.partial]).toEqual([
      1,
      null,
      false,
    ])
  })
})
