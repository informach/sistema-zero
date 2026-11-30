import { describe, expect, test } from 'bun:test'
import type { ConsentSelection, CurrentConsentState } from '@sistemazero/core/consents'
import { createConsentHttpGateway } from '../../src/infrastructure/gateways/consent-http.gateway'

const selection: ConsentSelection = {
  profileId: '11111111-aaaa-4111-8111-111111111111',
  purpose: 'live_camera',
  context: { kind: 'workshop_session', sessionId: '22222222-aaaa-4222-8222-222222222222' },
}
const now = new Date('2026-11-30T12:00:00.000Z')
const state: CurrentConsentState = {
  selection,
  state: 'allowed',
  reason: 'current_consent',
  decisionRefs: ['33333333-aaaa-4333-8333-333333333333'],
  validUntil: new Date(now.getTime() + 2_000).toISOString(),
}
function fixture(body: unknown = state, status = 200, clock: () => Date = () => now) {
  const calls: { url: string; init: RequestInit | undefined }[] = []
  const gateway = createConsentHttpGateway({
    baseUrl: 'http://auth.internal/',
    internalToken: 'consent-test-token',
    clock,
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init })
      return Response.json(body, { status })
    },
  })
  return { gateway, calls }
}

describe('current consent authority transport', () => {
  test('uses internal credential and canonical scope, with no browser identity or consent cache', async () => {
    const { gateway, calls } = fixture()
    expect(
      await gateway.current({ ...selection, profileId: selection.profileId.toUpperCase() }),
    ).toEqual(state)
    await gateway.current(selection)
    expect(calls).toHaveLength(2)
    expect(calls[0]?.url).toBe('http://auth.internal/auth/internal/consent-state')
    expect(calls[0]?.init?.headers).toEqual({
      'content-type': 'application/json',
      'x-internal-token': 'consent-test-token',
    })
    expect(JSON.parse(String(calls[0]?.init?.body))).toEqual(selection)
    expect(calls[0]?.init?.cache).toBe('no-store')
    expect(calls[0]?.init?.signal).toBeInstanceOf(AbortSignal)
  })
  test('preserves explicit negative, pending and unavailable decisions without inventing acceptance', async () => {
    const responses: CurrentConsentState[] = [
      { ...state, state: 'denied', reason: 'negative_decision' },
      { ...state, state: 'pending', reason: 'missing_consent', decisionRefs: [] },
      {
        ...state,
        state: 'temporarily_unavailable',
        reason: 'policy_unavailable',
        decisionRefs: [],
      },
    ]
    for (const body of responses)
      expect(await fixture(body).gateway.current(selection)).toEqual(body)
  })
  test('rejects another profile, purpose or context even if all other fields are valid', async () => {
    for (const change of [
      { profileId: '44444444-aaaa-4444-8444-444444444444' },
      { purpose: 'live_recording' },
      { context: { kind: 'platform' } },
      { context: { kind: 'workshop_session', sessionId: '55555555-aaaa-4555-8555-555555555555' } },
    ])
      await expect(
        fixture({ ...state, selection: { ...selection, ...change } }).gateway.current(selection),
      ).rejects.toThrow('fora da seleção')
  })
  test('rejects expired, overlong, malformed or privately enriched responses', async () => {
    for (const body of [
      { ...state, validUntil: now.toISOString() },
      { ...state, validUntil: new Date(now.getTime() + 2_001).toISOString() },
      { ...state, state: 'allowed', decisionRefs: [] },
      { ...state, authorEmail: 'private@example.test' },
      { ...state, validUntil: 'invalid' },
    ])
      await expect(fixture(body).gateway.current(selection)).rejects.toThrow()
  })
  test('checks validity after response parsing and rejects a reversed or invalid clock', async () => {
    for (const final of [
      new Date(now.getTime() + 2_000),
      new Date(now.getTime() - 1),
      new Date(Number.NaN),
    ]) {
      let calls = 0
      await expect(
        fixture(state, 200, () => (calls++ === 0 ? now : final)).gateway.current(selection),
      ).rejects.toThrow('validade')
    }
  })
  test('rejects upstream failure and missing internal configuration, with no preference fallback', async () => {
    for (const status of [401, 403, 404, 409, 503])
      await expect(
        fixture({ error: { code: 'UNAVAILABLE' } }, status).gateway.current(selection),
      ).rejects.toThrow(`respondeu ${status}`)
    for (const config of [
      { internalToken: '' },
      { baseUrl: 'http://name:secret@auth.internal' },
      { baseUrl: 'http://auth.internal/wrong-path' },
      { timeoutMs: 2_001 },
    ])
      expect(() =>
        createConsentHttpGateway({
          baseUrl: 'http://auth.internal',
          internalToken: 'test-token',
          ...config,
        }),
      ).toThrow()
  })
})
