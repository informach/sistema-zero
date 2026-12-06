import { describe, expect, test } from 'bun:test'
import type { GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import {
  bothSourcesAdd,
  childrenSchoolAccess,
  schoolChanges,
  schoolSeatFromControls,
} from '../src/lib/child-school-seat'
import {
  createChildrenSchoolAccessReader,
  readChildrenSchoolSeats,
} from '../src/server/child-school-seats'

/**
 * Lote D1 (F6 no Família): a fonte Escola de cada filho em Conta › Compras. A vaga é POR PERFIL, lida
 * no Members (o campo `school` das chaves dos pais). Só a vaga lida diz "com escola" ou "sem escola";
 * a leitura que falhou, a resposta torta e a vaga que o Members não conseguiu ler ficam `undefined`
 * (a linha some). Sem filho com a vaga lida, nada da escola aparece.
 */
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const LIA = '66666666-aaaa-4666-8666-666666666666'
const controls = { aiChat: true }
const path = (id: string) => `/members/parents/children/${id}/controls`

function fetcher(replies: Record<string, GatewayResponse<unknown> | Error>) {
  const asked: string[] = []
  const fetch = async <T>(asking: string): Promise<GatewayResponse<T>> => {
    asked.push(asking)
    const reply = replies[asking]
    if (reply instanceof Error) throw reply
    return (reply ?? { status: 404, body: null }) as GatewayResponse<T>
  }
  return { fetch, asked }
}

describe('a vaga da escola de um filho, nas chaves dos pais', () => {
  test('com vaga, sem vaga e a vaga com a regra indisponível (que continua sendo vaga)', () => {
    expect(
      schoolSeatFromControls({
        status: 200,
        body: { controls, school: { aiChat: false, reason: 'ano' } },
      }),
    ).toBe(true)
    expect(
      schoolSeatFromControls({
        status: 200,
        body: { controls, school: { aiChat: false, reason: 'indisponivel' } },
      }),
    ).toBe(true)
    expect(schoolSeatFromControls({ status: 200, body: { controls } })).toBe(false)
    expect(schoolSeatFromControls({ status: 200, body: { controls, school: null } })).toBe(false)
  })

  test('o que não deu para saber nunca vira "sem escola" nem "com escola"', () => {
    for (const read of [
      null,
      { status: 503, body: null },
      { status: 403, body: { controls, school: { aiChat: true, reason: null } } },
      { status: 200, body: null },
      { status: 200, body: { school: { aiChat: true, reason: null } } },
      {
        status: 200,
        body: {
          controls,
          school: { aiChat: false, reason: 'indisponivel', seatUnavailable: true },
        },
      },
      { status: 200, body: { controls, school: { aiChat: 'talvez' } } },
    ])
      expect({ read, seat: schoolSeatFromControls(read) }).toEqual({ read, seat: undefined })
  })
})

describe('a leitura das vagas no servidor', () => {
  test('uma leitura por filho no Members; falha, exceção e id torto ficam sem saber', async () => {
    const { fetch, asked } = fetcher({
      [path(THEO)]: { status: 200, body: { controls, school: { aiChat: false, reason: 'ano' } } },
      [path(SOFIA)]: { status: 200, body: { controls } },
      [path(LIA)]: new Error('fora do ar'),
    })
    const seats = await readChildrenSchoolSeats(fetch, [
      THEO.toUpperCase(),
      SOFIA,
      LIA,
      'nao-e-um-id',
    ])
    expect(seats).toEqual({
      [THEO.toUpperCase()]: true,
      [SOFIA]: false,
      [LIA]: undefined,
      'nao-e-um-id': undefined,
    })
    // O id vai em minúsculas; o torto nem sai daqui.
    expect(asked.sort()).toEqual([path(THEO), path(SOFIA), path(LIA)].sort())
  })

  test('sem filho com a vaga lida, nada; o plano só é lido quando algum filho tem a vaga', async () => {
    let planReads = 0
    const familyPlan = async () => {
      planReads += 1
      return { state: 'active' as const, sku: 'todos-os-cursos-kids' }
    }
    const none = fetcher({
      [path(SOFIA)]: { status: 200, body: { controls } },
      [path(LIA)]: { status: 503, body: null },
    })
    const empty = await createChildrenSchoolAccessReader({
      children: async () => [
        { id: SOFIA, name: 'Sofia' },
        { id: LIA, name: 'Lia' },
      ],
      read: none.fetch,
      familyPlan,
    })()
    expect(empty).toBeNull()
    expect(planReads).toBe(0)

    const withSchool = fetcher({
      [path(THEO)]: { status: 200, body: { controls, school: { aiChat: true, reason: null } } },
      [path(SOFIA)]: { status: 200, body: { controls } },
      [path(LIA)]: { status: 503, body: null },
    })
    const view = await createChildrenSchoolAccessReader({
      children: async () => [
        { id: THEO, name: 'Theo' },
        { id: SOFIA, name: 'Sofia' },
        { id: LIA, name: 'Lia' },
      ],
      read: withSchool.fetch,
      familyPlan,
    })()
    expect(planReads).toBe(1)
    expect(view).toEqual({
      children: [
        { id: THEO, name: 'Theo', school: true },
        { id: SOFIA, name: 'Sofia', school: false },
        { id: LIA, name: 'Lia' },
      ],
      familyPlan: 'active',
    })
  })

  test('o plano que não deu para ler vira "unknown"; os filhos que não vieram, nada', async () => {
    const { fetch } = fetcher({
      [path(THEO)]: { status: 200, body: { controls, school: { aiChat: true, reason: null } } },
    })
    const view = await createChildrenSchoolAccessReader({
      children: async () => [{ id: THEO, name: 'Theo' }],
      read: fetch,
      familyPlan: async () => {
        throw new Error('catálogo fora do ar')
      },
    })()
    expect(view?.familyPlan).toBe('unknown')

    const asked = fetcher({})
    const noChildren = await createChildrenSchoolAccessReader({
      children: async () => {
        throw new Error('diretório fora do ar')
      },
      read: asked.fetch,
      familyPlan: async () => ({ state: 'none' as const }),
    })()
    expect(noChildren).toBeNull()
    expect(asked.asked).toEqual([])
  })
})

describe('as frases da fonte Escola', () => {
  test('"As duas fontes somam" só com o plano da família ativo e um filho com a vaga', () => {
    const seats = { [THEO]: true, [SOFIA]: false }
    const children = [
      { id: THEO, name: 'Theo' },
      { id: SOFIA, name: 'Sofia' },
    ]
    const active = childrenSchoolAccess(children, seats, 'active')
    expect(active && bothSourcesAdd(active)).toBe(true)
    for (const plan of ['none', 'unknown'] as const) {
      const view = childrenSchoolAccess(children, seats, plan)
      expect({ plan, both: view && bothSourcesAdd(view) }).toEqual({ plan, both: false })
    }
    expect(childrenSchoolAccess(children, { [THEO]: undefined, [SOFIA]: false }, 'active')).toBe(
      null,
    )
  })

  test('"Se algo mudar": a assinatura só entra com o plano lido como ativo', () => {
    expect(schoolChanges('active')).toEqual([
      { lead: 'Se a escola deixar de pagar,', text: 'a sua assinatura continua igual.' },
      {
        lead: 'Se a assinatura terminar,',
        text: 'os filhos continuam com as atividades da escola na escola.',
      },
      { lead: 'A escola nunca cobra nada da família.', text: '' },
    ])
    for (const plan of ['none', 'unknown'] as const)
      expect({ plan, items: schoolChanges(plan) }).toEqual({
        plan,
        items: [{ lead: 'A escola nunca cobra nada da família.', text: '' }],
      })
  })
})
