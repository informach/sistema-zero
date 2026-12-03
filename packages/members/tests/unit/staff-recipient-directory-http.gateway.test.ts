import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalStaffRecipientDirectorySnapshot,
  type StaffRecipientDirectoryRecord,
  StaffRecipientDirectoryRequestSchema,
} from '@sistemazero/core/staff'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import { captureStaffRecipientDirectory } from '../../src/domain/conversations/staff-recipient-directory'
import { createStaffRecipientDirectoryHttpGateway } from '../../src/infrastructure/gateways/staff-recipient-directory-http.gateway'

const at = Date.parse('2026-12-01T00:00:00Z')
function fixture() {
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    profileId = randomUUID(),
    request = StaffRecipientDirectoryRequestSchema.parse({
      actor,
      query: { kind: 'select', profileIds: [profileId] },
    }),
    records = [
      {
        profileId,
        profile: {
          profileId,
          creatorAccountSnapshotId: randomUUID(),
          displayName: 'Apelido',
          status: 'active',
          admissionState: 'ready',
          detailsVersion: 1,
          createdAt: '2026-11-29T00:00:00.123456Z',
          custody: null,
          familyState: null,
        },
      },
    ] satisfies StaffRecipientDirectoryRecord[],
    page = { total: 1, nextCursor: null },
    value = {
      source: 'staff-recipient-directory-v1',
      request,
      operator: {
        state: 'resolved',
        request: { actor, action: 'read' },
        role: 'staff',
        userVersion: 0,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      },
      records,
      page,
      snapshotHash: sha256Hex(canonicalStaffRecipientDirectorySnapshot({ records, page })),
    }
  return { request, value }
}
test('gateway do diretório envia só token privado e pedido normalizado, conferindo hash e origem', async () => {
  const f = fixture(),
    gateway = createStaffRecipientDirectoryHttpGateway({
      baseUrl: 'https://auth.example.invalid',
      internalToken: 'directory-test-token',
      clock: () => new Date(at),
      fetchImpl: async (url, init) => {
        expect(url.pathname).toBe('/auth/internal/staff-recipient-directory')
        expect(init?.headers).toEqual({
          'content-type': 'application/json',
          'x-internal-token': 'directory-test-token',
        })
        expect(JSON.parse(String(init?.body))).toEqual(f.request)
        return Response.json(f.value)
      },
    })
  const result = await gateway.read(f.request)
  expect(result.records).toEqual(f.value.records)
  expect(Object.isFrozen(result.records[0]?.profile)).toBe(true)
  expect(Object.isFrozen(result.request.query)).toBe(true)
})
test('gateway do diretório não simula ausência em HTTP negado, corpo inválido, hash ou operador divergentes', async () => {
  const f = fixture(),
    other = randomUUID(),
    record = f.value.records[0]
  if (!record?.profile) throw new Error('Perfil ausente.')
  const replies = [
    new Response('denied', { status: 403 }),
    new Response('bad json'),
    Response.json({ ...f.value, snapshotHash: '0'.repeat(64) }),
    Response.json({
      ...f.value,
      operator: {
        ...f.value.operator,
        request: { actor: { ...f.request.actor, sessionId: other }, action: 'read' },
      },
    }),
    Response.json({
      ...f.value,
      records: [{ ...record, profile: { ...record.profile, displayName: 'Outro nome' } }],
    }),
  ]
  for (const reply of replies) {
    const gateway = createStaffRecipientDirectoryHttpGateway({
      baseUrl: 'https://auth.example.invalid',
      internalToken: 'token',
      clock: () => new Date(at),
      fetchImpl: async () => reply,
    })
    await expect(gateway.read(f.request)).rejects.toBeInstanceOf(
      StaffConversationAuthorityUnavailableError,
    )
  }
})
test('gateway do diretório exige configuração e conserva prazo até terminar a resposta', async () => {
  const f = fixture()
  let sends = 0,
    time = at
  const gateway = createStaffRecipientDirectoryHttpGateway({
    baseUrl: 'https://auth.example.invalid',
    internalToken: undefined,
    clock: () => new Date(at),
    fetchImpl: async () => {
      sends++
      return Response.json(f.value)
    },
  })
  await expect(gateway.read(f.request)).rejects.toBeInstanceOf(
    StaffConversationAuthorityUnavailableError,
  )
  expect(sends).toBe(0)
  const expired = createStaffRecipientDirectoryHttpGateway({
    baseUrl: 'https://auth.example.invalid',
    internalToken: 'token',
    clock: () => new Date(time),
    fetchImpl: async () => {
      time = at + 2000
      return Response.json(f.value)
    },
  })
  await expect(expired.read(f.request)).rejects.toBeInstanceOf(
    StaffConversationAuthorityUnavailableError,
  )
})
test('gateway do diretório captura seleção antes da rede e fatos recebidos não compartilham objeto do fornecedor', async () => {
  const f = fixture(),
    expected = structuredClone(f.request),
    value = structuredClone(f.value),
    entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>(),
    gateway = createStaffRecipientDirectoryHttpGateway({
      baseUrl: 'https://auth.example.invalid',
      internalToken: 'token',
      clock: () => new Date(at),
      fetchImpl: async () => {
        entered.resolve()
        await release.promise
        return Response.json(value)
      },
    })
  const pending = gateway.read(f.request)
  await entered.promise
  if (f.request.query.kind === 'select') f.request.query.profileIds[0] = randomUUID()
  release.resolve()
  const result = await pending
  expect(result.request).toEqual(expected)
  const captured = captureStaffRecipientDirectory(result, expected, () => new Date(at))
  const mutable = value.records[0]
  if (!mutable) throw new Error('Perfil ausente.')
  mutable.profile.displayName = 'Mutação externa'
  expect(captured.directory.records[0]?.profile?.displayName).toBe('Apelido')
})

test('gateway do diretório recusa outra resposta coerente e com hash válido de ator ou seleção diferentes', async () => {
  const f = fixture(),
    other = randomUUID(),
    differentActor = {
      ...f.value,
      request: { ...f.value.request, actor: { ...f.request.actor, sessionId: other } },
      operator: {
        ...f.value.operator,
        request: { ...f.value.operator.request, actor: { ...f.request.actor, sessionId: other } },
      },
    }
  const missingRecords = [{ profileId: other, profile: null }],
    page = { total: 0, nextCursor: null },
    differentSelection = {
      ...f.value,
      request: { ...f.value.request, query: { kind: 'select', profileIds: [other] } },
      records: missingRecords,
      page,
      snapshotHash: sha256Hex(
        canonicalStaffRecipientDirectorySnapshot({ records: missingRecords, page }),
      ),
    }
  for (const value of [differentActor, differentSelection]) {
    const gateway = createStaffRecipientDirectoryHttpGateway({
      baseUrl: 'https://auth.example.invalid',
      internalToken: 'token',
      clock: () => new Date(at),
      fetchImpl: async () => Response.json(value),
    })
    await expect(gateway.read(f.request)).rejects.toBeInstanceOf(
      StaffConversationAuthorityUnavailableError,
    )
  }
})

test('captura do diretório não aceita renovar a prova original depois de concluída a consulta', async () => {
  const f = fixture()
  let time = at
  const gateway = createStaffRecipientDirectoryHttpGateway({
      baseUrl: 'https://auth.example.invalid',
      internalToken: 'token',
      clock: () => new Date(time),
      fetchImpl: async () => Response.json(f.value),
    }),
    result = await gateway.read(f.request),
    captured = captureStaffRecipientDirectory(result, f.request, () => new Date(time))
  f.value.operator.checkedAt = new Date(at + 2000).toISOString()
  f.value.operator.validUntil = new Date(at + 4000).toISOString()
  time = at + 2000
  expect(() => captured.assertCurrent()).toThrow(StaffConversationAuthorityUnavailableError)
})
