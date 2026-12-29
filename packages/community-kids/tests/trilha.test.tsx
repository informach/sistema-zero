import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTrackItemView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'
import { PlatformSupports } from '../src/components/kids/platform-supports'
import { BauDaUnidade } from '../src/components/kids/trilha/bau'
import { Desafio } from '../src/components/kids/trilha/desafio'
import { Trilha } from '../src/components/kids/trilha/tela'
import { unitStartingAt } from '../src/lib/band-tracks'
import { ladoDaEtapa, paradasDoCaminho } from '../src/lib/caminho'
import { contaDaEtapa, janelaDaEtapa } from '../src/lib/etapa'
import {
  chestLabels,
  chestPrizeLine,
  faltaNaUnidade,
  frasesDoQueFalta,
  tituloDoQueFalta,
} from '../src/lib/track-chest'
import { rotuloDaTrilha } from '../src/lib/trilha'
import { dadosDoDesafio } from './fixtures/jornada-dados'

/** A trilha das sete faixas: o caminho, a lista, a janela de cada etapa, o baú e o desafio. */
const TRACK = '2f0edb77-053e-4ec2-9f9e-eb9d74a286a3'
const U1 = '11111111-1111-4111-8111-111111111111'
const U2 = '22222222-2222-4222-8222-222222222222'
const BAU = `/api/members/band-tracks/${TRACK}/units/${U1}/chest/claim`

const nada = () => {}
let releituras = 0
let pedidos: { url: string; init?: RequestInit }[] = []
let responder: () => Response | Promise<Response>
const fetchDeVerdade = globalThis.fetch

beforeEach(() => {
  releituras = 0
  pedidos = []
  responder = () => Response.json({ xpAwarded: 80, coinsAwarded: 15 })
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    pedidos.push({ url: String(input), init })
    return responder()
  }) as unknown as typeof fetch
})
afterEach(() => {
  cleanup()
  globalThis.fetch = fetchDeVerdade
})

const rota = {
  back: nada,
  forward: nada,
  push: nada,
  replace: nada,
  prefetch: nada,
  refresh: () => {
    releituras += 1
  },
}
const na = (faixa: AgeBand, ui: ReactNode, readOnly = false) =>
  render(
    <AppRouterContext.Provider value={rota as never}>
      <PlatformSupports viewerId="perfil-a" band={faixa} readOnly={readOnly}>
        {ui}
      </PlatformSupports>
    </AppRouterContext.Provider>,
  )

const etapa = (n: number, extra: Partial<LearnerTrackItemView> = {}): LearnerTrackItemView => ({
  id: `item-${n}`,
  slug: `curso-${n}`,
  title: `Curso ${n}`,
  subtitle: 'Uma frase',
  coverImageUrl: null,
  kind: 'course',
  ageBand: 'construtor',
  done: n === 1,
  lessons: { done: 0, total: 3 },
  activity: null,
  ...extra,
})
const unidade = (id: string, title: string, start: number, count: number, done = 0) => ({
  id,
  title,
  start,
  count,
  done,
  chest: { state: 'fechado' as const, xp: 50, coins: 30 },
})
const trilha = (extra: Partial<LearnerTrackView> = {}): LearnerTrackView => ({
  id: TRACK,
  name: 'Criação de Jogos · Construtor',
  objective: 'Entender e praticar.',
  areaSlug: 'criacao-de-jogos',
  ageBand: 'construtor',
  goals: ['Testar uma regra'],
  items: [etapa(1), etapa(2), etapa(3)],
  done: 1,
  total: 3,
  units: [
    { ...unidade(U1, 'Primeiros passos', 0, 2, 1), summary: 'Mover o herói.' },
    unidade(U2, 'Regras de jogo', 2, 1),
  ],
  ...extra,
})
const tela = (
  faixa: AgeBand,
  track = trilha(),
  extra: { vista?: 'path' | 'list'; readOnly?: boolean } = {},
) => (
  <Trilha
    track={track}
    nome="Criação de Jogos"
    rotulo={rotuloDaTrilha(faixa, 'Construtor')}
    faixa={faixa}
    nivelPara={null}
    viewerId="perfil-a"
    readOnly={extra.readOnly ?? false}
    vista={extra.vista}
    desafio={null}
    xpDaTrilha={100}
  />
)

describe('as paradas', () => {
  test('cada unidade abre com o título e fecha com o baú; sem unidades, só as etapas', () => {
    expect(paradasDoCaminho(trilha()).map((parada) => parada.tipo)).toEqual([
      'unidade',
      'etapa',
      'etapa',
      'bau-unidade',
      'unidade',
      'etapa',
      'bau-unidade',
    ])
    expect(paradasDoCaminho(trilha({ units: undefined })).map((parada) => parada.tipo)).toEqual([
      'etapa',
      'etapa',
      'etapa',
    ])
    expect(unitStartingAt(trilha(), 2)?.unit.title).toBe('Regras de jogo')
    expect(unitStartingAt(trilha(), 1)).toBeNull()
    expect([0, 1, 2, 3, 4, 5].map(ladoDaEtapa)).toEqual([1, -1, -1, 1, 1, -1])
  })
})

describe('a tela', () => {
  for (const faixa of AGE_BANDS)
    test(`${faixa}: as etapas todas, uma só de agora, o nome da trilha é o título`, () => {
      const view = na(faixa, tela(faixa))
      expect(view.getByRole('heading', { level: 1, name: 'Criação de Jogos' })).toBeTruthy()
      expect(view.queryByText('Como aprender nesta trilha')).toBeNull()
      expect(view.getByRole('tab', { name: 'Caminho' }).getAttribute('aria-selected')).toBe('true')
      const etapas = view.container.querySelectorAll('a[aria-haspopup="dialog"]')
      expect(new Set(Array.from(etapas, (a) => a.getAttribute('href'))).size).toBe(3)
      expect(etapas[0]?.getAttribute('href')).toContain(encodeURIComponent(`trilha-${TRACK}`))
      expect(view.container.querySelectorAll('[aria-current="step"]')).toHaveLength(1)
      expect(view.container.querySelectorAll('.kz-botao--seguir').length <= 1).toBe(true)
      expect(view.getByText('Primeiros passos')).toBeTruthy()
      expect(view.queryByText(/trancad|bloquead/i) === null).toBe(true)
    })

  for (const faixa of AGE_BANDS)
    test(`${faixa}: respeita a preferência por Lista ao voltar à trilha`, () => {
      const view = na(faixa, tela(faixa, trilha(), { vista: 'list' }))
      expect(view.queryByText('Como aprender nesta trilha')).toBeNull()
      expect(view.getByRole('tab', { name: 'Lista' }).getAttribute('aria-selected')).toBe('true')
    })

  test('o caminho: o balão só na etapa de agora, o visto na feita e o resumo da unidade', () => {
    const view = na('faisca', tela('faisca'))
    const selos = view.container.querySelectorAll('.kz-caminho .kz-etapa-selo')
    expect(Array.from(selos, (s) => s.getAttribute('data-estado'))).toEqual([
      'feita',
      'agora',
      null,
    ])
    expect(view.container.querySelectorAll('.kz-etapa-selo__balao')).toHaveLength(1)
    expect(view.container.querySelectorAll('.kz-etapa-selo__anel')).toHaveLength(1)
    expect(view.getByText('Mover o herói.')).toBeTruthy()
    // O baú é a última parada de cada unidade.
    const trechos = view.getAllByRole('list', { name: 'Etapas da trilha' })
    expect(trechos).toHaveLength(2)
    for (const trecho of trechos)
      expect(trecho.lastElementChild?.querySelector('[data-chest-state]') !== null).toBe(true)
  })

  test('a animação da unidade fica ao lado do caminho; sem ela, nada no lugar', () => {
    const arquivo = 'https://media.example.com/nave'
    const [primeira, segunda] = trilha().units ?? []
    if (!primeira || !segunda) throw new Error('sem unidades')
    const animation = {
      format: 'edi-animation' as const,
      version: 1 as const,
      title: 'nave',
      url: `${arquivo}.edi-animation.json`,
      bytes: 1234,
      sha256: 'a'.repeat(64),
      poster: { url: `${arquivo}.png`, width: 512, height: 512, sha256: 'b'.repeat(64) },
    }
    const com = trilha({ units: [{ ...primeira, animation }, segunda] })
    const view = na('faisca', tela('faisca', com))
    const artes = view.container.querySelectorAll('[data-trail-art]')
    expect(artes).toHaveLength(1)
    expect(artes[0]?.className.includes('kids-trail-art--left')).toBe(true)
  })

  test('Visionário e Realizador: o objetivo e a conta no alto, e o "Como aprender" fica no Aprender', () => {
    for (const faixa of ['visionario', 'realizador'] as const) {
      const view = na(faixa, tela(faixa))
      expect(view.getByText('Entender e praticar.')).toBeTruthy()
      const conta = view.getByRole('progressbar', { name: '1 de 3 feitos' })
      expect(conta.getAttribute('aria-valuenow')).toBe('1')
      view.unmount()
      const pronta = na(faixa, tela(faixa, trilha({ done: 3 })))
      expect(pronta.getByText('Percurso concluído.')).toBeTruthy()
      pronta.unmount()
    }
  })

  test('na lista, com um baú esperando, o amarelo é o de abrir', () => {
    const [primeira, segunda] = trilha().units ?? []
    if (!primeira || !segunda) throw new Error('sem unidades')
    const com = trilha({
      units: [{ ...primeira, chest: { state: 'pronto', xp: 50, coins: 30 } }, segunda],
    })
    const amarelos = (track: LearnerTrackView) => {
      const view = na('explorador', tela('explorador', track, { vista: 'list' }))
      const nomes = Array.from(view.container.querySelectorAll('.kz-botao--seguir'), (b) =>
        b.textContent?.trim(),
      )
      view.unmount()
      return nomes
    }
    expect(amarelos(com)).toEqual(['Abrir'])
    expect(amarelos(trilha())).toEqual(['Começar'])
  })

  test('trocar para Lista guarda só a preferência, com a guarda do perfil, e avisa quando falha', async () => {
    responder = () => new Response('{}', { status: 503 })
    const view = na('faisca', tela('faisca'))
    fireEvent.click(view.getByRole('tab', { name: 'Lista' }))
    expect(view.getByRole('list', { name: 'Etapas de Primeiros passos' })).toBeTruthy()
    await waitFor(() =>
      expect(view.queryByText(/não deu para guardar a escolha/) !== null).toBe(true),
    )
    expect(pedidos).toHaveLength(1)
    expect(pedidos[0]?.init?.headers).toEqual({
      'content-type': 'application/json',
      'x-sz-viewer': 'perfil-a',
    })
    expect(JSON.parse(String(pedidos[0]?.init?.body))).toEqual({
      platform: { version: 1, trackView: 'list' },
    })
  })

  test('em somente leitura a visualização troca sem escrever e o baú pronto não abre', () => {
    const [primeira, segunda] = trilha().units ?? []
    if (!primeira || !segunda) throw new Error('sem unidades')
    const pronta = trilha({
      units: [{ ...primeira, chest: { state: 'pronto', xp: 50, coins: 30 } }, segunda],
    })
    const view = na('faisca', tela('faisca', pronta, { readOnly: true }), true)
    fireEvent.click(view.getByRole('tab', { name: 'Lista' }))
    expect(pedidos).toEqual([])
    expect(view.queryByRole('button', { name: /^Abrir:/ }) === null).toBe(true)
  })

  test('sem etapas, a trilha conta que está sendo preparada', () => {
    const view = na('construtor', tela('construtor', trilha({ items: [], total: 0, units: [] })))
    expect(view.queryByRole('tab') === null).toBe(true)
    expect(view.getByRole('heading', { level: 1, name: 'Criação de Jogos' })).toBeTruthy()
    expect(view.container.querySelectorAll('.kz-recado')).toHaveLength(1)
  })
})

describe('a janela da etapa', () => {
  test('curso, mapa de atividades e desafio no Explorador', () => {
    expect(janelaDaEtapa(etapa(2), 'explorador')).toMatchObject({
      plaquinha: 'Curso',
      frase: 'Uma frase',
      acao: 'Entrar no curso',
    })
    expect(janelaDaEtapa(etapa(2, { kind: 'library' }), 'explorador').acao).toBe('Abrir o mapa')
    expect(janelaDaEtapa(etapa(2, { done: true }), 'explorador').acao).toBe('Fazer de novo')
    expect(janelaDaEtapa(etapa(2), 'explorador', { desafioDa: 'Construtor' })).toMatchObject({
      plaquinha: 'Desafio',
      frase: 'É da faixa Construtor. Vale XP em dobro.',
      acao: 'Tentar o desafio',
    })
  })

  test('a Faísca só lê a frase; do Construtor em diante aparece quantas aulas tem', () => {
    expect(janelaDaEtapa(etapa(2), 'faisca')).toMatchObject({ plaquinha: null, conta: null })
    expect(janelaDaEtapa(etapa(2), 'construtor').conta).toBe('3 aulas')
    expect(contaDaEtapa(etapa(2, { lessons: { done: 1, total: 3 } }))).toBe('1 de 3 aulas')
    expect(janelaDaEtapa(etapa(2, { done: true }), 'inventor').acao).toBe('Rever o curso')
  })

  test('a etapa que ainda não abre responde ao toque, sem levar a lugar nenhum', () => {
    const fechada = etapa(2, { kind: 'activity', activity: null, title: 'Atividade nova' })
    const view = na(
      'explorador',
      tela('explorador', trilha({ items: [etapa(1), fechada], total: 2, units: [] })),
    )
    fireEvent.click(view.getByRole('button', { name: 'Ainda fechada: Atividade nova' }))
    const janela = within(screen.getByRole('dialog', { name: 'Atividade nova' }))
    expect(janela.queryByRole('link') === null).toBe(true)
    expect(janela.getByRole('button', { name: 'Ver outra etapa' })).toBeTruthy()
    expect(janela.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
  })

  test('tocar no selo abre a janela; com Ctrl, o navegador segue o endereço', () => {
    const view = na('faisca', tela('faisca'))
    const selo = view.getByRole('link', { name: /Curso 2$/ })
    fireEvent.click(selo, { ctrlKey: true })
    expect(screen.queryByRole('dialog') === null).toBe(true)
    fireEvent.click(selo)
    const janela = within(screen.getByRole('dialog', { name: 'Curso 2' }))
    expect(janela.getByRole('link').getAttribute('href')).toContain('/cursos/curso-2')
  })
})

describe('o baú da unidade', () => {
  const alvo = {
    trackId: TRACK,
    trackName: 'Criação de Jogos',
    unitId: U1,
    unitTitle: 'Primeiros passos',
    last: false,
  } as const
  const pronto = { state: 'pronto', xp: 80, coins: 15 } as const
  const fechado = { state: 'fechado', xp: 80, coins: 15 } as const
  /** No happy-dom a animação do ediSVG não carrega: a sacudida do desenho é que termina. */
  async function terminarASacudida(container: HTMLElement) {
    await waitFor(() => expect(container.querySelector('[data-sacode]') !== null).toBe(true))
    const arte = container.querySelector('[data-sacode]')
    if (arte) fireEvent.animationEnd(arte)
  }

  test('as palavras de cada estado; no Realizador, "Recompensa"', () => {
    expect(chestPrizeLine({ xp: 80, coins: 15 })).toBe('+80 XP e 15 moedas')
    expect(chestLabels(fechado, false)).toEqual({
      title: 'Baú da unidade',
      line: 'Abre quando a unidade terminar',
    })
    expect(chestLabels({ state: 'aberto', xp: 60, coins: 12 }, false)).toEqual({
      title: 'Baú aberto',
      line: '+60 XP e 12 moedas',
    })
    expect(chestLabels(pronto, true).title).toBe('Recompensa da unidade')
  })

  test('pronto: pede ao servidor uma vez só, espera a tampa e aí mostra o prêmio', async () => {
    const view = na('explorador', <BauDaUnidade alvo={alvo} chest={pronto} />)
    const abrir = view.getByRole('button', { name: /^Abrir: Baú da unidade/ })
    fireEvent.click(abrir)
    fireEvent.click(abrir)
    await terminarASacudida(view.container)
    expect(await screen.findByRole('dialog', { name: 'Baú aberto!' })).toBeTruthy()
    expect(screen.getByText('+80 XP')).toBeTruthy()
    expect(pedidos.map(({ url }) => url)).toEqual([BAU])
    expect(releituras).toBe(1)
    expect(view.container.querySelector('[data-chest-state="aberto"]') !== null).toBe(true)
  })

  test('o da última unidade no Realizador: "Trilha concluída", com o que a recompensa inclui', async () => {
    const view = na(
      'realizador',
      <BauDaUnidade alvo={{ ...alvo, unitId: U2, last: true }} chest={pronto} />,
    )
    fireEvent.click(view.getByRole('button', { name: /^Abrir: Recompensa da unidade/ }))
    await terminarASacudida(view.container)
    expect(await screen.findByRole('dialog', { name: 'Trilha concluída' })).toBeTruthy()
    expect(screen.getByText(/Inclui as recompensas dos módulos/)).toBeTruthy()
  })

  test('outra aba já abriu: fica aberto, sem festa', async () => {
    responder = () => Response.json({ xpAwarded: 0, coinsAwarded: 0 })
    const view = na('explorador', <BauDaUnidade alvo={alvo} chest={pronto} />)
    fireEvent.click(view.getByRole('button', { name: /^Abrir/ }))
    await terminarASacudida(view.container)
    await waitFor(() =>
      expect(view.container.querySelector('[data-chest-state="aberto"]') !== null).toBe(true),
    )
    expect(screen.queryByRole('dialog') === null).toBe(true)
  })

  test('o que falta: a conta, o próximo e as palavras', () => {
    const track = { id: 't', items: [etapa(1), etapa(2), etapa(3)] }
    const falta = faltaNaUnidade(track, { start: 0, count: 3 })
    if (!falta) throw new Error('faltava alguma coisa na unidade')
    expect(falta).toMatchObject({ quantos: 2, soCursos: true, proximo: { titulo: 'Curso 2' } })
    expect(frasesDoQueFalta(falta)).toEqual(['Faltam 2 cursos.', 'O próximo é “Curso 2”.'])
    expect(tituloDoQueFalta({ ...falta, quantos: 1 })).toBe('Falta 1 curso para abrir')
    expect(faltaNaUnidade(track, { start: 0, count: 1 })).toBeNull()
  })

  test.each([
    ['faisca', 'Falta 1 curso para abrir'],
    ['explorador', 'O baú abre quando a unidade terminar'],
    ['visionario', 'O baú abre quando a unidade terminar'],
    ['realizador', 'A recompensa chega ao concluir a unidade'],
  ] as const)('fechado em %s: o toque conta o que falta e leva até lá', (faixa, titulo) => {
    const falta = faltaNaUnidade({ id: TRACK, items: [etapa(1), etapa(2)] }, { start: 0, count: 2 })
    const view = na(faixa, <BauDaUnidade alvo={alvo} chest={fechado} falta={falta} />)
    fireEvent.click(view.getByRole('button', { name: 'Ver o que falta' }))
    const janela = within(screen.getByRole('dialog', { name: titulo }))
    expect(janela.getByRole('list', { name: '1 de 2 feitas' })).toBeTruthy()
    expect(janela.getByRole('link', { name: 'Continuar o curso' }).getAttribute('href')).toContain(
      '/cursos/curso-2',
    )
    expect(pedidos).toEqual([])
  })

  test('sem saber o que falta, o baú fechado não vira botão', () => {
    na('explorador', <BauDaUnidade alvo={alvo} chest={fechado} />)
    expect(screen.queryByRole('button', { name: /baú/i }) === null).toBe(true)
  })

  test('na Faísca a janela pergunta antes; o que não abriu tenta de novo ou chama um adulto', async () => {
    responder = () => Response.json({ error: { code: 'X', message: 'x' } }, { status: 503 })
    const view = na('faisca', <BauDaUnidade alvo={alvo} chest={pronto} />)
    fireEvent.click(view.getByRole('button', { name: /^Abrir/ }))
    expect(screen.getByRole('dialog', { name: 'O baú é seu!' })).toBeTruthy()
    expect(pedidos).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Abrir o baú' }))
    const falhou = within(await screen.findByRole('dialog', { name: 'O baú não abriu' }))
    expect(falhou.getByText('O prêmio continua lá dentro.')).toBeTruthy()
    expect(falhou.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
    responder = () => Response.json({ xpAwarded: 80, coinsAwarded: 15 })
    fireEvent.click(falhou.getByRole('button', { name: 'Tentar de novo' }))
    await terminarASacudida(view.container)
    expect(await screen.findByRole('dialog', { name: 'Olha o que tinha aqui!' })).toBeTruthy()
    expect(pedidos).toHaveLength(2)
  })

  test('só mostra "Abrindo o baú" quando a resposta demora', async () => {
    const espera = Promise.withResolvers<Response>()
    responder = () => espera.promise
    const view = na('explorador', <BauDaUnidade alvo={alvo} chest={pronto} />)
    fireEvent.click(view.getByRole('button', { name: /^Abrir/ }))
    expect(screen.queryByRole('dialog') === null).toBe(true)
    expect(await screen.findByRole('dialog', { name: 'Abrindo o baú' })).toBeTruthy()
    espera.resolve(Response.json({ xpAwarded: 80, coinsAwarded: 15 }))
    await terminarASacudida(view.container)
    expect(await screen.findByRole('dialog', { name: 'Baú aberto!' })).toBeTruthy()
  })
})

describe('o desafio', () => {
  test('o Explorador passa pela janela antes de entrar; as outras faixas vão direto', () => {
    const explorador = na('explorador', <Desafio {...dadosDoDesafio('explorador')} />)
    fireEvent.click(explorador.getByRole('link', { name: /O robô e a luz/ }))
    expect(screen.getByRole('dialog', { name: 'O robô e a luz' })).toBeTruthy()
    explorador.unmount()
    const construtor = na('construtor', <Desafio {...dadosDoDesafio('construtor')} />)
    const links = construtor
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href')?.startsWith('/cursos/'))
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) expect(link.getAttribute('href')).toContain('de=desafio')
    expect(construtor.container.querySelector('a[aria-haspopup="dialog"]') === null).toBe(true)
  })
})
