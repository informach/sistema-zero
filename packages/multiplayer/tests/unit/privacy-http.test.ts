import { describe, expect, test } from 'bun:test'
import { SUBJECT_PURGE_PATH } from '@sistemazero/core/multiplayer/subject-purge'
import { REQUEST_BUDGETS, RequestBudgets } from '../../src/application/abuse/request-budgets'
import type { InvitationService } from '../../src/application/invitations/invitation.service'
import type { RoomService } from '../../src/application/rooms/room.service'
import { RoomRefusal } from '../../src/domain/room-refusal'
import { createHttpApi, FORWARDED_HEADER, type HttpApiDeps } from '../../src/interfaces/http/api'

// MP-55: a rota da exclusão, os orçamentos por conta e por sala e a recusa da lápide.

const TOKEN = 'token-interno-de-teste-0001'
const REVOCATION = 'r'.repeat(40)
const USER = '0d6c1c0e-2f4b-4a51-8a8e-6c7a1b2c3d4e'
const ROOM = '0f1e2d3c-4b5a-4968-8776-a5b4c3d2e1f0'
const OTHER_ROOM = '1f1e2d3c-4b5a-4968-8776-a5b4c3d2e1f0'
const command = {
  accountId: USER,
  profileIds: [],
  source: 'account_purge',
}
const receipt = {
  subjects: 1,
  roomsClosed: 0,
  seatsRemoved: 0,
  invitationsRevoked: 0,
  erasure: 'done',
  secondSweepAfter: '2026-12-25T13:00:00.000Z',
}

function gateway(user = USER, extra: Record<string, string> = {}) {
  return new Headers({
    'x-internal-token': TOKEN,
    'x-auth-user-id': user,
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
    'content-type': 'application/json',
    ...extra,
  })
}

function api(extra: Partial<HttpApiDeps> = {}, rooms: Partial<RoomService> = {}) {
  return createHttpApi({
    rooms: rooms as RoomService,
    internalToken: TOKEN,
    ready: async () => true,
    ...extra,
  })
}

const purgeRequest = (headers: Record<string, string>, body: unknown, method = 'POST') =>
  new Request(`http://mp.test${SUBJECT_PURGE_PATH}`, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    ...(method === 'POST' ? { body: JSON.stringify(body) } : {}),
  })

describe('exclusão pedida pelo Members (MP-55)', () => {
  test('sem o token do aviso configurado, ou sem o serviço, a rota não existe', async () => {
    const purge = { purge: async () => receipt as never }
    expect(
      (
        await api({ purge })(
          purgeRequest({ 'x-multiplayer-revocation-token': REVOCATION }, command),
        )
      ).status,
    ).toBe(404)
    const noService = api({
      revocations: { token: REVOCATION, service: { notify: async () => ({ rooms: 0 }) } },
    })
    expect(
      (await noService(purgeRequest({ 'x-multiplayer-revocation-token': REVOCATION }, command)))
        .status,
    ).toBe(404)
  })

  test('token errado, token entre os nós, Authorization junto ou outro método: nada apagado', async () => {
    const seen: unknown[] = []
    const handle = api({
      revocations: { token: REVOCATION, service: { notify: async () => ({ rooms: 0 }) } },
      purge: {
        async purge(input) {
          seen.push(input)
          return receipt as never
        },
      },
    })
    expect((await handle(purgeRequest({}, command))).status).toBe(401)
    expect((await handle(purgeRequest({ 'x-internal-token': TOKEN }, command))).status).toBe(401)
    expect(
      (await handle(purgeRequest({ 'x-multiplayer-revocation-token': 'outro'.repeat(8) }, command)))
        .status,
    ).toBe(401)
    expect(
      (
        await handle(
          purgeRequest(
            { 'x-multiplayer-revocation-token': REVOCATION, authorization: 'Bearer x' },
            command,
          ),
        )
      ).status,
    ).toBe(401)
    expect(
      (await handle(purgeRequest({ 'x-multiplayer-revocation-token': REVOCATION }, command, 'GET')))
        .status,
    ).toBe(405)
    expect(seen).toEqual([])
  })

  test('corpo recusado pelo serviço vira 422; falha inesperada vira 503 sem detalhe', async () => {
    let fail: unknown = new RoomRefusal('RULES_INVALID')
    const handle = api({
      revocations: { token: REVOCATION, service: { notify: async () => ({ rooms: 0 }) } },
      purge: {
        async purge() {
          throw fail
        },
      },
    })
    const refused = await handle(
      purgeRequest({ 'x-multiplayer-revocation-token': REVOCATION }, { ...command, extra: 1 }),
    )
    expect(refused.status).toBe(422)
    fail = new Error('banco fora: postgres://usuario:senha@host/db')
    const down = await handle(
      purgeRequest({ 'x-multiplayer-revocation-token': REVOCATION }, command),
    )
    expect(down.status).toBe(503)
    expect(await down.text()).not.toContain('senha')
  })

  test('o pedido certo devolve o recibo do serviço', async () => {
    const seen: unknown[] = []
    const handle = api({
      revocations: { token: REVOCATION, service: { notify: async () => ({ rooms: 0 }) } },
      purge: {
        async purge(input) {
          seen.push(input)
          return receipt as never
        },
      },
    })
    const response = await handle(
      purgeRequest({ 'x-multiplayer-revocation-token': REVOCATION }, command),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(receipt)
    expect(seen).toEqual([command])
  })
})

describe('a lápide recusada pelo banco vira espaço proibido (MP-55)', () => {
  test('o erro do driver com a restrição `subject_purged` nunca vira 503', async () => {
    const driver = Object.assign(new Error('The subject was removed'), {
      name: 'PostgresError',
      code: '23514',
      constraint_name: 'subject_purged',
    })
    const wrapped = new Error('Failed query', { cause: driver })
    const handle = api(
      {
        invitations: {
          async issue() {
            throw wrapped
          },
        } as unknown as InvitationService,
      },
      {
        async create() {
          throw wrapped
        },
      },
    )
    const create = await handle(
      new Request('http://mp/v1/rooms', {
        method: 'POST',
        headers: gateway(USER, { 'idempotency-key': 'k-1' }),
        body: JSON.stringify({ origin: { kind: 'publication' } }),
      }),
    )
    expect(create.status).toBe(403)
    expect(await create.json()).toEqual({ error: { code: 'SPACE_FORBIDDEN' } })
    const issue = await handle(
      new Request(`http://mp/v1/rooms/${ROOM}/invitations`, {
        method: 'POST',
        headers: gateway(),
        body: '{}',
      }),
    )
    expect(issue.status).toBe(403)
  })
})

describe('orçamentos por conta e por sala (MP-55)', () => {
  test('a conta passa do orçamento de abrir sala e recebe RATE_LIMITED; outra conta segue', async () => {
    let created = 0
    const handle = api(
      { budgets: new RequestBudgets(() => 0) },
      {
        async create() {
          created++
          return { roomId: ROOM } as never
        },
      },
    )
    const open = (user: string) =>
      handle(
        new Request('http://mp/v1/rooms', {
          method: 'POST',
          headers: gateway(user, { 'idempotency-key': `k-${created}` }),
          body: JSON.stringify({ origin: { kind: 'publication' } }),
        }),
      )
    const limit = REQUEST_BUDGETS['room.create'].account.max
    for (let index = 0; index < limit; index++) expect((await open(USER)).status).toBe(201)
    const refused = await open(USER)
    expect(refused.status).toBe(429)
    expect(await refused.json()).toEqual({ error: { code: 'RATE_LIMITED' } })
    expect(created).toBe(limit)
    expect((await open('9d6c1c0e-2f4b-4a51-8a8e-6c7a1b2c3d4e')).status).toBe(201)
  })

  test('a sala passa do orçamento de convites mesmo com contas diferentes; outra sala segue', async () => {
    const budgets = new RequestBudgets(() => 0)
    const handle = api({
      budgets,
      invitations: {
        async issue() {
          return { invitation: {} } as never
        },
      } as unknown as InvitationService,
    })
    const issue = (room: string, index: number) =>
      handle(
        new Request(`http://mp/v1/rooms/${room}/invitations`, {
          method: 'POST',
          headers: gateway(`${String(index).padStart(8, '0')}-2f4b-4a51-8a8e-6c7a1b2c3d4e`),
          body: '{}',
        }),
      )
    const limit = REQUEST_BUDGETS['invitation.issue'].room.max
    for (let index = 0; index < limit; index++) expect((await issue(ROOM, index)).status).toBe(201)
    expect((await issue(ROOM, limit)).status).toBe(429)
    expect((await issue(OTHER_ROOM, limit)).status).toBe(201)
  })

  test('MP-19: força bruta de código de convite; consultar e pedir somam, outra conta segue', async () => {
    const budgets = new RequestBudgets(() => 0)
    const handle = api({
      budgets,
      invitations: {
        async resolve() {
          throw new RoomRefusal('INVITE_INVALID')
        },
        async request() {
          throw new RoomRefusal('INVITE_INVALID')
        },
      } as unknown as InvitationService,
    })
    const guess = (operation: 'resolve' | 'request', index: number, user = USER) =>
      handle(
        new Request(`http://mp/v1/invitations/${operation}`, {
          method: 'POST',
          headers: gateway(user),
          body: JSON.stringify({ code: `palpite-${index}` }),
        }),
      )
    const limit = REQUEST_BUDGETS['invitation.code'].account.max
    for (let index = 0; index < limit; index++) {
      const answer = await guess(index % 2 === 0 ? 'resolve' : 'request', index)
      expect(answer.status).not.toBe(429)
    }
    const blocked = await guess('resolve', limit)
    expect(blocked.status).toBe(429)
    expect(((await blocked.json()) as { error: { code: string } }).error.code).toBe('RATE_LIMITED')
    expect((await guess('request', limit + 1)).status).toBe(429)
    expect((await guess('resolve', limit, '1d6c1c0e-2f4b-4a51-8a8e-6c7a1b2c3d4e')).status).not.toBe(
      429,
    )
  })

  test('o pedido repassado por outro nó não gasta de novo a ficha', async () => {
    const budgets = new RequestBudgets(() => 0)
    const handle = api(
      { budgets },
      {
        async create() {
          return { roomId: ROOM } as never
        },
      },
    )
    for (let index = 0; index < 50; index++)
      expect(
        (
          await handle(
            new Request('http://mp/v1/rooms', {
              method: 'POST',
              headers: gateway(USER, { 'idempotency-key': 'k', [FORWARDED_HEADER]: '1' }),
              body: JSON.stringify({ origin: { kind: 'publication' } }),
            }),
          )
        ).status,
      ).toBe(201)
    expect(budgets.size).toBe(0)
  })

  test('o balde se refaz com o tempo; a recusa por sala não gasta a ficha da conta', () => {
    let now = 0
    const budgets = new RequestBudgets(() => now)
    const rule = REQUEST_BUDGETS['room.report']
    for (let index = 0; index < rule.room.max; index++)
      expect(
        budgets.take('room.report', {
          account: `${String(index).padStart(8, '0')}-0000-4000-8000-000000000000`,
          room: ROOM,
        }),
      ).toBe(true)
    const account = 'aaaaaaaa-0000-4000-8000-000000000000'
    expect(budgets.take('room.report', { account, room: ROOM })).toBe(false)
    // A conta não perdeu nada com a recusa da sala.
    for (let index = 0; index < rule.account.max; index++)
      expect(budgets.take('room.report', { account, room: OTHER_ROOM })).toBe(index < 10)
    expect(budgets.take('room.report', { account, room: OTHER_ROOM })).toBe(false)
    now += rule.account.windowMs
    expect(budgets.take('room.report', { account, room: OTHER_ROOM })).toBe(true)
  })
})
