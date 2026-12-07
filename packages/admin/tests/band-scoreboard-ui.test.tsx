import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { ageBandSettingsViews } from '@sistemazero/core/band-authoring'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

/**
 * Trilhas por faixa (U4): Famílias › XP e liga (prancha GA-Liga) e a ficha da criança, aba
 * "Trilhas e conquistas" (prancha GA-Ficha). As telas mostram só o que o members manda; o BFF do
 * placar põe os nomes (em melhor esforço) e a planilha neutraliza fórmula.
 */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
type GatewayCall = { path: string; method: string; body: unknown; query?: Record<string, unknown> }
const gatewayCalls: GatewayCall[] = []
let gatewayReply: (call: GatewayCall) => { status: number; body: unknown } = () => ({
  status: 404,
  body: null,
})
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (
    path: string,
    opts: { method?: string; body?: unknown; query?: Record<string, unknown> } = {},
  ) => {
    const call = { path, method: opts.method ?? 'GET', body: opts.body, query: opts.query }
    gatewayCalls.push(call)
    return gatewayReply(call)
  },
}))

const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { BandScoreboardContent } = await import(
  '../src/app/admin/membros/ranking/band-scoreboard-content'
)
const { ScorecardTab } = await import('../src/app/admin/membros/[userId]/scorecard-tab')
const { PlatformProvider } = await import('../src/components/admin/platform-provider')
const { GET: scoreboardBff } = await import('../src/app/api/admin/ranking/faixa/route')
const { scoreboardCsvRows } = await import('../src/lib/band-scoreboard')
const { toCsv } = await import('../src/lib/referral-origin')

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const DUDA = id(1)
const LUA = id(2)
const SEM_XP = id(3)
const CONTA = id(10)

const bands = ageBandSettingsViews(new Map())
const item = (patch: Record<string, unknown>) => ({
  profileId: DUDA,
  accountId: CONTA,
  position: null,
  periodXp: 0,
  totalXp: 0,
  division: null,
  ranking: { state: 'shown' },
  rankingChosenByFamily: false,
  rankingDefault: true,
  lastActivityDate: null,
  name: null,
  accountName: null,
  href: '#',
  ...patch,
})

function scoreboardPage(band: string, period: 'month' | 'week', items: unknown[], total = 3) {
  return {
    band,
    period:
      period === 'month'
        ? { kind: 'month', key: 'm:2026-12', from: '', to: '' }
        : { kind: 'week', key: 'w:2026-12-07', from: '', to: '' },
    weekKey: 'w:2026-12-07',
    counts: {
      inBand: 498,
      shown: 431,
      hiddenByFamily: 67,
      hiddenByBandDefault: 0,
      inLeague: 300,
      leagueDivisions: 4,
    },
    items,
    total,
    limit: 50,
    offset: 0,
  }
}

const rows = [
  item({
    profileId: DUDA,
    position: 1,
    periodXp: 1320,
    totalXp: 9410,
    division: 'diamante',
    name: 'Davi Moura',
    accountName: 'Mariana Moura',
    lastActivityDate: null,
  }),
  item({
    profileId: LUA,
    periodXp: 810,
    totalXp: 5300,
    ranking: { state: 'hidden_by_family' },
    rankingChosenByFamily: true,
    name: '=Lívia Prado',
  }),
  item({ profileId: SEM_XP, totalXp: 40, name: 'Theo' }),
]

type Call = { url: URL }
const calls: Call[] = []
let reply: (url: URL) => { status: number; body: unknown } = () => ({ status: 404, body: null })
const originalFetch = globalThis.fetch
function serve() {
  calls.length = 0
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const url = new URL(String(input instanceof Request ? input.url : input), 'http://admin.test')
      calls.push({ url })
      const answer = reply(url)
      return Response.json(answer.body, { status: answer.status })
    },
    { preconnect: () => {} },
  ) satisfies typeof fetch
}

const flush = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
async function settle() {
  for (let i = 0; i < 10; i += 1) await flush()
}
async function mount(node: React.ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(node))
  await settle()
  return root
}
const text = () => document.body.textContent ?? ''
const button = (label: string) =>
  [...document.querySelectorAll('button')].find((el) => el.textContent?.trim() === label)
const click = async (el: Element | undefined) => {
  if (!el) throw new Error('elemento não encontrado')
  await act(async () => (el as HTMLElement).click())
  await settle()
}

beforeEach(() => {
  reply = () => ({ status: 404, body: null })
  serve()
})
afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.replaceChildren()
})

describe('XP e liga', () => {
  test('as faixas, os quatro números, a tabela com quem está fora e a nota', async () => {
    reply = (url) => {
      if (url.pathname === '/api/members/faixas') return { status: 200, body: { bands, areas: [] } }
      if (url.pathname === '/api/admin/ranking/faixa')
        return {
          status: 200,
          body: scoreboardPage(
            url.searchParams.get('band') ?? '',
            url.searchParams.get('period') === 'week' ? 'week' : 'month',
            rows,
          ),
        }
      return { status: 404, body: null }
    }
    const root = await mount(
      <PlatformProvider initialPlatform="kids">
        <BandScoreboardContent />
      </PlatformProvider>,
    )
    const pills = [...document.querySelectorAll('[aria-label="Faixa"] button')].map((el) =>
      el.textContent?.trim(),
    )
    expect(pills).toEqual([
      'Faísca',
      'Explorador',
      'Construtor',
      'Inventor',
      'Arquiteto',
      'Visionário',
      'Realizador',
    ])
    expect(button('Dezembro')?.getAttribute('aria-pressed')).toBe('true')
    for (const piece of [
      '498crianças na faixa',
      '431no ranking',
      '67fora, por escolha da família',
      '300na liga nesta semana',
      'em 4 divisões',
    ])
      expect(text()).toContain(piece)
    const table = [...document.querySelectorAll('tbody tr')].map((row) =>
      [...row.querySelectorAll('td')].map((cell) => cell.textContent?.trim()),
    )
    expect(table).toEqual([
      ['1º', 'Davi MouraMariana Moura', '1.320', 'Diamante', '9.410', 'Aparece', 'sem atividade'],
      [
        'sem posição',
        '=Lívia Prado',
        '810',
        'fora da liga',
        '5.300',
        'Desligado pela família',
        'sem atividade',
      ],
      ['sem XP no mês', 'Theo', '0', 'sem liga nesta semana', '40', 'Aparece', 'sem atividade'],
    ])
    expect(text()).toContain(
      'Quem está fora do ranking continua ganhando XP; aqui a equipe vê, as crianças não.',
    )

    await click(button('Esta semana'))
    await click(button('Explorador'))
    const asked = calls
      .filter((call) => call.url.pathname === '/api/admin/ranking/faixa')
      .map((call) => [call.url.searchParams.get('band'), call.url.searchParams.get('period')])
    expect(asked).toEqual([
      ['faisca', 'month'],
      ['faisca', 'week'],
      ['explorador', 'week'],
    ])
    const headers = [...document.querySelectorAll('thead th')].map((th) => th.textContent)
    // Na semana, a posição é a da liga, dentro da divisão (a que a criança vê no Kids).
    expect(headers).toContain('XP da semana')
    expect(headers).toContain('Posição na divisão')
    await act(async () => root.unmount())
  })

  test('Baixar planilha lê a faixa inteira, página por página, e baixa o CSV', async () => {
    const many = Array.from({ length: 120 }, (_, index) =>
      item({
        profileId: id(100 + index),
        position: index + 1,
        periodXp: 1000 - index,
        name: `Criança ${index}`,
      }),
    )
    reply = (url) => {
      if (url.pathname !== '/api/admin/ranking/faixa') return { status: 404, body: null }
      const offset = Number(url.searchParams.get('offset'))
      const limit = Number(url.searchParams.get('limit'))
      return {
        status: 200,
        body: scoreboardPage('faisca', 'month', many.slice(offset, offset + limit), many.length),
      }
    }
    let blob: Blob | null = null
    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    const originalClick = HTMLAnchorElement.prototype.click
    URL.createObjectURL = (value: Blob) => {
      blob = value
      return 'blob:planilha'
    }
    URL.revokeObjectURL = () => {}
    HTMLAnchorElement.prototype.click = () => {}
    try {
      const root = await mount(
        <PlatformProvider initialPlatform="kids">
          <BandScoreboardContent />
        </PlatformProvider>,
      )
      await click(button('Baixar planilha'))
      const pages = calls
        .filter((call) => call.url.pathname === '/api/admin/ranking/faixa')
        .map((call) => [call.url.searchParams.get('limit'), call.url.searchParams.get('offset')])
      expect(pages).toEqual([
        ['50', '0'],
        ['100', '0'],
        ['100', '100'],
      ])
      const csv = await (blob as Blob | null)?.text()
      const lines = (csv ?? '').replace(/^﻿/, '').split('\r\n')
      expect(lines.length).toBe(121)
      expect(lines[0]).toBe(
        'Faixa;Período;Posição;Criança;Responsável;XP do mês;Liga nesta semana;XP total;Ranking;Escolha da família;Última atividade',
      )
      expect(lines[1]).toBe(
        'Faísca;Dezembro;1º;Criança 0;;1000;sem liga nesta semana;0;Aparece;padrão da idade;',
      )
      await act(async () => root.unmount())
    } finally {
      URL.createObjectURL = originalCreate
      URL.revokeObjectURL = originalRevoke
      HTMLAnchorElement.prototype.click = originalClick
    }
  })

  test('a planilha neutraliza fórmula vinda de um nome', () => {
    const csv = toCsv(
      scoreboardCsvRows(rows as never, {
        bandName: 'Explorador',
        period: 'week',
        periodLabel: 'Esta semana',
      }),
    )
    expect(csv.split('\r\n')[2]).toBe(
      "Explorador;Esta semana;sem posição;'=Lívia Prado;;810;fora da liga;5300;Desligado pela família;escolheu;",
    )
  })
})

describe('BFF do placar', () => {
  test('confere a faixa, repassa o período e hidrata o nome sem cair quando o Auth falha', async () => {
    gatewayCalls.length = 0
    gatewayReply = (call) => {
      if (call.path === '/members/admin/gamification/band-scoreboard')
        return {
          status: 200,
          body: scoreboardPage('explorador', 'week', [
            item({ profileId: DUDA, accountId: CONTA, position: 1, periodXp: 10 }),
          ]),
        }
      if (call.path === '/auth/admin/profiles/batch')
        return {
          status: 200,
          body: {
            profiles: [
              { id: DUDA, accountUserId: CONTA, name: 'Davi Moura', publicProfileEnabled: false },
            ],
          },
        }
      if (call.path === '/auth/admin/users/batch') return { status: 503, body: null }
      return { status: 404, body: null }
    }
    const bad = await scoreboardBff(
      new Request('http://admin.test/api/admin/ranking/faixa?band=jornada'),
    )
    expect(bad.status).toBe(400)
    expect(gatewayCalls).toEqual([])

    const res = await scoreboardBff(
      new Request('http://admin.test/api/admin/ranking/faixa?band=explorador&period=week&limit=0'),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    const body = (await res.json()) as {
      items: { name: string; accountName: string | null; href: string }[]
    }
    expect(body.items[0]).toMatchObject({
      name: 'Davi Moura',
      accountName: null,
      href: `/admin/membros/${CONTA}?learner=${DUDA}&aba=trilhas`,
    })
    expect(gatewayCalls[0]).toMatchObject({
      path: '/members/admin/gamification/band-scoreboard',
      query: { band: 'explorador', period: 'week', limit: 50, offset: 0 },
    })
  })

  test('o erro do members chega no envelope do painel', async () => {
    gatewayReply = () => ({
      status: 403,
      body: { error: { code: 'FORBIDDEN', message: 'Permissão insuficiente' } },
    })
    const res = await scoreboardBff(
      new Request('http://admin.test/api/admin/ranking/faixa?band=faisca'),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({
      error: { code: 'FORBIDDEN', message: 'Permissão insuficiente' },
    })
  })
})

describe('Trilhas e conquistas', () => {
  const scorecard = {
    profileId: DUDA,
    ageBand: { band: 'explorador', source: 'age', classEndsOn: null, stale: false },
    xp: { total: 4820, month: 690, monthKey: 'm:2026-12' },
    coins: { balance: 85 },
    streak: {
      current: 12,
      best: 31,
      activeToday: true,
      freezesAvailable: 2,
      onVacation: false,
      vacationUntil: null,
    },
    lastActivityDate: '2026-12-07',
    ranking: {
      bandKnown: true,
      choice: true,
      bandDefault: true,
      shown: true,
      position: 12,
      participants: 431,
    },
    league: {
      state: 'member',
      weekKey: 'w:2026-12-07',
      division: 'ouro',
      position: 4,
      cohortSize: 30,
    },
    tracks: {
      state: 'read',
      items: [
        {
          id: id(20),
          name: 'Criação de Jogos',
          section: 'review',
          ageBand: 'faisca',
          done: 4,
          total: 4,
        },
        {
          id: id(21),
          name: 'Criação de Jogos',
          section: 'official',
          ageBand: 'explorador',
          done: 3,
          total: 8,
        },
        {
          id: id(22),
          name: 'Criação de Jogos',
          section: 'challenge',
          ageBand: 'construtor',
          done: 1,
          total: 2,
        },
      ],
    },
    badges: {
      unlocked: 11,
      total: 37,
      recent: [
        { slug: 'went-beyond', unlockedAt: '2026-12-05T12:00:00.000Z' },
        { slug: 'track-complete-3', unlockedAt: '2026-12-01T12:00:00.000Z' },
        { slug: 'quiz-perfect', unlockedAt: '2026-11-01T12:00:00.000Z' },
      ],
    },
  }

  test('os quatro cartões, as trilhas como a criança vê e as conquistas, só leitura', async () => {
    reply = (url) => {
      if (url.pathname === `/api/members/${DUDA}/scorecard`) return { status: 200, body: scorecard }
      if (url.pathname === '/api/members/faixas') return { status: 200, body: { bands, areas: [] } }
      return { status: 404, body: null }
    }
    const root = await mount(<ScorecardTab profileId={DUDA} />)
    for (const piece of [
      'Faixa Explorador.',
      '4.820',
      '690 em dezembro',
      '85',
      'recorde 31 · 2 protetores',
      'Ouro · 4º',
      'Ranking ligado pela família',
      '12º no ranking de dezembro da faixa',
      '11 de 37',
      'Foi além',
      'Três trilhas',
      'Na mosca!',
      'Só leitura. A equipe não concede XP, moedas nem conquistas por aqui.',
    ])
      expect(text()).toContain(piece)
    const tracks = [...document.querySelectorAll('li')].map((li) =>
      [...li.querySelectorAll('span')].map((span) => span.textContent),
    )
    expect(tracks).toEqual([
      ['Criação de Jogos · Faísca', 'completa'],
      ['Criação de Jogos · Explorador', '3 de 8'],
      ['Desafio · Criação de Jogos (da faixa Construtor)', '1 de 2'],
    ])
    // Nenhum botão: a equipe não concede nada aqui.
    expect(document.querySelectorAll('button').length).toBe(0)
    await act(async () => root.unmount())
  })

  test('fora do ranking pelo padrão da idade, trilhas indisponíveis e o erro do servidor', async () => {
    reply = (url) =>
      url.pathname === `/api/members/${DUDA}/scorecard`
        ? {
            status: 200,
            body: {
              ...scorecard,
              ageBand: { band: 'faisca', source: 'age', classEndsOn: null, stale: false },
              ranking: {
                ...scorecard.ranking,
                choice: null,
                bandDefault: false,
                shown: false,
                position: null,
              },
              league: { state: 'outside_ranking', weekKey: 'w:2026-12-07' },
              tracks: { state: 'unavailable' },
            },
          }
        : { status: 404, body: null }
    let root = await mount(<ScorecardTab profileId={DUDA} />)
    expect(text()).toContain('Fora da liga')
    expect(text()).toContain(
      'Ranking desligado pelo padrão da idade (Faísca ou sem data de nascimento)',
    )
    expect(text()).toContain('Não deu para ler as trilhas agora.')
    expect(text().includes('no ranking de')).toBe(false)
    await act(async () => root.unmount())
    document.body.replaceChildren()

    reply = () => ({
      status: 404,
      body: { error: { code: 'CONTENT_NOT_FOUND', message: 'Não encontramos esta criança.' } },
    })
    root = await mount(<ScorecardTab profileId={DUDA} />)
    expect(text()).toContain('Não encontramos esta criança.')
    await act(async () => root.unmount())
  })
})
