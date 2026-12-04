import { describe, expect, test } from 'bun:test'
import { type EditorialItemView, QUALIFICATION_CHECKS } from '@sistemazero/core/editorial'
import {
  dueLabel,
  editorialBoard,
  finalReviewBlock,
  publishState,
  qualificationLabel,
} from '../src/lib/editorial'

/** Regras do quadro da Publicação (melhoria do admin, Lote 8). */
const HELENA = '11111111-1111-4111-8111-111111111111'
const JULIO = '22222222-2222-4222-8222-222222222222'

function item(overrides: Partial<EditorialItemView> = {}): EditorialItemView {
  return {
    id: crypto.randomUUID(),
    kind: 'atividade',
    title: 'Corrida de regras',
    stage: 'pauta',
    audience: 'kids',
    target: null,
    author: { userId: HELENA, name: 'Helena' },
    reviewer: null,
    dueOn: null,
    origin: null,
    notes: null,
    checks: [],
    version: 1,
    createdBy: { userId: HELENA, name: 'Helena' },
    createdAt: '2026-12-01T12:00:00.000Z',
    updatedAt: '2026-12-01T12:00:00.000Z',
    publishedAt: null,
    ...overrides,
  }
}

const allChecks = (kind: 'atividade') =>
  QUALIFICATION_CHECKS[kind].map((check) => ({
    key: check.key,
    doneBy: { userId: JULIO, name: 'Júlio' },
    doneAt: '2026-12-02T12:00:00.000Z',
    note: null,
  }))

describe('quadro da Publicação', () => {
  test('separa por etapa, filtra por tipo e público e põe o prazo mais perto antes', () => {
    const items = [
      item({ title: 'Sem prazo', stage: 'producao' }),
      item({ title: 'Prazo longe', stage: 'producao', dueOn: '2026-12-30' }),
      item({ title: 'Prazo perto', stage: 'producao', dueOn: '2026-12-05' }),
      item({ title: 'Curso da Família', kind: 'curso', audience: 'adult' }),
    ]
    const board = editorialBoard(items, { kind: 'todos', audience: 'todos' })
    expect(board.producao.map((i) => i.title)).toEqual(['Prazo perto', 'Prazo longe', 'Sem prazo'])
    expect(board.pauta.map((i) => i.title)).toEqual(['Curso da Família'])
    expect(editorialBoard(items, { kind: 'curso', audience: 'todos' }).producao).toEqual([])
    expect(editorialBoard(items, { kind: 'todos', audience: 'kids' }).pauta).toEqual([])
  })

  test('o prazo vem em texto, inclusive atrasado e hoje', () => {
    expect(dueLabel(null, '2026-12-03')).toBeNull()
    expect(dueLabel('2026-12-01', '2026-12-03')).toBe('Atrasado desde 01/12')
    expect(dueLabel('2026-12-03', '2026-12-03')).toBe('Vence hoje')
    expect(dueLabel('2027-01-10', '2026-12-03')).toBe('Prazo 10/01/2027')
  })

  test('publicar: pelo quadro com a lista completa, ou pelo editor quando há conteúdo ligado', () => {
    expect(publishState(item())).toEqual({ kind: 'falta', missing: 8 })
    expect(qualificationLabel(item())).toBe('Qualificação 0 de 8')
    const ready = item({ checks: allChecks('atividade') })
    expect(publishState(ready)).toEqual({ kind: 'pronto' })
    expect(qualificationLabel(ready)).toBe('Qualificado')
    expect(
      publishState(
        item({
          target: { kind: 'activity', id: crypto.randomUUID(), parentId: crypto.randomUUID() },
        }),
      ),
    ).toEqual({ kind: 'pelo_conteudo', missing: 8 })
    expect(publishState(item({ stage: 'publicado' }))).toEqual({ kind: 'publicado' })
  })

  test('a revisão final é de outra pessoa', () => {
    expect(finalReviewBlock(item(), HELENA)).toBe(
      'Quem fez o conteúdo não marca a própria revisão.',
    )
    expect(finalReviewBlock(item(), JULIO)).toBeNull()
    expect(finalReviewBlock(item({ author: null }), JULIO)).toBe(
      'Registre quem fez o conteúdo antes da revisão final.',
    )
  })
})
