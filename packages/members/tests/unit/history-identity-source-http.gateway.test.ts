import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityInspection,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  captureHistoryIdentitySource,
  HistoryIdentitySourceUnavailableError,
} from '../../src/domain/conversations/history-identity-source'
import { createHistoryIdentitySourceHttpGateway } from '../../src/infrastructure/gateways/history-identity-source-http.gateway'

const at = Date.parse('2026-12-01T00:00:00.000Z'),
  clock = () => new Date(at)
function fixture() {
  const id = randomUUID(),
    creator = randomUUID(),
    request = { actor: { userId: randomUUID(), sessionId: randomUUID() }, ids: [id] },
    records: HistoryIdentityInspection['records'] = [
      {
        id,
        account: {
          id,
          createdAt: '2026-11-29T00:00:00.123456Z',
          status: 'active',
          version: 0,
          removalMarked: false,
        },
        profile: {
          id,
          recordCreatorAccountId: creator,
          createdAt: '2026-11-29T00:00:00.123456Z',
          status: 'active',
          detailsVersion: 1,
        },
        creation: {
          profileId: id,
          creatorAccountId: randomUUID(),
          requestId: randomUUID(),
          createdAt: '2026-11-29T00:00:00.123456Z',
        },
      },
    ],
    answer: HistoryIdentityInspection = {
      request,
      operator: {
        state: 'resolved',
        request: { actor: request.actor, action: 'manage' },
        role: 'admin',
        userVersion: 0,
        checkedAt: new Date(at).toISOString(),
        validUntil: new Date(at + 2000).toISOString(),
      },
      records,
      snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
    }
  return { request, answer, id, creator }
}
function gateway(
  send: (url: URL, init?: RequestInit) => Promise<Response>,
  readClock = clock,
  token: string | undefined = 'source-test-token',
) {
  return createHistoryIdentitySourceHttpGateway({
    baseUrl: 'http://auth.internal/',
    internalToken: token,
    clock: readClock,
    fetchImpl: send,
  })
}

test('fonte histórica consulta Auth em toda operação, só com seleção e sessão própria, preservando fontes divergentes', async () => {
  const { request, answer } = fixture(),
    calls: { url: string; init: RequestInit | undefined }[] = [],
    source = gateway(async (url, init) => {
      calls.push({ url: String(url), init })
      return Response.json(answer)
    })
  expect(await source.inspect(request)).toEqual(answer)
  await source.inspect(request)
  expect(calls).toHaveLength(2)
  expect(calls[0]?.url).toBe('http://auth.internal/auth/internal/learning-history-identities')
  expect(JSON.parse(String(calls[0]?.init?.body))).toEqual(request)
  expect([...new Headers(calls[0]?.init?.headers)]).toEqual([
    ['content-type', 'application/json'],
    ['x-internal-token', 'source-test-token'],
  ])
  expect(calls[0]?.init?.signal).toBeInstanceOf(AbortSignal)
})

test('fonte histórica não aceita pedido internamente válido para outro ator, SID ou seleção', async () => {
  const { request, answer } = fixture()
  for (const wrong of [
    { ...request, actor: { ...request.actor, userId: randomUUID() } },
    { ...request, actor: { ...request.actor, sessionId: randomUUID() } },
  ]) {
    const response = {
      ...answer,
      request: wrong,
      operator: { ...answer.operator, request: { actor: wrong.actor, action: 'manage' } },
    }
    await expect(
      gateway(async () => Response.json(response)).inspect(request),
    ).rejects.toMatchObject({ code: 'LEARNING_HISTORY_SOURCE_UNAVAILABLE' })
  }
  const other = fixture()
  await expect(
    gateway(async () =>
      Response.json({
        ...other.answer,
        request: { ...request, ids: other.request.ids },
        operator: answer.operator,
      }),
    ).inspect(request),
  ).rejects.toMatchObject({ code: 'LEARNING_HISTORY_SOURCE_UNAVAILABLE' })
})

test('fonte histórica confere hash, papel, formato, privacidade e validade da prova', async () => {
  const { request, answer } = fixture()
  for (const changes of [
    { snapshotHash: '0'.repeat(64) },
    { records: [] },
    { operator: { ...answer.operator, role: 'staff' } },
    { operator: { ...answer.operator, checkedAt: new Date(at + 1).toISOString() } },
    { operator: { ...answer.operator, validUntil: new Date(at).toISOString() } },
    { records: answer.records.map((r) => ({ ...r, birthDate: '2018-01-01' })) },
  ])
    await expect(
      gateway(async () => Response.json({ ...answer, ...changes })).inspect(request),
    ).rejects.toMatchObject({ code: 'LEARNING_HISTORY_SOURCE_UNAVAILABLE' })
})

test('fonte histórica não converte falha de rede/HTTP em ausência e exige configuração antes de enviar', async () => {
  const { request } = fixture()
  for (const send of [
    async () => new Response('', { status: 503 }),
    async () => new Response('bad-json'),
    async () => {
      throw new DOMException('Aborted', 'AbortError')
    },
  ])
    await expect(gateway(send).inspect(request)).rejects.toMatchObject({
      code: 'LEARNING_HISTORY_SOURCE_UNAVAILABLE',
    })
  let calls = 0
  const send = async () => {
    calls++
    return Response.json({})
  }
  for (const token of ['', ' '])
    await expect(gateway(send, clock, token).inspect(request)).rejects.toMatchObject({
      code: 'LEARNING_HISTORY_SOURCE_UNAVAILABLE',
    })
  await expect(gateway(send, () => new Date(Number.NaN)).inspect(request)).rejects.toMatchObject({
    code: 'LEARNING_HISTORY_SOURCE_UNAVAILABLE',
  })
  expect(calls).toBe(0)
})

test('fonte histórica captura pedido antes da rede e congela os fatos capturados sem estender janela por mutação', async () => {
  const { request, answer, creator } = fixture(),
    mutable = { actor: { ...request.actor }, ids: [...request.ids] },
    source = gateway(async () => {
      mutable.actor.sessionId = randomUUID()
      mutable.ids[0] = randomUUID()
      return Response.json(answer)
    }),
    result = await source.inspect(mutable)
  expect(result.request).toEqual(request)
  expect(Object.isFrozen(result.records)).toBe(true)
  expect(Object.isFrozen(result.records[0]?.profile)).toBe(true)
  expect(Object.isFrozen(result.records[0]?.account)).toBe(true)
  expect(Object.isFrozen(result.records[0]?.creation)).toBe(true)
  let time = at
  const captured = captureHistoryIdentitySource(answer, request, () => new Date(time))
  const profile = answer.records[0]?.profile
  if (!profile) throw new Error('Perfil da fixture ausente.')
  profile.recordCreatorAccountId = randomUUID()
  expect(captured.inspection.records[0]?.profile?.recordCreatorAccountId).toBe(creator)
  time = at + 2000
  expect(() => captured.assertCurrent()).toThrow(HistoryIdentitySourceUnavailableError)
})

test('fonte histórica recusa prazo vencido ou relógio regressivo após a rede', async () => {
  const { request, answer } = fixture()
  for (const end of [at + 2000, at - 1, Number.NaN]) {
    let calls = 0
    await expect(
      gateway(
        async () => Response.json(answer),
        () => new Date(++calls === 1 ? at : end),
      ).inspect(request),
    ).rejects.toMatchObject({ code: 'LEARNING_HISTORY_SOURCE_UNAVAILABLE' })
  }
})
