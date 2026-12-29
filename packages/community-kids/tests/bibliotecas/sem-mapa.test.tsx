import { afterAll, afterEach, describe, expect, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { LibraryActivities } from '../../src/app/(app)/bibliotecas/[libraryId]/library-activities'
import { adiantar, oQueJaFez, pedir } from '../../src/components/kids/bibliotecas/adiantado'
import { BibliotecaComMapa } from '../../src/components/kids/bibliotecas/biblioteca-com-mapa'
import { lerDesenho } from '../../src/components/kids/bibliotecas/desenho'
import { useEdicaoDoMapa } from '../../src/components/kids/bibliotecas/edicao-do-mapa'
import { useEstrelas } from '../../src/components/kids/bibliotecas/estrelas'
import { Laboratorios } from '../../src/components/kids/bibliotecas/ilha-do-laboratorio'
import {
  fraseDaNovidade,
  ListaDeAvaliacoes,
} from '../../src/components/kids/bibliotecas/lista-de-avaliacoes'
import { naFaixa } from '../support/plataforma'
import { fingirNavegacao } from '../support/rota'

await fingirNavegacao({
  usePathname: () => '/bibliotecas/b',
  useRouter: () => ({ push() {}, refresh() {}, back() {} }),
})

/** A biblioteca sem mapa (cartões, vazia, não veio) e a página dos simulados. */
const LIB = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d'
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const original = globalThis.fetch
const responder = (como: (url: string) => Response) => {
  globalThis.fetch = Object.assign(
    async (entrada: Parameters<typeof fetch>[0]) =>
      como(entrada instanceof Request ? entrada.url : String(entrada)),
    { preconnect: original.preconnect },
  )
}
afterEach(cleanup)
afterAll(() => {
  globalThis.fetch = original
})

const biblioteca = (faixa: AgeBand) =>
  render(<LibraryActivities libraryId={LIB} subjectKey="ana" comAvaliacoes />, {
    wrapper: naFaixa(faixa),
  })
const pagina = (items: readonly unknown[]) =>
  Response.json({ items, hasMore: false, nextCursor: null })
const atividade = (n: number, title: string) => ({
  activityId: id(n),
  revisionId: id(n + 50),
  number: 1,
  title,
  publishedAt: '2026-12-25T00:00:00.000Z',
  variants: [],
  levels: null,
  learningArea: 'matematica',
})
const prova = {
  activityId: id(1),
  revisionId: id(51),
  variantId: id(61),
  libraryId: LIB,
  title: 'Avaliação reservada · Canguru E · 5º–6º anos',
  mode: 'exam',
  items: 24,
  skillCount: 3,
  estimatedMinutes: 100,
  novelty: 'practice',
}

test('a espera do quadro não gasta a leitura da ilha antes de receber os jogos', async () => {
  const missoes = [1, 2, 3].map((n) => ({
    activityId: id(n),
    title: `Laboratório ${n} · Arquivos`,
    href: '/bibliotecas/' + id(n),
  }))
  const chamadas: string[] = []
  responder((url) => {
    chamadas.push(url)
    // Não deixar uma resposta de histórico no cache compartilhado da arte pública.
    if (url.startsWith('/mapas/')) return new Response(null, { status: 503 })
    return Response.json([])
  })
  const sair = adiantar(LIB, Promise.resolve(Response.json([])))
  const mapa = { faixa: 'faisca', materia: 'computacao', nivel: 'intermediario' } as const
  try {
    const espera = render(
      <Laboratorios.Provider value={missoes}>
        <BibliotecaComMapa
          libraryId={LIB}
          {...mapa}
          jogos={null}
          voltar={{ href: '/bibliotecas', label: 'Voltar' }}
          abrir={() => ({ onClick() {} })}
        />
      </Laboratorios.Provider>,
      { wrapper: naFaixa('faisca') },
    )
    espera.unmount()
    // A arte carrega mesmo após desmontar. Aguarde a promessa compartilhada antes que
    // o próximo teste substitua o fetch do SVG pelo do acervo.
    await lerDesenho(mapa).catch(() => undefined)
    await pedir(oQueJaFez.daIlha(LIB))
    expect(chamadas.filter((url) => url.includes('/tentativas'))).toHaveLength(0)
  } finally {
    sair()
  }
})

describe('a biblioteca sem mapa', () => {
  test('um documento descartado renova acervo e progresso juntos até no link avulso', async () => {
    const chamadas: string[] = []
    responder((url) => {
      chamadas.push(url)
      return Response.json({
        page: { items: [atividade(2, 'Acervo atual')], hasMore: false, nextCursor: null },
        progress: [],
      })
    })
    render(
      <LibraryActivities
        libraryId={LIB}
        subjectKey="ana"
        primeiraLeitura={{
          libraryId: LIB,
          subjectKey: 'ana',
          sessionId: 'sessao-anterior',
          dados: Promise.resolve(null),
        }}
      />,
      { wrapper: naFaixa('construtor') },
    )
    await waitFor(() => expect(chamadas.length).toBeGreaterThan(0))
    expect(chamadas).toHaveLength(1)
    expect(chamadas[0]).toContain(`/acervo/${LIB}?`)
    expect(chamadas[0]).toContain('withProgress=true')
    await screen.findByRole('heading', { level: 2, name: 'Acervo atual' })
  })

  test('ao vencer a leitura, o link avulso recupera mapa e indicador de simulados em um GET', async () => {
    const chamadas: string[] = []
    responder((url) => {
      chamadas.push(url)
      return Response.json({
        page: { items: [atividade(2, 'Acervo atual')], hasMore: false, nextCursor: null },
        progress: [],
        hasAssessments: true,
      })
    })
    render(
      <LibraryActivities
        libraryId={LIB}
        subjectKey="ana"
        comAvaliacoes
        primeiraLeitura={{
          libraryId: LIB,
          subjectKey: 'ana',
          sessionId: 'sessao-anterior',
          dados: Promise.resolve(null),
        }}
      />,
      { wrapper: naFaixa('construtor') },
    )
    await screen.findByRole('heading', { level: 2, name: 'Acervo atual' })
    await screen.findByRole('link', { name: 'Simulados' })
    expect(chamadas).toHaveLength(1)
    expect(chamadas[0]).toContain('withProgress=true&withAssessmentHint=true')
  })

  test('os cartões têm o nome da matéria no alto e botões brancos; a prova ganha a página dela', async () => {
    responder((url) =>
      url.includes('/acervo/')
        ? pagina([atividade(1, 'Canguru P · 3º–4º anos'), atividade(2, 'Mirim 1 · 1ª fase')])
        : url.includes('/avaliacoes')
          ? Response.json({ items: [prova], next: null })
          : new Response('', { status: 503 }),
    )
    biblioteca('construtor')
    await screen.findByRole('heading', { level: 1, name: 'Matemática' })
    expect(screen.getByRole('heading', { level: 2, name: 'Canguru P' })).toBeDefined()
    const ver = screen.getAllByRole('link', { name: /^Ver a atividade: / })
    expect(ver).toHaveLength(2)
    expect(document.querySelectorAll('.kz-botao--seguir')).toHaveLength(0)
    const avaliacoes = await screen.findByRole('link', { name: 'Simulados' })
    expect(avaliacoes.getAttribute('href')).toBe(`/bibliotecas/${LIB}/avaliacoes`)
    // As tentativas não vieram: nenhuma estrela, em vez de estrelas apagadas.
    expect(screen.queryAllByRole('img', { name: /estrelas/ })).toHaveLength(0)
  })

  test('o nível aparece na atividade de um assunto, e nunca no cartão de uma prova', async () => {
    const classificada = (n: number, titulo: string, topic: string) => ({
      ...atividade(n, titulo),
      ageBand: 'construtor',
      pedagogicalClassifications: [
        {
          ageBand: 'construtor',
          topic,
          difficulty: { from: 'basic', to: 'advanced' },
          status: 'reviewed',
          objective: 'Resolver e conferir a conta.',
          prerequisites: ['Somar até cem.'],
          supports: ['Desenho antes da conta.'],
          rubricVersion: 1,
        },
      ],
    })
    responder((url) =>
      url.includes('/acervo/')
        ? pagina([
            classificada(1, 'Mirim 2 · 1ª fase', 'Decimal'),
            classificada(2, 'Contar pares', 'Contagem'),
          ])
        : new Response('', { status: 503 }),
    )
    biblioteca('construtor')
    await screen.findByRole('heading', { level: 2, name: 'Contar pares' })
    expect(screen.getAllByText(/^Contagem: /)).toHaveLength(1)
    expect(screen.queryAllByText(/^Decimal: /)).toHaveLength(0)
  })

  test('o que a criança já fez e os simulados saem junto com o acervo, uma vez cada', async () => {
    const pedidos: string[] = []
    let chegar = (_: Response) => {}
    globalThis.fetch = Object.assign(
      async (entrada: Parameters<typeof fetch>[0]) => {
        const url = entrada instanceof Request ? entrada.url : String(entrada)
        pedidos.push(url.replace(/^.*\/api\/bibliotecas\//, '').replace(/[?/].*$/, ''))
        if (url.includes('/acervo/')) return new Promise<Response>((ok) => (chegar = ok))
        return url.includes('/tentativas')
          ? Response.json([
              {
                attemptId: id(90),
                activityId: id(1),
                libraryId: LIB,
                activityTitle: 'Mirim 1',
                state: 'completed',
                sharedSessionId: null,
                updatedAt: '2026-12-25T00:00:00.000Z',
              },
            ])
          : new Response('', { status: 503 })
      },
      { preconnect: original.preconnect },
    )
    biblioteca('explorador')
    expect([...pedidos].sort()).toEqual(['acervo', 'avaliacoes', 'tentativas'])
    chegar(pagina([atividade(1, 'Mirim 1')]))
    await screen.findByRole('img', { name: /3 de 3|3 estrelas/ })
    expect(pedidos).toHaveLength(3)
  })

  test('vazia, cada faixa tem a sua frase e o caminho da trilha', async () => {
    responder(() => pagina([]))
    for (const [faixa, titulo] of [
      ['faisca', 'As brincadeiras estão chegando'],
      ['explorador', 'Ainda não tem atividade aqui'],
      ['arquiteto', 'Nenhuma atividade publicada ainda'],
    ] as const) {
      biblioteca(faixa)
      await screen.findByRole('heading', { name: titulo })
      const trilha = screen.getByRole('link', { name: 'Ver minha trilha' })
      expect(trilha.getAttribute('href')).toBe('/trilhas')
      cleanup()
    }
  })

  test('quando não vem, diz que as estrelas estão guardadas e tenta de novo', async () => {
    let vezes = 0
    responder((url) => {
      if (!url.includes('/acervo/')) return new Response('', { status: 503 })
      vezes += 1
      return vezes === 1 ? new Response('', { status: 503 }) : pagina([atividade(1, 'Mirim 1')])
    })
    biblioteca('explorador')
    await screen.findByText('Suas estrelas estão guardadas.')
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await screen.findByRole('heading', { name: 'Mirim 1' })
  })
})

describe('diagnósticos e simulados', () => {
  test('Faísca mostra só os cartões liberados e conserva a revisão e a biblioteca', async () => {
    responder(() =>
      Response.json({
        items: [{ ...prova, title: 'Avaliação reservada · Educação financeira' }],
        next: null,
      }),
    )
    render(<ListaDeAvaliacoes libraryId={LIB} subjectKey="ana" />, { wrapper: naFaixa('faisca') })
    const comecar = await screen.findByRole('link', { name: 'Começar: Educação financeira' })
    expect(comecar.getAttribute('href')).toBe(
      `/bibliotecas/atividade/${id(1)}?revisao=${id(51)}&biblioteca=${LIB}`,
    )
    expect(screen.queryByRole('link', { name: 'Começar: Matemática' })).toBeNull()
    expect(screen.getByText('Sem pressa. Pode errar, eu ajudo!')).toBeDefined()
  })

  test('a linha diz quantas questões, quanto tempo e se já viu os problemas', async () => {
    responder(() => Response.json({ items: [prova], next: null }))
    render(<ListaDeAvaliacoes libraryId={LIB} subjectKey="ana" />, { wrapper: naFaixa('inventor') })
    await screen.findByText('Canguru E · 5º–6º anos')
    expect(
      screen.getByText(
        '24 questões, 100 minutos previstos. Você já viu estes problemas. Vale como treino.',
      ),
    ).toBeDefined()
    const ver = screen.getByRole('link', { name: 'Ver a atividade: Canguru E · 5º–6º anos' })
    expect(ver.getAttribute('href')).toBe(
      `/bibliotecas/atividade/${id(1)}?revisao=${id(51)}&biblioteca=${LIB}`,
    )
  })

  test('sem nenhum, um recado e a volta para a biblioteca', async () => {
    responder(() => Response.json({ items: [], next: null }))
    render(<ListaDeAvaliacoes libraryId={LIB} subjectKey="ana" />, { wrapper: naFaixa('inventor') })
    await screen.findByRole('heading', { name: 'Ainda não tem diagnóstico nem simulado aqui' })
    expect(
      screen.getByRole('link', { name: 'Voltar para a biblioteca' }).getAttribute('href'),
    ).toBe(`/bibliotecas/${LIB}`)
  })

  test('se é novidade, na fala de cada faixa', () => {
    expect(fraseDaNovidade('fresh', 'faisca')).toBe('Você ainda não viu estas perguntas.')
    expect(fraseDaNovidade('fresh', 'realizador')).toBe('Problemas que você ainda não viu.')
    expect(fraseDaNovidade('mixed', 'inventor')).toBe('Alguns problemas você já viu.')
    expect(fraseDaNovidade('mixed', 'visionario')).toContain('Compare os resultados com cuidado.')
  })
})

test('a adaptação ao celular não repete o progresso da mesma edição, mas uma revisão nova consulta de novo', async () => {
  let leituras = 0
  responder(() => {
    leituras++
    return Response.json([])
  })
  const itens = [atividade(1, 'Ilha')]
  const { result, rerender, unmount } = renderHook(
    (items: typeof itens) => useEstrelas(LIB, items),
    { initialProps: itens },
  )
  await waitFor(() => expect(result.current).not.toBeNull())
  rerender(itens.map((item) => ({ ...item })))
  expect(leituras).toBe(1)
  rerender(itens.map((item) => ({ ...item, revisionId: id(100) })))
  await waitFor(() => expect(leituras).toBe(2))
  unmount()
  renderHook(() => useEstrelas(LIB, itens))
  await waitFor(() => expect(leituras).toBe(3))
})

test('o quadro de Computação conserva a mesma edição só com variantes, estado e ordem iguais', () => {
  const itens = [1, 2].map((n) => ({
    ...atividade(n, 'Jogo'),
    variants: [{ id: id(10 + n) }],
    done: false,
  }))
  const { result, rerender } = renderHook((lista: typeof itens) => useEdicaoDoMapa(lista), {
    initialProps: itens,
  })
  const original = result.current
  rerender(structuredClone(itens))
  expect(result.current).toBe(original)
  rerender(itens.map((i) => ({ ...i, done: true })))
  expect(result.current).not.toBe(original)
  rerender(itens.map((i) => ({ ...i, variants: [{ id: id(30) }] })))
  expect(result.current).not.toBe(original)
  rerender([...itens].reverse())
  expect(result.current).not.toBe(original)
})
