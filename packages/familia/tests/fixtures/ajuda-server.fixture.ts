import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { autorizacoesDoTheo } from './crianca-pagina'

/**
 * As leituras da Ajuda (`server/ajuda.ts`, Mesa da família, lote 6), num processo próprio
 * (`ajuda-server.test.ts`). Prova que os chamados, as coleções, os passo a passo e as crianças
 * falham cada um sozinho (`falhou`, nunca lista vazia), que a chave da tela só é lida com
 * `manage_consents` (sem ela, "sem permissão" e nenhuma leitura), que a autorização que não veio
 * vira "falhou" e que a visita é só complemento.
 */
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'

const falhar = new Set<string>()
let diretorioOk = true
let semCrianca = false
let suporteLigado = true
const rotas: string[] = []
const session = { id: MARIANA, email: 'm@exemplo.test' }

const reply = (fonte: string, body: unknown) =>
  falhar.has(fonte) ? { status: 503, body: null } : { status: 200, body }

mock.module('server-only', () => ({}))
mock.module('next/headers', () => ({
  headers: async () => new Headers({ host: 'familia.test', 'x-forwarded-proto': 'https' }),
}))
const realParentSession = await import('@sistemazero/member-shell/lib/parent-session')
mock.module('@sistemazero/member-shell/lib/parent-session', () => ({
  ...realParentSession,
  parentSessionOf: () => ({ carrier: 'regular' }),
}))
mock.module('@/server/parent-learner-directory', () => ({
  readParentLearnerDirectory: async () =>
    !diretorioOk
      ? { kind: 'unavailable' }
      : {
          kind: 'ok',
          value: semCrianca
            ? []
            : [
                { kind: 'legacy_profile', profile: { id: THEO, name: 'Theo' } },
                {
                  kind: 'guarded_profile',
                  profile: {
                    profileId: SOFIA,
                    label: 'Sofia',
                    guardian: { role: 'secondary', permissions: ['read_progress'] },
                  },
                },
              ],
        },
  readParentLearner: async () => null,
}))
mock.module('@/server/family-children', () => ({
  readFrameChildren: async () => ({
    temCrianca: true,
    criancas: [{ id: THEO, name: 'Theo', band: 'explorador' }],
  }),
}))
mock.module('@/server/home', () => ({
  homeRequest: async () => new Request('https://familia.test/'),
}))
mock.module('@/server/gateway', () => ({
  gatewayFetchReadonly: async (path: string) =>
    reply('chamados', {
      path,
      items: [{ id: 't1', subject: 'Cobrança', status: 'waiting' }],
      total: 1,
      hasMore: false,
      nextCursor: null,
    }),
}))
mock.module('@/server/shell-context', () => ({
  shell: {
    members: {
      listHelpCollectionsReadonly: async () =>
        reply('colecoes', { collections: [{ id: 'c1', slug: 'conta', title: 'Conta' }] }),
      listHelpTutorialsReadonly: async () =>
        reply('tutoriais', { tutorials: [{ id: 'h1', slug: 'limite', title: 'Limite' }] }),
    },
  },
}))
mock.module('@/server/guardian-management', () => ({
  familyConsentOverview: { GET: async () => null },
  familySupportViews: { GET: async () => null },
}))
mock.module('@/server/pending-decisions', () => ({
  lerRota: async (_request: Request, _handler: unknown, child: { id: string }, caminho: string) => {
    rotas.push(`${child.id}:${caminho}`)
    if (falhar.has(caminho)) return null
    if (caminho === 'consents/overview') {
      const overview = autorizacoesDoTheo()
      const permitida = overview.items.find((item) => item.purpose === 'conversational_ai')
      return suporteLigado && permitida
        ? { ...overview, items: [{ ...permitida, purpose: 'support_access' }] }
        : overview
    }
    if (caminho === 'suporte/visitas')
      return {
        profileId: child.id,
        views: [
          {
            at: '2026-12-12T13:00:00.000Z',
            until: '2026-12-12T13:30:00.000Z',
            staffName: 'Ana',
          },
        ],
      }
    return null
  },
}))

const { readAjuda } = await import('@/server/ajuda')

beforeEach(() => {
  falhar.clear()
  diretorioOk = true
  semCrianca = false
  suporteLigado = true
  rotas.length = 0
})

describe('a Ajuda', () => {
  test('lê tudo; a chave da tela só de quem decide as autorizações', async () => {
    const leitura = await readAjuda(session as never)
    expect(leitura.chamados.state).toBe('ok')
    expect(leitura.colecoes).toEqual({
      state: 'ok',
      value: [{ id: 'c1', slug: 'conta', title: 'Conta' }] as never,
    })
    expect(leitura.tutoriais.state).toBe('ok')
    expect(leitura.criancas.state).toBe('ok')
    if (leitura.criancas.state !== 'ok') return
    const [theo, sofia] = leitura.criancas.value
    expect(theo?.crianca).toEqual({ id: THEO, name: 'Theo', band: 'explorador' })
    expect(rotas).toEqual([`${THEO}:consents/overview`, `${THEO}:suporte/visitas`])
    expect(sofia).toEqual({
      crianca: { id: SOFIA, name: 'Sofia', band: null },
      estado: 'sem-permissao',
      ultimaVisita: null,
    })
  })

  test('cada parte falha sozinha', async () => {
    for (const fonte of ['chamados', 'colecoes', 'tutoriais']) falhar.add(fonte)
    const leitura = await readAjuda(session as never)
    expect(leitura.chamados.state).toBe('falhou')
    expect(leitura.colecoes.state).toBe('falhou')
    expect(leitura.tutoriais.state).toBe('falhou')
    expect(leitura.criancas.state).toBe('ok')
  })

  test('a chave da tela ligada e desligada', async () => {
    const ligada = await readAjuda(session as never)
    if (ligada.criancas.state !== 'ok') throw new Error('crianças')
    expect(ligada.criancas.value[0]?.estado).toBe('ligado')
    expect(ligada.criancas.value[0]?.ultimaVisita?.staffName).toBe('Ana')
    suporteLigado = false
    const desligada = await readAjuda(session as never)
    if (desligada.criancas.state !== 'ok') throw new Error('crianças')
    expect(desligada.criancas.value[0]?.estado).toBe('desligado')
  })

  test('a autorização que não veio é "falhou"; a visita que não veio só some', async () => {
    falhar.add('consents/overview')
    falhar.add('suporte/visitas')
    const leitura = await readAjuda(session as never)
    if (leitura.criancas.state !== 'ok') throw new Error('crianças')
    expect(leitura.criancas.value[0]).toMatchObject({ estado: 'falhou', ultimaVisita: null })
  })

  test('sem o diretório, a parte das crianças falha; sem criança, lista vazia', async () => {
    diretorioOk = false
    expect((await readAjuda(session as never)).criancas.state).toBe('falhou')
    diretorioOk = true
    semCrianca = true
    expect((await readAjuda(session as never)).criancas).toEqual({ state: 'ok', value: [] })
  })

  test('os chamados vêm do portal do Helpdesk, 50 por página', async () => {
    const leitura = await readAjuda(session as never)
    expect(
      leitura.chamados.state === 'ok' && (leitura.chamados.value as never as { path: string }).path,
    ).toBe('/helpdesk/portal/tickets')
  })
})
