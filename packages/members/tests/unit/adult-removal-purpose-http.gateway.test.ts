import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  AdultRemovalPurposeRequestSchema,
  canonicalAdultRemovalPurpose,
} from '@sistemazero/core/account-removal/purpose'
import { sha256Hex } from '@sistemazero/core/security'
import {
  AdultRemovalPurposeUnavailableError,
  captureAdultRemovalPurpose,
} from '../../src/domain/account-removal/purpose-source'
import { createAdultRemovalPurposeHttpGateway } from '../../src/infrastructure/gateways/adult-removal-purpose-http.gateway'

const at = Date.parse('2026-12-01T00:00:00Z')
function fixture() {
  const request = AdultRemovalPurposeRequestSchema.parse({
      purpose: 'adult_removal_purpose_v2',
      operationId: randomUUID(),
      target: { kind: 'adult_account', accountId: randomUUID() },
    }),
    confirmation = {
      operationId: request.operationId,
      caseId: randomUUID(),
      target: request.target,
      state: 'confirmed' as const,
      purposeHash: '1'.repeat(64),
      confirmedAt: new Date(at).toISOString(),
      counts: {
        profiles: 1,
        guardianships: 1,
        financialFamilies: 1,
        memberships: 1,
        adultInstitutionLinks: 0,
      },
      captureHash: '2'.repeat(64),
      scopeHash: '3'.repeat(64),
      fencedAccountVersion: 1,
    },
    value = {
      source: 'auth-adult-removal-purpose-v2' as const,
      request,
      confirmation,
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 2000).toISOString(),
      snapshotHash: sha256Hex(canonicalAdultRemovalPurpose({ request, confirmation })),
    }
  return { request, value }
}
test('gateway envia só operação/alvo/propósito com token e conserva facts congelados', async () => {
  const f = fixture(),
    gateway = createAdultRemovalPurposeHttpGateway({
      baseUrl: 'https://auth.example.invalid',
      internalToken: 'private-purpose',
      clock: () => new Date(at),
      fetchImpl: async (url, init) => {
        expect(url.pathname).toBe('/auth/internal/adult-removal-purpose')
        expect(init?.headers).toEqual({
          'content-type': 'application/json',
          'x-internal-token': 'private-purpose',
        })
        expect(JSON.parse(String(init?.body))).toEqual(f.request)
        expect(init?.signal).toBeInstanceOf(AbortSignal)
        return Response.json(f.value)
      },
    }),
    facts = await gateway.read(f.request)
  expect(facts.confirmation?.purposeHash).toBe(f.value.confirmation.purposeHash)
  expect(Object.isFrozen(facts.request.target)).toBe(true)
  expect(Object.isFrozen(facts.confirmation?.counts)).toBe(true)
  expect(Object.isFrozen(facts.confirmation)).toBe(true)
})
test('gateway recusa pedido trocado mesmo com frame e hash válidos', async () => {
  const f = fixture(),
    other = fixture()
  const gateway = createAdultRemovalPurposeHttpGateway({
    baseUrl: 'https://auth.example.invalid',
    internalToken: 'token',
    clock: () => new Date(at),
    fetchImpl: async () => Response.json(other.value),
  })
  await expect(gateway.read(f.request)).rejects.toBeInstanceOf(AdultRemovalPurposeUnavailableError)
})
test('gateway não transforma falha HTTP/JSON/hash/prova privada em ausência ou aprovação', async () => {
  const f = fixture()
  for (const response of [
    new Response('error', { status: 503 }),
    new Response('not JSON'),
    Response.json({ ...f.value, snapshotHash: '0'.repeat(64) }),
    Response.json({
      ...f.value,
      confirmation: { ...f.value.confirmation, sessionSnapshotId: randomUUID() },
    }),
    Response.json({ ...f.value, validUntil: new Date(at + 2001).toISOString() }),
  ]) {
    const gateway = createAdultRemovalPurposeHttpGateway({
      baseUrl: 'https://auth.example.invalid',
      internalToken: 'token',
      clock: () => new Date(at),
      fetchImpl: async () => response,
    })
    await expect(gateway.read(f.request)).rejects.toBeInstanceOf(
      AdultRemovalPurposeUnavailableError,
    )
  }
  const aborted = createAdultRemovalPurposeHttpGateway({
    baseUrl: 'https://auth.example.invalid',
    internalToken: 'token',
    clock: () => new Date(at),
    fetchImpl: async () => {
      throw new DOMException('Aborted', 'AbortError')
    },
  })
  await expect(aborted.read(f.request)).rejects.toBeInstanceOf(AdultRemovalPurposeUnavailableError)
})
test('ausência real permanece null sem fabricar confirmação e guard vence até fim do uso', async () => {
  const f = fixture(),
    missing = {
      ...f.value,
      confirmation: null,
      snapshotHash: sha256Hex(
        canonicalAdultRemovalPurpose({ request: f.request, confirmation: null }),
      ),
    },
    gateway = createAdultRemovalPurposeHttpGateway({
      baseUrl: 'https://auth.example.invalid',
      internalToken: 'token',
      clock: () => new Date(at),
      fetchImpl: async () => Response.json(missing),
    })
  expect((await gateway.read(f.request)).confirmation).toBeNull()
  let time = at
  const captured = captureAdultRemovalPurpose(f.value, f.request, () => new Date(time))
  expect(captured.assertCurrent()).toBe(at)
  time = at + 2000
  expect(() => captured.assertCurrent()).toThrow(AdultRemovalPurposeUnavailableError)
})
test('gateway recusa clock inválido/reverso, fonte futura/expirada e token ausente antes de enviar', async () => {
  const f = fixture()
  let sends = 0,
    time = at
  const missingToken = createAdultRemovalPurposeHttpGateway({
    baseUrl: 'https://auth.example.invalid',
    internalToken: undefined,
    clock: () => new Date(at),
    fetchImpl: async () => {
      sends++
      return Response.json(f.value)
    },
  })
  await expect(missingToken.read(f.request)).rejects.toBeInstanceOf(
    AdultRemovalPurposeUnavailableError,
  )
  expect(sends).toBe(0)
  for (const end of [at - 1, at + 2000, Number.NaN]) {
    time = at
    const gateway = createAdultRemovalPurposeHttpGateway({
      baseUrl: 'https://auth.example.invalid',
      internalToken: 'token',
      clock: () => new Date(time),
      fetchImpl: async () => {
        time = end
        return Response.json(f.value)
      },
    })
    await expect(gateway.read(f.request)).rejects.toBeInstanceOf(
      AdultRemovalPurposeUnavailableError,
    )
  }
  const future = {
    ...f.value,
    checkedAt: new Date(at + 1).toISOString(),
    validUntil: new Date(at + 2001).toISOString(),
  }
  expect(() => captureAdultRemovalPurpose(future, f.request, () => new Date(at))).toThrow(
    AdultRemovalPurposeUnavailableError,
  )
})
