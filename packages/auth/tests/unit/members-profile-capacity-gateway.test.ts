import { expect, test } from 'bun:test'
import {
  type FamilyProfileReservationCommand,
  PROFILE_CAPACITY_CONFLICT_CODES,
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
  }
})
