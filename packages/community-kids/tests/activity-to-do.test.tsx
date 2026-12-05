import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { LearnerActivitySuggestion } from '@sistemazero/core/activity-guidance'
import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'

/**
 * Kids → Atividades (proposta Família, Etapa 3): Minhas bibliotecas, Para fazer e Continuar. O
 * "Para fazer" lista o que os responsáveis sugeriram, sem prazo, nota nem nome do adulto.
 */
mock.module('next/navigation', () => ({ useRouter: () => ({ push() {}, refresh() {} }) }))
mock.module('next/link', () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string
    children: ReactNode
    className?: string
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}))
const { ToDoList, suggestionHref, suggestionStatus } = await import(
  '../src/app/(app)/bibliotecas/to-do-list'
)
const { LibrariesHome } = await import('../src/app/(app)/bibliotecas/libraries-home')

const LIBRARY = '33333333-aaaa-4333-8333-333333333333'
const ACTIVITY = '44444444-aaaa-4444-8444-444444444444'
const REVISION = '55555555-aaaa-4555-8555-555555555555'
const ATTEMPT = '66666666-aaaa-4666-8666-666666666666'
const base: LearnerActivitySuggestion = {
  suggestionId: '77777777-aaaa-4777-8777-777777777777',
  libraryId: LIBRARY,
  activityId: ACTIVITY,
  revisionId: REVISION,
  variantId: null,
  activityTitle: 'Jogo de treino',
  suggestedAt: '2026-12-03T15:00:00.000Z',
  attempt: null,
}

const originalFetch = globalThis.fetch
function replaceFetch(handler: (url: string) => Response | Promise<Response>) {
  globalThis.fetch = Object.assign(async (input: RequestInfo | URL) => handler(String(input)), {
    preconnect: originalFetch.preconnect,
  })
}
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

describe('regras do Para fazer', () => {
  test('sem tentativa leva à ficha da revisão vigente; tentativa aberta, à tentativa', () => {
    expect(suggestionHref(base)).toBe(
      `/bibliotecas/atividade/${ACTIVITY}?revisao=${REVISION}&biblioteca=${LIBRARY}`,
    )
    expect(suggestionHref({ ...base, attempt: { attemptId: ATTEMPT, state: 'paused' } })).toBe(
      `/bibliotecas/tentativa/${ATTEMPT}`,
    )
    expect(
      suggestionHref({ ...base, attempt: { attemptId: ATTEMPT, state: 'completed' } }),
    ).toContain('/bibliotecas/atividade/')
  })

  test('o andamento fala com a criança, sem cobrança', () => {
    expect(suggestionStatus(null)).toBe('Ainda não começou')
    expect(suggestionStatus('in_progress')).toBe('Em construção')
    expect(suggestionStatus('paused')).toBe('Em pausa')
    expect(suggestionStatus('completed')).toBe('Você já fez')
    expect(suggestionStatus('abandoned')).toBe('Abrir a atividade')
  })
})

describe('a seção Para fazer', () => {
  test('mostra a sugestão com o andamento e o link certo', async () => {
    const seen: string[] = []
    replaceFetch((url) => {
      seen.push(url)
      return Response.json({
        suggestions: [
          base,
          {
            ...base,
            suggestionId: crypto.randomUUID(),
            activityTitle: 'Labirinto',
            attempt: { attemptId: ATTEMPT, state: 'in_progress' },
          },
        ],
      })
    })
    render(<ToDoList subjectKey="crianca-a" />)
    const link = await screen.findByRole('link', { name: /Jogo de treino/ })
    expect(link.getAttribute('href')).toBe(suggestionHref(base))
    expect(screen.getByText(/Sugestão da sua família · Ainda não começou/)).toBeTruthy()
    expect(screen.getByRole('link', { name: /Labirinto/ }).getAttribute('href')).toBe(
      `/bibliotecas/tentativa/${ATTEMPT}`,
    )
    expect(seen).toEqual(['/api/bibliotecas/para-fazer'])
  })

  test('sem sugestão explica; com falha, só esta seção avisa', async () => {
    replaceFetch(() => Response.json({ suggestions: [] }))
    render(<ToDoList subjectKey="crianca-a" />)
    expect(await screen.findByText(/Quando alguém da sua família sugerir/)).toBeTruthy()
    cleanup()
    replaceFetch(() => new Response('fora', { status: 503 }))
    render(<ToDoList subjectKey="crianca-b" />)
    expect(await screen.findByText(/Não deu para ver as sugestões agora/)).toBeTruthy()
  })
})

describe('a página Atividades', () => {
  test('tem Minhas bibliotecas, Para fazer e Continuar', async () => {
    replaceFetch((url) =>
      url.startsWith('/api/bibliotecas/para-fazer')
        ? Response.json({ suggestions: [base] })
        : Response.json({
            libraries: {
              items: [
                {
                  libraryId: LIBRARY,
                  title: 'Jogos de treino',
                  description: '',
                  libraryLicenseId: crypto.randomUUID(),
                },
              ],
              hasMore: false,
              nextCursor: null,
            },
            attempts: [
              {
                attemptId: ATTEMPT,
                activityId: ACTIVITY,
                libraryId: LIBRARY,
                activityTitle: 'Labirinto',
                state: 'paused',
                sharedSessionId: null,
                updatedAt: '2026-12-04T12:00:00.000Z',
              },
            ],
            pairs: [],
          }),
    )
    render(<LibrariesHome subjectKey="crianca-a" />)
    expect(await screen.findByRole('heading', { name: 'Minhas bibliotecas' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: /Para fazer/ })).toBeTruthy()
    expect(await screen.findByRole('heading', { name: 'Continuar' })).toBeTruthy()
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent?.trim())
    expect(headings.slice(0, 3)).toEqual(['Minhas bibliotecas', 'Para fazer', 'Continuar'])
  })
})
