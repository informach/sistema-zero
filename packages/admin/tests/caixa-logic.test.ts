import { describe, expect, test } from 'bun:test'
import type { TeamQueueView } from '@sistemazero/core/team-operations'
import {
  buildCaixa,
  type CaixaSourceItem,
  type CaixaSourceResult,
  filterCaixa,
  ownerLabel,
} from '../src/lib/caixa'

const HELENA = { userId: '11111111-1111-4111-8111-111111111111', name: 'Helena' }
const JULIO = { userId: '22222222-2222-4222-8222-222222222222', name: 'Júlio' }
// Quarta, 3 de março de 2026, 10h em São Paulo.
const NOW = new Date('2026-03-03T13:00:00.000Z')

function queue(key: TeamQueueView['key'], deadlineHours: number): TeamQueueView {
  return {
    key,
    label: key,
    owner: JULIO,
    substitute: HELENA,
    deadlineHours,
    updatedBy: HELENA,
    updatedAt: NOW.toISOString(),
  }
}

function item(overrides: Partial<CaixaSourceItem> & Pick<CaixaSourceItem, 'key'>): CaixaSourceItem {
  return {
    queue: 'projetos',
    origin: 'estudio',
    title: 'Corrida no castelo',
    who: 'Raio Azul',
    audience: 'kids',
    openedAt: '2026-03-02T13:00:00.000Z',
    href: '/admin/professor/entregas',
    ...overrides,
  }
}

function source(
  id: string,
  queueKey: CaixaSourceResult['queue'],
  items: CaixaSourceItem[],
  extra: Partial<CaixaSourceResult> = {},
): CaixaSourceResult {
  return { id, label: id, queue: queueKey, state: 'ok', items, total: null, ...extra }
}

describe('buildCaixa', () => {
  test('prazo da fila, prazo da fonte e ordem com os vencidos primeiro', () => {
    const caixa = buildCaixa({
      sources: [
        source('estudio', 'projetos', [
          // 72 h da fila de projetos: aberto ontem, vence depois de amanhã.
          item({ key: 'projetos:estudio:a' }),
        ]),
        source('recados', 'recados', [
          // 24 h: aberto há dois dias, já venceu.
          item({
            key: 'recados:conversa:b',
            queue: 'recados',
            origin: 'recado',
            openedAt: '2026-03-01T13:00:00.000Z',
          }),
        ]),
        source('atendimento', 'ajuda', [
          // O prazo do Atendimento vence a configuração da fila.
          item({
            key: 'ajuda:chamado:c',
            queue: 'ajuda',
            origin: 'atendimento',
            audience: null,
            sourceDeadline: '2026-03-03T20:00:00.000Z',
          }),
        ]),
      ],
      queues: [queue('projetos', 72), queue('recados', 24), queue('ajuda', 240)],
      absences: [],
      assignments: [],
      now: NOW,
    })
    expect(caixa.items.map((i) => [i.key, i.deadlineState])).toEqual([
      ['recados:conversa:b', 'vencido'],
      ['ajuda:chamado:c', 'hoje'],
      ['projetos:estudio:a', 'semana'],
    ])
    expect(caixa.items[0]?.owner.person).toEqual(JULIO)
    expect(caixa.items[0]?.originLabel).toBe('Recado')
    expect(caixa.items[0]?.queueLabel).toBe('Recados')
  })

  test('contagem usa o total da fonte quando ela informa, e marca a fila com fonte fora', () => {
    const caixa = buildCaixa({
      sources: [
        source('estudio', 'projetos', [item({ key: 'projetos:estudio:a' })], { total: 9 }),
        source('maestrias', 'projetos', [], { state: 'error' }),
        source('recados', 'recados', [
          item({ key: 'recados:conversa:b', queue: 'recados', origin: 'recado' }),
        ]),
      ],
      queues: [],
      absences: [],
      assignments: [],
      now: NOW,
    })
    expect(caixa.queues).toEqual([
      {
        key: 'projetos',
        label: 'Projetos e revisões',
        count: 9,
        partial: true,
        owner: null,
        substitute: null,
      },
      { key: 'recados', label: 'Recados', count: 1, partial: false, owner: null, substitute: null },
    ])
    expect(caixa.total).toBe(10)
    expect(caixa.totalPartial).toBe(true)
    expect(caixa.sources.find((s) => s.id === 'maestrias')?.state).toBe('error')
  })

  test('fonte que veio cheia sem total marca a fila com "pode haver mais"', () => {
    const caixa = buildCaixa({
      sources: [
        source(
          'recados',
          'recados',
          [item({ key: 'recados:conversa:b', queue: 'recados', origin: 'recado' })],
          { capped: true },
        ),
      ],
      queues: [],
      absences: [],
      assignments: [],
      now: NOW,
    })
    expect(caixa.queues[0]?.partial).toBe(true)
    expect(caixa.totalPartial).toBe(true)
  })

  test('"Passar para" vale até o item reabrir e item repetido entre fontes aparece uma vez', () => {
    const caixa = buildCaixa({
      sources: [
        source('estudio', 'projetos', [
          item({ key: 'projetos:estudio:a' }),
          item({ key: 'projetos:estudio:a' }),
          item({ key: 'projetos:estudio:z', openedAt: '2026-03-03T12:00:00.000Z' }),
        ]),
      ],
      queues: [queue('projetos', 72)],
      absences: [],
      assignments: [
        {
          itemKey: 'projetos:estudio:a',
          queue: 'projetos',
          assignee: HELENA,
          assignedBy: JULIO,
          assignedAt: '2026-03-02T15:00:00.000Z',
        },
        {
          // Passado antes da mensagem nova: volta ao dono da fila.
          itemKey: 'projetos:estudio:z',
          queue: 'projetos',
          assignee: HELENA,
          assignedBy: JULIO,
          assignedAt: '2026-03-02T15:00:00.000Z',
        },
      ],
      now: NOW,
    })
    expect(caixa.items.map((i) => i.key)).toEqual(['projetos:estudio:a', 'projetos:estudio:z'])
    expect(caixa.items[0]?.owner).toMatchObject({ person: HELENA, reason: 'passado' })
    expect(caixa.items[1]?.owner).toMatchObject({ person: JULIO, reason: 'dono' })
  })
})

describe('filtros e textos', () => {
  const caixa = buildCaixa({
    sources: [
      source('estudio', 'projetos', [item({ key: 'projetos:estudio:a' })]),
      source('recados', 'recados', [
        item({
          key: 'recados:conversa:b',
          queue: 'recados',
          origin: 'recado',
          audience: 'adult',
          openedAt: '2026-03-01T13:00:00.000Z',
        }),
      ]),
      source('atendimento', 'ajuda', [
        item({ key: 'ajuda:chamado:c', queue: 'ajuda', origin: 'atendimento', audience: null }),
      ]),
    ],
    queues: [
      queue('projetos', 72),
      queue('recados', 24),
      { ...queue('ajuda', 48), owner: null, substitute: null },
    ],
    absences: [],
    assignments: [],
    now: NOW,
  })
  const base = { queue: 'tudo', owner: 'todos', audience: 'tudo', deadline: 'todos' } as const

  test('fila, dono, público e prazo', () => {
    expect(filterCaixa(caixa.items, { ...base, queue: 'recados' }, JULIO.userId)).toHaveLength(1)
    expect(filterCaixa(caixa.items, { ...base, owner: 'meus' }, JULIO.userId)).toHaveLength(2)
    expect(
      filterCaixa(caixa.items, { ...base, owner: 'sem_dono' }, JULIO.userId).map((i) => i.key),
    ).toEqual(['ajuda:chamado:c'])
    // Item sem comunidade (Atendimento) aparece nos dois públicos.
    expect(
      filterCaixa(caixa.items, { ...base, audience: 'kids' }, JULIO.userId).map((i) => i.key),
    ).toEqual(['ajuda:chamado:c', 'projetos:estudio:a'])
    expect(
      filterCaixa(caixa.items, { ...base, deadline: 'vencido' }, JULIO.userId).map((i) => i.key),
    ).toEqual(['recados:conversa:b'])
    expect(filterCaixa(caixa.items, { ...base, deadline: 'semana' }, JULIO.userId)).toHaveLength(3)
  })

  test('quem cuida, em palavras', () => {
    expect(ownerLabel({ person: JULIO, reason: 'dono', absent: null })).toBe('Júlio')
    expect(ownerLabel({ person: HELENA, reason: 'cobertura', absent: JULIO })).toBe(
      'Helena, cobrindo Júlio',
    )
    expect(ownerLabel({ person: HELENA, reason: 'substituto', absent: JULIO })).toBe(
      'Helena, substituindo Júlio',
    )
    expect(ownerLabel({ person: HELENA, reason: 'passado', absent: null })).toBe('Helena (passado)')
    expect(ownerLabel({ person: null, reason: 'sem_dono', absent: JULIO })).toBe(
      'Sem dono (Júlio fora)',
    )
  })
})
