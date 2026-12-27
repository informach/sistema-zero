import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { AulaTrancada } from '../src/components/kids/aula/trancada'
import { EsperandoOMural } from '../src/components/kids/curso/esperando-o-mural'
import { CursoNaoAbre } from '../src/components/kids/curso/nao-abre'
import { FaltaMostrar } from '../src/components/kids/curso/no-mural'
import { Curso, type DadosDoCurso } from '../src/components/kids/curso/tela'
import {
  aulaTrancada,
  modulosDoCurso,
  oQueVaiAoMural,
  premiosDoCurso,
  quantosAparecem,
} from '../src/lib/curso'
import { prazoDeAcesso } from '../src/lib/prazo-de-acesso'
import type { StudyCourseDetailView } from '../src/lib/types'
import { dadosDoCurso } from './fixtures/jornada-dados'
import { naFaixa } from './support/plataforma'
import { ComRota } from './support/rota'

/** A página do curso, a mesma nas sete faixas e em todas as matérias. */
const fetchDeVerdade = globalThis.fetch
let pedidos: RequestInit[] = []
beforeEach(() => {
  pedidos = []
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    pedidos.push(init ?? {})
    return new Response('{}', { status: 503 })
  }) as unknown as typeof fetch
})
afterEach(() => {
  cleanup()
  globalThis.fetch = fetchDeVerdade
})

const na = (faixa: AgeBand, ui: ReactNode) =>
  render(<ComRota>{ui}</ComRota>, { wrapper: naFaixa(faixa) })
const curso = (faixa: AgeBand, cena: string, extra: Partial<DadosDoCurso> = {}) =>
  na(faixa, <Curso {...dadosDoCurso(faixa, cena)} {...extra} />)
const RAIZ = '/cursos/o-cofre-da-horta/aulas'

const aula = (id: string, completed: boolean, locked: boolean) => ({
  id,
  slug: id,
  title: `Aula ${id}`,
  sortOrder: 0,
  estimatedMinutes: 8,
  completed,
  locked,
})
const leitura = {
  continueLessonId: 'b',
  hasCertificate: true,
  modules: [
    {
      id: 'm1',
      title: 'Módulo',
      summary: null,
      sortOrder: 0,
      chest: { unlocked: false, claimed: false, xp: 20, coins: 15 },
      lessons: [aula('a', true, false), aula('b', false, false), aula('c', false, true)],
    },
    { id: 'vazio', title: 'Vazio', summary: null, sortOrder: 1, chest: null, lessons: [] },
    {
      id: 'm2',
      title: 'Módulo 2',
      summary: null,
      sortOrder: 2,
      chest: null,
      lessons: [aula('d', false, true)],
    },
  ],
} satisfies Pick<StudyCourseDetailView, 'continueLessonId' | 'hasCertificate' | 'modules'>

describe('a leitura do curso', () => {
  test('o estado de cada aula, a que vem antes e o módulo de agora; módulo vazio não conta', () => {
    const modulos = modulosDoCurso(leitura)
    expect(modulos.map((m) => [m.numero, m.titulo, m.feitas, m.deAgora])).toEqual([
      [1, 'Módulo', 1, true],
      [2, 'Módulo 2', 0, false],
    ])
    const aulas = modulos.flatMap((m) => m.aulas)
    expect(aulas.map((a) => a.estado)).toEqual(['feita', 'agora', 'trancada', 'trancada'])
    expect(aulas.map((a) => a.numero)).toEqual([1, 2, 3, 4])
    expect(aulas[3]?.anterior).toBe('Aula c')
    // A aula de retomada trancada não vira a de agora: vale a primeira aberta.
    const outra = modulosDoCurso({ ...leitura, continueLessonId: 'c' })
    expect(outra[0]?.aulas[1]?.estado).toBe('agora')
  })

  test('a animação enviada no Admin acompanha o módulo; referência estranha não vira arte', () => {
    const url = 'https://media.example.com/nave.edi-animation.json'
    const animacao = {
      format: 'edi-animation' as const,
      version: 1 as const,
      title: 'nave',
      url,
      bytes: 1234,
      sha256: 'a'.repeat(64),
      poster: { url: `${url}.png`, width: 512, height: 512, sha256: 'b'.repeat(64) },
    }
    const com = (animation: typeof animacao) =>
      modulosDoCurso({
        ...leitura,
        modules: leitura.modules.map((modulo) => ({ ...modulo, animation })),
      }).map((modulo) => modulo.animacao?.url)
    expect(com(animacao)).toEqual([url, url])
    for (const estranha of ['https://media.example.com/nave.svg', 'nave', 'javascript:alert(1)'])
      expect(com({ ...animacao, url: estranha })).toEqual([undefined, undefined])
  })

  test('a aula fechada diz qual a abre: a primeira antes dela que falta e já está aberta', () => {
    const modulos = modulosDoCurso(leitura)
    const { aula: fechada, antes } = aulaTrancada(modulos, 'd')
    expect([fechada?.numero, antes?.id]).toEqual([4, 'b'])
    expect(aulaTrancada(modulos, 'b').antes).toBeNull()
    expect(aulaTrancada(modulos, 'nao-existe')).toEqual({ aula: null, antes: null })
  })

  test('o que o curso dá: 10 XP por aula mais os baús, as moedas e o certificado', () => {
    expect(premiosDoCurso(leitura)).toEqual({ xp: 60, moedas: 15, certificado: true })
    expect(premiosDoCurso({ ...leitura, hasCertificate: undefined }).certificado).toBe(false)
  })

  test('a lista comprida sempre chega até a de agora', () => {
    expect(quantosAparecem(12, 6, 2)).toBe(6)
    expect(quantosAparecem(12, 6, 8)).toBe(9)
    expect(quantosAparecem(4, 6, -1)).toBe(4)
  })

  test('o prazo só aparece com data, e os últimos sete dias contam quantos faltam', () => {
    const fim = '2027-06-30T20:00:00Z'
    expect(prazoDeAcesso(fim, new Date('2026-12-25T12:00:00Z'))).toEqual({
      data: 'Este curso fica aberto até 30 de junho de 2027.',
      falta: null,
    })
    expect(prazoDeAcesso(fim, new Date('2027-06-27T12:00:00Z'))?.falta).toBe('Faltam 4 dias.')
    expect(prazoDeAcesso(fim, new Date('2027-06-30T12:00:00Z'))?.falta).toBe('Falta 1 dia.')
    expect(prazoDeAcesso('2027-07-01T03:00:00Z', new Date('2026-12-25T12:00:00Z'))?.data).toBe(
      'Este curso fica aberto até 30 de junho de 2027.',
    )
    expect(prazoDeAcesso(null)).toBeNull()
    expect(prazoDeAcesso('ontem')).toBeNull()
  })

  test('jogo nos cursos de jogos; sem a matéria, a palavra da faixa', () => {
    expect(oQueVaiAoMural('realizador', 'criacao-de-jogos')).toBe('jogo')
    expect(oQueVaiAoMural('faisca', 'computacao')).toBe('projeto')
    expect(oQueVaiAoMural('explorador', null)).toBe('jogo')
    expect(oQueVaiAoMural('arquiteto', null)).toBe('projeto')
  })
})

describe('a tela', () => {
  for (const faixa of AGE_BANDS)
    test(`${faixa}: um título, um botão amarelo que leva à aula de agora, e as trancadas sem link`, () => {
      const view = curso(faixa, 'cheia')
      expect(view.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
        'O cofre da horta',
      ])
      const amarelos = view.container.querySelectorAll('.kz-botao--seguir')
      expect(Array.from(amarelos, (b) => b.textContent)).toEqual(['Continuar'])
      const agora = amarelos[0]?.getAttribute('href') ?? ''
      expect(agora.startsWith(RAIZ)).toBe(true)
      const links = Array.from(view.container.querySelectorAll(`a[href^="${RAIZ}/"]`), (a) =>
        a.getAttribute('href'),
      )
      // Três feitas e a de agora (o botão e a linha dela). A quinta em diante ainda não abre.
      expect(new Set(links).size).toBe(4)
      expect(view.getByText('Este curso fica aberto até 30 de junho de 2027.')).toBeTruthy()
    })

  test('antes da primeira aula: "Começar", e no Inventor as trilhas para relembrar', () => {
    const view = curso('inventor', 'comeco')
    expect(view.container.querySelector('.kz-botao--seguir')?.textContent).toBe('Começar')
    expect(view.getByRole('heading', { name: 'Antes de começar' })).toBeTruthy()
    view.unmount()
    const construtor = curso('construtor', 'comeco')
    expect(construtor.queryByRole('heading', { name: 'Antes de começar' }) === null).toBe(true)
  })

  test('terminado: volta para a trilha e conta o que ganhou', () => {
    const view = curso('construtor', 'fim')
    const sair = view.container.querySelector('.kz-botao--seguir')
    expect(sair?.textContent).toBe('Voltar para a trilha')
    expect(view.getByText('Você terminou este curso!')).toBeTruthy()
    expect(view.getByRole('heading', { name: 'O que você ganhou' })).toBeTruthy()
    view.unmount()
    const faisca = curso('faisca', 'fim')
    expect(faisca.container.querySelector('.kz-botao--seguir')?.textContent).toBe(
      'Ver minha trilha',
    )
  })

  test('com vários módulos, só o de agora fica aberto e os do fim entram em "Ver mais"', () => {
    const view = curso('construtor', 'modulos')
    expect(view.getByText('Módulo 2 de 6')).toBeTruthy()
    expect(view.container.querySelectorAll('details[open]')).toHaveLength(0)
    expect(view.container.querySelectorAll('details')).toHaveLength(3)
    fireEvent.click(view.getByRole('button', { name: 'Ver mais 2 módulos' }))
    expect(view.container.querySelectorAll('details')).toHaveLength(5)
  })

  test('do Arquiteto em diante: Caminho ou Lista, a entrega e os materiais ao lado', async () => {
    const view = curso('arquiteto', 'cheia')
    expect(view.getByRole('heading', { name: 'Você vai entregar' })).toBeTruthy()
    expect(view.getByRole('heading', { name: 'Materiais' })).toBeTruthy()
    fireEvent.click(view.getByRole('tab', { name: 'Caminho' }))
    expect(view.container.querySelectorAll('.kz-parada-da-trilha')).toHaveLength(8)
    // O baú do módulo só abre pela trilha.
    expect(view.container.querySelector('[data-chest-state]') === null).toBe(true)
    await waitFor(() =>
      expect(view.queryByText(/não deu para guardar a escolha/) !== null).toBe(true),
    )
    expect(JSON.parse(String(pedidos[0]?.body))).toEqual({
      platform: { version: 1, trackView: 'path' },
    })
  })

  test('sem aulas, conta que elas estão chegando e leva à trilha', () => {
    const view = curso('faisca', 'preparando')
    expect(view.getByText('As aulas estão chegando')).toBeTruthy()
    expect(view.getByRole('link', { name: 'Ver minha trilha' })).toBeTruthy()
  })
})

describe('o Mural', () => {
  test('falta mostrar: abre a aula do projeto e avisa quando não deu para conferir', () => {
    const view = na(
      'construtor',
      <FaltaMostrar faixa="construtor" coisa="jogo" href={`${RAIZ}/x`} conferindo />,
    )
    expect(view.container.querySelector('#publicar') !== null).toBe(true)
    expect(view.getByRole('link', { name: 'Abrir o jogo' }).getAttribute('href')).toBe(`${RAIZ}/x`)
    expect(view.getByText(/Se você acabou de compartilhar/)).toBeTruthy()
  })

  test('esperando: o próximo passo é a trilha; sem Mural no plano, o link do Mural some', () => {
    const espera = (mural: string | null) =>
      na(
        'construtor',
        <EsperandoOMural
          faixa="construtor"
          coisa="jogo"
          confirmado={false}
          voltar={{ href: '/trilhas', label: 'Voltar para Aprender' }}
          mural={mural}
        />,
      )
    const com = espera('/mural-dos-criadores')
    expect(com.getByRole('link', { name: 'Abrir o Mural' })).toBeTruthy()
    expect(com.getByRole('link', { name: 'Pedir ajuda à equipe' }).getAttribute('href')).toBe(
      '/recados',
    )
    com.unmount()
    expect(espera(null).queryByRole('link', { name: 'Abrir o Mural' }) === null).toBe(true)
  })
})

test('o curso que não abre: criança chama um adulto; do Arquiteto em diante, Como fazer', () => {
  const abre = (faixa: AgeBand) =>
    na(faixa, <CursoNaoAbre voltar={{ href: '/trilhas', label: 'Voltar para Aprender' }} />)
  const explorador = abre('explorador')
  expect(
    explorador.getByRole('heading', { level: 1, name: 'Este curso ainda não abre para você' }),
  ).toBeTruthy()
  expect(explorador.getByRole('button', { name: 'Chamar um adulto' })).toBeTruthy()
  explorador.unmount()
  const arquiteto = abre('arquiteto')
  expect(arquiteto.getByRole('link', { name: 'Como fazer' })).toBeTruthy()
  expect(arquiteto.queryByRole('button', { name: 'Chamar um adulto' }) === null).toBe(true)
})

describe('a aula trancada', () => {
  const trancada = (faixa: AgeBand, comAntes = true) => {
    const view = na(
      faixa,
      <AulaTrancada
        curso={{ href: '/cursos/x', titulo: 'Guarda-estrelas', capa: null }}
        aula={{ numero: 2, titulo: 'A festa' }}
        antes={
          comAntes ? { numero: 1, titulo: 'Encostou, ganhou', href: '/cursos/x/aulas/1' } : null
        }
      />,
    )
    const botao = view.container.querySelector('.kz-botao--seguir')
    const visto = [
      view.container.querySelector('.kz-recado h2')?.textContent,
      botao?.textContent?.trim(),
      botao?.getAttribute('href'),
    ]
    expect(view.container.querySelectorAll('h1')).toHaveLength(1)
    view.unmount()
    return visto
  }

  test('quem precisa de um caminho curto vai direto para a aula que falta', () => {
    expect(trancada('faisca')).toEqual([
      'Antes, termine “Encostou, ganhou”',
      'Ir para a aula',
      '/cursos/x/aulas/1',
    ])
    expect(trancada('explorador')).toEqual([
      'A aula 2 abre quando você terminar a aula 1',
      'Voltar para a aula 1',
      '/cursos/x/aulas/1',
    ])
    for (const faixa of ['arquiteto', 'visionario', 'realizador'] as const)
      expect(trancada(faixa).slice(1)).toEqual(['Ir para a aula anterior', '/cursos/x/aulas/1'])
  })

  test('no Construtor e no Inventor, e sem saber qual falta, o botão volta ao curso', () => {
    for (const faixa of ['construtor', 'inventor'] as const)
      expect(trancada(faixa)).toEqual(['Aula trancada', 'Voltar ao curso', '/cursos/x'])
    for (const faixa of AGE_BANDS)
      expect(trancada(faixa, false).slice(1)).toEqual(['Voltar ao curso', '/cursos/x'])
  })
})

test('Faísca mostra seis cartões, permite ver todos e sempre inclui a aula atual', () => {
  const dados = dadosDoCurso('faisca', 'modulos')
  const view = curso('faisca', 'modulos')
  const aulas = () => view.getByRole('region', { name: 'As aulas' }).querySelectorAll('li')
  expect(aulas()).toHaveLength(6)
  fireEvent.click(view.getByRole('button', { name: 'Ver mais' }))
  expect(aulas()).toHaveLength(dados.course.progress.totalLessons)
  expect(view.queryByRole('button', { name: 'Ver mais' })).toBeNull()
  view.unmount()
  const avancado = curso('faisca', 'modulos', {
    course: {
      ...dados.course,
      modules: dados.course.modules.map((m, i) => ({
        ...m,
        lessons: m.lessons.map((l, j) => ({
          ...l,
          completed: i < 2,
          locked: i > 2 || (i === 2 && j > 0),
        })),
      })),
    },
  })
  expect(avancado.container.querySelector('li[aria-current="step"]')).toBeTruthy()
})
