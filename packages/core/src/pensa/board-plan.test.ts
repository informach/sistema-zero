import { describe, expect, test } from 'bun:test'
import {
  emptyPensaBoard,
  PensaBoardDocumentSchema,
  PensaBoardListSchema,
  pensaBoardNode,
} from './board'
import {
  PensaBoardMissionsRequestSchema,
  PensaBoardMissionsSuggestionSchema,
  PensaBoardPlanSchema,
  pensaBoardPlanSummary,
} from './board-plan'

const at = '2026-12-17T12:00:00.000Z'
const mission = (text: string, extra: Partial<{ later: boolean; doneAt: string | null }> = {}) => ({
  id: crypto.randomUUID(),
  text,
  from: [],
  later: false,
  doneAt: null,
  ...extra,
})
const plan = (missions = [mission('Desenhar o barco')]) => ({
  createdAt: at,
  source: 'manual' as const,
  sourceNodeIds: [],
  time: null,
  device: null,
  missions,
  log: [],
})

describe('Pensa do Família: lugares dos cartões e o plano no quadro', () => {
  test('o quadro de antes, sem lugar nem plano, continua valendo', () => {
    const doc = { ...emptyPensaBoard(), nodes: [pensaBoardNode('text'), pensaBoardNode('group')] }
    expect(PensaBoardDocumentSchema.safeParse(doc).success).toBe(true)
  })
  test('só texto e imagem respondem a uma pergunta', () => {
    const ok = { ...pensaBoardNode('text'), slot: 'ideia' as const }
    const image = {
      ...pensaBoardNode('text'),
      kind: 'image' as const,
      image: 'data:image/png;base64,iVBORw0KGgo=',
      slot: 'cenario' as const,
    }
    const drawing = { ...pensaBoardNode('drawing'), slot: 'personagem' as const }
    expect(PensaBoardDocumentSchema.safeParse({ ...emptyPensaBoard(), nodes: [ok] }).success).toBe(
      true,
    )
    expect(
      PensaBoardDocumentSchema.safeParse({ ...emptyPensaBoard(), nodes: [image] }).success,
    ).toBe(true)
    expect(
      PensaBoardDocumentSchema.safeParse({ ...emptyPensaBoard(), nodes: [drawing] }).success,
    ).toBe(false)
  })
  test('cada pergunta tem um cartão só; anotação pode repetir', () => {
    const twice = (slot: 'desafio' | 'anotacao') => ({
      ...emptyPensaBoard(),
      nodes: [
        { ...pensaBoardNode('text'), slot },
        { ...pensaBoardNode('text'), slot },
      ],
    })
    expect(PensaBoardDocumentSchema.safeParse(twice('desafio')).success).toBe(false)
    expect(PensaBoardDocumentSchema.safeParse(twice('anotacao')).success).toBe(true)
  })
  test('o plano entra no documento e recusa missão repetida ou vazia', () => {
    expect(PensaBoardDocumentSchema.safeParse({ ...emptyPensaBoard(), plan: plan() }).success).toBe(
      true,
    )
    const repeated = mission('Testar')
    expect(PensaBoardPlanSchema.safeParse(plan([repeated, repeated])).success).toBe(false)
    expect(PensaBoardPlanSchema.safeParse(plan([])).success).toBe(false)
    expect(PensaBoardPlanSchema.safeParse(plan([mission('   ')])).success).toBe(false)
  })
  test('o resumo conta só as missões de agora e aponta a próxima', () => {
    expect(
      pensaBoardPlanSummary(
        plan([
          mission('Desenhar o barco', { doneAt: at }),
          mission('Fazer o mar'),
          mission('Música', { later: true }),
          mission('Testar com alguém'),
        ]),
      ),
    ).toEqual({ done: 1, total: 3, next: 'Fazer o mar' })
    expect(pensaBoardPlanSummary(plan([mission('Pronto', { doneAt: at })]))).toEqual({
      done: 1,
      total: 1,
      next: null,
    })
    expect(pensaBoardPlanSummary(null)).toBeNull()
    expect(pensaBoardPlanSummary({ torto: true })).toBeNull()
  })
  test('a lista aceita o resumo do plano e a contagem de cartões, ou nenhum dos dois', () => {
    const item = {
      id: crypto.randomUUID(),
      title: 'Corrida até o mar',
      revision: 3,
      updatedAt: at,
    }
    expect(PensaBoardListSchema.safeParse([item]).success).toBe(true)
    expect(
      PensaBoardListSchema.safeParse([
        { ...item, plan: { done: 2, total: 6, next: 'Fazer o mar' }, cards: 4 },
      ]).success,
    ).toBe(true)
    expect(PensaBoardListSchema.safeParse([{ ...item, plan: null, cards: 0 }]).success).toBe(true)
  })
  test('o pedido de sugestão leva só ids distintos da revisão guardada', () => {
    const id = crypto.randomUUID()
    const base = { requestId: crypto.randomUUID(), revision: 2, time: '1h', device: null }
    expect(PensaBoardMissionsRequestSchema.safeParse({ ...base, nodeIds: [id] }).success).toBe(true)
    expect(PensaBoardMissionsRequestSchema.safeParse({ ...base, nodeIds: [id, id] }).success).toBe(
      false,
    )
    expect(PensaBoardMissionsRequestSchema.safeParse({ ...base, nodeIds: [] }).success).toBe(false)
    expect(
      PensaBoardMissionsSuggestionSchema.safeParse({
        missions: [{ text: 'Desenhar o barco', from: [id], later: false }],
      }).success,
    ).toBe(true)
  })
})
