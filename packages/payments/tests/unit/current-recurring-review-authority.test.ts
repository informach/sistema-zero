import { expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import {
  CurrentRecurringReviewAuthority,
  RecurringReviewAuthorityUnavailableError,
} from '../../src/domain/subscription/current-recurring-review-authority'
import { RecurringReviewAuthorityClient } from '../../src/infrastructure/gateways/recurring-review-authority.client'
import {
  REVIEW_ACTOR,
  syntheticReviewAuthority,
  syntheticReviewSource,
} from '../fakes/recurring-review-authority'

const id = '00000000-0000-4000-8000-000000000061'
const actor = () => ({
  userId: REVIEW_ACTOR,
  sessionId: '00000000-0000-4000-8000-000000000060',
  sessionExpiresAt: new Date(Date.now() + 60000).toISOString(),
})
const body = {
  consumerId: 'owner-real',
  key: 'original-execution',
  resolution: 'new_amount',
  note: 'Synthetic current-authority command',
}

test('current role, not the old JWT role, authorizes this exact target/action/body', async () => {
  expect(
    await syntheticReviewSource(Date.now, 'staff').capture(actor(), null, 'list', {}),
  ).toBeInstanceOf(CurrentRecurringReviewAuthority)
  await expect(
    syntheticReviewSource(Date.now, 'staff').capture(actor(), id, 'resolve', body),
  ).rejects.toBeInstanceOf(ForbiddenError)
  await expect(
    syntheticReviewSource(Date.now, 'customer').capture(actor(), id, 'detail', {}),
  ).rejects.toBeInstanceOf(ForbiddenError)
  const current = await syntheticReviewAuthority(id, 'resolve', body)
  expect(() => current.assertFor(id, 'resolve', { ...body, key: 'other' })).toThrow(ForbiddenError)
  expect(() => current.assertFor(crypto.randomUUID(), 'resolve', body)).toThrow(ForbiddenError)
  expect(() => current.assertFor(id, 'detail', {})).toThrow(ForbiddenError)
})

test('original source window expires during RPC and cannot reopen after clock rollback', async () => {
  let now = Date.now()
  await expect(
    CurrentRecurringReviewAuthority.capture({
      actor: actor(),
      subscriptionId: id,
      kind: 'detail',
      body: {},
      clock: () => now,
      read: async (request) => {
        const at = now
        now += 2001
        return {
          state: 'resolved',
          request,
          accountId: REVIEW_ACTOR,
          role: 'admin',
          userVersion: 1,
          checkedAt: new Date(at).toISOString(),
          validUntil: new Date(at + 2000).toISOString(),
        }
      },
    }),
  ).rejects.toBeInstanceOf(RecurringReviewAuthorityUnavailableError)
  now = Date.now()
  const current = await syntheticReviewAuthority(id, 'detail', {}, () => now)
  now += 2001
  expect(() => current.assertCurrent()).toThrow(RecurringReviewAuthorityUnavailableError)
  now -= 2001
  expect(() => current.assertCurrent()).toThrow(RecurringReviewAuthorityUnavailableError)
})

test('denied, mismatched SID echo and future timestamps are rejected', async () => {
  for (const mode of ['denied', 'other_sid', 'future'] as const) {
    await expect(
      CurrentRecurringReviewAuthority.capture({
        actor: actor(),
        subscriptionId: id,
        kind: 'detail',
        body: {},
        read: async (request) => {
          if (mode === 'denied') return { state: 'denied', request }
          const at = Date.now() + (mode === 'future' ? 10000 : 0)
          return {
            state: 'resolved',
            request:
              mode === 'other_sid'
                ? { ...request, actor: { ...request.actor, sessionId: crypto.randomUUID() } }
                : request,
            accountId: REVIEW_ACTOR,
            role: 'admin',
            userVersion: 1,
            checkedAt: new Date(at).toISOString(),
            validUntil: new Date(at + 2000).toISOString(),
          }
        },
      }),
    ).rejects.toBeInstanceOf(
      mode === 'denied' ? ForbiddenError : RecurringReviewAuthorityUnavailableError,
    )
  }
})

test('existing Payments HMAC producer signs the exact source path/body with redirects disabled', async () => {
  const secret = 'synthetic-recurring-source-key',
    path = '/auth/internal/own-regular-session'
  let observed = false
  const client = new RecurringReviewAuthorityClient({
    baseUrl: 'https://gateway.example.test/',
    hmacSecret: secret,
    fetchImpl: Object.assign(
      async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
        expect(String(input)).toBe(`https://gateway.example.test${path}`)
        expect(init?.redirect).toBe('error')
        expect(init?.cache).toBe('no-store')
        const headers = new Headers(init?.headers),
          raw = String(init?.body),
          signature = headers.get('x-signature') ?? ''
        const timestamp = Number(signature.split(',')[0]?.slice(2))
        expect(headers.get('x-consumer-id')).toBe('payments')
        expect(headers.get('authorization')).toBeNull()
        expect(signature).toBe(
          `t=${timestamp},v1=${signHmac(secret, canonicalHmacMessage({ method: 'POST', path, body: raw }), timestamp)}`,
        )
        const request = JSON.parse(raw),
          at = Date.now()
        observed = true
        return Response.json({
          state: 'resolved',
          request,
          accountId: REVIEW_ACTOR,
          role: 'admin',
          userVersion: 1,
          checkedAt: new Date(at).toISOString(),
          validUntil: new Date(at + 2000).toISOString(),
        })
      },
      { preconnect: fetch.preconnect },
    ),
  })
  expect(await client.capture(actor(), id, 'resolve', body)).toBeInstanceOf(
    CurrentRecurringReviewAuthority,
  )
  expect(observed).toBe(true)
})

test('missing source configuration and oversized source responses fail closed', async () => {
  await expect(
    new RecurringReviewAuthorityClient({}).capture(actor(), id, 'detail', {}),
  ).rejects.toBeInstanceOf(RecurringReviewAuthorityUnavailableError)
  const client = new RecurringReviewAuthorityClient({
    baseUrl: 'https://gateway.example.test',
    hmacSecret: 'synthetic',
    fetchImpl: Object.assign(async () => new Response(' '.repeat(4097)), {
      preconnect: fetch.preconnect,
    }),
  })
  await expect(client.capture(actor(), id, 'detail', {})).rejects.toBeInstanceOf(
    RecurringReviewAuthorityUnavailableError,
  )
})
