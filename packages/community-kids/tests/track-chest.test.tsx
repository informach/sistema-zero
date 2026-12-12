import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

/** Marco B (B4): o baú da etapa e o baú do fim na página da trilha. */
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
const { paradasDoCaminho } = await import('../src/components/kids/faisca/faisca-trilha')

const TRACK = '2f0edb77-053e-4ec2-9f9e-eb9d74a286a3'
const originalFetch = globalThis.fetch
let pedidos: string[] = []
let resposta = { xpAwarded: 80, coinsAwarded: 15 }

beforeEach(() => {
  pedidos = []
  refreshes = 0
  resposta = { xpAwarded: 80, coinsAwarded: 15 }
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    pedidos.push(String(input))
    return Response.json(resposta)
  }) as unknown as typeof fetch
})

afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

const etapa = { kind: 'etapa', courseSlug: 'fileiras', stepName: 'Fileiras de obstáculos' } as const
const fim = { kind: 'fim', trackId: TRACK, trackName: 'Criação de Jogos' } as const

describe('os baús da trilha', () => {
  test('as palavras de cada estado; no Realizador, "Recompensa"', () => {
    expect(chestPrizeLine({ xp: 80, coins: 15 })).toBe('+80 XP e 15 moedas')
    expect(chestLabels(etapa, { state: 'fechado', xp: 80, coins: 15 }, false)).toEqual({
      title: 'Baú da etapa',
      line: 'Abre quando a etapa terminar',
    })
    expect(chestLabels(fim, { state: 'fechado', xp: 60, coins: 35 }, false).line).toBe(
      'Abre no fim da trilha',
    )
    expect(chestLabels(etapa, { state: 'aberto', xp: 60, coins: 12 }, false)).toEqual({
      title: 'Baú aberto',
      line: '+60 XP e 12 moedas',
    })
    expect(chestLabels(etapa, { state: 'pronto', xp: 120, coins: 24 }, true).title).toBe(
      'Recompensa da etapa',
    )
  })

  test('pronto: "Abrir" chama o servidor do baú da etapa, festeja e re-sincroniza', async () => {
    render(<TrackChest target={etapa} chest={{ state: 'pronto', xp: 80, coins: 15 }} />)
    fireEvent.click(screen.getByRole('button', { name: /Abrir/ }))
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy())
    expect(pedidos).toEqual(['/api/members/courses/fileiras/chest/claim'])
    expect(refreshes).toBe(1)
    expect(document.querySelector('[data-chest-state="aberto"]') !== null).toBe(true)
  })

  test('o do fim no Realizador: "Trilha concluída", sóbrio', async () => {
    resposta = { xpAwarded: 100, coinsAwarded: 55 }
    render(<TrackChest target={fim} chest={{ state: 'pronto', xp: 100, coins: 55 }} sober big />)
    fireEvent.click(screen.getByRole('button', { name: /Abrir/ }))
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy())
    expect(pedidos).toEqual([`/api/members/band-tracks/${TRACK}/chest/claim`])
    expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe('Trilha concluída')
    expect(screen.getByText('+100')).toBeTruthy()
  })

  test('fechado e aberto não têm botão; outra aba já abriu: sem festa', async () => {
    const { unmount } = render(
      <TrackChest target={etapa} chest={{ state: 'fechado', xp: 80, coins: 15 }} />,
    )
    expect(screen.queryByRole('button') === null).toBe(true)
    unmount()
    resposta = { xpAwarded: 0, coinsAwarded: 0 }
    render(<TrackChest target={etapa} chest={{ state: 'pronto', xp: 80, coins: 15 }} />)
    fireEvent.click(screen.getByRole('button', { name: /Abrir/ }))
    await waitFor(() =>
      expect(document.querySelector('[data-chest-state="aberto"]') !== null).toBe(true),
    )
    expect(screen.queryByRole('dialog') === null).toBe(true)
  })

  test('o caminho: o baú depois do curso com baú e o grande no fim', () => {
    const item = (id: string, chest: boolean) => ({
      kind: 'course' as const,
      id,
      slug: id,
      title: id,
      subtitle: null,
      coverImageUrl: null,
      ageBand: 'construtor' as const,
      done: false,
      lessons: { done: 0, total: 2 },
      activity: null,
      ...(chest ? { chest: { state: 'fechado' as const, xp: 50, coins: 30 } } : {}),
    })
    const track: LearnerTrackView = {
      id: TRACK,
      name: 'Criação de Jogos',
      objective: 'x',
      areaSlug: null,
      ageBand: 'construtor',
      goals: [],
      items: [item('a', true), item('b', false)],
      done: 0,
      total: 2,
      chest: { state: 'fechado', xp: 60, coins: 35 },
    }
    expect(paradasDoCaminho(track, false).map((parada) => parada.tipo)).toEqual([
      'etapa',
      'bau-etapa',
      'etapa',
      'bau-fim',
    ])
    const semBau = { ...track, chest: undefined, items: [item('a', false)] }
    expect(paradasDoCaminho(semBau, true).map((parada) => parada.tipo)).toEqual([
      'etapa',
      'bau-desenho',
    ])
    const lista = render(<TrackChestList track={track} />)
    expect(lista.getByText('Baús da trilha')).toBeTruthy()
    expect(lista.getByText('Abre no fim da trilha')).toBeTruthy()
  })
})
