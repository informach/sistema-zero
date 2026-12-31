import { afterEach, describe, expect, mock, test } from 'bun:test'
import type {
  ActivityMediationGuide,
  GuardianActivitySuggestion,
} from '@sistemazero/core/activity-guidance'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { act } from 'react'
import { parentDashboardFixture } from '../../core/tests/fixtures/parent-dashboard'
import { GuideContent } from '../src/components/familia/learn/libraries/guide-panel'
import { LibrariesClient } from '../src/components/familia/learn/libraries/libraries-client'
import {
  chosenLibraryChild,
  demoHref,
  libraryChildHref,
  libraryErrorMessage,
  openSuggestionFor,
  suggestionAuthorLabel,
  suggestionDayLabel,
  suggestionProgressLabel,
  uuidParam,
} from '../src/lib/activity-libraries'

/**
 * Aprender › Bibliotecas de atividades (proposta Família, Etapa 3): escolher o filho, consultar o
 * catálogo, ler o guia de mediação e sugerir uma atividade sem entrar na conta da criança.
 */
const VIEWER = '99999999-aaaa-4999-8999-999999999999'
const THEO = { id: '11111111-aaaa-4111-8111-111111111111', name: 'Theo' }
const LIA = { id: '22222222-aaaa-4222-8222-222222222222', name: 'Lia' }
const LIBRARY = '33333333-aaaa-4333-8333-333333333333'
const ACTIVITY = '44444444-aaaa-4444-8444-444444444444'
const REVISION = '55555555-aaaa-4555-8555-555555555555'
const VARIANT = '66666666-aaaa-4666-8666-666666666666'
const SUGGESTION = '77777777-aaaa-4777-8777-777777777777'

const suggestion: GuardianActivitySuggestion = {
  suggestionId: SUGGESTION,
  profileId: THEO.id,
  libraryId: LIBRARY,
  activityId: ACTIVITY,
  revisionId: REVISION,
  variantId: null,
  activityTitle: 'Jogo de treino',
  state: 'open',
  progress: 'in_progress',
  mine: true,
  suggestedAt: '2026-12-03T15:00:00.000Z',
}

const guide: ActivityMediationGuide = {
  libraryId: LIBRARY,
  activityId: ACTIVITY,
  revisionId: REVISION,
  title: 'Jogo de treino',
  description: 'A criança monta a regra principal e depois joga.',
  objectives: ['Escolher a regra que faz o ponto'],
  criteria: [
    {
      statement: 'O jogo conta ponto pela regra escolhida',
      scope: 'artifact',
      requiresAuthorialChange: true,
    },
  ],
  curricularReferences: [{ framework: 'BNCC', code: 'EF15CO01', practice: 'building' }],
  startingInstructions: 'Abra o Estúdio junto com a criança.',
  playtestProcedure: ['Peça para ela jogar uma partida e contar o que mudou'],
  hasHomeGuideDocument: false,
  variants: [
    {
      variantId: VARIANT,
      title: 'Completar a regra',
      format: 'complete',
      tool: 'studio',
      devices: ['desktop', 'tablet'],
      estimatedMinutes: 20,
      authorialContribution: 'A regra do ponto',
      requiredChanges: ['Trocar o número de pontos'],
      prerequisites: [],
      supports: ['Cartões de bloco'],
      alternatives: [],
      steps: [{ title: 'Ver o jogo', kind: 'project' }],
    },
  ],
  record: null,
}

describe('regras puras das bibliotecas', () => {
  test('a criança escolhida só vale se for da família; sem escolha, a primeira', () => {
    expect(chosenLibraryChild([THEO, LIA], LIA.id)).toEqual(LIA)
    expect(chosenLibraryChild([THEO, LIA], 'outra')).toEqual(THEO)
    expect(chosenLibraryChild([THEO, LIA], null)).toEqual(THEO)
    expect(chosenLibraryChild([], THEO.id)).toBeNull()
    expect(libraryChildHref('/aprender/bibliotecas', LIA.id)).toBe(
      `/aprender/bibliotecas?crianca=${LIA.id}`,
    )
  })

  test('experimentar como adulto: endereço com a criança e a revisão; só uuid passa', () => {
    expect(
      demoHref('/aprender/bibliotecas/experimentar', { childId: THEO.id, revisionId: REVISION }),
    ).toBe(`/aprender/bibliotecas/experimentar?crianca=${THEO.id}&revisao=${REVISION}`)
    expect(demoHref('/x', { childId: THEO.id, revisionId: REVISION, variantId: VARIANT })).toBe(
      `/x?crianca=${THEO.id}&revisao=${REVISION}&variante=${VARIANT}`,
    )
    expect(uuidParam(REVISION.toUpperCase())).toBe(REVISION)
    expect(uuidParam('nao-e-uuid')).toBeNull()
    expect(uuidParam([REVISION, VARIANT])).toBeNull()
    expect(uuidParam(undefined)).toBeNull()
  })

  test('andamento, autoria e sugestão aberta', () => {
    expect(suggestionProgressLabel('not_started')).toBe('Ainda não começou')
    expect(suggestionProgressLabel('in_progress')).toBe('Começou')
    expect(suggestionProgressLabel('completed')).toBe('Concluiu')
    expect(suggestionAuthorLabel(suggestion)).toBe('Você sugeriu')
    expect(suggestionAuthorLabel({ ...suggestion, mine: false })).toBe(
      'Sugerida pelo outro responsável',
    )
    expect(openSuggestionFor([suggestion], ACTIVITY)).toEqual(suggestion)
    expect(openSuggestionFor([{ ...suggestion, state: 'withdrawn' }], ACTIVITY)).toBeNull()
    expect(openSuggestionFor(null, ACTIVITY)).toBeNull()
  })

  test('o dia é o civil de São Paulo, com o ano só fora do corrente', () => {
    const now = new Date('2026-12-05T12:00:00.000Z')
    expect(suggestionDayLabel('2026-12-04T02:00:00.000Z', now)).toBe('3 de dez.')
    expect(suggestionDayLabel('2025-12-03T15:00:00.000Z', now)).toBe('3 de dez. de 2025')
  })

  test('a frase da recusa nunca mostra erro técnico', () => {
    expect(libraryErrorMessage(404, null)).toBe('Não encontramos isto para esta criança.')
    expect(libraryErrorMessage(410, null)).toBe('Esta atividade saiu da biblioteca.')
    expect(libraryErrorMessage(429, null)).toContain('Espere um pouco')
    expect(
      libraryErrorMessage(409, { error: { message: 'Esta atividade já foi sugerida.' } }),
    ).toBe('Esta atividade já foi sugerida.')
    expect(libraryErrorMessage(400, { error: { message: '{"issues":[]}' } })).toBe(
      'Não deu para falar com a plataforma agora. Tente de novo.',
    )
    expect(libraryErrorMessage(503, { error: { message: 'Fora do ar.' } })).toBe(
      'Não deu para falar com a plataforma agora. Tente de novo.',
    )
  })
})

describe('o guia de mediação', () => {
  test('mostra objetivo, versão para casa, como acompanhar e o que conta como feito', () => {
    render(<GuideContent guide={guide} />)
    expect(screen.getByText('Escolher a regra que faz o ponto')).toBeTruthy()
    expect(screen.getByText('Completar a regra')).toBeTruthy()
    expect(screen.getByText(/Completar · Estúdio · cerca de 20 min/)).toBeTruthy()
    expect(screen.getByText(/Computador, Tablet/)).toBeTruthy()
    expect(screen.getByText('A regra do ponto')).toBeTruthy()
    expect(screen.getByText('Peça para ela jogar uma partida e contar o que mudou')).toBeTruthy()
    expect(screen.getByText('O jogo conta ponto pela regra escolhida')).toBeTruthy()
    expect(screen.getByText(/Exercitado ao construir: BNCC EF15CO01/)).toBeTruthy()
    expect(screen.getByText(/não é tarefa obrigatória/)).toBeTruthy()
    expect(screen.queryByLabelText('Ficha da atividade') === null).toBe(true)
  })

  test('mostra o guia inline e a prática do desafio sem pressupor projeto ou Estúdio', () => {
    render(
      <GuideContent
        guide={{
          ...guide,
          homeGuidance: ['Deixe a criança experimentar e contar como escolheu a ordem.'],
          playtestProcedure: [],
          variants: [
            {
              variantId: VARIANT,
              title: 'Organizar uma criação',
              modality: 'interactive',
              format: 'solve',
              tool: null,
              devices: ['desktop', 'tablet'],
              estimatedMinutes: 10,
              authorialContribution: 'Planejar e revisar uma sequência de ações.',
              requiredChanges: [],
              prerequisites: [],
              supports: [],
              alternatives: [],
              steps: [{ title: 'Organizar os passos', kind: 'interactive' }],
            },
          ],
        }}
      />,
    )
    expect(screen.getByText('Como mediar este desafio')).toBeTruthy()
    expect(
      screen.getByText('Deixe a criança experimentar e contar como escolheu a ordem.'),
    ).toBeTruthy()
    expect(
      screen.getByText(/Resolver um desafio · Desafio interativo · cerca de 10 min/),
    ).toBeTruthy()
    expect(screen.getByText('O que a criança pratica')).toBeTruthy()
    expect(screen.getByText('Planejar e revisar uma sequência de ações.')).toBeTruthy()
    expect(screen.queryByText('O que a criança constrói') === null).toBe(true)
  })

  test('com ficha: nível com a referência BNCC, idade como sugestão, áreas e códigos separados', () => {
    render(
      <GuideContent
        guide={{
          ...guide,
          curricularReferences: [
            { framework: 'BNCC', code: 'EI03CO01', practice: 'playing' },
            { framework: 'BNCC', code: 'EF15CO01', practice: 'building' },
            { framework: 'BNCC', code: 'EF01MA10', practice: null },
          ],
          record: {
            levels: {
              from: 0,
              to: 1,
              label: 'Níveis 0 a 1',
              bnccReference: 'Educação Infantil a 1º ano',
            },
            suggestedAges: { from: 5, to: 7, label: '5 a 7 anos' },
            areas: [
              {
                id: 'pc-padroes-classificacao',
                label: 'Padrões e classificação',
                subject: 'computational_thinking',
                subjectLabel: 'Pensamento Computacional',
                primary: true,
              },
              {
                id: 'ma-padroes-igualdade',
                label: 'Padrões, sequências e igualdade',
                subject: 'mathematics',
                subjectLabel: 'Matemática',
                primary: false,
              },
            ],
          },
        }}
      />,
    )
    expect(screen.getByLabelText('Ficha da atividade')).toBeTruthy()
    expect(screen.getByText('Níveis 0 a 1')).toBeTruthy()
    expect(screen.getByText('Referência BNCC: Educação Infantil a 1º ano')).toBeTruthy()
    expect(screen.getByText('Idade sugerida: 5 a 7 anos')).toBeTruthy()
    expect(screen.getByText(/Idade é sugestão/)).toBeTruthy()
    expect(
      screen.getByText(
        'Padrões e classificação (Pensamento Computacional, principal) · Padrões, sequências e igualdade (Matemática)',
      ),
    ).toBeTruthy()
    expect(screen.getByText('Praticado ao jogar: BNCC EI03CO01')).toBeTruthy()
    expect(screen.getByText('Exercitado ao construir: BNCC EF15CO01')).toBeTruthy()
    expect(screen.getByText('Referências: BNCC EF01MA10')).toBeTruthy()
  })
})

const originalFetch = globalThis.fetch
type Call = { path: string; method: string; body: unknown }
let calls: Call[] = []

function install(options: {
  suggestions?: GuardianActivitySuggestion[]
  libraries?: boolean
  emptyPages?: number
  repeatCursor?: boolean
  /** Os campos do lote 4 (Mesa da família): como a família tem a biblioteca e a ficha. */
  mesa?: boolean
}) {
  calls = []
  let pages = 0
  let list = options.suggestions ?? []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      const method = init?.method ?? 'GET'
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : null
      calls.push({ path, method, body })
      const base = `/api/familia/children/${THEO.id}/bibliotecas`
      if (
        new URL(path, 'http://familia.test').pathname.endsWith('/bibliotecas/demonstracoes') &&
        method === 'GET'
      )
        return Response.json({ items: [], nextCursor: null, hasMore: false })
      if (path === `${base}/sugestoes` && method === 'POST') {
        list = [{ ...suggestion, progress: 'not_started' }]
        return Response.json(list[0])
      }
      if (new URL(path, 'http://familia.test').pathname === `${base}/sugestoes`)
        return Response.json({ suggestions: list, nextCursor: null, hasMore: false })
      if (path.endsWith('/retirar')) {
        list = []
        return Response.json({ ...suggestion, state: 'withdrawn' })
      }
      if (path.startsWith(`${base}?`) && path.includes('libraryId=')) {
        return Response.json({
          kind: 'activities',
          libraryId: LIBRARY,
          page: {
            items: [
              {
                activityId: ACTIVITY,
                revisionId: REVISION,
                number: 1,
                title: 'Jogo de treino',
                publishedAt: '2026-12-01T12:00:00.000Z',
                variants: [{ id: VARIANT, title: 'Completar a regra' }],
                levels: { from: 2, to: 2 },
                ...(options.mesa
                  ? { suggestedAges: { from: 7, to: 8 }, learnerProgress: 'completed' }
                  : {}),
              },
            ],
            nextCursor: null,
            hasMore: false,
          },
        })
      }
      if (path.startsWith(`${base}?`)) {
        if (pages++ < (options.emptyPages ?? 0)) {
          const nextCursor = {
            kind: 'libraries',
            libraryId: null,
            createdAt: '2026-12-01T12:00:00.123456Z',
            id: options.repeatCursor ? LIBRARY : crypto.randomUUID(),
          }
          return Response.json({
            kind: 'libraries',
            page: { items: [], nextCursor, hasMore: true },
          })
        }
        return Response.json({
          kind: 'libraries',
          page: {
            items:
              options.libraries === false
                ? []
                : [
                    {
                      libraryId: LIBRARY,
                      title: 'Jogos de treino',
                      description: 'Doze jogos.',
                      ...(options.mesa ? { access: 'included' } : {}),
                    },
                  ],
            nextCursor: null,
            hasMore: false,
          },
        })
      }
      if (path.endsWith('/guia')) return Response.json(guide)
      return Response.json({ error: { message: 'não' } }, { status: 404 })
    }),
    { preconnect: originalFetch.preconnect },
  )
}

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('a aba das bibliotecas de um filho', () => {
  test('pela faixa do filho, no servidor: da faixa (com as livres), os desafios e todas', async () => {
    install({})
    const base = globalThis.fetch
    const item = (id: string, title: string, ageBand: string | null) => ({
      activityId: id,
      revisionId: REVISION,
      number: 1,
      title,
      publishedAt: '2026-12-01T12:00:00.000Z',
      variants: [{ id: VARIANT, title: 'Completar a regra' }],
      levels: null,
      ageBand,
      learningArea: 'matematica',
    })
    const all = [
      item('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'Loja de balas', 'explorador'),
      item('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'Loja de figurinhas', 'construtor'),
      item('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'Sem faixa', null),
    ]
    const asked: string[] = []
    globalThis.fetch = Object.assign(
      mock(async (input: RequestInfo | URL, init?: RequestInit) => {
        const path = String(input)
        // Só a faixa do filho escolhido (o resumo dele), nunca o de todos os filhos.
        if (path === '/api/familia/children-stats') throw new Error('não deveria ler todos')
        if (path === `/api/familia/children/${THEO.id}/dashboard`)
          return Response.json(parentDashboardFixture(THEO.id))
        if (path.includes('libraryId=')) {
          const query = new URL(path, 'http://familia.test').searchParams
          const band = query.get('band'),
            mode = query.get('bandMode')
          asked.push(`${band ?? '-'}:${mode ?? '-'}`)
          // O servidor filtra: "faixa" = a faixa e as livres; "desafio" = só a faixa pedida.
          const items = all.filter((activity) =>
            !band
              ? true
              : mode === 'faixa'
                ? activity.ageBand === band || activity.ageBand === null
                : activity.ageBand === band,
          )
          return Response.json({
            kind: 'activities',
            libraryId: LIBRARY,
            page: { items, nextCursor: null, hasMore: false },
          })
        }
        return base(input, init)
      }),
      { preconnect: originalFetch.preconnect },
    )
    render(
      <LibrariesClient
        viewerId={VIEWER}
        kids={[THEO]}
        child={THEO}
        areaNames={{ matematica: 'Matemática' }}
      />,
    )
    fireEvent.click(await screen.findByRole('button', { name: /Jogos de treino/ }))
    // A atividade é o botão da linha da tabela (a ficha ao lado repete o título).
    expect(await screen.findByRole('button', { name: 'Loja de balas' })).toBeTruthy()
    // Na faixa da criança o título já diz a faixa: sem a etiqueta repetida em cada linha.
    expect(screen.queryByText('Matemática · Explorador') === null).toBe(true)
    expect(screen.getByRole('button', { name: 'Sem faixa' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Loja de figurinhas' }) === null).toBe(true)
    expect(screen.getByRole('group', { name: 'Quais atividades mostrar' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Desafios' }))
    expect(await screen.findByRole('button', { name: 'Loja de figurinhas' })).toBeTruthy()
    expect(screen.getByText('Desafio')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Todas as atividades' }))
    expect(await screen.findByRole('button', { name: 'Loja de balas' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Loja de figurinhas' })).toBeTruthy()
    expect(screen.getByText('Matemática · Explorador')).toBeTruthy()
    // A primeira leitura já veio filtrada (esperou a faixa): a lista nunca encolhe.
    expect(asked).toEqual(['explorador:faixa', 'construtor:desafio', '-:-'])
  })

  test('abre a biblioteca, lê o guia e sugere sem escolher a variante', async () => {
    install({})
    render(<LibrariesClient viewerId={VIEWER} kids={[THEO]} child={THEO} />)
    fireEvent.click(await screen.findByRole('button', { name: /Jogos de treino/ }))
    expect(
      (await screen.findByRole('link', { name: 'Experimentar como adulto' })).getAttribute('href'),
    ).toBe(`/aprender/bibliotecas/experimentar?crianca=${THEO.id}&revisao=${REVISION}`)
    // A ficha ao lado (prancha Bibliotecas): nível, BNCC e o guia de mediação, lido ao abrir.
    expect(screen.getByText('BNCC').nextElementSibling?.textContent).toBe('2º ano')
    expect(screen.getByRole('heading', { name: 'Guia de mediação' })).toBeTruthy()
    expect(await screen.findByText('A regra do ponto')).toBeTruthy()
    expect(
      calls.some((call) => call.path.endsWith(`/${LIBRARY}/atividades/${ACTIVITY}/guia`)),
    ).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Sugerir para Theo' }))
    expect(await screen.findByText(/Sugerida\. Theo encontra a atividade no Kids/)).toBeTruthy()
    const post = calls.find((call) => call.method === 'POST')
    expect(post?.path).toBe(`/api/familia/children/${THEO.id}/bibliotecas/sugestoes`)
    expect(post?.body).toEqual({ operationId: expect.any(String), revisionId: REVISION })
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Sugerir para Theo' }) === null).toBe(true),
    )
    expect(screen.getByText('Sugerida para Theo · Ainda não começou')).toBeTruthy()
  })

  test('Mesa da família: a etiqueta da assinatura, a idade sugerida e o andamento da criança', async () => {
    install({ mesa: true })
    render(<LibrariesClient viewerId={VIEWER} kids={[THEO]} child={THEO} />)
    // A primeira biblioteca já vem aberta, como na prancha.
    expect(await screen.findByRole('button', { name: 'Jogo de treino' })).toBeTruthy()
    expect(screen.getByText('Incluída no acesso atual')).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: 'Para Theo' })).toBeTruthy()
    expect(screen.getByRole('columnheader', { name: 'Idade sugerida' })).toBeTruthy()
    expect(screen.getByText('Já fez')).toBeTruthy()
    expect(screen.getAllByText('7 e 8 anos').length).toBe(2)
    expect(screen.getByText('Jogos de treino · incluída')).toBeTruthy()
  })

  test('sem os campos novos, as colunas de idade e andamento somem (nada inventado)', async () => {
    install({})
    render(<LibrariesClient viewerId={VIEWER} kids={[THEO]} child={THEO} />)
    await screen.findByRole('button', { name: 'Jogo de treino' })
    expect(screen.queryByRole('columnheader', { name: 'Para Theo' }) === null).toBe(true)
    expect(screen.queryByRole('columnheader', { name: 'Idade sugerida' }) === null).toBe(true)
    expect(screen.queryByText('Incluída no acesso atual') === null).toBe(true)
  })

  test('a sugestão aberta mostra o andamento e pode ser retirada', async () => {
    install({ suggestions: [suggestion] })
    render(<LibrariesClient viewerId={VIEWER} kids={[THEO]} child={THEO} />)
    expect(await screen.findByText(/Começou · Você sugeriu em/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Retirar sugestão' }))
    expect(await screen.findByText('Sugestão retirada.')).toBeTruthy()
    const withdraw = calls.find((call) => call.path.endsWith('/retirar'))
    expect(withdraw?.path).toBe(
      `/api/familia/children/${THEO.id}/bibliotecas/sugestoes/${SUGGESTION}/retirar`,
    )
    expect(withdraw?.body).toEqual({ operationId: expect.any(String) })
    expect(await screen.findByText('Nenhuma sugestão aberta.')).toBeTruthy()
  })

  test('um pedido do responsável atravessa páginas vazias até a primeira biblioteca liberada', async () => {
    install({ emptyPages: 9 })
    render(<LibrariesClient viewerId={VIEWER} kids={[THEO]} child={THEO} />)
    const procurar = await screen.findByRole('button', { name: 'Procurar bibliotecas liberadas' })
    expect(screen.queryByText(/Nenhuma biblioteca de atividades liberada/)).toBeNull()
    expect(calls.filter((c) => c.path.includes('/bibliotecas?'))).toHaveLength(1)
    fireEvent.click(procurar)
    expect(await screen.findByRole('button', { name: 'Jogo de treino' })).toBeTruthy()
    expect(
      calls.filter((c) => c.path.includes('/bibliotecas?') && c.path.includes('after=')),
    ).toHaveLength(9)
  })

  test('a busca é limitada, pode continuar e só mostra a ausência de acesso ao fim', async () => {
    install({ emptyPages: 11, libraries: false })
    render(<LibrariesClient viewerId={VIEWER} kids={[THEO]} child={THEO} />)
    const procurar = await screen.findByRole('button', { name: 'Procurar bibliotecas liberadas' })
    fireEvent.click(procurar)
    await waitFor(() =>
      expect(calls.filter((c) => c.path.includes('/bibliotecas?'))).toHaveLength(11),
    )
    expect(screen.queryByText(/Nenhuma biblioteca de atividades liberada/)).toBeNull()
    fireEvent.click(await screen.findByRole('button', { name: 'Procurar bibliotecas liberadas' }))
    expect(await screen.findByText(/Nenhuma biblioteca de atividades liberada/)).toBeTruthy()
  })

  test('um cursor repetido interrompe a busca sem declarar falta de acesso', async () => {
    install({ emptyPages: 10, repeatCursor: true })
    render(<LibrariesClient viewerId={VIEWER} kids={[THEO]} child={THEO} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Procurar bibliotecas liberadas' }))
    expect(await screen.findByText('Não deu para ler as bibliotecas agora.')).toBeTruthy()
    expect(calls.filter((c) => c.path.includes('/bibliotecas?'))).toHaveLength(2)
    expect(screen.queryByText(/Nenhuma biblioteca de atividades liberada/)).toBeNull()
  })

  test('sem biblioteca liberada, explica e leva ao pacote', async () => {
    install({ libraries: false })
    render(<LibrariesClient viewerId={VIEWER} kids={[THEO]} child={THEO} />)
    expect(
      await screen.findByText('Nenhuma biblioteca de atividades liberada para Theo agora.'),
    ).toBeTruthy()
    expect(screen.queryByText(/biblioteca avulsa/i)).toBeNull()
    expect(screen.getByRole('link', { name: 'Ver o pacote' }).getAttribute('href')).toBe('/pacote')
  })

  test('com mais de uma criança, a escolha é um link com a atual marcada', async () => {
    install({})
    render(<LibrariesClient viewerId={VIEWER} kids={[THEO, LIA]} child={THEO} />)
    const theo = screen.getByRole('link', { name: 'Theo' })
    expect(theo.getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Lia' }).getAttribute('href')).toBe(
      `/aprender/bibliotecas?crianca=${LIA.id}`,
    )
    await screen.findByRole('button', { name: /Jogos de treino/ })
  })
})

for (const kind of ['list', 'withdraw'] as const) {
  test(`FAM75: resposta ${kind} do adulto anterior não atravessa o mesmo filho na troca de conta`, async () => {
    install({ suggestions: kind === 'withdraw' ? [suggestion] : [] })
    const baseline = globalThis.fetch
    const nextViewer = '88888888-aaaa-4888-8888-888888888888'
    let release: ((value: Response) => void) | undefined
    let oldReads = 0
    globalThis.fetch = Object.assign(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const viewer = new Headers(init?.headers).get('x-sz-viewer') ?? VIEWER
        const path = String(input)
        if (
          viewer === nextViewer &&
          new URL(path, 'http://familia.test').pathname.endsWith('/sugestoes')
        )
          return Response.json({ suggestions: [], nextCursor: null, hasMore: false })
        if (
          viewer === VIEWER &&
          new URL(path, 'http://familia.test').pathname.endsWith('/sugestoes') &&
          (init?.method ?? 'GET') === 'GET'
        )
          oldReads++
        if (
          viewer === VIEWER &&
          (kind === 'list'
            ? new URL(path, 'http://familia.test').pathname.endsWith('/sugestoes')
            : path.endsWith('/retirar'))
        ) {
          return new Promise<Response>((resolve) => {
            release = resolve
          })
        }
        return baseline(input, init)
      },
      { preconnect: originalFetch.preconnect },
    )
    const mounted = render(<LibrariesClient viewerId={VIEWER} kids={[THEO]} child={THEO} />)
    if (kind === 'withdraw') {
      await screen.findByText(/Começou · Você sugeriu em/)
      fireEvent.click(screen.getByRole('button', { name: 'Retirar sugestão' }))
    }
    await waitFor(() => expect(typeof release).toBe('function'))
    mounted.rerender(<LibrariesClient viewerId={nextViewer} kids={[THEO]} child={THEO} />)
    const before = oldReads
    await act(async () =>
      release?.(
        Response.json(
          kind === 'list'
            ? { suggestions: [suggestion], nextCursor: null, hasMore: false }
            : { ...suggestion, state: 'withdrawn' },
        ),
      ),
    )
    await screen.findByText('Nenhuma sugestão aberta.')
    expect(screen.queryByText(/Você sugeriu em/) === null).toBe(true)
    expect(screen.queryByText('Sugestão retirada.') === null).toBe(true)
    expect(oldReads).toBe(before)
  })
}

test('FAM78: o responsável alcança a 201ª sugestão por páginas e conserva o que já leu se a continuação falha', async () => {
  install({})
  const baseline = globalThis.fetch
  const data = Array.from({ length: 201 }, (_, i) => ({
    ...suggestion,
    suggestionId: `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
    activityTitle: `Atividade sugerida ${i + 1}`,
  }))
  let failNext = false
  const offsets: number[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), 'http://familia.test')
      if (url.pathname.endsWith('/sugestoes') && (init?.method ?? 'GET') === 'GET') {
        expect(new Headers(init?.headers).get('x-sz-viewer')).toBe(VIEWER)
        if (failNext) {
          failNext = false
          return Response.json({ error: {} }, { status: 503 })
        }
        const after = url.searchParams.get('after')
        const offset = after ? Number(JSON.parse(after).id.slice(-12)) : 0
        offsets.push(offset)
        const items = data.slice(offset, offset + 20)
        const hasMore = offset + items.length < data.length
        return Response.json({
          suggestions: items,
          hasMore,
          nextCursor: hasMore
            ? {
                profileId: THEO.id,
                createdAt: '2026-12-05T12:00:00.000001Z',
                id: items.at(-1)!.suggestionId,
              }
            : null,
        })
      }
      return baseline(input, init)
    },
    { preconnect: originalFetch.preconnect },
  )
  render(<LibrariesClient viewerId={VIEWER} kids={[THEO]} child={THEO} />)
  await screen.findByText('Atividade sugerida 20')
  expect(offsets).toEqual([0])
  failNext = true
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais sugestões' }))
  await screen.findByRole('alert')
  expect(screen.getByText('Atividade sugerida 1').textContent).toBe('Atividade sugerida 1')
  for (let offset = 20; offset <= 200; offset += 20) {
    // O nome acessível já foi conferido no primeiro clique. A cada página,
    // procure o botão pelo texto sem recalcular o nome dos 200 botões de retirada.
    fireEvent.click(screen.getByText('Ver mais sugestões', { selector: 'button' }))
    await screen.findByText(`Atividade sugerida ${Math.min(offset + 20, 201)}`)
  }
  expect(screen.getByText('Atividade sugerida 201').textContent).toBe('Atividade sugerida 201')
  expect(screen.queryByRole('button', { name: 'Ver mais sugestões' }) === null).toBe(true)
  expect(offsets).toEqual([0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200])
})
