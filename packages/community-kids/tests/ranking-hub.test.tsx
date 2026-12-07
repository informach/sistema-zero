import { afterEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { RankingHub } from '../src/app/(app)/ranking/ranking-hub'
import type { LeagueMeView, RankingLeaderboardView } from '../src/lib/types'

const originalFetch = globalThis.fetch

const ranking: RankingLeaderboardView = {
  items: [
    {
      position: 1,
      xp: 900,
      isMe: false,
      firstName: 'Bia',
      photoUrl: null,
      levelSlug: 'coder',
      profileId: '22222222-2222-2222-2222-222222222222',
    },
    {
      position: 2,
      xp: 700,
      isMe: false,
      firstName: 'Caio',
      photoUrl: null,
      levelSlug: 'noob',
    },
    {
      position: 3,
      xp: 600,
      isMe: false,
      firstName: 'Duda',
      photoUrl: null,
      levelSlug: 'hacker',
    },
    {
      position: 4,
      xp: 500,
      isMe: false,
      firstName: 'Eli',
      photoUrl: null,
      levelSlug: 'noob',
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
    levelSlug: 'coder',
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

test('ranking preserves unavailable rank as an explicit state instead of showing a new Faísca', () => {
  const unavailable: RankingLeaderboardView = {
    ...ranking,
    items: ranking.items.map((entry) => ({ ...entry, levelSlug: null })),
    me: ranking.me ? { ...ranking.me, levelSlug: null } : null,
  }
  render(<RankingHub initialRanking={unavailable} league={league} />)
  expect(screen.queryAllByText('Faísca').length).toBe(0)
  expect(screen.getAllByText('Posto indisponível').length).toBeGreaterThan(0)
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
    expect(avatar.getAttribute('style')).toContain('--kids-aura-cor: var(--level-coder)')
  })

  test('o pódio DIZ o lugar de cada um (o desenho troca a ordem e o placar tem empate)', () => {
    // O pódio desenha 2º, 1º, 3º (`order-*`) e a contagem do `<ol>` é a do DOM, que num
    // empate (1º, 1º, 3º) nem bate com a posição real: o lugar precisa ser dito.
    const empate: RankingLeaderboardView = {
      ...ranking,
      items: [
        { position: 1, xp: 900, isMe: false, firstName: 'Bia', photoUrl: null, levelSlug: 'coder' },
        { position: 1, xp: 900, isMe: false, firstName: 'Caio', photoUrl: null, levelSlug: 'noob' },
        {
          position: 3,
          xp: 600,
          isMe: false,
          firstName: 'Duda',
          photoUrl: null,
          levelSlug: 'hacker',
        },
      ],
    }
    render(<RankingHub initialRanking={empate} league={league} />)
    expect(screen.getAllByText('1º lugar')).toHaveLength(2)
    expect(screen.getByText('3º lugar')).toBeTruthy()
    // O número do bloco de metal é só desenho (o leitor não o lê duas vezes).
    expect(screen.getByText('3º').getAttribute('aria-hidden')).toBe('true')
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
    expect(screen.getByText('Terminar uma aula')).toBeTruthy()
    expect(screen.getByText('+10 XP')).toBeTruthy()
    expect(screen.queryByText('Publicar um jogo no Mural')).toBeNull()
    unmount()

    render(<RankingHub initialRanking={ranking} league={league} canPublish />)
    expect(screen.getByText('Publicar um jogo no Mural')).toBeTruthy()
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

    fireEvent.click(screen.getByRole('button', { name: 'Ranking geral' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ver mais posições' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(screen.queryByText('Sua posição')).toBeNull()
  })
})
