import { afterEach, expect, mock, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { type Placar, RankingELiga } from '../src/components/kids/espaco/ranking'
import type { LeagueMeView, RankingLeaderboardView } from '../src/lib/types'
import { rankingFrame } from '../src/server/ranking-frame'
import { renderNaFaixa } from './support/plataforma'
import { ComRota } from './support/rota'

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
  window.history.replaceState(null, '', window.location.pathname)
})

const ranking: RankingLeaderboardView = {
  band: 'explorador',
  monthKey: 'm:2026-12',
  items: [
    {
      position: 1,
      xp: 900,
      isMe: false,
      firstName: 'Bia',
      photoUrl: null,
      division: 'ouro',
      profileId: '22222222-2222-2222-2222-222222222222',
    },
    {
      position: 2,
      xp: 700,
      isMe: false,
      firstName: 'Caio',
      photoUrl: null,
      division: 'bronze',
    },
    {
      position: 3,
      xp: 600,
      isMe: false,
      firstName: 'Duda',
      photoUrl: null,
      division: 'prata',
    },
    {
      position: 4,
      xp: 500,
      isMe: false,
      firstName: 'Eli',
      photoUrl: null,
      division: 'bronze',
    },
  ],
  total: 5,
  limit: 20,
  nextCursor: 'cursor-1',
  me: {
    position: 5,
    xp: 400,
    isMe: true,
    firstName: 'Lia',
    photoUrl: null,
    division: 'ouro',
  },
}

const league: LeagueMeView = {
  tier: 'bronze',
  weekKey: 'w:2026-08-31',
  promotionCount: 0,
  relegationCount: 0,
  myPosition: 1,
  entries: [{ position: 1, weeklyXp: 40, isMe: true, firstName: 'Lia' }],
}

const colega = (position: number, isMe = false): LeagueMeView['entries'][number] => ({
  position,
  weeklyXp: 500 - position * 10,
  isMe,
  photoUrl: null,
  firstName: isMe ? 'Lia' : `Colega${position}`,
  division: 'prata',
})
const prata: LeagueMeView = {
  ...league,
  tier: 'prata',
  promotionCount: 2,
  relegationCount: 2,
  myPosition: 3,
  entries: [colega(1), colega(2), colega(3, true), colega(4), colega(5), colega(6)],
}

const lido = <T,>(dados: T | null): Placar<T> => ({ situacao: 'ok', dados })
function tela(
  faixa: AgeBand,
  {
    liga = lido<LeagueMeView>(league),
    mes = lido<RankingLeaderboardView>(null),
    podePublicar = false,
  }: {
    liga?: Placar<LeagueMeView>
    mes?: Placar<RankingLeaderboardView>
    podePublicar?: boolean
  },
) {
  return renderNaFaixa(faixa)(
    <ComRota>
      <RankingELiga liga={liga} mes={mes} podePublicar={podePublicar} />
    </ComRota>,
  )
}
const verOMes = () => fireEvent.click(screen.getByRole('tab', { name: 'Ranking do mês' }))
const verMais = () => fireEvent.click(screen.getByRole('button', { name: 'Ver mais' }))
function abrir(
  faixa: AgeBand,
  { mes, podePublicar }: { mes: RankingLeaderboardView; podePublicar?: boolean },
) {
  const view = tela(faixa, { mes: lido(mes), podePublicar })
  verOMes()
  return view
}
const some = (texto: string | RegExp) => screen.queryByText(texto) === null
/** O que cada linha da liga diz, na ordem da tela. */
const linhas = (container: HTMLElement) =>
  [...container.querySelectorAll('.kz-placar > ol > li')].map((li) => li.textContent ?? '')

test('a página abre na liga, com o lugar da pessoa e o que acontece no domingo', () => {
  tela('construtor', { liga: lido(prata) })
  expect(screen.getByRole('tab', { name: 'Minha liga' }).getAttribute('aria-selected')).toBe('true')
  expect(screen.getByText('Você está em 3º lugar!')).toBeTruthy()
  expect(screen.getByText('Os 2 primeiros sobem para a Liga Ouro. Acaba no domingo.')).toBeTruthy()
  expect(screen.getByText('Lia (você)')).toBeTruthy()
  // Quanto vale cada coisa é do ranking do mês.
  expect(some('XP é o que move o placar')).toBe(true)
})

test('Construtor: a linha de quem sobe, a de quem desce e as setas', () => {
  const { container } = tela('construtor', { liga: lido(prata) })
  const ditas = linhas(container)
  expect(ditas[2]).toContain('Sobem para a Liga Ouro até aqui')
  expect(ditas[5]).toContain('Descem para a Liga Bronze')
  expect(ditas).toHaveLength(8)
  expect(container.querySelectorAll('[aria-label="Sobe"]')).toHaveLength(2)
  expect(container.querySelectorAll('[aria-label="Desce"]')).toHaveLength(2)
})

test('na primeira liga ninguém desce', () => {
  const { container } = tela('construtor', { liga: lido({ ...prata, tier: 'bronze' }) })
  expect(container.textContent).not.toContain('Descem para')
  expect(container.querySelectorAll('[aria-label="Desce"]')).toHaveLength(0)
})

test('Explorador: só quem sobe, sem setas, e a própria linha à vista mesmo longe do topo', () => {
  const longa = {
    ...prata,
    myPosition: 11,
    entries: Array.from({ length: 12 }, (_, i) => colega(i + 1, i === 10)),
  }
  const { container } = tela('explorador', { liga: lido(longa) })
  expect(container.textContent).toContain('Sobem para a Liga Ouro até aqui')
  expect(container.textContent).not.toContain('Descem para')
  expect(container.querySelectorAll('.kz-lugar__seta')).toHaveLength(0)
  expect(screen.getByText('Lia (você)')).toBeTruthy()
  expect(some('Colega12')).toBe(true)
  // Sem o Mural liberado, ele não é dito como jeito de ganhar XP.
  expect(container.textContent).not.toContain('jogo no Mural')
  fireEvent.click(screen.getByRole('button', { name: 'Ver todos' }))
  expect(some('Colega12')).toBe(false)
})

test('Arquiteto: só a linha de quem sobe; no Visionário saem ela e a fileira das ligas', () => {
  const ligas = (faixa: AgeBand, riscos: number) => {
    const { container } = tela(faixa, { liga: lido(prata) })
    expect(container.querySelectorAll('.kz-risco')).toHaveLength(riscos)
    expect(container.querySelectorAll('[aria-label="Sobe"]')).toHaveLength(2)
    const quantas = container.querySelectorAll('.kz-ligas > li').length
    cleanup()
    return quantas
  }
  expect(ligas('arquiteto', 1)).toBe(5)
  expect(ligas('visionario', 0)).toBe(0)
  expect(ligas('realizador', 0)).toBe(0)
})

test('mês: o pódio diz o lugar de cada pessoa, e só quem é público leva ao perfil', () => {
  const { container } = abrir('construtor', { mes: ranking })
  expect(screen.getByText('Bia').closest('a')?.getAttribute('href')).toBe(
    '/crianca/22222222-2222-2222-2222-222222222222',
  )
  expect(screen.getByText('Caio').closest('a') === null).toBe(true)
  // Quem está fora da página lida também se vê.
  expect(screen.getByText('Lia (você)')).toBeTruthy()
  const avatar = screen.getByRole('img', { name: 'Personagem de Bia' })
  expect(avatar.getAttribute('style')).toContain('--kids-aura-cor: #ffc02e')
  expect(
    [...container.querySelectorAll('.kz-podio__degrau')].map((degrau) => degrau.textContent),
  ).toEqual(['1º', '2º', '3º'])
})

test('mês: no empate, dois primeiros levam o mesmo degrau', () => {
  const [primeira, segunda, terceira] = ranking.items
  const empate = { ...ranking, items: [primeira!, { ...segunda!, position: 1 }, terceira!] }
  const { container } = abrir('inventor', { mes: empate })
  expect(
    [...container.querySelectorAll('.kz-podio li')].map((li) => li.getAttribute('data-lugar')),
  ).toEqual(['1', '1', '3'])
})

test('mês: quanto vale cada coisa, do Construtor em diante; o Mural só para quem pode', () => {
  const mural = 'Publicar um jogo no Mural, uma vez por dia'
  abrir('construtor', { mes: ranking })
  expect(screen.getByText('Terminar uma aula ou uma atividade')).toBeTruthy()
  expect(screen.getByText('x2')).toBeTruthy()
  expect(screen.getByText(/Moedas não contam aqui/)).toBeTruthy()
  expect(some(mural)).toBe(true)
  cleanup()
  abrir('realizador', { mes: ranking, podePublicar: true })
  expect(screen.getByText(mural)).toBeTruthy()
  cleanup()
  abrir('explorador', { mes: ranking })
  expect(some('XP é o que move o placar')).toBe(true)
})

test('mês: "Ver mais" abre o que já veio e depois busca a página seguinte', async () => {
  const fetchMock = mock(async (input: RequestInfo | URL) => {
    expect(String(input)).toBe('/api/members/gamification/ranking?limit=20&cursor=cursor-1')
    return Response.json({ ...ranking, items: [ranking.me], nextCursor: null })
  })
  globalThis.fetch = Object.assign(fetchMock, originalFetch)
  abrir('construtor', { mes: ranking })
  verMais()
  expect(fetchMock).not.toHaveBeenCalled()
  verMais()
  await waitFor(() => expect(some('Fim do ranking: 5 pessoas com XP.')).toBe(false))
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(screen.getAllByText('Lia (você)')).toHaveLength(1)
})

const semPlacar = <T,>(situacao: Placar<T>['situacao']): Placar<T> => ({ situacao, dados: null })

test('desligado, fora do espaço e em conferência: recado sem falha, sem castigo e sem venda', () => {
  const abrirSem = (faixa: AgeBand, situacao: Placar<unknown>['situacao']) => {
    cleanup()
    return tela(faixa, { liga: semPlacar(situacao), mes: semPlacar(situacao), podePublicar: true })
      .container.textContent
  }
  for (const [situacao, titulo] of [
    ['desligado', 'O ranking está desligado agora'],
    ['fora', 'O ranking não faz parte deste espaço'],
    ['conferir', 'O seu ranking precisa de uma conferência'],
  ] as const) {
    const texto = abrirSem('construtor', situacao) ?? ''
    expect(texto).toContain(titulo)
    expect(texto).toContain('Ver minhas conquistas')
    expect(texto).not.toMatch(/\d+º|Tentar de novo|Ranking do mês/)
    expect(texto).not.toMatch(
      /castigo|culpa|proib|bloque|plano|assin|compr|R\$|pagar|oferta|\bpais\b/i,
    )
  }
  expect(abrirSem('realizador', 'desligado')).not.toContain('família')
  expect(abrirSem('realizador', 'conferir')).not.toContain('família')
  const faisca = abrirSem('faisca', 'desligado')
  expect(faisca).toContain('Aqui você brinca no seu ritmo')
  expect(faisca).toContain('Ir para o Início')
})

test('um placar em conferência não esconde o outro', () => {
  tela('construtor', { liga: lido(prata), mes: semPlacar('conferir') })
  expect(screen.getByText('Você está em 3º lugar!')).toBeTruthy()
  verOMes()
  expect(screen.getByText('O seu ranking precisa de uma conferência')).toBeTruthy()
  expect(some('XP é o que move o placar')).toBe(true)
})

test('sem resposta, "Tentar de novo"; sem ninguém ainda, o convite para a aula', () => {
  tela('construtor', { liga: lido<LeagueMeView>(null) })
  expect(screen.getByText('O ranking não veio agora')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
  cleanup()
  tela('construtor', { liga: lido({ ...league, entries: [], myPosition: 0 }) })
  expect(screen.getByRole('link', { name: 'Ir para Aprender' }).getAttribute('href')).toBe(
    '/trilhas',
  )
})

test('respostas SSR de faixas distintas ficam indisponíveis; contexto próprio atual mantém somente a faixa compatível', () => {
  const adultLeague = { ...league, band: 'realizador' as const }
  const mismatch = rankingFrame({ viewerId: 'a', ranking, league: adultLeague })
  expect(mismatch.ranking).toBeNull()
  expect(mismatch.league).toBeNull()
  const own = rankingFrame({
    viewerId: 'a',
    ranking,
    league: adultLeague,
    presentationBand: 'realizador',
  })
  expect(own.ranking).toBeNull()
  expect(own.league).toBe(adultLeague)
})

test('mudança de faixa durante paginação retira pódio e posição antigos e oferece reabrir', async () => {
  const originalReload = window.location.reload
  window.location.reload = mock(() => {})
  try {
    globalThis.fetch = Object.assign(
      mock(async () =>
        Response.json(
          { error: { code: 'RANKING_COHORT_CHANGED', message: 'Mudou' } },
          { status: 409 },
        ),
      ),
      { preconnect: originalFetch.preconnect },
    )
    abrir('construtor', { mes: ranking })
    verMais()
    verMais()
    await waitFor(() => expect(screen.queryByText('O ranking mudou agora') !== null).toBe(true))
    expect(screen.queryByText('Bia') === null).toBe(true)
    expect(screen.queryByText(/^Lia/) === null).toBe(true)
  } finally {
    window.location.reload = originalReload
  }
})

test('frame SSR novo aposenta página anterior mesmo quando a resposta antiga chega depois', async () => {
  let finish!: (response: Response) => void
  globalThis.fetch = Object.assign(
    mock(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve
        }),
    ),
    { preconnect: originalFetch.preconnect },
  )
  const oldFrame = rankingFrame({
    viewerId: 'a',
    ranking,
    league: { ...league, band: ranking.band },
  })
  const placar = (quadro: typeof oldFrame) => (
    <ComRota>
      <RankingELiga
        key={quadro.key}
        liga={{ situacao: 'ok', dados: quadro.league }}
        mes={{ situacao: 'ok', dados: quadro.ranking }}
        podePublicar={false}
      />
    </ComRota>
  )
  const view = renderNaFaixa('construtor')(placar(oldFrame))
  verOMes()
  verMais()
  verMais()
  const nextRanking = {
    ...ranking,
    band: 'realizador' as const,
    items: [{ ...ranking.items[0]!, firstName: 'Projeto de adulto', profileId: undefined }],
    me: null,
    nextCursor: null,
  }
  const nextFrame = rankingFrame({
    viewerId: 'a',
    ranking: nextRanking,
    league: { ...league, band: 'realizador' },
  })
  view.rerender(placar(nextFrame))
  verOMes()
  finish(
    Response.json({
      ...ranking,
      items: [{ ...ranking.items[0]!, firstName: 'Resposta antiga' }],
      nextCursor: null,
    }),
  )
  await waitFor(() => expect(screen.queryByText('Projeto de adulto') !== null).toBe(true))
  expect(screen.queryByText('Resposta antiga') === null).toBe(true)
  expect(screen.queryByText('Bia') === null).toBe(true)
})

function telaComMesSobDemanda() {
  return renderNaFaixa('explorador')(
    <ComRota>
      <RankingELiga liga={lido({ ...league, band: 'explorador' })} podePublicar={false} />
    </ComRota>,
  )
}

test('abrir a liga dispensa o mês e trocar de aba reaproveita o resultado', async () => {
  const buscar = mock(async () => Response.json(ranking))
  globalThis.fetch = Object.assign(buscar, originalFetch)
  telaComMesSobDemanda()
  expect(buscar).not.toHaveBeenCalled()
  verOMes()
  expect(screen.getByText('Buscando o ranking do mês…')).toBeTruthy()
  await screen.findByText('Lia (você)')
  fireEvent.click(screen.getByRole('tab', { name: 'Minha liga' }))
  verOMes()
  expect(buscar).toHaveBeenCalledTimes(1)
})

test('o mês de outra faixa não entra junto da liga', async () => {
  globalThis.fetch = Object.assign(
    mock(async () => Response.json({ ...ranking, band: 'inventor' })),
    originalFetch,
  )
  telaComMesSobDemanda()
  verOMes()
  await screen.findByText('O ranking não veio agora')
  expect(some('Lia (você)')).toBe(true)
})

test('o mês respeita a mudança de permissão da família e recolhe os dois placares', async () => {
  globalThis.fetch = Object.assign(
    mock(async () =>
      Response.json({ error: { code: 'RANKING_HIDDEN_BY_PARENT' } }, { status: 403 }),
    ),
    originalFetch,
  )
  telaComMesSobDemanda()
  verOMes()
  await screen.findByText('O ranking está desligado agora')
  expect(screen.queryByRole('tab')).toBeNull()
})

test('a liga temporariamente fora do ar tenta uma vez e mantém o mês disponível', async () => {
  const refresh = mock(() => {})
  const { AppRouterContext } = await import(
    'next/dist/shared/lib/app-router-context.shared-runtime'
  )
  renderNaFaixa('explorador')(
    <AppRouterContext.Provider value={{ refresh } as never}>
      <RankingELiga
        liga={lido<LeagueMeView>(null)}
        tentarLiga
        mes={lido(ranking)}
        podePublicar={false}
      />
    </AppRouterContext.Provider>,
  )
  expect(screen.getByText(/Sua liga está demorando/)).toBeTruthy()
  verOMes()
  expect(screen.getByText('Lia (você)')).toBeTruthy()
  expect(refresh).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('tab', { name: 'Minha liga' }))
  await screen.findByText('O ranking não veio agora', {}, { timeout: 3200 })
  expect(refresh).toHaveBeenCalledTimes(1)
})
