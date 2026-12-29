import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import type { ParentLearnerDirectoryEntry } from '@sistemazero/core/family-identity/parent-directory'
import {
  type ActiveFamilyPlan,
  activeFamilyPlan,
  CODE_PLAN_PRODUCT_SKU,
  COMMUNITY_KIDS_PRODUCT_SKU,
} from '@sistemazero/core/family-tier'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import {
  childrenSchoolAccess,
  schoolAccessChildren,
  schoolChanges,
  schoolSeatFromControls,
  selfPaidFamilyPlan,
} from '../src/lib/child-school-seat'
import {
  createChildrenSchoolAccessReader,
  readChildrenSchoolSeats,
} from '../src/lib/children-school-access-reader'

/**
 * Lote D1 (F6 no Família): a fonte Escola de cada filho em Conta › Compras. A vaga é POR PERFIL, lida
 * no Members (o campo `school` das chaves dos pais). Só a vaga lida diz "com escola" ou "sem escola";
 * a leitura que falhou, a resposta torta e a vaga que o Members não conseguiu ler ficam `undefined`
 * (a linha some). Sem filho com a vaga lida, nada da escola aparece.
 */
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const LIA = '66666666-aaaa-4666-8666-666666666666'
const RUI = '77777777-aaaa-4777-8777-777777777777'
const PARENT = '22222222-2222-4222-8222-222222222222'
const SID = '33333333-3333-4333-8333-333333333333'
const controls = { aiChat: true }
const path = (id: string) => `/members/parents/children/${id}/controls`

const parent: SessionUser = {
  id: PARENT,
  email: 'bia@familia.test',
  firstName: 'Bia',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  regularSessionId: SID,
}

function legacy(id: string, name: string): ParentLearnerDirectoryEntry {
  return {
    kind: 'legacy_profile',
    profile: {
      id,
      admissionState: 'ready',
      name,
      publicNickname: null,
      identityConfirmed: true,
      avatarUrl: null,
      whatsapp: null,
      birthDate: null,
      publicProfileEnabled: false,
      voiceInputEnabled: false,
      sortOrder: 0,
    },
  }
}

function guarded(
  profileId: string,
  label: string,
  permissions: GuardedProfileSummary['guardian']['permissions'],
): ParentLearnerDirectoryEntry {
  return {
    kind: 'guarded_profile',
    profile: {
      profileId,
      label,
      avatarUrl: null,
      admission: 'ready',
      custodyKind: 'family_account',
      guardian: { role: 'companion', permissions, authorizationVersion: 1 },
    },
  }
}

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
        body: { controls, school: { aiChat: false, reason: 'faixa' } },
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

describe('os filhos da fonte Escola, no diretório dos pais', () => {
  test('o filho da conta e o acompanhado; a vaga e o link seguem as permissões da guarda', () => {
    expect(
      schoolAccessChildren([
        legacy(THEO, 'Theo'),
        guarded(LIA, 'Lia', ['read_progress', 'organize_activities', 'manage_consents']),
        guarded(RUI, 'Rui', ['read_progress']),
        guarded(SOFIA, 'Sofia', ['organize_activities']),
      ]),
    ).toEqual([
      { id: THEO, name: 'Theo', readsSeat: true, seesFamilySeats: true },
      // O acompanhado aparece com o rótulo da guarda. A vaga só com `manage_consents` (o que o
      // Members pede nas chaves dos pais, a aba Limites); o link só com `organize_activities`.
      { id: LIA, name: 'Lia', readsSeat: true, seesFamilySeats: true },
      { id: RUI, name: 'Rui', readsSeat: false, seesFamilySeats: false },
      { id: SOFIA, name: 'Sofia', readsSeat: false, seesFamilySeats: true },
    ])
  })
})

describe('a leitura das vagas no servidor', () => {
  test('uma leitura por filho no Members; falha, exceção e id torto ficam sem saber', async () => {
    const { fetch, asked } = fetcher({
      [path(THEO)]: { status: 200, body: { controls, school: { aiChat: false, reason: 'faixa' } } },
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

  test('sem a sessão própria do responsável, nada é lido', async () => {
    let directoryReads = 0
    const { fetch, asked } = fetcher({})
    const read = createChildrenSchoolAccessReader({
      directory: async () => {
        directoryReads += 1
        return { kind: 'ok', value: [legacy(THEO, 'Theo')] }
      },
      read: fetch,
      familyPlan: async () => ({ state: 'none' }),
    })
    for (const session of [
      null,
      { ...parent, act: { sub: PARENT, mode: 'readonly' as const } },
      { ...parent, activeProfile: { accountId: PARENT, name: 'Theo' } },
      { ...parent, regularSessionId: undefined },
    ])
      expect({ session, view: await read(session) }).toEqual({ session, view: null })
    expect(directoryReads).toBe(0)
    expect(asked).toEqual([])
  })

  test('o acompanhado entra com o rótulo; só a vaga que a guarda deixa ler é pedida', async () => {
    let planReads = 0
    const { fetch, asked } = fetcher({
      [path(THEO)]: { status: 200, body: { controls } },
      [path(LIA)]: { status: 200, body: { controls, school: { aiChat: true, reason: null } } },
    })
    const view = await createChildrenSchoolAccessReader({
      directory: async () => ({
        kind: 'ok',
        value: [
          legacy(THEO, 'Theo'),
          guarded(LIA, 'Lia', ['read_progress', 'manage_consents']),
          guarded(RUI, 'Rui', ['read_progress', 'organize_activities']),
        ],
      }),
      read: fetch,
      familyPlan: async () => {
        planReads += 1
        return { state: 'active', sku: COMMUNITY_KIDS_PRODUCT_SKU }
      },
    })(parent)
    expect(asked.sort()).toEqual([path(THEO), path(LIA)].sort())
    expect(planReads).toBe(1)
    expect(view).toEqual({
      children: [
        { id: THEO, name: 'Theo', school: false, seesFamilySeats: true },
        { id: LIA, name: 'Lia', school: true, seesFamilySeats: false },
        { id: RUI, name: 'Rui', seesFamilySeats: true },
      ],
      selfPaidPlan: true,
    })
  })

  test('sem filho com a vaga lida, nada; o plano só é lido quando algum filho tem a vaga', async () => {
    let planReads = 0
    const { fetch } = fetcher({
      [path(SOFIA)]: { status: 200, body: { controls } },
      [path(LIA)]: { status: 503, body: null },
    })
    const empty = await createChildrenSchoolAccessReader({
      directory: async () => ({ kind: 'ok', value: [legacy(SOFIA, 'Sofia'), legacy(LIA, 'Lia')] }),
      read: fetch,
      familyPlan: async () => {
        planReads += 1
        return { state: 'active', sku: COMMUNITY_KIDS_PRODUCT_SKU }
      },
    })(parent)
    expect(empty).toBeNull()
    expect(planReads).toBe(0)
  })

  test('o diretório que falha e o plano que falha nunca viram "sem escola" nem assinatura', async () => {
    const asked = fetcher({})
    for (const directory of [
      async () => ({ kind: 'unavailable' as const }),
      async () => {
        throw new Error('diretório fora do ar')
      },
    ]) {
      const view = await createChildrenSchoolAccessReader({
        directory,
        read: asked.fetch,
        familyPlan: async () => ({ state: 'none' }),
      })(parent)
      expect(view).toBeNull()
    }
    expect(asked.asked).toEqual([])

    const { fetch } = fetcher({
      [path(THEO)]: { status: 200, body: { controls, school: { aiChat: true, reason: null } } },
    })
    const view = await createChildrenSchoolAccessReader({
      directory: async () => ({ kind: 'ok', value: [legacy(THEO, 'Theo')] }),
      read: fetch,
      familyPlan: async () => {
        throw new Error('catálogo fora do ar')
      },
    })(parent)
    expect(view?.selfPaidPlan).toBe(false)
  })
})

describe('o plano que a família paga ela mesma', () => {
  // As matrículas como o `/members/commerce/access` as lê, pela régua do core (`activeFamilyPlan`).
  const offers = new Map<string, string | null>([
    ['oferta-comunidade', COMMUNITY_KIDS_PRODUCT_SKU],
    ['oferta-codigo', CODE_PLAN_PRODUCT_SKU],
  ])
  const plan = (items: Parameters<typeof activeFamilyPlan>[0]) => activeFamilyPlan(items, offers)

  test('só a Comunidade da família; o plano pelo código e a cortesia da escola ficam fora', () => {
    const cases: { name: string; plan: ActiveFamilyPlan; selfPaid: boolean }[] = [
      {
        name: 'a Comunidade paga pela família',
        plan: plan([{ offerId: 'oferta-comunidade', kind: 'subscription' }]),
        selfPaid: true,
      },
      {
        name: 'o plano pelo código',
        plan: plan([{ offerId: 'oferta-codigo', kind: 'subscription' }]),
        selfPaid: false,
      },
      {
        name: 'a cortesia com a oferta do plano pelo código',
        plan: plan([
          {
            offerId: 'oferta-codigo',
            kind: 'manual',
            accessType: 'all_kids_courses',
            origin: 'institution-courtesy',
          },
        ]),
        selfPaid: false,
      },
      {
        name: 'a cortesia sem oferta',
        plan: plan([
          {
            offerId: null,
            kind: 'manual',
            accessType: 'all_kids_courses',
            origin: 'institution-courtesy',
          },
        ]),
        selfPaid: false,
      },
      { name: 'sem plano', plan: { state: 'none' }, selfPaid: false },
      { name: 'sem leitura', plan: { state: 'unknown' }, selfPaid: false },
    ]
    for (const item of cases)
      expect({ name: item.name, selfPaid: selfPaidFamilyPlan(item.plan) }).toEqual({
        name: item.name,
        selfPaid: item.selfPaid,
      })
  })
})

describe('as frases da fonte Escola', () => {
  const children = [
    { id: THEO, name: 'Theo', seesFamilySeats: true },
    { id: SOFIA, name: 'Sofia', seesFamilySeats: true },
    { id: LIA, name: 'Lia', seesFamilySeats: false },
  ]

  test('sem vaga lida em nenhum filho, nada', () => {
    expect(childrenSchoolAccess(children, { [THEO]: undefined, [SOFIA]: false }, true)).toBe(null)
  })

  test('"Se algo mudar": a assinatura só entra com o plano pago pela família, e diz quem segue', () => {
    const one = childrenSchoolAccess(children, { [THEO]: true, [SOFIA]: false }, true)
    expect(one && schoolChanges(one)).toEqual([
      { lead: 'Se a escola deixar de pagar,', text: 'a sua assinatura continua igual.' },
      {
        lead: 'Se a assinatura terminar,',
        text: 'Theo continua com as atividades da escola na escola.',
      },
      { lead: 'A escola nunca cobra nada da família.', text: '' },
    ])
    const two = childrenSchoolAccess(children, { [THEO]: true, [SOFIA]: false, [LIA]: true }, true)
    expect(two && schoolChanges(two)[1]).toEqual({
      lead: 'Se a assinatura terminar,',
      text: 'Theo e Lia continuam com as atividades da escola na escola.',
    })
    const notPaid = childrenSchoolAccess(children, { [THEO]: true }, false)
    expect(notPaid && schoolChanges(notPaid)).toEqual([
      { lead: 'A escola nunca cobra nada da família.', text: '' },
    ])
  })
})

describe('onde mora a leitura', () => {
  // A regra do pacote: `src/server/*` é `server-only`. A leitura testável mora em `src/lib/` (pura,
  // sem segredo) e o servidor só a compõe com o shell.
  const root = resolve(import.meta.dir, '..')
  test('a fábrica é pura em src/lib e a composição do servidor é server-only', () => {
    expect(existsSync(resolve(root, 'src/server/child-school-seats.ts'))).toBe(false)
    for (const file of [
      'src/lib/child-school-seat.ts',
      'src/lib/children-school-access-reader.ts',
    ]) {
      const lib = readFileSync(resolve(root, file), 'utf8')
      expect({ file, server: /from '(@\/server|\.\.\/server)|server-only/.test(lib) }).toEqual({
        file,
        server: false,
      })
    }
    const routes = readFileSync(resolve(root, 'src/server/school-routes.ts'), 'utf8')
    expect(/^import 'server-only'\r?\n/.test(routes)).toBe(true)
    expect(routes.includes("from '@/lib/children-school-access-reader'")).toBe(true)
  })
})
