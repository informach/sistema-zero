import { expect, mock, test } from 'bun:test'

/**
 * A soma das decisões que esperam pelo responsável (`server/pending-decisions.ts`, Mesa da família,
 * 15/12/2026), num processo próprio (`pending-decisions-server.test.ts`: os dublês dos módulos do
 * servidor não vazam para o resto da suíte). Prova que cada rota da criança é chamada com a mesma
 * sessão do documento, que a leitura que falha some sozinha e que o número é o total das listas.
 */
const THEO = { id: '44444444-aaaa-4444-8444-444444444444', name: 'Theo', band: null }
const LIA = { id: '55555555-aaaa-4555-8555-555555555555', name: 'Lia', band: null }
let unavailable = false
let requestedBands = true
let criancas = [THEO, LIA]
const chamadas: { url: string; sessao: string | null; id: string }[] = []

type Handler = (request: Request, context: { params: Promise<{ id: string }> }) => Promise<Response>
function rota(responder: (id: string) => Response | Promise<Response>): Handler {
  return async (request, context) => {
    const { id } = await context.params
    chamadas.push({ url: request.url, sessao: request.headers.get('x-sz-session'), id })
    return responder(id)
  }
}

mock.module('server-only', () => ({}))
mock.module('@/server/session', () => ({ getSession: async () => ({ id: 'adulto' }) }))
mock.module('@/server/family-children', () => ({
  readFrameChildren: async (_session: unknown, { includeBands = true } = {}) => {
    requestedBands = includeBands
    return unavailable
      ? { temCrianca: true, criancas: [] }
      : { temCrianca: criancas.length > 0, criancas }
  },
}))
mock.module('@/server/parent-learner-directory', () => ({
  readParentLearnerDirectory: async () => ({ kind: 'unavailable' }),
}))
mock.module('@/server/family-access', () => ({ listFamilyGrantsReadonly: async () => [] }))
mock.module('@/server/guardian-management', () => ({
  parentMuralPedidos: {
    lista: {
      GET: rota((id) =>
        id === LIA.id
          ? Response.json({
              profileId: LIA.id,
              pedidos: [
                {
                  id: '77777777-aaaa-4777-8777-777777777777',
                  titulo: 'Estação Órbita',
                  descricao: null,
                  capa: null,
                  criadoEm: '2026-12-12T12:00:00.000Z',
                },
              ],
            })
          : Response.json({ profileId: id, pedidos: [] }),
      ),
    },
  },
  familyConsentChanges: {
    // A leitura do Theo falha: some sozinha, sem levar a da Lia junto.
    GET: rota((id) =>
      id === THEO.id
        ? new Response('falhou', { status: 503 })
        : Response.json({
            profileId: id,
            changes: [
              {
                purpose: 'community_participation',
                previousPolicyVersion: 'v1',
                policyVersion: 'v2',
                changeSummary: null,
              },
            ],
          }),
    ),
  },
  guardianManagement: {
    management: {
      GET: rota(() => {
        throw new Error('rede caiu')
      }),
    },
  },
}))

const { readPendingDecisions } = await import('../../src/server/pending-decisions')

test('soma as decisões de cada criança com a sessão do documento', async () => {
  chamadas.length = 0
  const request = new Request('http://familia.test/api/familia/pendencias', {
    headers: { 'x-sz-session': 'sessao-do-documento' },
  })
  const result = await readPendingDecisions(request)
  expect(requestedBands).toBe(false)
  if (!result) throw new Error('Esperava a contagem das decisões.')
  expect(result.count).toBe(2)
  expect(result.items.map((item) => item.kind).sort()).toEqual(['autorizacao', 'mural'])
  expect(result.items.every((item) => item.profileId === LIA.id)).toBe(true)
  // Três rotas por criança, cada uma no endereço da própria criança e com a mesma sessão.
  expect(chamadas).toHaveLength(6)
  expect(chamadas.every((chamada) => chamada.sessao === 'sessao-do-documento')).toBe(true)
  for (const chamada of chamadas)
    expect(new URL(chamada.url).pathname.startsWith(`/api/familia/children/${chamada.id}/`)).toBe(
      true,
    )
  expect(chamadas.some((chamada) => chamada.url.endsWith('/guardians?limit=50'))).toBe(true)
})

test('sem criança, nenhuma rota é chamada e o número é zero', async () => {
  chamadas.length = 0
  criancas = []
  expect(await readPendingDecisions(new Request('http://familia.test/'))).toEqual({
    count: 0,
    items: [],
  })
  expect(chamadas).toHaveLength(0)
  criancas = [THEO, LIA]
})

test('diretório indisponível não substitui a última contagem por zero', async () => {
  chamadas.length = 0
  unavailable = true
  try {
    expect(await readPendingDecisions(new Request('http://familia.test/'))).toBeNull()
    expect(chamadas).toHaveLength(0)
  } finally {
    unavailable = false
  }
})
