import { expect, test } from 'bun:test'
import {
  type FamilyProfileReservationCommand,
  PROFILE_CAPACITY_CONFLICT_CODES,
  type ProfileCapacityCancellation,
  type ProfileCapacityReservation,
} from '@sistemazero/core/profile-admission'
import { createMembersProfileCapacityGateway } from '../../src/infrastructure/gateways/members-profile-capacity.gateway'

const command: FamilyProfileReservationCommand = {
  operationId: crypto.randomUUID(),
  allocationId: crypto.randomUUID(),
  source: { kind: 'purchase', id: crypto.randomUUID(), version: 3 },
  learner: {
    profileId: crypto.randomUUID(),
    admission: 'pending',
    custody: { kind: 'family_account', familyId: crypto.randomUUID() },
  },
}
const receipt: ProfileCapacityReservation = {
  operationId: command.operationId,
  allocationId: command.allocationId,
  profileId: command.learner.profileId,
  source: command.source,
  allocationVersion: 1,
  status: 'reserved',
  checkedAt: '2026-11-30T12:00:00.000Z',
  validUntil: '2026-11-30T12:00:02.000Z',
}
const cancellation = { operationId: crypto.randomUUID(), reservation: command }
const cancellationReceipt: ProfileCapacityCancellation = {
  operationId: cancellation.operationId,
  reservationOperationId: command.operationId,
  allocationId: command.allocationId,
  profileId: command.learner.profileId,
  source: command.source,
  status: 'cancelled',
}

function fixture(
  status = 200,
  body: unknown = receipt,
  token: string | undefined = 'synthetic-admission-token',
) {
  const calls: { url: string; init: RequestInit | undefined }[] = []
  const fetchImpl = new Proxy(fetch, {
    async apply(_target, _receiver, [input, init]: Parameters<typeof fetch>) {
      calls.push({ url: String(input), init })
      return Response.json(body, { status })
    },
  })
  return {
    calls,
    gateway: createMembersProfileCapacityGateway({
      baseUrl: 'http://members.test',
      admissionToken: token,
      fetchImpl,
      clock: () => new Date('2026-11-30T12:00:00.000Z'),
    }),
  }
}

test('reserva usa somente credencial própria Auth, corpo estável e recibo correlacionado', async () => {
  const f = fixture()
  expect(await f.gateway.reserve(command)).toEqual({ state: 'reserved', receipt })
  expect(await f.gateway.reserve(command)).toEqual({ state: 'reserved', receipt })
  expect(f.calls).toHaveLength(2)
  expect(f.calls[0]?.url).toBe(
    'http://members.test/members/internal/profile-admission/reservations',
  )
  const headers = new Headers(f.calls[0]?.init?.headers)
  expect(headers.get('x-internal-token')).toBe('synthetic-admission-token')
  expect(headers.has('authorization')).toBe(false)
  expect([...headers.keys()].some((key) => key.startsWith('x-auth-'))).toBe(false)
  expect(JSON.parse(String(f.calls[0]?.init?.body))).toEqual(command)
  expect(f.calls[1]?.init?.body).toBe(f.calls[0]?.init?.body)
  expect(f.calls[0]?.init?.signal).toBeInstanceOf(AbortSignal)
})

test('sem credencial não tenta rede nem fabrica fonte recusada', async () => {
  const f = fixture(200, receipt, '')
  expect(await f.gateway.reserve(command)).toEqual({ state: 'unavailable' })
  expect(f.calls).toHaveLength(0)
})

test.each(
  PROFILE_CAPACITY_CONFLICT_CODES,
)('conflito conhecido %s preserva motivo sem repassar mensagem interna', async (code) => {
  const f = fixture(409, { error: { code, message: 'private@example.test' } })
  expect(await f.gateway.reserve(command)).toEqual({ state: 'conflict', code })
})

test.each([
  { ...receipt, operationId: crypto.randomUUID() },
  { ...receipt, allocationId: crypto.randomUUID() },
  { ...receipt, profileId: crypto.randomUUID() },
  { ...receipt, source: { ...command.source, id: crypto.randomUUID() } },
  { ...receipt, source: { ...command.source, version: 4 } },
  { ...receipt, allocationVersion: 2 },
  { ...receipt, source: { ...command.source, kind: 'manual' } },
  { ...receipt, fullName: 'Private' },
  { ...receipt, validUntil: receipt.checkedAt },
  { ...receipt, validUntil: '2026-11-30T12:00:02.001Z' },
  { ...receipt, checkedAt: '2026-11-30T12:00:00.001Z' },
  null,
])('resposta sem vínculo exato não confirma a reserva (%j)', async (body) => {
  expect(await fixture(200, body).gateway.reserve(command)).toEqual({ state: 'unavailable' })
})

test.each([
  400, 401, 403, 404, 429, 500, 503,
])('falha HTTP%s não vira falta de vaga ou licença', async (status) => {
  expect(await fixture(status, { error: { code: 'UNKNOWN' } }).gateway.reserve(command)).toEqual({
    state: 'unavailable',
  })
})

test('409 desconhecido, JSON inválido e falha de transporte ficam indisponíveis', async () => {
  expect(
    await fixture(409, { error: { code: 'ENTITLEMENT_CONFLICT' } }).gateway.reserve(command),
  ).toEqual({ state: 'unavailable' })
  for (const mode of ['json', 'network']) {
    const fetchImpl = new Proxy(fetch, {
        async apply() {
          if (mode === 'network') throw new TypeError('connection lost')
          return new Response('{', { status: 200 })
        },
      }),
      sut = createMembersProfileCapacityGateway({
        baseUrl: 'http://members.test',
        admissionToken: 'synthetic-admission-token',
        fetchImpl,
      })
    expect(await sut.reserve(command)).toEqual({ state: 'unavailable' })
    expect(await sut.cancel(cancellation)).toEqual({ state: 'unavailable' })
  }
})

test('cancelamento repete comando próprio e reserva original, só com credencial de admissão', async () => {
  const f = fixture(200, cancellationReceipt)
  expect(await f.gateway.cancel(cancellation)).toEqual({
    state: 'cancelled',
    receipt: cancellationReceipt,
  })
  expect(await f.gateway.cancel(cancellation)).toEqual({
    state: 'cancelled',
    receipt: cancellationReceipt,
  })
  expect(f.calls[0]?.url).toBe(
    'http://members.test/members/internal/profile-admission/reservations/cancel',
  )
  const headers = new Headers(f.calls[0]?.init?.headers)
  expect(headers.get('x-internal-token')).toBe('synthetic-admission-token')
  expect(headers.has('authorization')).toBe(false)
  expect([...headers.keys()].some((key) => key.startsWith('x-auth-'))).toBe(false)
  expect(JSON.parse(String(f.calls[0]?.init?.body))).toEqual(cancellation)
  expect(f.calls[1]?.init?.body).toBe(f.calls[0]?.init?.body)
  const missing = fixture(200, cancellationReceipt, '')
  expect(await missing.gateway.cancel(cancellation)).toEqual({ state: 'unavailable' })
  expect(missing.calls).toHaveLength(0)
})

test.each([
  { ...cancellationReceipt, operationId: crypto.randomUUID() },
  { ...cancellationReceipt, reservationOperationId: crypto.randomUUID() },
  { ...cancellationReceipt, allocationId: crypto.randomUUID() },
  { ...cancellationReceipt, profileId: crypto.randomUUID() },
  { ...cancellationReceipt, source: { ...command.source, id: crypto.randomUUID() } },
  { ...cancellationReceipt, source: { ...command.source, version: 4 } },
  { ...cancellationReceipt, source: { ...command.source, kind: 'manual' } },
  { ...cancellationReceipt, status: 'reserved' },
  { ...cancellationReceipt, fullName: 'private' },
  null,
])('cancelamento sem correlação exata não conclui compensação (%j)', async (body) => {
  expect(await fixture(200, body).gateway.cancel(cancellation)).toEqual({ state: 'unavailable' })
})

test('cancelamento reconhece apenas conflito próprio, sem transformar falta de capacidade em compensação concluída', async () => {
  expect(
    await fixture(409, {
      error: { code: 'PROFILE_RESERVATION_CONFLICT', message: 'private' },
    }).gateway.cancel(cancellation),
  ).toEqual({ state: 'conflict', code: 'PROFILE_RESERVATION_CONFLICT' })
  for (const code of ['PROFILE_CAPACITY_FULL', 'PROFILE_SOURCE_UNAVAILABLE', 'UNKNOWN'])
    expect(await fixture(409, { error: { code } }).gateway.cancel(cancellation)).toEqual({
      state: 'unavailable',
    })
  for (const status of [202, 400, 401, 403, 404, 429, 500, 503])
    expect(await fixture(status, cancellationReceipt).gateway.cancel(cancellation)).toEqual({
      state: 'unavailable',
    })
})

test('resposta perdida no cancelamento conserva operação e reserva para conferência pela mesma chave', async () => {
  const payloads: string[] = []
  const fetchImpl = new Proxy(fetch, {
    async apply(_target, _receiver, [, init]: Parameters<typeof fetch>) {
      payloads.push(String(init?.body))
      if (payloads.length === 1) throw new TypeError('ACK lost')
      return Response.json(cancellationReceipt)
    },
  })
  const gateway = createMembersProfileCapacityGateway({
    baseUrl: 'http://members.test',
    admissionToken: 'synthetic-admission-token',
    fetchImpl,
  })
  expect(await gateway.cancel(cancellation)).toEqual({ state: 'unavailable' })
  expect(await gateway.cancel(cancellation)).toEqual({
    state: 'cancelled',
    receipt: cancellationReceipt,
  })
  expect(payloads[1]).toBe(payloads[0])
})

test('ACK de reserva vencido não conclui admissão; recibo terminal de cancelamento continua repetível', async () => {
  const fetchImpl = new Proxy(fetch, {
    async apply(_target, _receiver, [input]: Parameters<typeof fetch>) {
      return Response.json(String(input).endsWith('/cancel') ? cancellationReceipt : receipt)
    },
  })
  const gateway = createMembersProfileCapacityGateway({
    baseUrl: 'http://members.test',
    admissionToken: 'synthetic-admission-token',
    fetchImpl,
    clock: () => new Date(receipt.validUntil),
  })
  expect(await gateway.reserve(command)).toEqual({ state: 'unavailable' })
  expect(await gateway.cancel(cancellation)).toEqual({
    state: 'cancelled',
    receipt: cancellationReceipt,
  })
})

test('relógio que recua durante o RPC não torna atual um recibo que já estava vencido', async () => {
  let at = Date.parse(receipt.validUntil) + 1000
  const fetchImpl = new Proxy(fetch, {
    async apply() {
      at = Date.parse(receipt.checkedAt) + 1000
      return Response.json(receipt)
    },
  })
  const gateway = createMembersProfileCapacityGateway({
    baseUrl: 'http://members.test',
    admissionToken: 'synthetic-admission-token',
    fetchImpl,
    clock: () => new Date(at),
  })
  expect(await gateway.reserve(command)).toEqual({ state: 'unavailable' })
})

test('relógio inválido antes da reserva não produz efeito remoto', async () => {
  let calls = 0
  const fetchImpl = new Proxy(fetch, {
    async apply() {
      calls++
      return Response.json(receipt)
    },
  })
  const gateway = createMembersProfileCapacityGateway({
    baseUrl: 'http://members.test',
    admissionToken: 'synthetic-admission-token',
    fetchImpl,
    clock: () => new Date(Number.NaN),
  })
  expect(await gateway.reserve(command)).toEqual({ state: 'unavailable' })
  expect(calls).toBe(0)
})
