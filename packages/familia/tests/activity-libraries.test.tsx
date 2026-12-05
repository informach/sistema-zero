import { afterEach, describe, expect, mock, test } from 'bun:test'
import type {
  ActivityMediationGuide,
  GuardianActivitySuggestion,
} from '@sistemazero/core/activity-guidance'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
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
  curricularReferences: [{ framework: 'BNCC', code: 'EF15CO01' }],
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
    expect(screen.getByText(/BNCC EF15CO01/)).toBeTruthy()
    expect(screen.getByText(/não é tarefa obrigatória/)).toBeTruthy()
  })
})

const originalFetch = globalThis.fetch
type Call = { path: string; method: string; body: unknown }
let calls: Call[] = []

function install(options: { suggestions?: GuardianActivitySuggestion[]; libraries?: boolean }) {
  calls = []
  let list = options.suggestions ?? []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      const method = init?.method ?? 'GET'
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : null
      calls.push({ path, method, body })
      const base = `/api/familia/children/${THEO.id}/bibliotecas`
      if (path === `${base}/sugestoes` && method === 'POST') {
        list = [{ ...suggestion, progress: 'not_started' }]
        return Response.json(list[0])
      }
      if (path === `${base}/sugestoes`) return Response.json({ suggestions: list })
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
              },
            ],
            nextCursor: null,
            hasMore: false,
          },
        })
      }
      if (path.startsWith(`${base}?`)) {
        return Response.json({
          kind: 'libraries',
          page: {
            items:
              options.libraries === false
                ? []
                : [{ libraryId: LIBRARY, title: 'Jogos de treino', description: 'Doze jogos.' }],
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
  test('abre a biblioteca, lê o guia e sugere sem escolher a variante', async () => {
    install({})
    render(<LibrariesClient kids={[THEO]} child={THEO} />)
    fireEvent.click(await screen.findByRole('button', { name: /Jogos de treino/ }))
    expect(
      (await screen.findByRole('link', { name: 'Experimentar como adulto' })).getAttribute('href'),
    ).toBe(`/aprender/bibliotecas/experimentar?crianca=${THEO.id}&revisao=${REVISION}`)
    fireEvent.click(await screen.findByRole('button', { name: 'Guia de mediação' }))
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

  test('a sugestão aberta mostra o andamento e pode ser retirada', async () => {
    install({ suggestions: [suggestion] })
    render(<LibrariesClient kids={[THEO]} child={THEO} />)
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

  test('sem biblioteca liberada, explica e leva ao pacote', async () => {
    install({ libraries: false })
    render(<LibrariesClient kids={[THEO]} child={THEO} />)
    expect(
      await screen.findByText('Nenhuma biblioteca de atividades liberada para Theo agora.'),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver o pacote' }).getAttribute('href')).toBe('/pacote')
  })

  test('com mais de uma criança, a escolha é um link com a atual marcada', async () => {
    install({})
    render(<LibrariesClient kids={[THEO, LIA]} child={THEO} />)
    const theo = screen.getByRole('link', { name: 'Theo' })
    expect(theo.getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Lia' }).getAttribute('href')).toBe(
      `/aprender/bibliotecas?crianca=${LIA.id}`,
    )
    await screen.findByRole('button', { name: /Jogos de treino/ })
  })
})
