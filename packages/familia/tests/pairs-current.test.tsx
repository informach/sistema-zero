import { afterEach, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { act, useLayoutEffect } from 'react'
import { type PairChild, PairsClient } from '../src/app/(app)/minha-familia/duplas/pairs-client'

// HTTP doubles: exercitam o cliente real, não atestam guarda/licença/Auth.
const kids: [PairChild, PairChild] = [
  { id: '87000000-0000-4000-8000-000000000004', name: 'Lua' },
  { id: '87000000-0000-4000-8000-000000000005', name: 'Teo' },
]
const pair = {
  id: '87000000-0000-4000-8000-000000000008',
  libraryId: kids[0].id,
  activityId: kids[1].id,
  activityTitle: 'Dupla antiga',
  revisionId: '87000000-0000-4000-8000-000000000006',
  variantId: '87000000-0000-4000-8000-000000000007',
  owner: { kind: 'family', familyId: null },
  operatorProfileId: null,
  version: 1,
  participants: kids.map((kid) => ({ profileId: kid.id, attemptId: null, status: 'invited' })),
  createdAt: '2026-12-04T00:00:00Z',
}
const pairPage = (sessions: (typeof pair)[]) => ({ sessions, nextCursor: null, hasMore: false })
const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
function firstWithdrawButton() {
  const [button] = screen.getAllByRole('button', { name: 'Tirar da dupla' })
  if (!button) throw new Error('Botão de retirada ausente')
  return button
}
function deferred() {
  let resolve!: (response: Response) => void
  const promise = new Promise<Response>((done) => {
    resolve = done
  })
  return { promise, resolve }
}
function transport(handler: (url: string, init?: RequestInit) => Promise<Response>) {
  globalThis.fetch = Object.assign(
    (input: Parameters<typeof fetch>[0], init?: RequestInit) => handler(String(input), init),
    { preconnect: originalFetch.preconnect },
  )
}

test('87: falha na leitura não afirma nenhuma dupla', async () => {
  transport(async () =>
    Response.json({ error: { message: 'Fonte indisponível' } }, { status: 503 }),
  )
  render(<PairsClient viewerId="87000000-0000-4000-8000-000000000001" kids={kids} />)
  await screen.findByRole('alert')
  expect(screen.queryByText('Nenhuma dupla desta criança por aqui.')).toBeNull()
})

test('87: leitura A→B→A descarta resposta da primeira vida', async () => {
  const old = deferred()
  let reads = 0
  transport(async () => (++reads <= 1 ? old.promise : Response.json(pairPage([]))))
  const view = render(<PairsClient viewerId="87000000-0000-4000-8000-000000000001" kids={kids} />)
  view.rerender(
    <PairsClient
      viewerId="87000000-0000-4000-8000-000000000001"
      kids={[{ ...kids[0], id: '87000000-0000-4000-8000-000000000009' }, kids[1]]}
    />,
  )
  view.rerender(<PairsClient viewerId="87000000-0000-4000-8000-000000000001" kids={kids} />)
  await waitFor(() => expect(reads).toBe(3))
  await act(async () => old.resolve(Response.json(pairPage([pair]))))
  expect(screen.queryByText('Dupla antiga') === null).toBe(true)
})

test('87: retirada tardia A→B→A não refaz lista nem publica erro antigo', async () => {
  const late = deferred()
  let reads = 0
  transport(async (_url, init) => {
    if (init?.method === 'POST') return late.promise
    reads++
    return Response.json(pairPage([pair]))
  })
  const view = render(<PairsClient viewerId="87000000-0000-4000-8000-000000000001" kids={kids} />)
  await screen.findByText('Dupla antiga')
  fireEvent.click(firstWithdrawButton())
  view.rerender(
    <PairsClient
      viewerId="87000000-0000-4000-8000-000000000001"
      kids={[{ ...kids[0], id: '87000000-0000-4000-8000-000000000009' }, kids[1]]}
    />,
  )
  view.rerender(<PairsClient viewerId="87000000-0000-4000-8000-000000000001" kids={kids} />)
  await waitFor(() => expect(reads).toBe(3))
  await act(async () =>
    late.resolve(Response.json({ error: { message: 'Erro da vida anterior' } }, { status: 409 })),
  )
  expect(screen.queryByText('Erro da vida anterior') === null).toBe(true)
  expect(reads).toBe(3)
  expect(screen.getByRole('button', { name: 'Ver atividades das duas' })).toHaveProperty(
    'disabled',
    false,
  )
})

test('87: ACK depois de desmontar não dispara nova leitura', async () => {
  const late = deferred()
  let reads = 0
  transport(async (_url, init) => {
    if (init?.method === 'POST') return late.promise
    reads++
    return Response.json(pairPage([pair]))
  })
  const view = render(<PairsClient viewerId="87000000-0000-4000-8000-000000000001" kids={kids} />)
  await screen.findByText('Dupla antiga')
  fireEvent.click(firstWithdrawButton())
  view.unmount()
  await act(async () => late.resolve(Response.json(pair)))
  expect(reads).toBe(1)
})

function PairScreen({ viewer, committed }: { viewer: string; committed?: () => void }) {
  useLayoutEffect(() => {
    committed?.()
  }, [committed])
  return <PairsClient viewerId={viewer} kids={kids} />
}
for (const action of ['create', 'withdraw'] as const) {
  for (const outcome of ['accepted', 'refused'] as const) {
    test(`87: ${action} ${outcome} no intervalo render→effect e A→B→A`, async () => {
      const late = deferred()
      let reads = 0
      let mutationSignal: AbortSignal | null | undefined
      transport(async (url, init) => {
        expect(new Headers(init?.headers).get('x-sz-viewer') !== null).toBe(true)
        if (init?.method === 'POST') {
          mutationSignal = init.signal
          return late.promise
        }
        if (url.includes('/opcoes')) {
          const libraryId = pair.libraryId
          return Response.json(
            url.includes('libraryId=')
              ? {
                  kind: 'activities',
                  libraryId,
                  page: {
                    items: [
                      {
                        activityId: pair.activityId,
                        revisionId: pair.revisionId,
                        number: 1,
                        title: 'Atividade',
                        publishedAt: pair.createdAt,
                        variants: [{ id: pair.variantId, title: 'Casa' }],
                        levels: null,
                      },
                    ],
                    hasMore: false,
                    nextCursor: null,
                  },
                }
              : {
                  kind: 'libraries',
                  page: {
                    items: [{ libraryId, title: 'Biblioteca', description: '' }],
                    hasMore: false,
                    nextCursor: null,
                  },
                },
          )
        }
        reads++
        return Response.json(pairPage(action === 'withdraw' ? [pair] : []))
      })
      const view = render(<PairScreen viewer="A" />)
      await waitFor(() => expect(reads).toBe(1))
      if (action === 'create') {
        fireEvent.click(screen.getByRole('button', { name: 'Ver atividades das duas' }))
        fireEvent.click(await screen.findByRole('button', { name: 'Biblioteca' }))
        fireEvent.click(await screen.findByRole('radio', { name: 'Atividade (Casa)' }))
        fireEvent.click(screen.getByRole('button', { name: 'Criar a dupla' }))
      } else fireEvent.click(firstWithdrawButton())
      let beforeNextRead = false
      view.rerender(
        <PairScreen
          viewer="B"
          committed={() => {
            beforeNextRead = reads === 1
            late.resolve(
              outcome === 'accepted'
                ? Response.json(pair)
                : Response.json({ error: { message: 'Resposta privada antiga' } }, { status: 409 }),
            )
          }}
        />,
      )
      view.rerender(<PairScreen viewer="A" />)
      await act(async () => {
        await late.promise
      })
      expect(beforeNextRead).toBe(true)
      expect(mutationSignal?.aborted).toBe(true)
      expect(reads).toBe(3)
      expect(screen.queryByText('Resposta privada antiga') === null).toBe(true)
      expect(screen.queryByText(/Dupla criada\./) === null).toBe(true)
      expect(screen.getByRole('button', { name: 'Ver atividades das duas' })).toHaveProperty(
        'disabled',
        false,
      )
    })
  }
}

function VisiblePairs({ visible, afterCommit }: { visible: boolean; afterCommit?: () => void }) {
  useLayoutEffect(() => {
    if (!visible) afterCommit?.()
  }, [visible, afterCommit])
  return visible ? <PairsClient viewerId="A" kids={kids} /> : <p>Outra tela</p>
}

test('87: desmontagem cancela o pedido no commit, antes dos efeitos passivos da tela seguinte', async () => {
  const late = deferred()
  let reads = 0
  let signal: AbortSignal | null | undefined
  const observation = { abortedAtCommit: false }
  transport(async (_url, init) => {
    if (init?.method === 'POST') {
      signal = init.signal
      return late.promise
    }
    reads++
    return Response.json(pairPage([pair]))
  })
  const view = render(<VisiblePairs visible />)
  await screen.findByText('Dupla antiga')
  fireEvent.click(firstWithdrawButton())
  view.rerender(
    <VisiblePairs
      visible={false}
      afterCommit={() => {
        observation.abortedAtCommit = signal?.aborted ?? false
        late.resolve(Response.json(pair))
      }}
    />,
  )
  await act(async () => {
    await late.promise
  })
  expect(observation.abortedAtCommit).toBe(true)
  expect(reads).toBe(1)
})

test('89: histórico percorre51duplas em20+20+11 sem buscar tudo automaticamente', async () => {
  const all = Array.from({ length: 51 }, (_, index) => ({
    ...pair,
    id: `89000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    activityTitle: `Dupla ${index + 1}`,
  }))
  let reads = 0
  transport(async (url) => {
    reads++
    const after = new URL(url, 'http://fixture').searchParams.get('after')
    const start = after ? all.findIndex((item) => item.id === JSON.parse(after).id) + 1 : 0
    const sessions = all.slice(start, start + 20),
      last = sessions.at(-1),
      hasMore = start + 20 < all.length
    return Response.json({
      sessions,
      hasMore,
      nextCursor:
        hasMore && last
          ? {
              kind: 'guardian_sessions',
              profileId: kids[0].id,
              createdAt: '2026-12-05T00:00:00.000001Z',
              id: last.id,
            }
          : null,
    })
  })
  render(<PairsClient viewerId="A" kids={kids} />)
  await screen.findByText('Dupla 20')
  expect(reads).toBe(1)
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais duplas desta criança' }))
  await screen.findByText('Dupla 40')
  expect(reads).toBe(2)
  fireEvent.click(screen.getByRole('button', { name: 'Ver mais duplas desta criança' }))
  await screen.findByText('Dupla 51')
  expect(reads).toBe(3)
  expect(screen.queryByRole('button', { name: 'Ver mais duplas desta criança' }) === null).toBe(
    true,
  )
})

test('89: vazio parcial não afirma ausência e a criança pode ser escolhida explicitamente', async () => {
  let reads = 0
  const urls: string[] = []
  transport(async (url) => {
    urls.push(url)
    reads++
    return Response.json(
      reads === 1
        ? {
            sessions: [],
            hasMore: true,
            nextCursor: {
              kind: 'guardian_sessions',
              profileId: kids[0].id,
              createdAt: '2026-12-05T00:00:00.000001Z',
              id: pair.id,
            },
          }
        : pairPage([pair]),
    )
  })
  render(<PairsClient viewerId="A" kids={kids} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Ver mais duplas desta criança' }))
  expect(screen.queryByText(/Nenhuma dupla/) === null).toBe(true)
  await screen.findByText('Dupla antiga')
  fireEvent.change(screen.getByLabelText('Ver duplas de'), { target: { value: kids[1].id } })
  await waitFor(() => expect(urls.length).toBe(3))
  expect(urls[2]?.includes(`/children/${kids[1].id}/duplas?`)).toBe(true)
})

test('89: leitura antiga não atravessa o filtro A→B→A do histórico', async () => {
  const late = deferred()
  let reads = 0
  transport(async () => (++reads === 1 ? late.promise : Response.json(pairPage([]))))
  render(<PairsClient viewerId="A" kids={kids} />)
  await waitFor(() => expect(reads).toBe(1))
  fireEvent.change(screen.getByLabelText('Ver duplas de'), { target: { value: kids[1].id } })
  await waitFor(() => expect(reads).toBe(2))
  fireEvent.change(screen.getByLabelText('Ver duplas de'), { target: { value: kids[0].id } })
  await waitFor(() => expect(reads).toBe(3))
  await act(async () => late.resolve(Response.json(pairPage([pair]))))
  expect(screen.queryByText('Dupla antiga') === null).toBe(true)
})

for (const action of ['create', 'withdraw'] as const)
  for (const outcome of ['accepted', 'refused'] as const)
    test(`89: ${action} ${outcome} não revalida histórico antigo após filtro A→B→A`, async () => {
      const late = deferred(),
        observation: { signal: AbortSignal | null | undefined } = { signal: undefined }
      let reads = 0
      transport(async (url, init) => {
        if (init?.method === 'POST') {
          observation.signal = init.signal
          return late.promise
        }
        if (url.includes('/opcoes'))
          return Response.json(
            url.includes('libraryId=')
              ? {
                  kind: 'activities',
                  libraryId: pair.libraryId,
                  page: {
                    items: [
                      {
                        activityId: pair.activityId,
                        revisionId: pair.revisionId,
                        number: 1,
                        title: 'Atividade',
                        publishedAt: pair.createdAt,
                        variants: [{ id: pair.variantId, title: 'Casa' }],
                        levels: null,
                      },
                    ],
                    hasMore: false,
                    nextCursor: null,
                  },
                }
              : {
                  kind: 'libraries',
                  page: {
                    items: [{ libraryId: pair.libraryId, title: 'Biblioteca', description: '' }],
                    hasMore: false,
                    nextCursor: null,
                  },
                },
          )
        reads++
        return Response.json(pairPage([pair]))
      })
      render(<PairsClient viewerId="A" kids={kids} />)
      await screen.findByText('Dupla antiga')
      if (action === 'create') {
        fireEvent.click(screen.getByRole('button', { name: 'Ver atividades das duas' }))
        fireEvent.click(await screen.findByRole('button', { name: 'Biblioteca' }))
        fireEvent.click(await screen.findByRole('radio', { name: 'Atividade (Casa)' }))
        fireEvent.click(screen.getByRole('button', { name: 'Criar a dupla' }))
      } else fireEvent.click(firstWithdrawButton())
      fireEvent.change(screen.getByLabelText('Ver duplas de'), { target: { value: kids[1].id } })
      fireEvent.change(screen.getByLabelText('Ver duplas de'), { target: { value: kids[0].id } })
      await waitFor(() => expect(reads).toBe(3))
      await act(async () =>
        late.resolve(
          outcome === 'accepted'
            ? Response.json(pair)
            : Response.json({ error: { message: 'Resposta do filtro antigo' } }, { status: 409 }),
        ),
      )
      expect(reads).toBe(3)
      expect(observation.signal?.aborted).toBe(true)
      expect(screen.queryByText('Resposta do filtro antigo') === null).toBe(true)
      expect(screen.queryByText(/Dupla criada\./) === null).toBe(true)
      expect(screen.getByRole('button', { name: 'Ver atividades das duas' })).toHaveProperty(
        'disabled',
        false,
      )
    })
