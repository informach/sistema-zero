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
  expect(screen.queryByText('Nenhuma dupla criada ainda.')).toBeNull()
})

test('87: leitura A→B→A descarta resposta da primeira vida', async () => {
  const old = deferred()
  let reads = 0
  transport(async () => (++reads <= 2 ? old.promise : Response.json([])))
  const view = render(<PairsClient viewerId="87000000-0000-4000-8000-000000000001" kids={kids} />)
  view.rerender(
    <PairsClient
      viewerId="87000000-0000-4000-8000-000000000001"
      kids={[{ ...kids[0], id: '87000000-0000-4000-8000-000000000009' }, kids[1]]}
    />,
  )
  view.rerender(<PairsClient viewerId="87000000-0000-4000-8000-000000000001" kids={kids} />)
  await waitFor(() => expect(reads).toBe(6))
  await act(async () => old.resolve(Response.json([pair])))
  expect(screen.queryByText('Dupla antiga') === null).toBe(true)
})

test('87: retirada tardia A→B→A não refaz lista nem publica erro antigo', async () => {
  const late = deferred()
  let reads = 0
  transport(async (_url, init) => {
    if (init?.method === 'POST') return late.promise
    reads++
    return Response.json([pair])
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
  await waitFor(() => expect(reads).toBe(6))
  await act(async () =>
    late.resolve(Response.json({ error: { message: 'Erro da vida anterior' } }, { status: 409 })),
  )
  expect(screen.queryByText('Erro da vida anterior') === null).toBe(true)
  expect(reads).toBe(6)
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
    return Response.json([pair])
  })
  const view = render(<PairsClient viewerId="87000000-0000-4000-8000-000000000001" kids={kids} />)
  await screen.findByText('Dupla antiga')
  fireEvent.click(firstWithdrawButton())
  view.unmount()
  await act(async () => late.resolve(Response.json(pair)))
  expect(reads).toBe(2)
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
        return Response.json(action === 'withdraw' ? [pair] : [])
      })
      const view = render(<PairScreen viewer="A" />)
      await waitFor(() => expect(reads).toBe(2))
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
            beforeNextRead = reads === 2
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
      expect(reads).toBe(6)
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
    return Response.json([pair])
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
  expect(reads).toBe(2)
})
