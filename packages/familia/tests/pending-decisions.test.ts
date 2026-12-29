import { describe, expect, test } from 'bun:test'
import {
  consentDecisions,
  guardianDecisions,
  muralDecisions,
  PendingDecisionsSchema,
} from '../src/lib/pending-decisions'

// As decisões que esperam pelo responsável (Mesa da família, 15/12/2026): o número amarelo de
// "Minha família" no menu e o bloco "Precisa de você". Cada leitura vale sozinha: resposta torta ou
// de outra criança não entra, e nunca derruba as outras.
const THEO = { id: '44444444-aaaa-4444-8444-444444444444', name: 'Theo' }
const OUTRA = '55555555-aaaa-4555-8555-555555555555'
const AGORA = Date.parse('2026-12-15T12:00:00.000Z')

describe('pedidos do Mural', () => {
  const pedido = {
    id: '77777777-aaaa-4777-8777-777777777777',
    titulo: 'Estação Órbita',
    descricao: null,
    capa: null,
    criadoEm: '2026-12-12T12:00:00.000Z',
  }

  test('cada pedido aberto vira uma decisão com o nome da criança', () => {
    expect(muralDecisions(THEO, { profileId: THEO.id, pedidos: [pedido] })).toEqual([
      {
        kind: 'mural',
        profileId: THEO.id,
        name: 'Theo',
        pedidoId: pedido.id,
        titulo: 'Estação Órbita',
      },
    ])
  })

  test('resposta de outra criança, torta ou ausente não entra', () => {
    expect(muralDecisions(THEO, { profileId: OUTRA, pedidos: [pedido] })).toEqual([])
    expect(muralDecisions(THEO, { profileId: THEO.id, pedidos: [{ id: 'x' }] })).toEqual([])
    expect(muralDecisions(THEO, null)).toEqual([])
  })
})

describe('autorizações que mudaram', () => {
  const change = {
    purpose: 'community_participation',
    previousPolicyVersion: 'v1',
    policyVersion: 'v2',
    changeSummary: null,
  }

  test('cada mudança vira uma decisão pela finalidade', () => {
    expect(consentDecisions(THEO, { profileId: THEO.id, changes: [change] })).toEqual([
      {
        kind: 'autorizacao',
        profileId: THEO.id,
        name: 'Theo',
        purpose: 'community_participation',
      },
    ])
  })

  test('outra criança ou corpo torto não entram', () => {
    expect(consentDecisions(THEO, { profileId: OUTRA, changes: [change] })).toEqual([])
    expect(consentDecisions(THEO, { profileId: THEO.id, changes: 'x' })).toEqual([])
  })
})

describe('quem aceitou acompanhar', () => {
  function view(invitations: unknown[]) {
    return {
      profileId: THEO.id,
      authorizationVersion: 1,
      guardians: [],
      guardiansNextCursor: null,
      invitations,
      invitationsNextCursor: null,
    }
  }
  function invitation(state: string, acceptedAt: string | null, email = 'rafael@exemplo.com') {
    return {
      id: '88888888-aaaa-4888-8888-888888888888',
      recipientEmail: email,
      permissions: ['read_progress'],
      state,
      expiresAt: '2026-12-20T12:00:00.000Z',
      version: 1,
      acceptedAt,
    }
  }

  test('o aceite dos últimos 7 dias entra, com o e-mail mascarado', () => {
    expect(
      guardianDecisions(THEO, view([invitation('accepted', '2026-12-10T12:00:00.000Z')]), AGORA),
    ).toEqual([
      { kind: 'responsavel', profileId: THEO.id, name: 'Theo', email: 'ra***@exemplo.com' },
    ])
  })

  test('aceite antigo, pendente ou sem data não entra', () => {
    expect(
      guardianDecisions(
        THEO,
        view([
          invitation('accepted', '2026-12-01T12:00:00.000Z'),
          invitation('pending', null),
          invitation('accepted', null),
        ]),
        AGORA,
      ),
    ).toEqual([])
  })

  test('a visão de outra criança não entra', () => {
    expect(
      guardianDecisions(
        THEO,
        { ...view([invitation('accepted', '2026-12-14T12:00:00.000Z')]), profileId: OUTRA },
        AGORA,
      ),
    ).toEqual([])
  })
})

describe('a resposta da rota', () => {
  test('o contrato é estrito e o número não é negativo', () => {
    expect(PendingDecisionsSchema.safeParse({ count: 0, items: [] }).success).toBe(true)
    expect(PendingDecisionsSchema.safeParse({ count: -1, items: [] }).success).toBe(false)
    expect(PendingDecisionsSchema.safeParse({ count: 0, items: [], extra: 1 }).success).toBe(false)
    expect(
      PendingDecisionsSchema.safeParse({
        count: 1,
        items: [{ kind: 'outro', profileId: THEO.id, name: 'Theo' }],
      }).success,
    ).toBe(false)
  })
})
