import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

/** Marco B (B5): as unidades da trilha e o baú no fim de cada uma. */
// ⚠️ Espalhe o módulo inteiro e NÃO restaure no fim (bun:test não isola mocks por arquivo).
const nav = await import('next/navigation')
let refreshes = 0
mock.module('next/navigation', () => ({
  ...nav,
  useRouter: () => ({
    refresh: () => {
      refreshes += 1
    },
    push: () => {},
  }),
}))

const { TrackChest, TrackChestList, chestLabels, chestPrizeLine } = await import(
  '../src/components/kids/band-tracks/track-chest'
)
const { FaiscaTrilha, ladoDaEtapa, paradasDoCaminho } = await import(
  '../src/components/kids/faisca/faisca-trilha'
)
const { unitStartingAt } = await import('../src/lib/band-tracks')

const TRACK = '2f0edb77-053e-4ec2-9f9e-eb9d74a286a3'
const originalFetch = globalThis.fetch
let pedidos: string[] = []
let resposta: unknown = { xpAwarded: 80, coinsAwarded: 15 }

beforeEach(() => {
  pedidos = []
  refreshes = 0
  resposta = { xpAwarded: 80, coinsAwarded: 15 }
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0]) => {
      pedidos.push(String(input))
      return Response.json(resposta)
    },
    { preconnect: originalFetch.preconnect },
  )
})

afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

const U1 = '11111111-1111-4111-8111-111111111111'
const U2 = '22222222-2222-4222-8222-222222222222'
const unidade = {
  trackId: TRACK,
  trackName: 'Criação de Jogos',
  unitId: U1,
  unitTitle: 'Primeiros passos',
  last: false,
} as const
const ultima = { ...unidade, unitId: U2, unitTitle: 'Regras de jogo', last: true } as const

describe('os baús das unidades da trilha', () => {
  test('as palavras de cada estado; o da última também é o da unidade; no Realizador, "Recompensa"', () => {
    expect(chestPrizeLine({ xp: 80, coins: 15 })).toBe('+80 XP e 15 moedas')
    expect(chestLabels({ state: 'fechado', xp: 80, coins: 15 }, false)).toEqual({
      title: 'Baú da unidade',
      line: 'Abre quando a unidade terminar',
    })
    expect(chestLabels({ state: 'fechado', xp: 60, coins: 35 }, false)).toEqual({
      title: 'Baú da unidade',
      line: 'Abre quando a unidade terminar',
    })
    expect(chestLabels({ state: 'aberto', xp: 60, coins: 12 }, false)).toEqual({
      title: 'Baú aberto',
      line: '+60 XP e 12 moedas',
    })
    expect(chestLabels({ state: 'pronto', xp: 120, coins: 24 }, true).title).toBe(
      'Recompensa da unidade',
    )
  })

  test('pronto: "Abrir" chama o servidor do baú da unidade, festeja e re-sincroniza', async () => {
    render(<TrackChest target={unidade} chest={{ state: 'pronto', xp: 80, coins: 15 }} />)
    fireEvent.click(screen.getByRole('button', { name: /Abrir/ }))
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy())
    expect(pedidos).toEqual([`/api/members/band-tracks/${TRACK}/units/${U1}/chest/claim`])
    expect(refreshes).toBe(1)
    expect(document.querySelector('[data-chest-state="aberto"]') !== null).toBe(true)
  })

  test.each([
    {},
    { xpAwarded: 80 },
    { xpAwarded: -1, coinsAwarded: 15 },
    { xpAwarded: 0.5, coinsAwarded: 15 },
    { xpAwarded: 80, coinsAwarded: '15' },
    { xpAwarded: 0, coinsAwarded: 0, unexpected: true },
  ])('resposta inválida não abre o baú nem anuncia prêmio: %p', async (body) => {
    resposta = body
    render(<TrackChest target={unidade} chest={{ state: 'pronto', xp: 80, coins: 15 }} />)
    const button = screen.getByRole('button', { name: /Abrir/ })
    fireEvent.click(button)
    expect(button.getAttribute('disabled')).not.toBeNull()
    await waitFor(() => expect(button.getAttribute('disabled')).toBeNull())
    expect(document.querySelector('[data-chest-state="aberto"]')).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(refreshes).toBe(0)
    expect(pedidos).toHaveLength(1)
  })

  test('o da última unidade no Realizador: "Trilha concluída", sóbrio', async () => {
    resposta = { xpAwarded: 100, coinsAwarded: 55 }
    render(<TrackChest target={ultima} chest={{ state: 'pronto', xp: 100, coins: 55 }} sober />)
    fireEvent.click(screen.getByRole('button', { name: /Abrir/ }))
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy())
    expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe('Trilha concluída')
    expect(screen.getByText('+100')).toBeTruthy()
  })

  test('fechado não tem botão; outra aba já abriu: sem festa', async () => {
    const { unmount } = render(
      <TrackChest target={unidade} chest={{ state: 'fechado', xp: 80, coins: 15 }} />,
    )
    expect(screen.queryByRole('button') === null).toBe(true)
    unmount()
    resposta = { xpAwarded: 0, coinsAwarded: 0 }
    render(<TrackChest target={unidade} chest={{ state: 'pronto', xp: 80, coins: 15 }} />)
    fireEvent.click(screen.getByRole('button', { name: /Abrir/ }))
    await waitFor(() =>
      expect(document.querySelector('[data-chest-state="aberto"]') !== null).toBe(true),
    )
    expect(screen.queryByRole('dialog') === null).toBe(true)
  })

  test('o caminho por unidade: o título, as etapas e o baú no fim de cada uma', async () => {
    const item = (id: string) => ({
      kind: 'course' as const,
      id,
      slug: id,
      title: id,
      subtitle: null,
      coverImageUrl: null,
      ageBand: 'construtor' as const,
      done: id === 'a',
      lessons: { done: 0, total: 2 },
      activity: null,
    })
    const track: LearnerTrackView = {
      id: TRACK,
      name: 'Criação de Jogos',
      objective: 'x',
      areaSlug: null,
      ageBand: 'construtor',
      goals: [],
      items: [item('a'), item('b'), item('c')],
      done: 1,
      total: 3,
      units: [
        {
          id: U1,
          title: 'Primeiros passos',
          start: 0,
          count: 2,
          done: 1,
          chest: { state: 'fechado', xp: 50, coins: 30 },
        },
        {
          id: U2,
          title: 'Regras de jogo',
          start: 2,
          count: 1,
          done: 0,
          chest: { state: 'fechado', xp: 60, coins: 35 },
        },
      ],
    }
    expect(paradasDoCaminho(track).map((parada) => parada.tipo)).toEqual([
      'unidade',
      'etapa',
      'etapa',
      'bau-unidade',
      'unidade',
      'etapa',
      'bau-unidade',
    ])
    const semUnidades = { ...track, units: undefined }
    expect(paradasDoCaminho(semUnidades).map((parada) => parada.tipo)).toEqual([
      'etapa',
      'etapa',
      'etapa',
    ])
    expect(unitStartingAt(track, 2)?.unit.title).toBe('Regras de jogo')
    expect(unitStartingAt(track, 1)).toBeNull()
    const lista = render(<TrackChestList track={track} />)
    expect(lista.getByText('Unidades e baús')).toBeTruthy()
    expect(lista.getByText('Unidade 2 de 2 · 0 de 1 feitos')).toBeTruthy()
    expect(lista.getAllByText('Abre quando a unidade terminar')).toHaveLength(2)
    expect(lista.queryByText(/da trilha/) === null).toBe(true)
    lista.unmount()

    // No caminho, o baú é o último nó da unidade (como o baú do módulo no curso), no ritmo das
    // etapas (direita, esquerda, esquerda, direita…), com o nome ao lado; "Abrir" segue abrindo.
    expect([0, 1, 2, 3, 4, 5].map(ladoDaEtapa)).toEqual([1, -1, -1, 1, 1, -1])
    const pronto = {
      ...track,
      units: track.units?.map((u, i) =>
        i === 0 ? { ...u, done: 2, chest: { state: 'pronto' as const, xp: 50, coins: 30 } } : u,
      ),
    }
    const caminho = render(<FaiscaTrilha track={pronto} viewerId="v" compacta />)
    const nos = caminho.container.querySelectorAll('.kids-node--chest')
    expect(nos).toHaveLength(2)
    expect(nos[0]?.className.includes('kids-node--chest-ready')).toBe(true)
    expect(nos[1]?.className.includes('kids-node--chest-closed')).toBe(true)
    fireEvent.click(caminho.getByRole('button', { name: /Abrir: Baú da unidade/ }))
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy())
    expect(pedidos).toEqual([`/api/members/band-tracks/${TRACK}/units/${U1}/chest/claim`])
  })
})
