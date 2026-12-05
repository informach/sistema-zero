import { afterEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { FamilySubscribeSetup } from '../src/components/familia/account/subscribe/family-setup'

const original = globalThis.fetch
const viewer = '11111111-1111-4111-8111-111111111111'
type Call = { method: string; viewer: string | null; body: unknown }
let calls: Call[] = []
function install(reply: (call: Call) => Response | Promise<Response>) {
  calls = []
  globalThis.fetch = Object.assign(
    mock(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const call = {
        method: init?.method ?? 'GET',
        viewer: new Headers(init?.headers).get('x-sz-viewer'),
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      }
      calls.push(call)
      return reply(call)
    }),
    { preconnect: original.preconnect },
  )
}
afterEach(() => {
  globalThis.fetch = original
})
const renderSetup = (id = viewer) =>
  render(
    <FamilySubscribeSetup viewerId={id}>
      <p>Escolher o pacote</p>
    </FamilySubscribeSetup>,
  )

test('ausência comprovada exige clique e só então libera a escolha; nenhuma cobrança automática', async () => {
  install((call) =>
    Response.json(
      call.method === 'GET'
        ? { state: 'absent' }
        : { state: 'present', requestId: (call.body as { requestId: string }).requestId },
    ),
  )
  renderSetup()
  expect(await screen.findByRole('button', { name: 'Preparar minha família' })).toBeTruthy()
  expect(screen.queryByText('Escolher o pacote')).toBeNull()
  expect(calls.filter((c) => c.method === 'POST')).toHaveLength(0)
  fireEvent.click(screen.getByRole('button', { name: 'Preparar minha família' }))
  expect(await screen.findByText('Escolher o pacote')).toBeTruthy()
  expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1)
  expect(calls.every((c) => c.viewer === viewer)).toBe(true)
})
test('ACK perdido conserva o mesmo requestId na repetição e não duplica clique concorrente', async () => {
  let tries = 0
  let resolve!: (r: Response) => void
  install((call) =>
    call.method === 'GET'
      ? Response.json({ state: 'absent' })
      : ++tries === 1
        ? new Promise((r) => {
            resolve = r
          })
        : Response.json({
            state: 'present',
            requestId: (call.body as { requestId: string }).requestId,
          }),
  )
  renderSetup()
  const button = await screen.findByRole('button', { name: 'Preparar minha família' })
  fireEvent.click(button)
  fireEvent.click(button)
  expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1)
  await act(async () => resolve(Response.json({ error: { code: 'UNKNOWN' } }, { status: 503 })))
  fireEvent.click(await screen.findByRole('button', { name: 'Conferir preparação' }))
  expect(await screen.findByText('Escolher o pacote')).toBeTruthy()
  const posts = calls.filter((c) => c.method === 'POST')
  expect(posts).toHaveLength(2)
  expect(posts[0]?.body).toEqual(posts[1]?.body)
})
test('existente não cria; recuperação/ambiguidade não cria; indisponibilidade não vira vazio', async () => {
  for (const state of ['present', 'attention', 'error']) {
    install(() =>
      state === 'error'
        ? Response.json({ error: { code: 'DOWN' } }, { status: 503 })
        : Response.json({ state }),
    )
    const view = renderSetup()
    if (state === 'present') expect(await screen.findByText('Escolher o pacote')).toBeTruthy()
    else if (state === 'attention')
      expect(await screen.findByRole('link', { name: 'Ver Minha família' })).toBeTruthy()
    else expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Preparar minha família' })).toBeNull()
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(0)
    view.unmount()
  }
})
test('ACK de A não libera o pacote de B após troca de sessão e intervalo render→effect', async () => {
  let resolve!: (r: Response) => void
  install((call) =>
    call.method === 'POST'
      ? new Promise((r) => {
          resolve = r
        })
      : Response.json({ state: call.viewer === viewer ? 'absent' : 'attention' }),
  )
  const view = renderSetup()
  fireEvent.click(await screen.findByRole('button', { name: 'Preparar minha família' }))
  const first = calls.find((c) => c.method === 'POST')
  view.rerender(
    <FamilySubscribeSetup viewerId="22222222-2222-4222-8222-222222222222">
      <p>Escolher o pacote B</p>
    </FamilySubscribeSetup>,
  )
  await act(async () =>
    resolve(
      Response.json({
        state: 'present',
        requestId: (first?.body as { requestId: string }).requestId,
      }),
    ),
  )
  expect(await screen.findByRole('link', { name: 'Ver Minha família' })).toBeTruthy()
  expect(screen.queryByText('Escolher o pacote B')).toBeNull()
})
test('unmount encerra a sessão da preparação, mesmo com ACK posterior', async () => {
  let resolve!: (r: Response) => void
  install((call) =>
    call.method === 'POST'
      ? new Promise((r) => {
          resolve = r
        })
      : Response.json({ state: 'absent' }),
  )
  const view = renderSetup()
  fireEvent.click(await screen.findByRole('button', { name: 'Preparar minha família' }))
  const post = calls.find((c) => c.method === 'POST')
  view.unmount()
  await act(async () =>
    resolve(
      Response.json({
        state: 'present',
        requestId: (post?.body as { requestId: string }).requestId,
      }),
    ),
  )
  expect(screen.queryByText('Escolher o pacote')).toBeNull()
  expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1)
})

test('vínculo aparece entre leitura e clique: conflito encaminha para Minha família, sem repetir criação', async () => {
  install((call) =>
    call.method === 'GET'
      ? Response.json({ state: 'absent' })
      : Response.json({ error: { code: 'FAMILY_SETUP_CONFLICT' } }, { status: 409 }),
  )
  renderSetup()
  fireEvent.click(await screen.findByRole('button', { name: 'Preparar minha família' }))
  expect(await screen.findByRole('link', { name: 'Ver Minha família' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Conferir preparação' })).toBeNull()
  expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1)
})
