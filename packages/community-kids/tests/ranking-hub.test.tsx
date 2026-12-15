import { afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { RankingHub } from '../src/app/(app)/ranking/ranking-hub'
import type { LeagueMeView, RankingLeaderboardView } from '../src/lib/types'
import { rankingFrame } from '../src/server/ranking-frame'

const originalFetch = globalThis.fetch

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

test('o placar não mostra mais o posto da Jornada (saiu com as trilhas por faixa)', () => {
  render(<RankingHub initialRanking={ranking} league={league} />)
  expect(screen.queryAllByText('Posto indisponível').length).toBe(0)
  expect(screen.queryAllByText('Faísca').length).toBe(0)
})

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('central de ranking kids', () => {
  test('mostra pódio, respeita opt-in de link e fixa a posição do aluno fora da página', () => {
    render(<RankingHub initialRanking={ranking} league={league} />)

    expect(screen.getByText('Bia').closest('a')?.getAttribute('href')).toBe(
      '/crianca/22222222-2222-2222-2222-222222222222',
    )
    expect(screen.getByText('Caio').closest('a')).toBeNull()
    expect(screen.getByText('Sua posição')).toBeTruthy()
    // A própria criança aparece pelo nome, com a pílula "você" (o desenho das
    // telas-modelo), e só uma vez: ela não está na página carregada.
    expect(screen.getByText('Lia')).toBeTruthy()
    expect(screen.getAllByText('você')).toHaveLength(1)
    // A aura do nível (19/10/2026): o pódio passa o nível de cada um ao avatar.
    const avatar = screen.getByRole('img', { name: 'Avatar de Bia' })
    expect(avatar.className).toContain('kids-aura')
    // A cor em volta do avatar é a divisão da liga (G1).
    expect(avatar.getAttribute('style')).toContain('--kids-aura-cor: #ffc02e')
  })

  test('o pódio DIZ o lugar de cada um (o desenho troca a ordem e o placar tem empate)', () => {
    // O pódio desenha 2º, 1º, 3º (`order-*`) e a contagem do `<ol>` é a do DOM, que num
    // empate (1º, 1º, 3º) nem bate com a posição real: o lugar precisa ser dito.
    const empate: RankingLeaderboardView = {
      ...ranking,
      items: [
        { position: 1, xp: 900, isMe: false, firstName: 'Bia', photoUrl: null, division: 'ouro' },
        {
          position: 1,
          xp: 900,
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
      ],
    }
    render(<RankingHub initialRanking={empate} league={league} />)
    expect(screen.getAllByText('1º lugar')).toHaveLength(2)
    expect(screen.getByText('3º lugar')).toBeTruthy()
    // O número do cartão é só desenho (o leitor não o lê duas vezes).
    expect(screen.getByText('3º ·').getAttribute('aria-hidden')).toBe('true')
  })

  test('sem placar, "Placar em pausa" oferece tentar de novo', () => {
    render(<RankingHub initialRanking={null} league={league} />)
    expect(screen.getByText('Placar em pausa')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
  })

  test('placar geral fora do acesso (lote 12): recado neutro, sem tentar de novo nem compra', () => {
    render(
      <RankingHub initialRanking={null} league={null} rankingOutside leagueOutside canPublish />,
    )
    expect(screen.getByText('O ranking geral não faz parte deste espaço')).toBeTruthy()
    expect(screen.queryByText('Placar em pausa')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull()
    // Sem placar, o "XP é o que move o placar" não se aplica.
    expect(screen.queryByText('XP é o que move o placar')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Minha liga' }))
    expect(screen.getByText('A liga da semana não faz parte deste espaço')).toBeTruthy()
    expect(
      screen.queryByText('Sua liga não pôde ser carregada agora.', { exact: false }),
    ).toBeNull()
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull()

    // Regra 7 das regras de negócio: nenhuma oferta, preço, plano ou compra para a criança.
    const texto = document.body.textContent ?? ''
    expect(/plano|assin|compr|R\$|pagar|oferta/i.test(texto)).toBe(false)
  })

  test('ranking desligado pelos pais (lote 12): recado neutro nas duas abas, sem castigo', () => {
    render(<RankingHub initialRanking={null} league={null} hiddenByParent canPublish />)
    expect(screen.getByText('O ranking está desligado para você agora')).toBeTruthy()
    expect(
      screen.getByText('pela sua faixa ou por escolha da sua família', { exact: false }),
    ).toBeTruthy()
    expect(screen.queryByText('Placar em pausa') === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Tentar de novo' }) === null).toBe(true)
    expect(screen.queryByText('XP é o que move o placar') === null).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Minha liga' }))
    expect(screen.getByText('A liga da semana está desligada para você agora')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Tentar de novo' }) === null).toBe(true)

    // Nada de castigo nem de culpa, e nada de plano, preço ou compra (regra 7).
    const texto = document.body.textContent ?? ''
    expect(/castigo|culpa|proib|bloque|plano|assin|compr|R\$|pagar|oferta/i.test(texto)).toBe(false)
  })

  test('basta uma leitura dizer que está fora para a faixa "XP é o que move o placar" sumir', () => {
    const { unmount } = render(
      <RankingHub initialRanking={ranking} league={null} leagueOutside canPublish />,
    )
    expect(screen.queryByText('XP é o que move o placar') === null).toBe(true)
    unmount()
    render(<RankingHub initialRanking={null} league={league} rankingOutside canPublish />)
    expect(screen.queryByText('XP é o que move o placar') === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Minha liga' }))
    // A liga que veio continua aparecendo.
    expect(screen.queryByText('A liga da semana não faz parte deste espaço') === null).toBe(true)
  })

  test('falha de verdade segue com "Placar em pausa" e tentar de novo', () => {
    render(<RankingHub initialRanking={null} league={null} />)
    expect(screen.getByText('Placar em pausa')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Minha liga' }))
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
  })

  test('quanto vale cada coisa: o jogo publicado só entra para quem pode publicar', () => {
    const { unmount } = render(<RankingHub initialRanking={ranking} league={league} />)
    expect(screen.getByText('Terminar uma aula ou uma atividade')).toBeTruthy()
    expect(screen.getByText('Completar uma trilha')).toBeTruthy()
    expect(screen.getByText('x2')).toBeTruthy()
    expect(screen.queryByText('Publicar um jogo no Mural. Vale uma vez por dia.')).toBeNull()
    expect(screen.getByText(/Moedas não contam aqui/)).toBeTruthy()
    unmount()

    render(<RankingHub initialRanking={ranking} league={league} canPublish />)
    expect(screen.getByText('Publicar um jogo no Mural. Vale uma vez por dia.')).toBeTruthy()
  })

  test('a liga: a divisão, quantos da faixa, quando termina e para onde os primeiros sobem', () => {
    render(
      <RankingHub
        initialRanking={ranking}
        league={{
          ...league,
          tier: 'ouro',
          promotionCount: 4,
          relegationCount: 2,
          myPosition: 1,
          entries: [
            { position: 1, weeklyXp: 40, isMe: true, firstName: 'Lia', division: 'ouro' },
            { position: 2, weeklyXp: 30, isMe: false, firstName: 'Bia', division: 'ouro' },
          ],
        }}
        bandLabel="Explorador"
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Minha liga' }))
    expect(screen.getByText('Liga Ouro')).toBeTruthy()
    expect(
      screen.getByText('Você está em 1º · 2 criadores da faixa Explorador nesta liga'),
    ).toBeTruthy()
    expect(screen.getByText('Termina no domingo')).toBeTruthy()
    expect(
      screen.getByText('Os 4 primeiros sobem para a Liga Platina no domingo. Bora pro topo!'),
    ).toBeTruthy()
    // O quadro de "XP é o que move o placar" é do ranking do mês (a prancha da liga não o tem).
    expect(screen.queryByText('XP é o que move o placar') === null).toBe(true)
  })

  test('alterna para a liga e carrega a próxima página do geral', async () => {
    const fetchMock = mock(async (input: RequestInfo | URL) => {
      expect(String(input)).toBe('/api/members/gamification/ranking?limit=20&cursor=cursor-1')
      return Response.json({
        ...ranking,
        items: [ranking.me],
        nextCursor: null,
      })
    })
    globalThis.fetch = Object.assign(fetchMock, originalFetch)

    render(<RankingHub initialRanking={ranking} league={league} />)
    fireEvent.click(screen.getByRole('button', { name: 'Minha liga' }))
    expect(screen.getByText('Liga Bronze')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Ranking do mês' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ver mais' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(screen.queryByText('Sua posição')).toBeNull()
  })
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

test('mudança de faixa durante paginação retira pódio e posição antigos enquanto reabre o placar', async () => {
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
    render(<RankingHub initialRanking={ranking} league={league} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ver mais' }))
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain('Atualizando seu placar'),
    )
    expect(screen.queryByText('Bia')).toBeNull()
    expect(screen.queryByText('Lia')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Minha liga' })).toBeNull()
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
  const view = render(
    <RankingHub key={oldFrame.key} initialRanking={oldFrame.ranking} league={oldFrame.league} />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais' }))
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
  view.rerender(
    <RankingHub key={nextFrame.key} initialRanking={nextFrame.ranking} league={nextFrame.league} />,
  )
  finish(
    Response.json({
      ...ranking,
      items: [{ ...ranking.items[0]!, firstName: 'Resposta antiga' }],
      nextCursor: null,
    }),
  )
  await waitFor(() => expect(screen.getByText('Projeto de adulto')).toBeTruthy())
  expect(screen.queryByText('Resposta antiga')).toBeNull()
  expect(screen.queryByText('Bia')).toBeNull()
})

test('a classificação pendente do ranking não bloqueia a consulta da liga', () => {
  render(<RankingHub initialRanking={null} league={null} rankingReview leagueOutside />)
  expect(screen.getByText(/O ranking do mês precisa/)).toBeTruthy()
  expect(screen.queryByText(/Tente novamente/)).toBeNull()
  fireEvent.click(screen.getByText('Minha liga'))
  expect(screen.getByText(/A liga da semana não faz parte/)).toBeTruthy()
})
