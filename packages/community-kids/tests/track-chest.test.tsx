import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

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

const { TrackChest, TrackChestList } = await import(
  '../src/components/kids/band-tracks/track-chest'
)
const { FaixaDaAula } = await import('../src/components/kids/moldura/faixa')
const { FaiscaTrilha, ladoDaEtapa, paradasDoCaminho } = await import(
  '../src/components/kids/faisca/faisca-trilha'
)
const { unitStartingAt } = await import('../src/lib/band-tracks')
const { chestLabels, chestPrizeLine, faltaNaUnidade, frasesDoQueFalta, tituloDoQueFalta } =
  await import('../src/lib/track-chest')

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

  test('o da última unidade no Realizador: "Trilha concluída", com o que a recompensa inclui', async () => {
    resposta = { xpAwarded: 100, coinsAwarded: 55 }
    render(
      <FaixaDaAula band="realizador">
        <TrackChest target={ultima} chest={{ state: 'pronto', xp: 100, coins: 55 }} />
      </FaixaDaAula>,
    )
    fireEvent.click(screen.getByRole('button', { name: /^Abrir: Recompensa da unidade/ }))
    expect(await screen.findByRole('dialog', { name: 'Trilha concluída' })).toBeTruthy()
    expect(screen.getByText('+100 XP')).toBeTruthy()
    expect(screen.getByText(/Inclui as recompensas dos módulos/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Continuar a trilha' })).toBeTruthy()
  })

  test('outra aba já abriu: o baú fica aberto, sem festa', async () => {
    resposta = { xpAwarded: 0, coinsAwarded: 0 }
    render(<TrackChest target={unidade} chest={{ state: 'pronto', xp: 80, coins: 15 }} />)
    fireEvent.click(screen.getByRole('button', { name: /Abrir/ }))
    await waitFor(() =>
      expect(document.querySelector('[data-chest-state="aberto"]') !== null).toBe(true),
    )
    expect(screen.queryByRole('dialog') === null).toBe(true)
  })

  const curso = (n: number, done: boolean) => ({
    kind: 'course' as const,
    id: `c${n}`,
    slug: `curso-${n}`,
    title: `Curso ${n}`,
    subtitle: null,
    coverImageUrl: null,
    ageBand: 'construtor' as const,
    done,
    lessons: { done: 0, total: 2 },
    activity: null,
  })

  test('o que falta: a conta, o próximo e as palavras', () => {
    const track = { id: 't', items: [curso(1, true), curso(2, false), curso(3, false)] }
    const falta = faltaNaUnidade(track, { start: 0, count: 3 })
    if (!falta) throw new Error('faltava alguma coisa na unidade')
    expect(falta).toMatchObject({ quantos: 2, soCursos: true, proximo: { titulo: 'Curso 2' } })
    expect(frasesDoQueFalta(falta)).toEqual(['Faltam 2 cursos.', 'O próximo é “Curso 2”.'])
    expect(tituloDoQueFalta({ ...falta, quantos: 1 })).toBe('Falta 1 curso para abrir')
    expect(faltaNaUnidade(track, { start: 0, count: 1 })).toBeNull()
    expect(frasesDoQueFalta({ quantos: 1, soCursos: false, proximo: null })).toEqual([
      'Falta 1 etapa.',
    ])
  })

  test.each([
    ['faisca', 'Falta 1 curso para abrir'],
    ['explorador', 'O baú abre quando a unidade terminar'],
    ['visionario', 'O baú abre quando a unidade terminar'],
    ['realizador', 'A recompensa chega ao concluir a unidade'],
  ] as const)('fechado em %s: o toque conta o que falta e leva até lá', (faixa, titulo) => {
    const falta = faltaNaUnidade(
      { id: TRACK, items: [curso(1, true), curso(2, false)] },
      { start: 0, count: 2 },
    )
    render(
      <FaixaDaAula band={faixa}>
        <TrackChest
          target={unidade}
          chest={{ state: 'fechado', xp: 80, coins: 15 }}
          falta={falta}
        />
      </FaixaDaAula>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Ver o que falta' }))
    const janela = within(screen.getByRole('dialog', { name: titulo }))
    expect(janela.getByRole('list', { name: '1 de 2 feitas' })).toBeTruthy()
    expect(janela.queryByText(/O próximo é “Curso 2”/) === null).toBe(faixa === 'faisca')
    expect(janela.getByRole('link', { name: 'Continuar o curso' }).getAttribute('href')).toContain(
      '/cursos/curso-2',
    )
    expect(pedidos).toEqual([])
  })

  test('sem saber o que falta, o baú fechado não vira botão', () => {
    render(<TrackChest target={unidade} chest={{ state: 'fechado', xp: 80, coins: 15 }} />)
    expect(screen.queryByRole('button') === null).toBe(true)
  })

  test('na Faísca a janela pergunta antes; o que não abriu tenta de novo ou chama um adulto', async () => {
    let falhas = 1
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      pedidos.push(String(input))
      if (falhas > 0) {
        falhas -= 1
        return Response.json({ error: { code: 'X', message: 'x' } }, { status: 503 })
      }
      return Response.json(resposta)
    }) as unknown as typeof fetch
    render(
      <FaixaDaAula band="faisca">
        <TrackChest target={unidade} chest={{ state: 'pronto', xp: 80, coins: 15 }} />
      </FaixaDaAula>,
    )
    fireEvent.click(screen.getByRole('button', { name: /^Abrir/ }))
    expect(screen.getByRole('dialog', { name: 'O baú é seu!' })).toBeTruthy()
    expect(pedidos).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Abrir o baú' }))
    const falhou = within(await screen.findByRole('dialog', { name: 'O baú não abriu' }))
    expect(falhou.getByText('O prêmio continua lá dentro.')).toBeTruthy()
    expect(falhou.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
    fireEvent.click(falhou.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('dialog', { name: 'Olha o que tinha aqui!' })).toBeTruthy()
    expect(pedidos).toHaveLength(2)
  })

  test('só mostra "Abrindo o baú" quando a resposta demora', async () => {
    const espera = Promise.withResolvers<Response>()
    globalThis.fetch = (() => espera.promise) as unknown as typeof fetch
    render(<TrackChest target={unidade} chest={{ state: 'pronto', xp: 80, coins: 15 }} />)
    fireEvent.click(screen.getByRole('button', { name: /Abrir/ }))
    expect(screen.queryByRole('dialog') === null).toBe(true)
    expect(await screen.findByRole('dialog', { name: 'Abrindo o baú' })).toBeTruthy()
    espera.resolve(Response.json(resposta))
    expect(await screen.findByRole('dialog', { name: 'Baú aberto!' })).toBeTruthy()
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
