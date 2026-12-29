import { afterEach, describe, expect, test } from 'bun:test'
import type { ParentAgeRegularizationView } from '@sistemazero/core/assurance/parent-age-declaration'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ParentAgeRegularization } from '../src/app/(app)/minha-familia/_components/parent-age-regularization'

const profileId = '44444444-aaaa-4444-8444-444444444444'
const view: ParentAgeRegularizationView = {
  profileId,
  label: 'Lua',
  birthDate: '2016-04-10',
  profileAgeVersion: 3,
  guardianAuthorizationVersion: 2,
  status: {
    state: 'declaration_available',
    terms: {
      policyId: '55555555-aaaa-4555-8555-555555555555',
      policyVersion: 'synthetic-v1',
      methodRef: '77777777-aaaa-4777-8777-777777777777',
      bodySha256: 'a'.repeat(64),
      rationale: 'Política sintética de uso educativo.',
    },
  },
}
type Call = { url: string; method: string; body: unknown }
const originalFetch = globalThis.fetch
let calls: Call[] = []
function serve(handler: (call: Call) => Response | Promise<Response>) {
  calls = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = {
        url: String(input),
        method: init?.method ?? 'GET',
        body: init?.body ? JSON.parse(String(init.body)) : null,
      }
      calls.push(call)
      return handler(call)
    },
    { preconnect: originalFetch.preconnect },
  )
}
function receipt(call: Call) {
  const command = call.body
  if (!command || typeof command !== 'object' || !('requestId' in command))
    throw new Error('Comando ausente.')
  return {
    requestId: command.requestId,
    profileId,
    profileAgeVersion: 3,
    assessmentId: '88888888-aaaa-4888-8888-888888888888',
    recordedAt: '2026-12-02T12:00:00.000Z',
  }
}
async function confirm() {
  const checkbox = await screen.findByRole('checkbox')
  fireEvent.click(checkbox)
  fireEvent.click(screen.getByRole('button', { name: 'Registrar declaração' }))
}
afterEach(() => {
  globalThis.fetch = originalFetch
})
describe('regularização etária na área dos responsáveis', () => {
  test('exige confirmação explícita, envia só versões e termos e relê a situação atual', async () => {
    let recorded = false
    serve((call) => {
      if (call.method === 'POST') {
        recorded = true
        return Response.json(receipt(call))
      }
      return Response.json(
        recorded
          ? { ...view, status: { state: 'not_required', basis: 'restricted_education' } }
          : view,
      )
    })
    render(<ParentAgeRegularization profileId={profileId} />)
    const button = await screen.findByRole('button', { name: 'Registrar declaração' })
    expect(button.hasAttribute('disabled')).toBe(true)
    expect(calls.some((call) => call.method === 'POST')).toBe(false)
    await confirm()
    await screen.findByText(/Declaração registrada/)
    await screen.findByText(/A idade permanece sem verificação suficiente/)
    expect(calls.filter((call) => call.method === 'GET')).toHaveLength(2)
    const post = calls.find((call) => call.method === 'POST')
    expect(post?.body).toMatchObject({
      expectedProfileAgeVersion: 3,
      expectedGuardianVersion: 2,
      declaration: { confirmation: 'i_declare_birth_date_for_this_child' },
    })
    expect(Object.keys(post?.body ?? {})).toEqual([
      'requestId',
      'expectedProfileAgeVersion',
      'expectedGuardianVersion',
      'declaration',
    ])
  })
  test('uma resposta perdida conserva o mesmo comando ao repetir e não exibe sucesso', async () => {
    serve((call) =>
      call.method === 'GET' ? Response.json(view) : Promise.reject(new Error('rede interrompida')),
    )
    render(<ParentAgeRegularization profileId={profileId} />)
    await confirm()
    await screen.findByRole('alert')
    expect(screen.queryByText(/Declaração registrada/) === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Registrar declaração' }))
    await waitFor(() => expect(calls.filter((call) => call.method === 'POST')).toHaveLength(2))
    const posts = calls.filter((call) => call.method === 'POST')
    expect(posts[0]?.body).toEqual(posts[1]?.body)
  })
  test.each([
    'target',
    'session',
  ] as const)('descarta resposta tardia depois de trocar %s', async (kind) => {
    const pending: { resolve?: (response: Response) => void; call?: Call } = {}
    serve((call) =>
      call.method === 'POST'
        ? new Promise((resolve) => {
            pending.resolve = resolve
            pending.call = call
          })
        : Response.json({ ...view, profileId: call.url.split('/')[4] }),
    )
    const mounted = render(<ParentAgeRegularization profileId={profileId} />)
    await confirm()
    await waitFor(() => expect(typeof pending.resolve).toBe('function'))
    if (kind === 'target')
      mounted.rerender(<ParentAgeRegularization profileId="99999999-aaaa-4999-8999-999999999999" />)
    else
      act(() => {
        window.dispatchEvent(new Event('sz:session-changed'))
      })
    if (!pending.resolve || !pending.call) throw new Error('Pedido não iniciado.')
    const response = Response.json(receipt(pending.call)),
      release = pending.resolve
    await act(async () => {
      release(response)
      await Promise.resolve()
    })
    expect(screen.queryByText(/Declaração registrada/) === null).toBe(true)
    expect(calls.filter((call) => call.method === 'GET')).toHaveLength(kind === 'target' ? 2 : 1)
  })
  test('conflito exige nova leitura e autenticação recente oferece retorno à aba correta', async () => {
    let conflict = true
    serve((call) =>
      call.method === 'GET'
        ? Response.json(view)
        : Response.json(
            {
              error: {
                code: conflict ? 'AGE_ASSESSMENT_CONFLICT' : 'PARENT_REAUTH_REQUIRED',
                message: conflict ? 'Confira a versão atual.' : 'Entre novamente como responsável.',
              },
            },
            { status: conflict ? 409 : 403 },
          ),
    )
    render(<ParentAgeRegularization profileId={profileId} />)
    await confirm()
    await screen.findByText('Confira a versão atual.')
    expect(screen.queryByRole('checkbox') === null).toBe(true)
    conflict = false
    fireEvent.click(screen.getByRole('button', { name: 'Conferir novamente' }))
    await confirm()
    const link = await screen.findByRole('link', { name: 'Confirmar que é você' })
    expect(link.getAttribute('href')).toBe(
      `/minha-familia/confirmar?next=${encodeURIComponent(`/minha-familia/crianca/${profileId}?aba=perfil`)}&acao=declarar-idade`,
    )
  })
  test.each([
    { state: 'birth_date_required' },
    { state: 'manual_review_required', reason: 'prior_human_review' },
    { state: 'temporarily_unavailable', reason: 'policy_unavailable' },
    { state: 'not_required', basis: 'human_verification' },
  ] as const)('o estado $state não permite enviar declaração', async (status) => {
    serve(() =>
      Response.json({
        ...view,
        birthDate: status.state === 'birth_date_required' ? null : view.birthDate,
        status,
      }),
    )
    render(<ParentAgeRegularization profileId={profileId} />)
    await waitFor(() => expect(screen.queryByText('Conferindo o cadastro…') === null).toBe(true))
    expect(screen.queryByRole('checkbox') === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Registrar declaração' }) === null).toBe(true)
    expect(calls.some((call) => call.method === 'POST')).toBe(false)
  })
})
