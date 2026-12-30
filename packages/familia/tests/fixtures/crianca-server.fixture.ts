import { expect, mock, test } from 'bun:test'
import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import {
  aparelhosDoTheo,
  autorizacoesDoTheo,
  guardaDoTheo,
  painelDoTheo,
  revisaoDoTheo,
  THEO,
  theoPerfil,
  usoDoTheo,
} from './crianca-pagina'

/**
 * As leituras da página da criança (`server/crianca.ts`, Mesa da família, lote 3), num processo
 * próprio (`crianca-server.test.ts`: os dublês dos módulos do servidor não vazam para o resto da
 * suíte). Prova que só a aba aberta é lida, que cada leitura falha sozinha e vira `falhou` sem
 * derrubar as outras, que as rotas da criança levam a sessão do documento e que as permissões da
 * guarda cortam as leituras.
 */
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const CONTA = '66666666-aaaa-4666-8666-666666666666'
const SESSAO = '77777777-aaaa-4777-8777-777777777777'
const RAFAEL = '33333333-aaaa-4333-8333-333333333333'
const PEDIDO = '88888888-aaaa-4888-8888-888888888888'

/** As fontes que falham neste caso. */
const falhar = new Set<string>()
const chamadas: { fonte: string; url: string; sessao: string | null }[] = []
let guarda: GuardedProfileSummary | null = null
let leitura: 'ok' | 'unauthorized' | 'not_found' | 'forbidden' | 'unavailable' = 'ok'
let perfis: 'ok' | 'falhou' | 'sem-theo' = 'ok'
let escola: unknown = null
let painelDaGuarda: 'ok' | 'pending' | 'unavailable' = 'ok'
let statsSemTheo: 'pendente' | 'classificar' | null = null
let algumaCriancaVe = true

const falha = (fonte: string) => falhar.has(fonte)
const json = (fonte: string, body: unknown) =>
  falha(fonte) ? new Response('falhou', { status: 503 }) : Response.json(body)

type Ctx = { params: Promise<{ id: string }> }
/** Uma rota BFF da criança (`/api/familia/children/:id/...`), anotando quem chamou. */
function rota(fonte: string, body: (id: string) => unknown) {
  return async (request: Request, context: Ctx) => {
    const { id } = await context.params
    chamadas.push({ fonte, url: request.url, sessao: request.headers.get('x-sz-session') })
    if (falha(`${fonte}:404`))
      return Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 })
    return json(fonte, body(id))
  }
}
/** Uma rota BFF da conta (sem `:id`). */
function daConta(fonte: string, body: () => unknown) {
  return async (request: Request) => {
    chamadas.push({ fonte, url: request.url, sessao: request.headers.get('x-sz-session') })
    return json(fonte, body())
  }
}

mock.module('server-only', () => ({}))
mock.module('next/headers', () => ({
  headers: async () => new Headers({ host: 'familia.test', 'x-forwarded-proto': 'https' }),
}))
mock.module('@/server/session', () => ({ getSession: async () => null }))
mock.module('@/server/family-access', () => ({ listFamilyGrantsReadonly: async () => [] }))
mock.module('@/server/family-children', () => ({
  readFamilyChildren: async () => [],
  readFrameChildren: async () => ({ temCrianca: true, criancas: [] }),
}))
mock.module('@/server/parent-learner-directory', () => ({
  readParentLearner: async (id: string) => {
    chamadas.push({ fonte: 'guarda', url: id, sessao: null })
    if (leitura !== 'ok') return { kind: leitura }
    return {
      kind: 'ok',
      value: guarda
        ? { kind: 'guarded_profile', profile: guarda }
        : { kind: 'legacy_profile', profile: theoPerfil },
    }
  },
  readParentLearnerDirectory: async () =>
    falha('diretorio')
      ? { kind: 'unavailable' }
      : {
          kind: 'ok',
          value: [
            { kind: 'legacy_profile', profile: theoPerfil },
            { kind: 'legacy_profile', profile: { ...theoPerfil, id: SOFIA, name: 'Sofia' } },
          ],
        },
}))
mock.module('@/server/profiles', () => ({
  listReadonly: async () =>
    perfis === 'falhou'
      ? { status: 503, body: null }
      : {
          status: 200,
          body: { profiles: perfis === 'sem-theo' ? [] : [theoPerfil] },
        },
}))
mock.module('@/server/members', () => ({
  listChildAvatarsReadonly: async (ids: string[]) =>
    falha('fotos')
      ? Promise.reject(new Error('rede'))
      : {
          status: 200,
          body: { avatars: Object.fromEntries(ids.map((id) => [id, { photoUrl: '/theo.webp' }])) },
        },
}))
mock.module('@/server/parent-dashboard', () => ({
  readParentDashboard: async () => {
    chamadas.push({ fonte: 'resumo-da-guarda', url: '', sessao: null })
    return painelDaGuarda === 'ok'
      ? { kind: 'ok', value: painelDoTheo() }
      : { kind: painelDaGuarda === 'pending' ? 'pending' : 'unavailable' }
  },
}))
mock.module('@/server/school-routes', () => ({
  readChildSchoolReadonly: async () => escola,
}))
mock.module('@/server/multiplayer-controls', () => ({ multiplayerControlsOffered: () => false }))
mock.module('@/server/parent-gate', () => ({
  requireParentGateAccountOnly: <T>(handler: T) => handler,
}))
mock.module('@/server/guardian-management', () => ({
  parentLessonNotes: {
    GET: rota('notes', (id) => ({
      profileId: id,
      notes: [
        {
          lessonId: '99999999-aaaa-4999-8999-999999999991',
          lessonTitle: 'A chave muda o curso',
          courseTitle: 'Cadê Todo Mundo?',
          sectionTitle: null,
          kind: 'reflexao',
          text: 'Troquei a cor da chave.',
          spoken: false,
          updatedAt: '2026-12-14T10:00:00.000Z',
        },
      ],
    })),
  },
  parentLessonDrawings: { GET: rota('drawings', (id) => ({ profileId: id, drawings: [] })) },
  // A aba Criações (16/12/2026): a lista e os envios de cada ferramenta.
  parentCreations: {
    list: {
      GET: async (request: Request, context: { params: Promise<{ id: string; tool: string }> }) => {
        const { id, tool } = await context.params
        chamadas.push({
          fonte: `criacoes-${tool}`,
          url: request.url,
          sessao: request.headers.get('x-sz-session'),
        })
        return json(`criacoes-${tool}`, { profileId: id, tool, items: [] })
      },
    },
    drops: {
      GET: async (request: Request, context: { params: Promise<{ id: string; tool: string }> }) => {
        const { id, tool } = await context.params
        chamadas.push({
          fonte: `envios-${tool}`,
          url: request.url,
          sessao: request.headers.get('x-sz-session'),
        })
        return json(`envios-${tool}`, { profileId: id, tool, drops: [], remaining: 10 })
      },
    },
  },
  // Os jogos do Estúdio (18/12/2026): os vivos e os tirados.
  parentStudioGames: {
    list: {
      GET: async (request: Request, context: { params: Promise<{ id: string }> }) => {
        const { id } = await context.params
        chamadas.push({
          fonte: 'jogos-do-estudio',
          url: request.url,
          sessao: request.headers.get('x-sz-session'),
        })
        return json('jogos-do-estudio', { profileId: id, items: [], removed: [] })
      },
    },
  },
  // Os desenhos do Pinta (19/12/2026): as mesmas regras dos jogos.
  parentPintaDrawings: {
    list: {
      GET: async (request: Request, context: { params: Promise<{ id: string }> }) => {
        const { id } = await context.params
        chamadas.push({
          fonte: 'desenhos-do-pinta',
          url: request.url,
          sessao: request.headers.get('x-sz-session'),
        })
        return json('desenhos-do-pinta', { profileId: id, items: [], removed: [] })
      },
    },
  },
  // Os modelos do Molda e as ideias do Pensa (19/12/2026).
  parentMoldaModels: {
    list: {
      GET: async (request: Request, context: { params: Promise<{ id: string }> }) => {
        const { id } = await context.params
        chamadas.push({
          fonte: 'modelos-do-molda',
          url: request.url,
          sessao: request.headers.get('x-sz-session'),
        })
        return json('modelos-do-molda', { profileId: id, items: [], removed: [] })
      },
    },
  },
  parentPensaIdeas: {
    list: {
      GET: async (request: Request, context: { params: Promise<{ id: string }> }) => {
        const { id } = await context.params
        chamadas.push({
          fonte: 'ideias-do-pensa',
          url: request.url,
          sessao: request.headers.get('x-sz-session'),
        })
        return json('ideias-do-pensa', { profileId: id, items: [], removed: [] })
      },
    },
  },
  parentSonoraSongs: {
    list: {
      GET: async (request: Request, context: { params: Promise<{ id: string }> }) => {
        const { id } = await context.params
        chamadas.push({
          fonte: 'musicas-do-sonora',
          url: request.url,
          sessao: request.headers.get('x-sz-session'),
        })
        return json('musicas-do-sonora', { profileId: id, items: [], removed: [] })
      },
    },
  },
  parentGames: {
    GET: rota('games', (id) => ({
      profileId: id,
      state: 'available',
      games: [],
      nextCursor: null,
    })),
  },
  parentLessonInvestigations: {
    GET: rota('investigations', (id) => ({ profileId: id, investigations: [] })),
  },
  parentMuralPedidos: {
    lista: {
      GET: rota('mural', (id) => ({
        profileId: id,
        apelidoPublico: 'Theo Veloz',
        pedidos: [
          {
            id: PEDIDO,
            titulo: 'Esconde-esconde no jardim',
            descricao: null,
            capa: null,
            criadoEm: '2026-12-15T12:00:00.000Z',
          },
        ],
      })),
    },
  },
  familyConsentOverview: { GET: rota('overview', () => autorizacoesDoTheo()) },
  familyConsents: { GET: rota('review', () => revisaoDoTheo()) },
  familyConsentChanges: { GET: rota('changes', (id) => ({ profileId: id, changes: [] })) },
  guardianManagement: {
    management: {
      GET: rota('guardians', (id) => ({
        profileId: id,
        authorizationVersion: 1,
        guardians: [
          {
            userId: CONTA,
            label: 'Você',
            role: 'principal',
            state: 'active',
            current: true,
            permissions: ['read_progress', 'communicate', 'organize_activities', 'manage_consents'],
            authorizationVersion: 1,
          },
          {
            userId: RAFAEL,
            label: 'Rafael',
            role: 'companion',
            state: 'active',
            current: false,
            permissions: ['read_progress', 'communicate'],
            authorizationVersion: 1,
          },
          {
            userId: SOFIA,
            label: 'Convite antigo',
            role: 'companion',
            state: 'revoked',
            current: false,
            permissions: ['read_progress'],
            authorizationVersion: 1,
          },
        ],
        guardiansNextCursor: null,
        invitations: [],
        invitationsNextCursor: null,
      })),
    },
  },
}))

const statsDoTheo = () => {
  if (statsSemTheo === 'classificar')
    return Response.json(
      { error: { code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' } },
      { status: 409 },
    )
  return json('stats', {
    children: statsSemTheo ? [] : [painelDoTheo()],
    ...(statsSemTheo ? { pendingProfileIds: [THEO] } : {}),
  })
}

mock.module('@/server/shell', () => ({
  shell: {
    routes: {
      childrenStats: {
        GET: async (request: Request) => {
          chamadas.push({
            fonte: 'stats',
            url: request.url,
            sessao: request.headers.get('x-sz-session'),
          })
          return statsDoTheo()
        },
      },
      parentReportPrefs: {
        GET: daConta('prefs', () => ({ disabled: false, nextSendAt: '2026-12-21T20:00:00.000Z' })),
      },
      parentChildUsage: { GET: rota('usage', () => ({ usage: usoDoTheo() })) },
      parentChildControls: {
        GET: rota('controls', () => ({
          controls: { dailyLimitMinutes: 90 },
          rankingDefault: true,
          zappyInTools: true,
          school: null,
        })),
      },
      studyGrants: {
        GET: daConta('grants', () => ({ grants: aparelhosDoTheo(), pinRequired: false })),
      },
      arquipelagoLimiteDaFamilia: {
        GET: daConta('arquipelago-limite', () => ({ limiteDiarioMinutos: 60, algumaCriancaVe })),
      },
      arquipelagoPermissoesDaFamilia: {
        GET: daConta('arquipelago-permissoes', () => ({
          visitasDeIrmaos: false,
          visitasDeOutrasCriancas: false,
          fotosNoClube: false,
          porCrianca: [
            {
              perfilId: THEO,
              visitasDeIrmaos: true,
              visitasDeOutrasCriancas: false,
              fotosNoClube: true,
            },
          ],
        })),
      },
    },
  },
}))
mock.module('@/server/shell-context', () => ({
  shell: {
    members: {
      getChildBandsReadonly: async () =>
        falha('bands')
          ? { status: 503, body: null }
          : { status: 200, body: { bands: [{ profileId: THEO, band: 'construtor' }] } },
    },
  },
}))

const { readChildPage } = await import('../../src/server/crianca')
type Pagina = Extract<Awaited<ReturnType<typeof readChildPage>>, { kind: 'ok' }>['pagina']

const SESSION = { id: CONTA, status: 'active', regularSessionId: SESSAO } as never
const REQUEST = new Request('https://familia.test/minha-familia/crianca/x', {
  headers: { 'x-sz-session': SESSAO },
})

function reset() {
  falhar.clear()
  chamadas.length = 0
  guarda = null
  leitura = 'ok'
  perfis = 'ok'
  escola = null
  painelDaGuarda = 'ok'
  statsSemTheo = null
  algumaCriancaVe = true
}

async function pagina(query: Parameters<typeof readChildPage>[3] = {}): Promise<Pagina> {
  const read = await readChildPage(REQUEST, SESSION, THEO, query)
  if (read.kind !== 'ok') throw new Error(`Esperava a página, veio ${read.kind}.`)
  return read.pagina
}

const lidas = () => [...new Set(chamadas.map((chamada) => chamada.fonte))].sort()

test('a Semana: o cabeçalho e as leituras da aba, com a sessão do documento em cada rota', async () => {
  reset()
  const p = await pagina({ pedido: PEDIDO })
  expect(p.aba).toBe('semana')
  expect(p.onde).toBe('casa')
  expect(p.contaId).toBe(CONTA)
  expect(p.abas).toEqual(['semana', 'criacoes', 'limites', 'autorizacoes', 'perfil'])
  expect(p.crianca).toEqual({
    id: THEO,
    name: 'Theo',
    photoUrl: '/theo.webp',
    band: 'construtor',
    birthDate: theoPerfil.birthDate ?? null,
    pendente: false,
  })
  expect(p.pedido).toBe(PEDIDO)
  // O número da aba Autorizações vem da leitura agregada.
  expect(p.autorizacoesPendentes).toBe(1)
  const semana = p.semana
  if (!semana) throw new Error('Esperava a Semana.')
  for (const campo of ['painel', 'notas', 'jogos', 'testes', 'uso', 'resumo', 'pedidos'] as const)
    expect({ campo, state: semana[campo]?.state }).toEqual({ campo, state: 'ok' })
  expect(semana.limite).toEqual({ state: 'ok', value: 90 })
  expect(semana.pedidos?.state === 'ok' && semana.pedidos.value.apelidoPublico).toBe('Theo Veloz')
  // Só a aba aberta é lida.
  expect([p.limites, p.autorizacoes, p.perfil]).toEqual([null, null, null])
  expect(lidas()).toEqual(
    [
      'controls',
      'drawings',
      'games',
      'guarda',
      'investigations',
      'mural',
      'notes',
      'overview',
      'prefs',
      'stats',
      'usage',
    ].sort(),
  )
  // Toda rota recebe a sessão do documento, no endereço da criança.
  for (const chamada of chamadas.filter((c) => c.fonte !== 'guarda'))
    expect({ fonte: chamada.fonte, sessao: chamada.sessao }).toEqual({
      fonte: chamada.fonte,
      sessao: SESSAO,
    })
  expect(chamadas.find((c) => c.fonte === 'notes')?.url).toBe(
    `https://familia.test/api/familia/children/${THEO}/lesson-notes`,
  )
  expect(chamadas.find((c) => c.fonte === 'prefs')?.url).toBe(
    'https://familia.test/api/familia/report-prefs',
  )
})

const SEMANA: { fonte: string; campo: keyof NonNullable<Pagina['semana']> }[] = [
  { fonte: 'stats', campo: 'painel' },
  { fonte: 'notes', campo: 'notas' },
  { fonte: 'games', campo: 'jogos' },
  { fonte: 'investigations', campo: 'testes' },
  { fonte: 'usage', campo: 'uso' },
  { fonte: 'controls', campo: 'limite' },
  { fonte: 'prefs', campo: 'resumo' },
  { fonte: 'mural', campo: 'pedidos' },
]

test('a Semana: cada leitura falha sozinha, sem derrubar as outras e sem virar zero', async () => {
  for (const { fonte, campo } of SEMANA) {
    reset()
    falhar.add(fonte)
    const semana = (await pagina()).semana
    if (!semana) throw new Error('Esperava a Semana.')
    expect({ fonte, state: (semana[campo] as { state: string } | null)?.state }).toEqual({
      fonte,
      state: 'falhou',
    })
    for (const outro of SEMANA)
      if (outro.fonte !== fonte)
        expect({
          fonte,
          outro: outro.campo,
          state: (semana[outro.campo] as { state: string } | null)?.state,
        }).toEqual({ fonte, outro: outro.campo, state: 'ok' })
  }
  // Os desenhos são um acréscimo: sem eles, os textos continuam.
  reset()
  falhar.add('drawings')
  const semDesenhos = (await pagina()).semana?.notas
  expect(semDesenhos?.state === 'ok' && semDesenhos.value.length).toBe(1)
})

test('o resumo da Semana: pendente (classificação ou criança ainda em preparo) não é falha', async () => {
  reset()
  statsSemTheo = 'classificar'
  expect((await pagina()).semana?.painel).toEqual({ state: 'pendente' })
  reset()
  statsSemTheo = 'pendente'
  expect((await pagina()).semana?.painel).toEqual({ state: 'pendente' })
})

test('o cabeçalho em melhor esforço: sem faixa, sem foto, sem selo', async () => {
  reset()
  falhar.add('bands')
  falhar.add('fotos')
  falhar.add('overview')
  const p = await pagina()
  expect(p.crianca.photoUrl).toBeNull()
  // Sem a leitura da faixa, vale a do resumo da Semana.
  expect(p.crianca.band).toBe(painelDoTheo().band.band)
  expect(p.autorizacoesPendentes).toBeNull()
  expect(p.semana?.painel.state).toBe('ok')
})

test('Limites: os controles, o uso, os aparelhos e o Arquipélago desta criança', async () => {
  reset()
  const p = await pagina({ aba: 'limites' })
  expect(p.aba).toBe('limites')
  expect(p.semana).toBeNull()
  const limites = p.limites
  if (!limites) throw new Error('Esperava Limites.')
  expect(limites.controles?.state === 'ok' && limites.controles.value.rankingDefault).toBe(true)
  expect(limites.uso?.state).toBe('ok')
  expect(limites.aparelhos?.state === 'ok' && limites.aparelhos.value.grants.length).toBe(
    aparelhosDoTheo().length,
  )
  expect(limites.arquipelago).toEqual({
    state: 'ok',
    value: {
      limiteDiarioMinutos: 60,
      permissoes: { visitasDeIrmaos: true, visitasDeOutrasCriancas: false, fotosNoClube: true },
      porCrianca: true,
    },
  })
  expect(limites.irmaos).toEqual(['Sofia'])
  expect(lidas()).toEqual(
    [
      'arquipelago-limite',
      'arquipelago-permissoes',
      'controls',
      'grants',
      'guarda',
      'guardians',
      'review',
      'overview',
      'usage',
    ].sort(),
  )
  expect(chamadas.find((c) => c.fonte === 'grants')?.url).toBe(
    `https://familia.test/api/study/grants?profileId=${THEO}`,
  )
  for (const fonte of ['controls', 'usage', 'grants', 'arquipelago-permissoes']) {
    reset()
    falhar.add(fonte)
    const sozinha = (await pagina({ aba: 'limites' })).limites
    const estados = {
      controls: sozinha?.controles?.state,
      usage: sozinha?.uso?.state,
      grants: sozinha?.aparelhos?.state,
      'arquipelago-permissoes': sozinha?.arquipelago?.state,
    }
    expect({ fonte, estados }).toEqual({
      fonte,
      estados: {
        controls: 'ok',
        usage: 'ok',
        grants: 'ok',
        'arquipelago-permissoes': 'ok',
        [fonte]: 'falhou',
      },
    })
  }
})

test('Limites: sem chaves ainda (404), o Arquipélago fechado e o diretório fora', async () => {
  reset()
  falhar.add('controls:404')
  algumaCriancaVe = false
  falhar.add('diretorio')
  const limites = (await pagina({ aba: 'limites' })).limites
  expect(limites?.controles).toEqual({ state: 'ausente' })
  expect(limites?.arquipelago).toEqual({ state: 'fechado' })
  expect(limites?.irmaos).toEqual([])
  // Fechado, a permissão por criança nem é pedida.
  expect(chamadas.some((c) => c.fonte === 'arquipelago-permissoes')).toBe(false)
})

test('Autorizações: a visão, o texto que mudou e os outros responsáveis ativos', async () => {
  reset()
  const p = await pagina({ aba: 'autorizacoes' })
  const autorizacoes = p.autorizacoes
  if (!autorizacoes) throw new Error('Esperava Autorizações.')
  expect(autorizacoes.visao.state).toBe('ok')
  expect(autorizacoes.revisao?.state).toBe('ok')
  // Sem a pessoa que vê e sem a guarda revogada.
  expect(autorizacoes.responsaveis).toEqual({
    state: 'ok',
    value: [{ label: 'Rafael', role: 'companion', permissions: ['read_progress', 'communicate'] }],
  })
  // A visão é lida UMA vez (o selo e a aba usam a mesma).
  expect(chamadas.filter((c) => c.fonte === 'overview')).toHaveLength(1)
  const review = chamadas.find((c) => c.fonte === 'review')
  expect(
    review?.url.startsWith(`https://familia.test/api/familia/children/${THEO}/consents?`),
  ).toBe(true)
  expect(review?.sessao).toBe(SESSAO)

  for (const [fonte, campo] of [
    ['review', 'revisao'],
    ['guardians', 'responsaveis'],
    ['overview', 'visao'],
  ] as const) {
    reset()
    falhar.add(fonte)
    const sozinha = (await pagina({ aba: 'autorizacoes' })).autorizacoes
    expect({ fonte, state: sozinha?.[campo]?.state }).toEqual({ fonte, state: 'falhou' })
    if (fonte !== 'overview')
      expect({ fonte, visao: sozinha?.visao.state }).toEqual({ fonte, visao: 'ok' })
  }
  // Sem a visão, nada mudou para revisar: o texto nem é pedido.
  expect(chamadas.some((c) => c.fonte === 'review')).toBe(false)
})

test('Perfil: só o resumo; a falha dele não leva a página', async () => {
  reset()
  const p = await pagina({ aba: 'perfil' })
  expect(p.perfil).toEqual({ painel: { state: 'ok', value: painelDoTheo() } })
  expect(lidas()).toEqual(['guarda', 'overview', 'stats'])
  falhar.add('stats')
  expect((await pagina({ aba: 'perfil' })).perfil).toEqual({ painel: { state: 'falhou' } })
})

test('Criações: as duas listas, os envios e a folha; a falha de uma não leva a outra', async () => {
  reset()
  const p = await pagina({ aba: 'criacoes' })
  expect(p.criacoes?.pinta).toEqual({
    state: 'ok',
    value: { profileId: THEO, tool: 'pinta', items: [] },
  })
  expect(p.criacoes?.envios?.molda.state).toBe('ok')
  // Sem o campo nas chaves (members de antes), a folha é a média.
  expect(p.criacoes?.folha).toEqual({ state: 'ok', value: 'media' })
  expect(p.criacoes?.estudio).toEqual({
    state: 'ok',
    value: { profileId: THEO, items: [], removed: [] },
  })
  expect(lidas()).toEqual(
    expect.arrayContaining([
      'criacoes-pinta',
      'criacoes-molda',
      'envios-pinta',
      'envios-molda',
      'jogos-do-estudio',
      'desenhos-do-pinta',
      'modelos-do-molda',
      'ideias-do-pensa',
      'musicas-do-sonora',
    ]),
  )
  expect(p.criacoes?.pintaGaleria).toEqual({
    state: 'ok',
    value: { profileId: THEO, items: [], removed: [] },
  })
  expect(p.criacoes?.moldaGaleria?.state).toBe('ok')
  expect(p.criacoes?.pensaGaleria?.state).toBe('ok')
  expect(p.criacoes?.sonoraGaleria?.state).toBe('ok')
  falhar.add('criacoes-molda')
  const falhou = (await pagina({ aba: 'criacoes' })).criacoes
  expect(falhou?.molda).toEqual({ state: 'falhou' })
  expect(falhou?.pinta.state).toBe('ok')
})

test('quem acompanha (read_progress): Semana e Perfil, sem as leituras de quem decide', async () => {
  reset()
  guarda = guardaDoTheo('companion', ['read_progress', 'communicate'])
  const p = await pagina({ aba: 'limites' })
  // Aba fora do alcance cai na primeira permitida.
  expect(p.aba).toBe('semana')
  expect(p.abas).toEqual(['semana', 'criacoes', 'perfil'])
  expect(p.crianca.birthDate).toBeNull()
  expect(p.autorizacoesPendentes).toBeNull()
  expect(p.semana?.limite).toBeNull()
  expect(p.semana?.pedidos).toBeNull()
  expect(p.semana?.painel.state).toBe('ok')
  // O resumo vem da leitura da guarda, nunca do `children-stats` da conta.
  expect(lidas()).toEqual(
    [
      'drawings',
      'games',
      'guarda',
      'investigations',
      'notes',
      'prefs',
      'resumo-da-guarda',
      'usage',
    ].sort(),
  )
  painelDaGuarda = 'pending'
  expect((await pagina()).semana?.painel).toEqual({ state: 'pendente' })
  painelDaGuarda = 'unavailable'
  expect((await pagina()).semana?.painel).toEqual({ state: 'falhou' })
})

test('quem organiza sem acompanhar: Limites só com os aparelhos; Perfil sem resumo', async () => {
  reset()
  guarda = guardaDoTheo('companion', ['organize_activities'])
  const p = await pagina({ aba: 'limites' })
  expect(p.abas).toEqual(['limites', 'perfil'])
  expect(p.limites?.controles).toBeNull()
  expect(p.limites?.uso).toBeNull()
  expect(p.limites?.arquipelago).toBeNull()
  expect(p.limites?.aparelhos?.state).toBe('ok')
  expect(lidas()).toEqual(['grants', 'guarda'])
  reset()
  guarda = guardaDoTheo('companion', ['organize_activities'])
  expect((await pagina({ aba: 'perfil' })).perfil).toEqual({ painel: null })
  expect(lidas()).toEqual(['guarda'])
})

test('o principal da guarda nova lê os outros responsáveis; o acompanhante que decide, não', async () => {
  reset()
  guarda = guardaDoTheo('companion', ['read_progress', 'manage_consents'])
  const p = await pagina({ aba: 'autorizacoes' })
  expect(p.autorizacoes?.responsaveis).toBeNull()
  expect(chamadas.some((c) => c.fonte === 'guardians')).toBe(false)
  reset()
  guarda = guardaDoTheo('principal', [
    'read_progress',
    'communicate',
    'organize_activities',
    'manage_consents',
  ])
  expect((await pagina({ aba: 'autorizacoes' })).autorizacoes?.responsaveis?.state).toBe('ok')
})

test('a escola: o filtro Na escola e quem só vê pela escola', async () => {
  reset()
  escola = { enrollments: [{ id: 'm1' }] }
  expect((await pagina({ aba: 'semana', onde: 'escola' })).onde).toBe('escola')
  // O endereço antigo `?aba=escola` abre a Semana na escola.
  const antigo = await pagina({ aba: 'escola' })
  expect([antigo.aba, antigo.onde]).toEqual(['semana', 'escola'])
  // Sem matrícula ativa, a escola não existe na página.
  reset()
  escola = { enrollments: [] }
  const semMatricula = await pagina({ onde: 'escola' })
  expect([semMatricula.escola, semMatricula.onde]).toEqual([null, 'casa'])
  // Quem não acompanha em casa vê a Semana só pela escola.
  reset()
  escola = { enrollments: [{ id: 'm1' }] }
  guarda = guardaDoTheo('companion', ['organize_activities'])
  const pelaEscola = await pagina()
  expect(pelaEscola.abas).toEqual(['semana', 'limites', 'perfil'])
  expect([pelaEscola.aba, pelaEscola.onde, pelaEscola.semana]).toEqual(['semana', 'escola', null])
})

test('quem não vê a página: login, fora da família e diretório indisponível', async () => {
  reset()
  expect(await readChildPage(REQUEST, null, THEO)).toEqual({ kind: 'login' })
  expect(
    await readChildPage(REQUEST, { ...(SESSION as object), act: { sub: 'x' } } as never, THEO),
  ).toEqual({ kind: 'login' })
  expect(chamadas).toHaveLength(0)
  for (const [kind, esperado] of [
    ['unauthorized', 'login'],
    ['not_found', 'fora'],
    ['forbidden', 'fora'],
    ['unavailable', 'indisponivel'],
  ] as const) {
    reset()
    leitura = kind
    expect(await readChildPage(REQUEST, SESSION, THEO)).toEqual({ kind: esperado })
    // Nenhuma rota da criança antes de saber que ela é da família.
    expect(lidas()).toEqual(['guarda'])
  }
  reset()
  perfis = 'sem-theo'
  expect(await readChildPage(REQUEST, SESSION, THEO)).toEqual({ kind: 'fora' })
  perfis = 'falhou'
  expect(await readChildPage(REQUEST, SESSION, THEO)).toEqual({ kind: 'indisponivel' })
})

test('o pedido das rotas só é montado depois de saber que a criança é da família', async () => {
  reset()
  leitura = 'not_found'
  let montado = 0
  const requestOf = async () => {
    montado += 1
    return REQUEST
  }
  expect(await readChildPage(requestOf, SESSION, THEO)).toEqual({ kind: 'fora' })
  expect(montado).toBe(0)
  leitura = 'ok'
  expect((await readChildPage(requestOf, SESSION, THEO, { pedido: 'nao-e-uuid' })).kind).toBe('ok')
  expect(montado).toBe(1)
  const p = await pagina({ pedido: 'nao-e-uuid' })
  expect('pedido' in p).toBe(false)
})
