import { describe, expect, test } from 'bun:test'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  AprenderFaisca,
  bolinhasVisiveis,
  corDaAreaFaisca,
  falaDoHeroi,
  outrasTrilhas,
  trilhaDoHeroi,
} from '../src/components/kids/faisca/faisca-aprender'
import { AprenderLista } from '../src/components/kids/faixa/aprender-faixa'
import { learningTrack, learningTrackItem, learningTracks } from './fixtures/learning-track'

/** O Aprender da Faísca, do canvas "Aprender da Faísca: análise e redesenho" (15/12/2026). */

const trilha = (id: string, name: string, done: number, total = 6, areaSlug = 'arte') =>
  ({
    ...learningTrack(),
    id,
    name,
    areaSlug,
    done,
    total,
    items: Array.from({ length: total }, (_, index) => ({
      ...learningTrackItem(index),
      id: `${id}-${index}`,
      title: `Etapa ${index + 1} de ${name}`,
      done: index < done,
    })),
  }) as LearnerTrackView

const visao = (official: LearnerTrackView[], comDesafio = true): LearnerTracksView => ({
  ...learningTracks('faisca'),
  official,
  review: [{ ...trilha('r', 'Desenhar e pintar', 3, 5), ageBand: 'faisca' }],
  challenges: comDesafio
    ? {
        band: 'explorador',
        items: [0, 1].map((index) => ({
          ...learningTrackItem(index),
          id: `d-${index}`,
          title: `Desafio ${index}`,
          done: false,
          trackId: 'd',
          trackName: 'Labirinto',
          trackAreaSlug: 'criacao-de-jogos',
        })),
      }
    : null,
})

const tipica = () =>
  visao([
    trilha('mat', 'Matemática', 0, 5, 'matematica'),
    trilha('jogos', 'Criação de Jogos', 2, 6, 'criacao-de-jogos'),
    trilha('arte', 'Arte', 4, 4, 'arte'),
    trilha('port', 'Língua Portuguesa', 1, 4, 'lingua-portuguesa'),
  ])

const render = (view: LearnerTracksView, pedidos?: string) =>
  renderToStaticMarkup(
    <AprenderLista
      look={{ kind: 'faixa', visual: 'faisca' }}
      band="faisca"
      view={view}
      catalog={null}
      paraFazer={pedidos ? <section id={pedidos}>pedidos</section> : null}
    />,
  )

/** Contraste WCAG de uma cor `#rrggbb` com o branco. */
function contrasteComBranco(hex: string): number {
  const canal = (i: number) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const l = 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5)
  return 1.05 / (l + 0.05)
}

describe('Aprender da Faísca', () => {
  test('a ordem do canvas: a trilha, os pedidos, Mais trilhas e o desafio por último', () => {
    const html = render(tipica(), 'os-pedidos')
    const pos = (texto: string) => html.indexOf(texto)
    // O herói é a trilha em andamento, com a próxima etapa como título.
    expect(pos('Etapa 3 de Criação de Jogos')).toBeGreaterThan(-1)
    expect(pos('Etapa 3 de Criação de Jogos')).toBeLessThan(pos('os-pedidos'))
    expect(pos('os-pedidos')).toBeLessThan(pos('Mais trilhas'))
    expect(pos('Mais trilhas')).toBeLessThan(pos('Quer um desafio?'))
    expect(html).toContain('Labirinto: um desafio dos maiores.')
  })

  test('um só botão amarelo; sem faixa, XP, barra de etapas nem "Para relembrar"', () => {
    const html = render(tipica())
    expect(html.match(/fx-botao--amarelo/g)?.length).toBe(1)
    for (const fora of ['XP', 'faixa', 'Faixa', 'Para relembrar', 'de 6 etapas', 'progressbar'])
      expect([fora, html.includes(fora)]).toEqual([fora, false])
    // O botão vai direto à próxima etapa; "Ver o caminho" abre o mapa da trilha.
    expect(html).toContain('Continuar')
    expect(html).toMatch(/href="\/trilhas\/jogos"[^>]*>.*?Ver o caminho/)
  })

  test('nenhum Ouvir dentro de link e cada trilha é um link só', () => {
    const html = render(tipica())
    expect(/<a [^>]*>(?:(?!<\/a>).)*<button/s.test(html)).toBe(false)
    for (const id of ['mat', 'arte', 'port'])
      expect([id, html.match(new RegExp(`href="/trilhas/${id}"`, 'g'))?.length]).toEqual([id, 1])
  })

  test('as terminadas vão para o fim de Mais trilhas, com "Você terminou!"', () => {
    const html = render(tipica())
    expect(html.indexOf('Língua Portuguesa')).toBeLessThan(html.indexOf('href="/trilhas/arte"'))
    expect(html).toContain('Você terminou!')
    expect(outrasTrilhas(tipica(), trilhaDoHeroi(tipica())).map((t) => t.id)).toEqual([
      'mat',
      'port',
      'arte',
    ])
  })

  test('a trilha do herói: em andamento, a principal que falta, a primeira que falta, ou a feita', () => {
    expect(trilhaDoHeroi(tipica())?.id).toBe('jogos')
    const semAndamento = visao([
      trilha('a', 'A', 0, 3, 'arte'),
      trilha('j', 'Jogos', 0, 3, 'criacao-de-jogos'),
    ])
    expect(trilhaDoHeroi(semAndamento)?.id).toBe('j')
    const principalFeita = visao([
      trilha('j', 'Jogos', 3, 3, 'criacao-de-jogos'),
      trilha('a', 'A', 0, 3, 'arte'),
    ])
    expect(trilhaDoHeroi(principalFeita)?.id).toBe('a')
    const tudoFeito = visao([trilha('j', 'Jogos', 3, 3, 'criacao-de-jogos')])
    expect(trilhaDoHeroi(tudoFeito)?.id).toBe('j')
    expect(trilhaDoHeroi(visao([]))).toBeNull()
  })

  test('o Zappy fala pela situação; a trilha feita comemora e o botão diz "Rever"', () => {
    expect(falaDoHeroi(trilha('x', 'X', 0, 3))).toBe('Vamos começar?')
    expect(falaDoHeroi(trilha('x', 'X', 1, 3))).toBe('Vamos continuar a trilha?')
    expect(falaDoHeroi(trilha('x', 'X', 3, 3))).toBe('Você terminou a trilha!')
    const html = render(visao([trilha('j', 'Jogos', 3, 3, 'criacao-de-jogos')], false))
    expect(html).toContain('Você terminou a trilha!')
    expect(html).toContain('Rever')
  })

  test('as bolinhas: todas até 8; numa trilha maior, 7 em volta da etapa atual', () => {
    expect(bolinhasVisiveis(2, 6)).toEqual([0, 1, 2, 3, 4, 5])
    expect(bolinhasVisiveis(0, 12)).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(bolinhasVisiveis(5, 12)).toEqual([3, 4, 5, 6, 7, 8, 9])
    expect(bolinhasVisiveis(11, 12)).toEqual([5, 6, 7, 8, 9, 10, 11])
  })

  test('sem trilhas: o Zappy dormindo e o caminho para o Criar', () => {
    const html = render(visao([], false))
    expect(html).toContain('Logo chegam trilhas novas')
    expect(html).toContain('href="/criar"')
    expect(html).not.toContain('Mais trilhas')
  })

  test('as cores das áreas passam AA com branco e não repetem o verde do Aprender', () => {
    const areas = [
      'criacao-de-jogos',
      'computacao',
      'matematica',
      'lingua-portuguesa',
      'ciencias',
      'arte',
      'emocoes-e-convivencia',
    ]
    const cores = areas.map(corDaAreaFaisca)
    expect(new Set(cores).size).toBe(areas.length)
    for (const [area, cor] of areas.map((a, i) => [a, cores[i] ?? ''] as const)) {
      expect([area, contrasteComBranco(cor) >= 4.5]).toEqual([area, true])
      expect([area, cor === '#0b7a54']).toEqual([area, false])
    }
  })

  test('as outras faixas não usam a página da Faísca', () => {
    const html = renderToStaticMarkup(
      <AprenderLista
        look={{ kind: 'faixa', visual: 'explorador' }}
        band="explorador"
        view={tipica()}
        catalog={null}
      />,
    )
    expect(html).not.toContain('Mais trilhas')
    expect(html).toContain('Outras trilhas')
    // A página da Faísca existe sozinha também.
    expect(renderToStaticMarkup(<AprenderFaisca view={tipica()} catalog={null} />)).toContain(
      'Mais trilhas',
    )
  })
})
