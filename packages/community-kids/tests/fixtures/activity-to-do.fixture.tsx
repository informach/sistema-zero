import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { LearnerActivitySuggestion } from '@sistemazero/core/activity-guidance'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { type ReactNode, useLayoutEffect } from 'react'

/**
 * Kids → Atividades (proposta Família, Etapa 3): Minhas bibliotecas, Para fazer e Continuar. O
 * "Para fazer" lista o que os responsáveis sugeriram, sem prazo, nota nem nome do adulto.
 */
mock.module('next/navigation', () => ({
  usePathname: () => '/bibliotecas',
  useRouter: () => ({ push() {}, refresh() {} }),
}))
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
  '../../src/app/(app)/bibliotecas/to-do-list'
)
const { LibrariesHome } = await import('../../src/app/(app)/bibliotecas/libraries-home')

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
  test('variante atual sugerida segue como preferência; tentativa aberta continua com variante já fixada', () => {
    const suggestion = { ...base, variantId: crypto.randomUUID() }
    expect(
      new URL(suggestionHref(suggestion), 'https://kids.invalid').searchParams.get('variante'),
    ).toBe(suggestion.variantId)
    expect(
      suggestionHref({ ...suggestion, attempt: { attemptId: ATTEMPT, state: 'paused' } }),
    ).toBe(`/bibliotecas/tentativa/${ATTEMPT}`)
  })
  test('FAM80: validação pendente não anuncia conclusão', () => {
    expect(suggestionStatus('closed_pending_validation')).toBe('Aguardando validação')
    expect(
      suggestionHref({
        ...base,
        attempt: { attemptId: ATTEMPT, state: 'closed_pending_validation' },
      }),
    ).toBe(`/bibliotecas/tentativa/${ATTEMPT}`)
  })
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
  test('resposta200 fora do contrato é indisponibilidade, nunca ausência de sugestões', async () => {
    replaceFetch(() => Response.json({ suggestions: [], hasMore: true, nextCursor: null }))
    render(<ToDoList subjectKey="A" />)
    await screen.findByText(/Não deu para ver as sugestões agora/)
    expect(screen.queryByText(/Quando alguém da sua família sugerir/) === null).toBe(true)
  })
  test('79: resposta no intervalo render→effect não reaparece no novo sujeito', async () => {
    const late = Promise.withResolvers<Response>()
    let calls = 0
    replaceFetch(() =>
      ++calls === 1
        ? late.promise
        : Response.json({
            suggestions: [{ ...base, activityTitle: 'Atual B' }],
            hasMore: false,
            nextCursor: null,
          }),
    )
    function Frame({ subjectKey }: { subjectKey: string }) {
      useLayoutEffect(() => {
        if (subjectKey === 'B')
          late.resolve(
            Response.json({
              suggestions: [{ ...base, activityTitle: 'Privado A' }],
              hasMore: false,
              nextCursor: null,
            }),
          )
      }, [subjectKey])
      return <ToDoList subjectKey={subjectKey} />
    }
    const view = render(<Frame subjectKey="A" />)
    await waitFor(() => expect(calls).toBe(1))
    view.rerender(<Frame subjectKey="B" />)
    await screen.findByText('Atual B')
    expect(screen.queryByText('Privado A') === null).toBe(true)
  })
  test('79: unmount aborta leitura ainda pendente e não apresenta ACK depois', async () => {
    const late = Promise.withResolvers<Response>()
    let signal: AbortSignal | undefined
    globalThis.fetch = Object.assign(
      async (_input: RequestInfo | URL, init?: RequestInit) => {
        signal = init?.signal ?? undefined
        return late.promise
      },
      { preconnect: originalFetch.preconnect },
    )
    const view = render(<ToDoList subjectKey="A" />)
    await waitFor(() => expect(signal !== undefined).toBe(true))
    view.unmount()
    expect(signal?.aborted).toBe(true)
    await act(async () => {
      late.resolve(Response.json({ suggestions: [base], hasMore: false, nextCursor: null }))
      await late.promise
    })
    expect(screen.queryByText(base.activityTitle) === null).toBe(true)
  })
  test('78: página qualificada vazia com continuação não declara ausência; falha posterior preserva itens', async () => {
    const cursor = {
      profileId: LIBRARY,
      createdAt: '2026-12-04T00:00:00.000001Z',
      id: base.suggestionId,
    }
    let calls = 0
    replaceFetch(() => {
      calls++
      return calls === 1
        ? Response.json({ suggestions: [], hasMore: true, nextCursor: cursor })
        : calls === 2
          ? Response.json({
              suggestions: [{ ...base, activityTitle: 'Atividade 201' }],
              hasMore: true,
              nextCursor: { ...cursor, id: ACTIVITY },
            })
          : new Response('fora', { status: 503 })
    })
    render(<ToDoList subjectKey="A" />)
    await screen.findByText('Ainda há sugestões para conferir.')
    expect(calls).toBe(1)
    expect(screen.queryByText(/Quando alguém da sua família sugerir/) === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Ver mais sugestões' }))
    await screen.findByText('Atividade 201')
    fireEvent.click(screen.getByRole('button', { name: 'Ver mais sugestões' }))
    await screen.findByText(/Não deu para ver mais sugestões agora/)
    expect(screen.getByText('Atividade 201').textContent).toBe('Atividade 201')
  })
  test('78: alcança sugestão201 em páginas20 sem fetch-all, preservando cursor', async () => {
    const all = Array.from({ length: 201 }, (_, index) => ({
      ...base,
      suggestionId: `78000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      activityTitle: `Sugestão número ${index + 1}`,
    }))
    const seen: string[] = []
    replaceFetch((url) => {
      seen.push(url)
      const query = new URL(url, 'https://kids.invalid').searchParams
      expect(query.get('limit')).toBe('20')
      const cursor = query.get('after'),
        offset = cursor ? Number(JSON.parse(cursor).id.slice(-12)) + 1 : 0,
        items = all.slice(offset, offset + 20),
        last = items.at(-1)
      return Response.json({
        suggestions: items,
        hasMore: offset + 20 < all.length,
        nextCursor:
          offset + 20 < all.length && last
            ? {
                profileId: LIBRARY,
                createdAt: '2026-12-04T00:00:00.000001Z',
                id: last.suggestionId,
              }
            : null,
      })
    })
    render(<ToDoList subjectKey="A" />)
    await screen.findByText('Sugestão número 1')
    expect(seen.length).toBe(1)
    for (let page = 0; page < 10; page++) {
      fireEvent.click(screen.getByRole('button', { name: 'Ver mais sugestões' }))
      await screen.findByText(`Sugestão número ${Math.min(201, (page + 2) * 20)}`)
    }
    expect(screen.getAllByRole('link').length).toBe(201)
    expect(seen.length).toBe(11)
    expect(screen.queryByRole('button', { name: 'Ver mais sugestões' }) === null).toBe(true)
  })
  test('79: mudança de sessão limpa nomes e descarta JSON tardio; desmontagem também aborta', async () => {
    const late = Promise.withResolvers<unknown>()
    let readJson = false
    replaceFetch(() =>
      Object.assign(Response.json({}), {
        async json() {
          readJson = true
          return late.promise
        },
      }),
    )
    const view = render(<ToDoList subjectKey="A" />)
    await waitFor(() => expect(readJson).toBe(true))
    act(() => window.dispatchEvent(new Event('sz:session-changed')))
    await screen.findByText(/Abra esta página novamente/)
    await act(async () => {
      late.resolve({ suggestions: [base], hasMore: false, nextCursor: null })
      await late.promise
    })
    expect(screen.queryByText(base.activityTitle) === null).toBe(true)
    view.unmount()
  })
  test('FAM79: resposta antiga A não vence depois de A→B→A, mesmo ignorando abort', async () => {
    const late = Promise.withResolvers<Response>()
    let calls = 0
    replaceFetch(() =>
      ++calls === 1
        ? late.promise
        : Response.json({
            hasMore: false,
            nextCursor: null,
            suggestions: [
              { ...base, activityTitle: calls === 2 ? 'Sugestão B' : 'Sugestão A atual' },
            ],
          }),
    )
    const view = render(<ToDoList subjectKey="A" />)
    await waitFor(() => expect(calls).toBe(1))
    view.rerender(<ToDoList subjectKey="B" />)
    await screen.findByText('Sugestão B')
    view.rerender(<ToDoList subjectKey="A" />)
    await screen.findByText('Sugestão A atual')
    await act(async () => {
      late.resolve(
        Response.json({
          hasMore: false,
          nextCursor: null,
          suggestions: [{ ...base, activityTitle: 'Sugestão A antiga' }],
        }),
      )
      await late.promise
    })
    expect(screen.queryByText('Sugestão A antiga') === null).toBe(true)
    expect(screen.getByText('Sugestão A atual')).toBeTruthy()
  })
  test('mostra a sugestão com o andamento e o link certo', async () => {
    const seen: string[] = []
    replaceFetch((url) => {
      seen.push(url)
      return Response.json({
        hasMore: false,
        nextCursor: null,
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
    expect(seen).toEqual(['/api/bibliotecas/para-fazer?limit=20'])
  })

  test('sem sugestão explica; com falha, só esta seção avisa', async () => {
    replaceFetch(() => Response.json({ hasMore: false, nextCursor: null, suggestions: [] }))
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
        ? Response.json({ hasMore: false, nextCursor: null, suggestions: [base] })
        : url.startsWith('/api/bibliotecas/duplas')
          ? Response.json({ sessions: [], hasMore: false, nextCursor: null })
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
