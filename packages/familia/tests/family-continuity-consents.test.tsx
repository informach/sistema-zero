import { afterEach, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { type RecordConsentCommand, RecordConsentCommandSchema } from '@sistemazero/core/consents'
import { resetPageSessionIdForTests } from '@sistemazero/member-shell/lib/session-fetch'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { OwnConsentCard } from '../src/components/familia/consents/consent-card'
import { OwnConsents } from '../src/components/familia/consents/consent-choices'

const userId = randomUUID(),
  profileId = randomUUID(),
  policyId = randomUUID(),
  decisionId = randomUUID()
const originalFetch = globalThis.fetch
const selection = {
  profileId,
  purpose: 'voice_messages' as const,
  context: { kind: 'platform' as const },
}
function review(ownDecision: unknown = null, unavailable = false) {
  return {
    selection,
    policy: unavailable
      ? null
      : {
          id: policyId,
          purpose: selection.purpose,
          contextKind: 'platform',
          policyVersion: 'own-v1',
          textVersion: 'own-v1',
          textSha256: 'a'.repeat(64),
          textBody: 'Escolho usar voz nos meus recados.',
        },
    ownDecision,
    effective: unavailable
      ? { state: 'temporarily_unavailable', reason: 'policy_unavailable' }
      : ownDecision
        ? { state: 'allowed', reason: 'current_consent' }
        : { state: 'pending', reason: 'missing_consent' },
    custody: 'family_account',
    blockedByGeneralDecision: false,
    reauthenticationRequired: false,
    canAllow: !unavailable,
  }
}
function receipt(command: RecordConsentCommand) {
  return {
    ...selection,
    id: decisionId,
    userId,
    policyId: command.policyId,
    decision: command.decision,
    sequence: command.expectedSequence + 1,
    replacesDecisionId: command.replacesDecisionId,
    policyVersion: 'own-v1',
    textVersion: 'own-v1',
    textSha256: 'a'.repeat(64),
    createdAt: '2026-12-10T12:00:00Z',
    expiresAt: null,
    guardianAuthorizationVersion: null,
    authorityDecisionRef: null,
    ownerAuthorizationVersion: 1,
  }
}
function ownDecision(command: RecordConsentCommand) {
  const row = receipt(command)
  return {
    id: row.id,
    decision: row.decision,
    sequence: row.sequence,
    policyId: row.policyId,
    policyVersion: row.policyVersion,
    textVersion: row.textVersion,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
  }
}
type Call = { path: string; init?: RequestInit; command: RecordConsentCommand | null }
function serve(handler: (call: Call) => Response | Promise<Response>) {
  const calls: Call[] = []
  resetPageSessionIdForTests()
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input)
      const call = {
        path,
        init,
        command: path.endsWith('/revisao')
          ? null
          : RecordConsentCommandSchema.parse(JSON.parse(String(init?.body))),
      }
      calls.push(call)
      return handler(call)
    },
    { preconnect: originalFetch.preconnect },
  )
  return calls
}
afterEach(() => {
  globalThis.fetch = originalFetch
  resetPageSessionIdForTests()
})
function card() {
  return render(<OwnConsentCard userId={userId} {...selection} />)
}
async function allow() {
  await screen.findByText('Escolho usar voz nos meus recados.')
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByRole('button', { name: 'Autorizar esta versão' }))
}

test('finalidades próprias só leem ao abrir e registram o aceite explícito no ledger próprio', async () => {
  let recorded: RecordConsentCommand | null = null
  const calls = serve((call) => {
    if (call.command) {
      recorded = call.command
      return Response.json(receipt(call.command))
    }
    return Response.json(review(recorded ? ownDecision(recorded) : null))
  })
  render(<OwnConsents userId={userId} profileId={profileId} />)
  expect(calls).toHaveLength(0)
  expect(screen.queryByText('Ajuda do suporte no meu perfil') !== null).toBe(true)
  const details = screen.getByText('Voz para recados').closest('details')
  if (!(details instanceof HTMLDetailsElement)) throw new Error('Finalidade sem controle nativo.')
  await act(async () => {
    const toggled = new Promise<void>((resolve) =>
      details.addEventListener('toggle', () => resolve(), { once: true }),
    )
    details.open = true
    await toggled
  })
  await allow()
  await screen.findByText('Sua decisão foi registrada.')
  expect(calls.map((call) => call.path)).toEqual([
    '/api/familia/continuidade/consentimentos/revisao',
    '/api/familia/continuidade/consentimentos',
    '/api/familia/continuidade/consentimentos/revisao',
  ])
  expect(calls[1]?.command).toMatchObject({
    ...selection,
    policyId,
    decision: 'allow',
    expectedSequence: 0,
  })
  expect(Object.hasOwn(calls[1]?.command ?? {}, 'userId')).toBe(false)
  expect(screen.queryByText(/outro responsável/) === null).toBe(true)
})

test('resposta perdida repete somente o mesmo comando próprio após nova ação explícita', async () => {
  let attempts = 0,
    recorded: RecordConsentCommand | null = null
  const calls = serve((call) => {
    if (!call.command) return Response.json(review(recorded ? ownDecision(recorded) : null))
    recorded = call.command
    if (++attempts === 1) throw new TypeError('Resposta perdida')
    return Response.json(receipt(call.command))
  })
  card()
  await allow()
  await screen.findByRole('alert')
  expect(calls).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: 'Autorizar esta versão' }))
  await screen.findByText('Sua decisão foi registrada.')
  const writes = calls.filter((call) => call.command)
  expect(writes).toHaveLength(2)
  expect(writes[0]?.command).toEqual(writes[1]?.command)
})

test.each([
  'guardian',
  'other-user',
])('recibo de outra autoridade não confirma uma escolha própria: %s', async (kind) => {
  const calls = serve((call) => {
    if (!call.command) return Response.json(review())
    const row = receipt(call.command)
    return Response.json(
      kind === 'other-user'
        ? { ...row, userId: randomUUID() }
        : {
            ...row,
            guardianAuthorizationVersion: 1,
            authorityDecisionRef: randomUUID(),
            ownerAuthorizationVersion: undefined,
          },
    )
  })
  card()
  await allow()
  await screen.findByRole('alert')
  expect(screen.queryByText('Sua decisão foi registrada.') === null).toBe(true)
  expect(calls).toHaveLength(2)
})

test('troca de sessão aborta a decisão em andamento e descarta o recibo anterior', async () => {
  const deferred = Promise.withResolvers<Response>()
  const calls = serve((call) => (call.command ? deferred.promise : Response.json(review())))
  card()
  await allow()
  await waitFor(() => expect(calls).toHaveLength(2))
  await act(async () => {
    window.dispatchEvent(new Event('sz:session-changed'))
  })
  expect(calls[1]?.init?.signal?.aborted).toBe(true)
  const command = calls[1]?.command
  if (!command) throw new Error('Comando próprio não começou.')
  await act(async () => {
    deferred.resolve(Response.json(receipt(command)))
  })
  expect(calls).toHaveLength(2)
  expect(screen.queryByText('Escolho usar voz nos meus recados.') === null).toBe(true)
  expect(screen.queryByText('Sua decisão foi registrada.') === null).toBe(true)
})

test('retirar negativa anterior continua possível sem texto publicado e não restaura aceite antigo', async () => {
  const prior = {
    id: randomUUID(),
    decision: 'deny',
    sequence: 1,
    policyId,
    policyVersion: 'own-v1',
    textVersion: 'own-v1',
    createdAt: '2026-12-09T12:00:00Z',
    expiresAt: null,
  }
  let recorded: RecordConsentCommand | null = null
  const calls = serve((call) => {
    if (!call.command) return Response.json(review(recorded ? ownDecision(recorded) : prior, true))
    recorded = call.command
    return Response.json(receipt(call.command))
  })
  card()
  fireEvent.click(await screen.findByRole('button', { name: 'Retirar minha negativa' }))
  await screen.findByText('Sua decisão foi registrada.')
  expect(calls[1]?.command).toMatchObject({
    ...selection,
    decision: 'withdraw',
    expectedSequence: 1,
    replacesDecisionId: prior.id,
    policyId,
  })
  expect(screen.queryByRole('button', { name: 'Autorizar esta versão' }) === null).toBe(true)
})
