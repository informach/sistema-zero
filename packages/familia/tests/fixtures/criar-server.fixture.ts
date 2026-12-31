import { beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * As leituras de Criar e do Tema do mês (`server/criar.ts`, Mesa da família, lote 5), num processo
 * próprio (`criar-server.test.ts`: os dublês dos módulos do servidor não vazam para o resto da
 * suíte). Prova que cada leitura falha sozinha e vira `falhou` (nunca zero), que as lápides ficam
 * fora da contagem, que a página seguinte vira "mais de N", que o Pensa conta só os planos ativos,
 * que "Meus experimentos" some sem criança, e que o Tema do mês lê o estado, o cadeado e a
 * prateleira com o total do Hub.
 */
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'

/** As fontes que falham neste caso. */
const falhar = new Set<string>()
let criancas: { temCrianca: boolean; criancas: { id: string; band: string | null }[] } | null
let semExperimentos = false
let regular = true
let fechadas: Record<string, string | null> = {}
let estado: 'ready' | 'unavailable' = 'ready'
let acessoAoTema: Record<string, boolean> | null = { 'adult-clube-dos-criadores': true }
let threads: unknown[] = []
const pedidos: { fonte: string; detalhe: unknown }[] = []

const falha = (fonte: string) => falhar.has(fonte)
const ok = <T>(fonte: string, body: T) =>
  falha(fonte) ? { status: 503, body: null } : { status: 200, body }

mock.module('server-only', () => ({}))
mock.module('next/headers', () => ({
  headers: async () => new Headers({ host: 'familia.test', 'x-forwarded-proto': 'https' }),
}))
mock.module('@/server/session', () => ({
  getSession: async () => ({ id: MARIANA, email: 'mariana@exemplo.test', role: 'customer' }),
}))
const realParentSession = await import('@sistemazero/member-shell/lib/parent-session')
mock.module('@sistemazero/member-shell/lib/parent-session', () => ({
  ...realParentSession,
  parentSessionOf: () => (regular ? { carrier: 'regular' } : null),
}))
mock.module('@/server/creative-tools', () => ({
  getCreativeToolsState: async () =>
    estado === 'ready'
      ? {
          kind: 'ready',
          session: { id: MARIANA },
          creationSource: falha('antiga') ? 'canonical_subject' : undefined,
        }
      : { kind: 'unavailable' },
}))
const realToolLock = await import('@/lib/tool-lock')
mock.module('@/lib/tool-lock', () => ({
  ...realToolLock,
  toolLockReason: (key: string) => fechadas[key] ?? null,
}))
mock.module('@/server/family-children', () => ({
  readFrameChildren: async () => criancas,
  readFamilyChildren: async () => [],
}))
mock.module('@/server/home-request', () => ({
  homeRequest: async () =>
    new Request('https://familia.test/', { headers: { 'x-sz-session': 's1' } }),
}))
mock.module('@/server/home-channels', () => ({
  readHomeChannels: async () =>
    falha('canais')
      ? { state: 'falhou' }
      : { state: 'ok', value: [{ id: 'parede-id', slug: 'parede' }] },
}))
mock.module('@/server/kids-url', () => ({ kidsBaseUrl: () => new URL('https://kids.test') }))
mock.module('@/server/members', () => ({
  listParentCourses: async () => ({
    status: 200,
    body: {
      viewMode: 'study',
      courses: [{ courseSlug: 'transformando-o-vilao-em-aliado', accessReason: 'direct-purchase' }],
    },
  }),
  listMyCourses: async () => ({ status: 200, body: { viewMode: 'student', courses: [] } }),
}))
mock.module('@/server/activity-player', () => ({
  guardianLibraries: { demoList: { GET: async () => null }, catalogue: { GET: async () => null } },
}))
mock.module('@/server/pending-decisions', () => ({
  lerRota: async (request: Request, _handler: unknown, child: { id: string }, caminho: string) => {
    pedidos.push({
      fonte: 'rota',
      detalhe: { viewer: request.headers.get('x-sz-viewer'), caminho },
    })
    if (falha('experimentos')) return null
    if (caminho.startsWith('bibliotecas/demonstracoes') && semExperimentos)
      return { items: [], nextCursor: null, hasMore: false }
    if (caminho.startsWith('bibliotecas/demonstracoes'))
      return {
        items: [
          {
            demoId: child.id,
            title: 'Sequência de passos',
            libraryId: '11111111-aaaa-4111-8111-111111111111',
            activityId: '33333333-aaaa-4333-8333-333333333333',
            revisionId: '22222222-aaaa-4222-8222-222222222222',
            variantId: '55555555-aaaa-4555-8555-555555555555',
            createdAt: '2026-12-11T15:00:00.000000Z',
            originState: 'recorded',
          },
        ],
        nextCursor: null,
        hasMore: false,
      }
    return null
  },
}))
const realHubRedact = await import('@sistemazero/member-shell/lib/hub-redact')
mock.module('@sistemazero/member-shell/lib/hub-redact', () => ({
  ...realHubRedact,
  attachAdultPublicIdentities: (body: unknown) => body,
  collectAuthorIds: () => new Set<string>(),
  redactAuthors: (body: unknown) => body,
}))

const criacao = (
  id: string,
  name: string,
  itemUpdatedAt: string,
  deletedAt: string | null = null,
) => ({
  itemId: id,
  name,
  itemUpdatedAt,
  deletedAt,
})

const galeria = (request: Request, canonical = false) => {
  pedidos.push({
    fonte: 'galeria',
    detalhe: [request.headers.get('x-sz-viewer'), request.headers.get('x-sz-session'), canonical],
  })
  if (falha('nova-fonte') && !canonical)
    return Response.json({ reason: 'source-canonical' }, { status: 409 })
  if (falha('galeria')) return Response.json({ gallery: { entries: [] } })
  return Response.json({
    gallery: {
      epoch: '1',
      requiredFormat: 1,
      nextCursor: null,
      entries: [
        {
          itemId: 'tela',
          name: 'Um desenho',
          kind: 'drawing',
          revision: 1,
          formatVersion: 1,
          layoutRevision: null,
          sha256: null,
          bytes: 15,
          itemUpdatedAt: '2026-12-15T17:20:00Z',
          coverage: 'unknown',
          thumb: null,
        },
      ],
    },
  })
}
mock.module('@/server/shell', () => ({
  shell: {
    routes: {
      nativeFreeList: {
        GET: async (req: Request) => {
          const tool = new URL(req.url).pathname.split('/').at(-1)
          pedidos.push({
            fonte: 'conta',
            detalhe: [tool, req.headers.get('x-sz-viewer'), req.headers.get('x-sz-session')],
          })
          if (tool === 'pinta')
            return Response.json(
              { error: { code: 'PINTA_CAUSAL_CONFLICT', message: 'protocol-required' } },
              { status: 409 },
            )
          const instant = '2026-12-15T19:00:00Z'
          return Response.json({
            items: [
              {
                tool,
                itemId: THEO,
                name: 'Pássaro',
                kind: 'model',
                itemUpdatedAt: instant,
                revision: 1,
                formatVersion: 1,
                bytes: 80,
                thumb: null,
                syncedAt: instant,
              },
            ],
            nextCursor: null,
          })
        },
      },
      pintaCausalGallery: { GET: (req: Request) => galeria(req) },
      canonicalPintaCausalGallery: { GET: (req: Request) => galeria(req, true) },
    },
  },
}))
mock.module('@/server/shell-context', () => ({
  shell: {
    members: {
      listCreations: async (tool: string, { cursor, limit }: { cursor: string; limit: number }) => {
        pedidos.push({ fonte: 'anteriores', detalhe: [tool, cursor, limit] })
        return ok('anteriores', {
          items: [
            criacao('um', 'Estrela', '2025-01-03'),
            criacao('outro', 'Retirado', '2025-01-02', '2025-01-03'),
          ],
          nextCursor: null,
        })
      },
      listCreationsReadonly: async (tool: string) => {
        if (tool === 'pinta' && falha('protocolo'))
          return {
            status: 409,
            body: {
              error: {
                code: 'PINTA_CAUSAL_CONFLICT',
                message: falha('conflito') ? 'epoch-changed' : 'protocol-required',
              },
            },
          }
        if (tool === 'pinta')
          return ok('pinta', {
            items: [
              criacao('p1', 'Coruja da floresta', '2026-12-12T13:12:00Z'),
              criacao('p2', 'Apagado', '2026-12-13T13:12:00Z', '2026-12-14T00:00:00Z'),
              { itemId: 'p3', deletedAt: '2026-12-01T00:00:00Z' },
            ],
            nextCursor: 'mais',
          })
        if (tool === 'molda') return ok('molda', { items: [], nextCursor: null })
        if (tool === 'sonora')
          return ok('sonora', {
            items: falha('sem-musicas')
              ? []
              : [criacao('s1', 'Festa na lua', '2026-12-10T10:00:00Z')],
            nextCursor: null,
          })
        return ok('estudio', {
          items: [
            criacao('e1', 'Noite de estrelas', '2026-12-15T17:20:00Z'),
            criacao('e2', 'Labirinto do quintal', '2026-11-30T10:00:00Z'),
          ],
          nextCursor: null,
        })
      },
      listPensaBoardsReadonly: async () =>
        falha('antiga')
          ? [{ id: 'q1', title: 'Ideia', plan: {}, updatedAt: '2026-12-16T00:00:00Z' }]
          : [],
      listPensaProjectsReadonly: async () =>
        falha('pensa')
          ? null
          : [
              {
                project: {
                  id: 'pl1',
                  name: 'Jogo da hora de dormir',
                  status: 'active',
                  updatedAt: '2026-12-15T00:05:00Z',
                },
              },
              {
                project: {
                  id: 'pl2',
                  name: 'Guardado',
                  status: 'archived',
                  updatedAt: '2026-12-15T10:00:00Z',
                },
              },
            ],
      bandTracksReadonly: async () =>
        falha('trilhas')
          ? null
          : {
              official: [
                { id: 'trilha-jogos', areaSlug: 'criacao-de-jogos' },
                { id: 'outra', areaSlug: 'x' },
              ],
            },
      getChallengeReadonly: async () =>
        ok('tema', {
          audience: 'adult',
          challenge: { key: 'm:2026-12', title: 'Luz no escuro', description: 'Achar o caminho.' },
          entered: true,
        }),
      checkChallengeAccessReadonly: async () =>
        acessoAoTema === null ? null : { status: 200, body: { access: acessoAoTema } },
      getAdultPublicIdentities: async () => ({ status: 200, body: { identities: [] } }),
    },
    hub: {
      myShowcaseStatsReadonly: async () => ok('publicados', { published: 1 }),
      getSpaceReadonly: async () => ({ status: 200, body: { canInteract: true } }),
      familyShowcaseReadonly: async () =>
        falha('autoria')
          ? { status: 409, body: { error: { code: 'HUB_SUBJECT_CLASSIFICATION_REQUIRED' } } }
          : ok('mural', { items: [], hasMore: false, nextCursor: null }),
      listThreads: async (channelId: string, query: unknown) => {
        pedidos.push({ fonte: 'listThreads', detalhe: { channelId, query } })
        return ok('prateleira', { items: threads, nextCursor: null, challengeTotal: 9 })
      },
    },
  },
}))

const { readCriar, readTemaDoMes } = await import('@/server/criar')

beforeEach(() => {
  semExperimentos = false
  falhar.clear()
  pedidos.length = 0
  criancas = { temCrianca: true, criancas: [{ id: THEO, band: 'explorador' }] }
  regular = true
  fechadas = {}
  estado = 'ready'
  acessoAoTema = { 'adult-clube-dos-criadores': true }
  threads = []
})

const { GET } = await import('@/app/api/familia/criar/projetos/route')
describe('readCriar', () => {
  test('a busca das anteriores confere a sessão e o acesso atual, sem devolver itens retirados', async () => {
    const busca = (tipo: string, viewer = MARIANA) =>
      GET(
        new Request(`https://familia.test/api/familia/criar/projetos?tipo=${tipo}&cursor=mais`, {
          headers: { 'x-sz-viewer': viewer },
        }),
      )
    expect((await busca('molda', THEO)).status).toBe(403)
    expect((await busca('desconhecida')).status).toBe(400)
    fechadas = { molda: 'plan' }
    expect((await busca('molda')).ok).toBe(false)
    expect(pedidos.some((p) => p.fonte === 'anteriores')).toBe(false)
    fechadas = {}
    const r = await busca('molda')
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toContain('no-store')
    const pagina = await r.json()
    expect(pagina.itens).toHaveLength(1)
    expect(pagina.itens[0].href).toBe('/molda?criacao=um')
    expect(pedidos.find((p) => p.fonte === 'anteriores')?.detalhe).toEqual(['molda', 'mais', 24])
    const pinta = await busca('pinta&epoch=1')
    expect((await pinta.json()).itens[0].nome).toBe('Um desenho')
  })
  test('a galeria causal respeita a sessão e só muda de fonte por indicação do servidor', async () => {
    falhar.add('protocolo')
    falhar.add('nova-fonte')
    const { dados } = await readCriar()
    expect(dados.resumos.pinta).toMatchObject({
      state: 'ok',
      value: {
        mais: false,
        total: 1,
        itens: [{ id: 'tela', nome: 'Um desenho', href: '/pinta?desenho=tela' }],
      },
    })
    expect(pedidos.filter((p) => p.fonte === 'galeria').map((p) => p.detalhe)).toEqual([
      [MARIANA, 's1', false],
      [MARIANA, 's1', true],
    ])
    falhar.add('galeria')
    expect((await readCriar()).dados.resumos.pinta.state).toBe('falhou')
  })
  test('outro conflito do Pinta não abre a galeria e autoria pendente não é mural vazio', async () => {
    for (const caso of ['autoria', 'conflito', 'protocolo']) falhar.add(caso)
    const { dados } = await readCriar()
    expect(dados.mural).toEqual({ state: 'classificacao' })
    expect(dados.resumos.pinta.state).toBe('falhou')
    expect(pedidos.some((p) => p.fonte === 'galeria')).toBe(false)
  })
  test('após a migração, lê as galerias da própria conta e reabre o quadro do Pensa', async () => {
    falhar.add('antiga')
    const { dados } = await readCriar()
    for (const tool of ['molda', 'estudio', 'sonora'] as const)
      expect(dados.resumos[tool]).toMatchObject({
        state: 'ok',
        value: { total: 1, itens: [{ nome: 'Pássaro' }] },
      })
    expect(dados.resumos.molda).toMatchObject({
      state: 'ok',
      value: { itens: [{ href: `/molda?criacao=${THEO}` }] },
    })
    expect(pedidos.filter((p) => p.fonte === 'conta').map((p) => p.detalhe)).toContainEqual([
      'studio',
      MARIANA,
      's1',
    ])
    expect(pedidos.filter((p) => p.fonte === 'galeria').map((p) => p.detalhe)).toEqual([
      [MARIANA, 's1', true],
    ])
    expect(dados.resumos.pinta).toMatchObject({ state: 'ok', value: { total: 1 } })
    const pensa = dados.resumos.pensa
    expect(pensa.state === 'ok' && pensa.value.itens.map((i) => i.href)).toEqual([
      '/pensa?quadro=q1',
      '/pensa?plano=pl1',
    ])
  })
  test('conta sem as lápides, "mais de N" com a página seguinte e o Pensa só com os ativos', async () => {
    const { dados, aquecerEstudio } = await readCriar()
    const pinta = dados.resumos.pinta
    expect(pinta.state === 'ok' && pinta.value.total).toBe(1)
    expect(pinta.state === 'ok' && pinta.value.mais).toBe(true)
    const pensa = dados.resumos.pensa
    expect(pensa.state === 'ok' ? pensa.value.itens.map((item) => item.href) : null).toEqual([
      '/pensa?plano=pl1',
    ])
    const estudio = dados.resumos.estudio
    expect(estudio.state === 'ok' && estudio.value.publicados).toBe(1)
    expect(estudio.state === 'ok' && estudio.value.itens[0]?.nome).toBe('Noite de estrelas')
    expect(dados.cursos?.helena).toBe('/cursos/transformando-o-vilao-em-aliado')
    expect(dados.trilha).toEqual({ href: '/aprender/trilhas/trilha-jogos' })
    expect(dados.acessoFalhou).toBe(false)
    expect(aquecerEstudio).toBe(false)
  })

  test('cada leitura falha sozinha e vira "falhou", nunca zero', async () => {
    falhar.add('pinta')
    falhar.add('pensa')
    falhar.add('trilhas')
    const { dados } = await readCriar()
    expect(dados.resumos.pinta.state).toBe('falhou')
    expect(dados.resumos.pensa.state).toBe('falhou')
    expect(dados.resumos.molda.state).toBe('ok')
    expect(dados.trilha).toBeNull()
  })

  test('o Sonora abre sem a assinatura; sem o Estúdio e sem música na conta, elas ficam no aparelho', async () => {
    const musicas = async () => (await readCriar()).dados.resumos.sonora
    expect(await musicas()).toMatchObject({
      value: { total: 1, itens: [{ href: '/sonora?musica=s1' }] },
    })
    fechadas = { pensa: 'plan', pinta: 'plan', molda: 'plan', estudio: 'plan' }
    // O que a conta já guardou continua contado.
    expect(await musicas()).toMatchObject({ value: { total: 1 } })
    falhar.add('sem-musicas')
    expect(await musicas()).toMatchObject({ value: { total: 0, soNoAparelho: true } })
    const { acesso } = (await readCriar()).dados
    expect([acesso.sonora, acesso['meu-computador']]).toEqual([
      { kind: 'aberta' },
      { kind: 'aberta' },
    ])
    fechadas = { estudio: 'no-blocks' }
    expect(await musicas()).not.toMatchObject({ value: { soNoAparelho: true } })
  })

  test('sem a leitura dos publicados, o Estúdio conta os jogos sem dizer quantos estão publicados', async () => {
    falhar.add('publicados')
    const { dados } = await readCriar()
    const estudio = dados.resumos.estudio
    expect(estudio.state === 'ok' && estudio.value.publicados).toBeNull()
  })

  test('o acesso fechado vem com o motivo; sem a leitura, "consultando"', async () => {
    fechadas = { pensa: 'plan', pinta: 'plan', molda: 'plan' }
    const fechado = await readCriar()
    expect(fechado.dados.acesso.pensa).toEqual({ kind: 'fechada', motivo: 'plan' })
    expect(fechado.dados.acesso.estudio).toEqual({ kind: 'aberta' })
    expect(fechado.aquecerEstudio).toBe(true)
    estado = 'unavailable'
    const sem = await readCriar()
    expect(sem.dados.acesso.pinta).toEqual({ kind: 'consultando' })
    expect(sem.dados.acesso.sonora).toEqual({ kind: 'aberta' })
    expect(sem.dados.acessoFalhou).toBe(true)
  })

  test('sem experimentos ou com falha nas demonstrações não busca o catálogo', async () => {
    semExperimentos = true
    expect((await readCriar()).dados.experimentos).toEqual({ state: 'ok', value: [] })
    falhar.add('experimentos')
    expect((await readCriar()).dados.experimentos?.state).toBe('falhou')
    expect(pedidos.filter((p) => p.fonte === 'rota').map((p) => p.detalhe)).toEqual([
      { viewer: MARIANA, caminho: 'bibliotecas/demonstracoes?limit=3' },
      { viewer: MARIANA, caminho: 'bibliotecas/demonstracoes?limit=3' },
    ])
  })

  test('"Meus experimentos" lê a rota de cada criança com a conta da página; sem criança, some', async () => {
    const com = await readCriar()
    expect(com.dados.experimentos?.state).toBe('ok')
    expect(pedidos.filter((p) => p.fonte === 'rota').map((p) => p.detalhe)).toContainEqual({
      viewer: MARIANA,
      caminho: 'bibliotecas/demonstracoes?limit=3',
    })
    criancas = { temCrianca: false, criancas: [] }
    expect((await readCriar()).dados.experimentos).toBeNull()
    criancas = { temCrianca: true, criancas: [] }
    expect((await readCriar()).dados.experimentos?.state).toBe('falhou')
    criancas = null
    expect((await readCriar()).dados.experimentos?.state).toBe('falhou')
    criancas = { temCrianca: true, criancas: [{ id: THEO, band: null }] }
    falhar.add('experimentos')
    expect((await readCriar()).dados.experimentos?.state).toBe('falhou')
  })

  test('o Mural da família só na sessão regular do adulto; a falha diz que falhou', async () => {
    expect((await readCriar()).dados.mural?.state).toBe('ok')
    falhar.add('mural')
    expect((await readCriar()).dados.mural?.state).toBe('falhou')
    regular = false
    expect((await readCriar()).dados.mural).toBeNull()
  })
})

describe('readTemaDoMes', () => {
  test('o tema, quem já participou, a prateleira com o total do Hub e o filtro do tema', async () => {
    threads = [
      {
        id: 't1',
        title: 'Luz no escuro',
        coverImageUrl: null,
        authorDisplayName: 'Rafa Inventa',
        playsCount: 22,
        playId: 'jogo-1',
        isShowcase: true,
        pending: false,
      },
      { id: 't2', title: 'Esperando', isShowcase: true, pending: true },
      { id: 't3', title: 'Só conversa', isShowcase: false, pending: false },
    ]
    const tema = await readTemaDoMes()
    if (tema.kind !== 'ok') throw new Error('o tema não veio')
    expect(tema.dados.titulo).toBe('Luz no escuro')
    expect(tema.dados.participou).toBe(true)
    expect(tema.dados.fechado).toBe(false)
    expect(tema.dados.prateleira).toEqual({
      state: 'ok',
      value: {
        total: 9,
        jogos: [
          {
            id: 't1',
            titulo: 'Luz no escuro',
            capa: null,
            autor: 'Rafa Inventa',
            jogadas: 22,
            href: '/jogar/jogo-1',
          },
        ],
      },
    })
    expect(pedidos.find((p) => p.fonte === 'listThreads')?.detalhe).toEqual({
      channelId: 'parede-id',
      query: { limit: 3, sort: 'recent', challenge: 'm:2026-12' },
    })
  })

  test('sem a assinatura, fechado; sem a leitura do acesso, não fecha por engano', async () => {
    acessoAoTema = {}
    expect((await readTemaDoMes()).kind === 'ok').toBe(true)
    const fechado = await readTemaDoMes()
    expect(fechado.kind === 'ok' && fechado.dados.fechado).toBe(true)
    acessoAoTema = null
    const semLeitura = await readTemaDoMes()
    expect(semLeitura.kind === 'ok' && semLeitura.dados.fechado).toBe(false)
  })

  test('a prateleira falha sozinha; sem o tema, a página inteira falha', async () => {
    falhar.add('prateleira')
    const sem = await readTemaDoMes()
    expect(sem.kind === 'ok' && sem.dados.prateleira.state).toBe('falhou')
    falhar.clear()
    falhar.add('canais')
    const semCanais = await readTemaDoMes()
    expect(semCanais.kind === 'ok' && semCanais.dados.prateleira.state).toBe('falhou')
    falhar.add('tema')
    expect((await readTemaDoMes()).kind).toBe('falhou')
  })
})
