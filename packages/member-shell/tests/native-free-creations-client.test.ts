/** Real HMAC client and Core codecs; upstream replies/fetch are explicit doubles, no Auth/SQL/R2 claim. */
import { afterEach, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalJson, creationStorageKey } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import {
  FreeToolAccessReadReceiptSchema,
  type FreeToolSelection,
} from '@sistemazero/core/creations/free-tool-access'
import { NumberedCreationTicketSchema } from '@sistemazero/core/creations/numbered-intent'
import {
  type LearningDeliveryActor,
  LearningDeliveryActorSchema,
} from '@sistemazero/core/learning-identity'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { STUDIO_PROJECT_FORMAT_VERSION } from '@sistemazero/core/studio/project-format'
import { z } from 'zod'
import { learningDeliveryActor } from '../src/lib/learning-delivery-actor'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

mock.module('server-only', () => ({}))
const { createNativeFreeCreationsClient, NativeFreeClientError, NativeFreeClientUnavailableError } =
  await import('../src/server/native-free-creations-client')
const { createGatewayModule } = await import('../src/server/gateway')
const { createSessionModule } = await import('../src/server/session')
const { captureFreeToolAccessRead } = await import('../src/server/free-tool-access-read')
const { signNativeCreationDownload } = await import('../src/server/native-creation-download')
const { NativeFreeInputs } = await import('../src/server/native-free-creations-wire')
const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

const base = Date.parse('2027-05-01T12:00:00.000Z'),
  id = randomUUID(),
  creator = randomUUID(),
  authorizer = randomUUID(),
  sid = randomUUID(),
  operationId = randomUUID(),
  hash = 'a'.repeat(64)
const commandSchema = z.strictObject({
  actor: LearningDeliveryActorSchema,
  input: z.record(z.string(), z.unknown()),
})
type Command = z.output<typeof commandSchema>
const methodNames = [
  'inspect',
  'list',
  'usage',
  'reserve',
  'confirm',
  'download',
  'remove',
  'numbered-intent',
  'palette-head',
  'palette-ticket',
  'studio-head',
  'studio-ticket',
]
function session(kind: 'learner' | 'adult'): SessionUser {
  return {
    id,
    email: 'private-fixture@example.test',
    firstName: 'Pessoa',
    lastName: 'QA',
    role: kind === 'learner' ? 'aluno' : 'customer',
    status: 'active',
    sessionExpiresAt: new Date(base + 60_000).toISOString(),
    ...(kind === 'adult'
      ? { regularSessionId: sid }
      : {
          activeProfile: { accountId: authorizer },
          kids: {
            kind: 'student' as const,
            sessionId: sid,
            deviceId: randomUUID(),
            grantId: randomUUID(),
          },
        }),
  }
}
function identity(actor: LearningDeliveryActor) {
  return actor.kind === 'adult_account'
    ? { kind: 'adult_account' as const, accountId: actor.accountId }
    : {
        kind: 'learner_profile' as const,
        profileId: actor.kind === 'learner_profile' ? actor.actor.profileId : actor.profileId,
        creatorAccountSnapshotId: creator,
      }
}
function selected(path: string, input: Command['input']): FreeToolSelection {
  if (path.endsWith('/inspect')) return NativeFreeInputs.inspect.parse(input)
  const command = z
    .object({
      tool: z.enum(['studio', 'pinta', 'molda']).optional(),
      catalogAudience: z.enum(['kids', 'adult']),
    })
    .parse(input)
  const operation = path.endsWith('/reserve')
    ? 'reserve'
    : path.endsWith('/confirm')
      ? 'confirm_accepted'
      : path.endsWith('/download')
        ? 'export_own'
        : path.endsWith('/remove')
          ? 'remove_own'
          : 'read_own'
  return {
    resource: {
      kind: 'free_tool',
      tool: command.tool ?? (path.includes('/palette-') ? 'pinta' : 'studio'),
    },
    catalogAudience: command.catalogAudience,
    operation,
  }
}
function reply(path: string, command: Command, now: number): unknown {
  const { actor, input } = command,
    selection = selected(path, input),
    subject = identity(actor),
    subjectId = subject.kind === 'adult_account' ? subject.accountId : subject.profileId,
    audience = actor.kind === 'adult_account' ? 'adult' : 'kids'
  const readReceipt = FreeToolAccessReadReceiptSchema.parse({
    purpose: 'free_tool_access_read_v1',
    request: { purpose: 'free_tool_access_v1', actor, selection },
    identity: subject,
    generationCreatedAt: '2026-01-01T00:00:00.123456Z',
    observationHash: hash,
    checkedAt: new Date(now).toISOString(),
    validUntil: new Date(now + 1500).toISOString(),
  })
  const summary = {
    tool: selection.resource.tool,
    itemId: 'item',
    name: 'Criação',
    kind: 'model',
    itemUpdatedAt: new Date(base).toISOString(),
    revision: 2,
    formatVersion: 1,
    bytes: 10,
    thumb: null,
    syncedAt: new Date(base).toISOString(),
    deletedAt: null,
  }
  const key = canonicalCreationObjectKey(
    subject,
    creationStorageKey(subjectId, 'molda', 'item', 2, audience),
  )
  const head = (protocol: string) => ({
    protocol,
    generation: null,
    revision: 0,
    exists: false,
    adopted: false,
  })
  const paletteTicket = {
    protocol: 'palette-cas-v1',
    baseGeneration: null,
    nonce: operationId,
    expiresAt: new Date(now + 600_000).toISOString(),
    bytes: 10,
    baseRevision: 1,
    revision: 2,
    itemUpdatedAt: new Date(base).toISOString(),
  }
  const studioTicket = {
    protocol: 'studio-sealed-v1',
    baseGeneration: null,
    nonce: operationId,
    expiresAt: new Date(now + 600_000).toISOString(),
    scope: {
      userId: subjectId,
      accountId: actor.kind === 'adult_account' ? id : creator,
      audience,
      itemId: 'item',
    },
    baseRevision: 1,
    revision: 2,
    itemUpdatedAt: new Date(base).toISOString(),
    bytes: 10,
    name: 'Criação',
    kind: 'classic',
    requirements: {
      envelopeVersion: 2,
      projectFormat: STUDIO_PROJECT_FORMAT_VERSION,
      materials: 'legacy',
    },
    parts: [],
  }
  switch (path.split('/').at(-1)) {
    case 'inspect':
      return {
        view: {
          mode: 'editor',
          tool: selection.resource.tool,
          catalogAudience: selection.catalogAudience,
          canReadOwn: true,
          canExportOwn: true,
          canReserve: true,
          blockedBy: null,
        },
        readReceipt,
      }
    case 'list':
      return {
        result: {
          items: [summary],
          nextCursor: null,
          ...(audience === 'adult' ? { audience } : {}),
        },
        readReceipt,
      }
    case 'usage':
      return {
        result: {
          totalBytes: 10,
          countByTool: {
            studio: 0,
            pinta: 0,
            molda: 1,
            'lesson-studio': 0,
            'lesson-pinta': 0,
            'lesson-molda': 0,
            'lesson-pensa': 0,
          },
        },
        readReceipt,
      }
    case 'reserve':
      return {
        result: { revision: 2, formatVersion: 1, storageKey: key, bytes: 10, parts: [] },
        readReceipt,
      }
    case 'confirm':
      return {
        result: { item: summary, previousStorageKey: null, releasedStorageKeys: [] },
        readReceipt,
      }
    case 'download':
      return {
        result: { storageKey: key, revision: 2, bytes: 10, summary, parts: [] },
        readReceipt,
      }
    case 'remove':
      return {
        result: { deleted: true, storageKey: key, storageKeys: [key], revision: 3 },
        readReceipt,
      }
    case 'numbered-intent':
      return { result: { state: 'expired', operationId: input.operationId }, readReceipt }
    case 'palette-head':
      return { result: { paletteHead: head('palette-cas-v1'), download: null }, readReceipt }
    case 'palette-ticket':
      return { result: { committed: false, ticket: paletteTicket }, readReceipt }
    case 'studio-head':
      return { result: { studioHead: head('studio-sealed-v1') }, readReceipt }
    case 'studio-ticket':
      return { result: { committed: false, ticket: studioTicket }, readReceipt }
    default:
      throw new Error('Unexpected private path')
  }
}
function fixture(kind: 'learner' | 'adult' = 'learner') {
  let now = base
  const user = session(kind),
    calls: {
      path: string
      command: Command
      headers: Headers
      raw: string
      signal?: AbortSignal | null
    }[] = []
  let handler: (path: string, command: Command) => unknown | Promise<unknown> = (path, command) =>
    reply(path, command, now)
  const transport = createGatewayModule(
    createSessionModule(
      { accessCookie: 'native-free-test-at', refreshCookie: 'native-free-test-rt' },
      'native-free-palette',
      kind === 'adult' ? 'adult' : 'kids',
    ),
  )
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      const path = new URL(String(input)).pathname,
        raw = String(init?.body),
        command = commandSchema.parse(JSON.parse(raw)),
        headers = new Headers(init?.headers)
      calls.push({ path, command, headers, raw, signal: init?.signal })
      const value = await handler(path, command)
      return value instanceof Response ? value : Response.json(value)
    },
    { preconnect: realFetch.preconnect },
  )
  return {
    user,
    transport,
    calls,
    now: () => now,
    advance: (value: number) => {
      now = value
    },
    respond: (next: typeof handler) => {
      handler = next
    },
    client: () => createNativeFreeCreationsClient(transport, user, { clock: () => now }),
  }
}
async function failure(work: () => unknown | Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}

test('Owned conserva D/P distintos no HMAC e nos recibos privados sem criar sessão Kids', async () => {
  const f = fixture('adult'),
    profileId = randomUUID(),
    actor = learningDeliveryActor(f.user, profileId)
  if (actor?.kind !== 'owned_learner_profile') throw new Error('Ator declarado inválido.')
  const client = createNativeFreeCreationsClient(f.transport, f.user, { actor, clock: f.now })
  const inspected = await client.inspect({
    resource: { kind: 'free_tool', tool: 'molda' },
    operation: 'inspect',
    catalogAudience: 'adult',
  })
  expect(inspected.privateRead()).toMatchObject({
    actor,
    user: { id: f.user.id },
    raw: {
      readReceipt: {
        identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
      },
    },
  })
  expect(f.calls[0]?.command.actor).toEqual(actor)
  expect(f.calls[0]?.path).toBe('/members/internal/free-creations/adult/inspect')
  expect(f.user.kids).toBeUndefined()
  expect(() =>
    createNativeFreeCreationsClient(f.transport, f.user, {
      actor: { ...actor, accountId: randomUUID() },
    }),
  ).toThrow()
})

test('twelve literal methods use the real HMAC transport for both subjects; receipt is private and result is copied', async () => {
  for (const kind of ['learner', 'adult'] as const) {
    const f = fixture(kind),
      client = f.client(),
      catalogAudience: 'adult' | 'kids' = kind === 'adult' ? 'adult' : 'kids',
      selection = { tool: 'molda' as const, catalogAudience }
    const operations = [
      () =>
        client.inspect({
          resource: { kind: 'free_tool', tool: 'molda' },
          operation: 'inspect',
          catalogAudience,
        }),
      () => client.list(selection),
      () => client.usage(selection),
      () =>
        client.reserve({
          ...selection,
          itemId: 'item',
          name: 'Criação',
          kind: 'model',
          bytes: 10,
          itemUpdatedAt: new Date(base).toISOString(),
          baseRevision: 1,
        }),
      () => client.confirm({ ...selection, itemId: 'item', revision: 2 }),
      () => client.download({ ...selection, itemId: 'item' }),
      () => client.remove({ ...selection, itemId: 'item', baseRevision: 2 }),
      () => client.numberedIntent({ ...selection, itemId: 'item', operationId }),
      () => client.paletteHead({ catalogAudience }),
      () => client.paletteTicket({ catalogAudience, nonce: operationId, revision: 2 }),
      () => client.studioHead({ catalogAudience, itemId: 'item' }),
      () =>
        client.studioTicket({ catalogAudience, itemId: 'item', nonce: operationId, revision: 2 }),
    ]
    for (const [index, operation] of operations.entries()) {
      const result = await operation(),
        sent = f.calls.at(-1)
      if (!sent) throw new Error('The signed request was not captured.')
      expect(sent?.path).toBe(`/members/internal/free-creations/${kind}/${methodNames[index]}`)
      expect(sent?.headers.get('authorization')).toBeNull()
      expect(sent?.headers.get('x-consumer-id')).toBe('member-shell')
      expect(
        verifyHmacSignature({
          secret: 'member-shell-test-secret-32-characters',
          body: canonicalHmacMessage({
            method: 'POST',
            path: sent?.path ?? '',
            body: sent?.raw ?? '',
          }),
          signatureHeader: sent?.headers.get('x-signature') ?? undefined,
          nowSeconds: Math.floor(Date.now() / 1000),
          toleranceSeconds: 5,
        }).valid,
      ).toBe(true)
      expect(JSON.stringify(result)).toBe('{}')
      expect(JSON.stringify(result.value)).not.toContain(sid)
      const privateRead = result.privateRead()
      expect(
        captureFreeToolAccessRead(
          z.object({ readReceipt: z.unknown() }).parse(privateRead.raw).readReceipt,
          privateRead.user,
          selected(sent?.path ?? '', sent?.command.input ?? {}),
          privateRead.started,
          privateRead.clock,
        ).receipt.request.actor,
      ).toEqual(sent?.command.actor)
    }
    expect(f.calls).toHaveLength(12)
  }
})

test('input and original session are captured before await, browser authority fields and support/school sessions never dispatch', async () => {
  const f = fixture(),
    client = f.client(),
    entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  f.respond(async (path, command) => {
    entered.resolve()
    await release.promise
    return reply(path, command, f.now())
  })
  const input = {
    tool: 'molda' as const,
    catalogAudience: 'kids' as const,
    itemId: 'item',
    name: 'Original',
    kind: 'model',
    bytes: 10,
    itemUpdatedAt: new Date(base).toISOString(),
  }
  const pending = client.reserve(input)
  await entered.promise
  input.name = 'Mutated'
  f.user.id = randomUUID()
  f.user.activeProfile = { accountId: randomUUID() }
  f.user.kids = {
    kind: 'school',
    sessionId: randomUUID(),
    deviceId: randomUUID(),
    institutionId: randomUUID(),
    badgeId: randomUUID(),
  }
  release.resolve()
  const result = await pending
  expect(f.calls[0]?.command.input.name).toBe('Original')
  expect(f.calls[0]?.command.actor).toMatchObject({
    kind: 'learner_profile',
    actor: { profileId: id, userId: authorizer, sessionId: sid },
  })
  expect(result.privateRead().user.id).toBe(id)
  expect(
    NativeFreeInputs.list.safeParse({ tool: 'lesson-molda', catalogAudience: 'kids' }).success,
  ).toBe(false)
  for (const extra of [
    { actor: { accountId: creator } },
    { role: 'admin' },
    { privileged: true },
  ]) {
    const invalid = { tool: 'molda' as const, catalogAudience: 'kids' as const, ...extra }
    expect(await failure(() => client.list(invalid))).toBeInstanceOf(NativeFreeClientError)
  }
  expect(f.calls).toHaveLength(1)
  const support = { ...session('adult'), act: { sub: randomUUID(), mode: 'readonly' as const } }
  expect(() => createNativeFreeCreationsClient(f.transport, support, { clock: f.now })).toThrow()
  expect(() => createNativeFreeCreationsClient(f.transport, f.user, { clock: f.now })).toThrow()
})

test('receipt actor/operation/tool and result item/revision/nonce must match; unknown 404/malformed/infra stay unavailable', async () => {
  const f = fixture(),
    client = f.client(),
    selection = { tool: 'molda' as const, catalogAudience: 'kids' as const }
  for (const patch of [
    (body: unknown) => {
      const data = z.object({ readReceipt: FreeToolAccessReadReceiptSchema }).parse(body)
      return {
        ...z.object({ result: z.unknown() }).parse(body),
        readReceipt: {
          ...data.readReceipt,
          request: {
            ...data.readReceipt.request,
            selection: { ...data.readReceipt.request.selection, operation: 'reserve' },
          },
        },
      }
    },
    (body: unknown) => {
      const data = z
        .object({ readReceipt: FreeToolAccessReadReceiptSchema, result: z.unknown() })
        .parse(body)
      return {
        ...data,
        readReceipt: {
          ...data.readReceipt,
          request: {
            ...data.readReceipt.request,
            actor: {
              kind: 'adult_account',
              accountId: id,
              sessionId: sid,
              sessionExpiresAt: new Date(base + 60_000).toISOString(),
            },
          },
          identity: { kind: 'adult_account', accountId: id },
        },
      }
    },
    (body: unknown) => {
      const data = z
        .object({ readReceipt: z.unknown(), result: z.record(z.string(), z.unknown()) })
        .parse(body)
      return { ...data, result: { ...data.result, privateEvaluation: 'secret' } }
    },
  ]) {
    f.respond((path, command) => patch(reply(path, command, f.now())))
    expect(await failure(() => client.list(selection))).toBeInstanceOf(
      NativeFreeClientUnavailableError,
    )
  }
  f.respond((path, command) => {
    const data = z
      .object({
        readReceipt: z.unknown(),
        result: z.object({ summary: z.record(z.string(), z.unknown()) }),
      })
      .parse(reply(path, command, f.now()))
    return {
      ...data,
      result: {
        storageKey: 'key',
        revision: 2,
        bytes: 10,
        parts: [],
        summary: { ...data.result.summary, itemId: 'foreign' },
      },
    }
  })
  expect(await failure(() => client.download({ ...selection, itemId: 'item' }))).toBeInstanceOf(
    NativeFreeClientUnavailableError,
  )
  f.respond((path, command) => reply(path, command, f.now()))
  expect(
    await failure(() =>
      client.paletteTicket({ catalogAudience: 'kids', nonce: randomUUID(), revision: 2 }),
    ),
  ).toBeInstanceOf(NativeFreeClientUnavailableError)
  for (const status of [404, 500, 503]) {
    f.respond(() =>
      Response.json(
        {
          error: {
            code: status === 404 ? 'NOT_FOUND' : 'PRIVATE_SQL',
            message: 'private-sql-secret',
          },
        },
        { status },
      ),
    )
    const error = await failure(() => client.list(selection))
    expect(error).toBeInstanceOf(NativeFreeClientUnavailableError)
    expect(String(error)).not.toContain('private-sql-secret')
  }
  f.respond(() =>
    Response.json(
      {
        error: { code: 'CREATION_STALE_BASE', message: 'private-sql-secret' },
        details: { currentRevision: 4, sql: 'private-sql-secret' },
      },
      { status: 409 },
    ),
  )
  const conflict = await failure(() =>
    client.remove({ ...selection, itemId: 'item', baseRevision: 2 }),
  )
  expect(conflict).toBeInstanceOf(NativeFreeClientError)
  if (!(conflict instanceof NativeFreeClientError)) throw new Error('Expected typed conflict')
  expect(conflict.status).toBe(409)
  expect(conflict.details).toEqual({ currentRevision: 4 })
  expect(JSON.stringify(conflict)).not.toContain('private-sql-secret')
})

test('each RPC is fresh after a long upload, while original JWT/session never renew and receipts cannot revive', async () => {
  const f = fixture(),
    client = f.client(),
    input = { tool: 'molda' as const, catalogAudience: 'kids' as const }
  const first = await client.list(input)
  f.advance(base + 10_000)
  const fresh = await client.list(input)
  expect(fresh.value.items).toHaveLength(1)
  expect(() => first.value).toThrow()
  f.advance(base + 11_500)
  expect(() => fresh.privateRead()).toThrow()
  f.advance(base + 10_500)
  expect(() => fresh.value).toThrow()
  const g = fixture(),
    fixed = g.client()
  g.user.sessionExpiresAt = new Date(base + 3600_000).toISOString()
  g.advance(base + 60_000)
  expect(await failure(() => fixed.list(input))).toBeInstanceOf(NativeFreeClientUnavailableError)
  g.advance(base + 1)
  expect(await failure(() => fixed.list(input))).toBeInstanceOf(NativeFreeClientUnavailableError)
  expect(g.calls).toHaveLength(0)
})

test('caller abort survives Gateway503 conversion and late ACK; a reply beyond the original RPC budget is refused', async () => {
  const f = fixture(),
    client = f.client(),
    entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>(),
    stop = new AbortController(),
    reason = new Error('caller-withdrew')
  f.respond(async (path, command) => {
    entered.resolve()
    await release.promise
    return reply(path, command, f.now())
  })
  const call = { signal: stop.signal },
    pending = client.list({ tool: 'molda', catalogAudience: 'kids' }, call)
  await entered.promise
  call.signal = new AbortController().signal
  stop.abort(reason)
  expect(await failure(() => pending)).toBe(reason)
  expect(f.calls[0]?.signal?.aborted).toBe(true)
  release.resolve()
  const g = fixture(),
    bounded = g.client()
  g.respond((path, command) => {
    g.advance(base + 2000)
    return reply(path, command, g.now())
  })
  expect(
    await failure(() => bounded.list({ tool: 'molda', catalogAudience: 'kids' })),
  ).toBeInstanceOf(NativeFreeClientUnavailableError)
})

test('numbered replies preserve origin A apart from authorizer B, pin generation and correlate intent operations', async () => {
  const f = fixture(),
    client = f.client(),
    acceptance = { operationId, gzipSha256: hash, parts: [] },
    input = {
      tool: 'molda' as const,
      catalogAudience: 'kids' as const,
      itemId: 'item',
      name: 'Criação',
      kind: 'model',
      bytes: 10,
      formatVersion: 1,
      itemUpdatedAt: new Date(base).toISOString(),
      baseRevision: 1,
      numberedIntent: acceptance,
    }
  const make = (path: string, command: Command) => {
    const data = z
      .object({
        readReceipt: FreeToolAccessReadReceiptSchema,
        result: z.record(z.string(), z.unknown()),
      })
      .parse(reply(path, command, f.now()))
    const ticket = NumberedCreationTicketSchema.parse({
      protocol: 'numbered-creation-intent-v1',
      operationId,
      identity: data.readReceipt.identity,
      authCreatedAtUTC6: data.readReceipt.generationCreatedAt,
      requestHash: 'b'.repeat(64),
      acceptedAt: new Date(base).toISOString(),
      expiresAt: new Date(base + 600_000).toISOString(),
      tool: 'molda',
      itemId: 'item',
      baseRevision: 1,
      revision: 2,
      storageKey: canonicalCreationObjectKey(
        data.readReceipt.identity,
        creationStorageKey(id, 'molda', 'item', 2, 'kids'),
      ),
      manifestBytes: 10,
      totalBytes: 10,
      gzipSha256: hash,
      metadata: {
        name: input.name,
        kind: input.kind,
        itemUpdatedAt: input.itemUpdatedAt,
        formatVersion: 1,
        maxReadFormatVersion: null,
        thumbSha256: hash,
        contentFingerprint: null,
      },
      parts: [],
    })
    return { ...data, ticket }
  }
  f.respond((path, command) => {
    const data = make(path, command)
    return {
      readReceipt: data.readReceipt,
      result: { ...data.result, numberedTicket: data.ticket, numberedTicketHash: hash },
    }
  })
  const reserved = await client.reserve(input)
  expect(reserved.value.numberedTicket?.identity).toEqual({
    kind: 'learner_profile',
    profileId: id,
    creatorAccountSnapshotId: creator,
  })
  expect(f.calls.at(-1)?.command.actor).toMatchObject({
    kind: 'learner_profile',
    actor: { userId: authorizer },
  })
  expect(canonicalJson(reserved.privateRead().raw)).toContain(creator)
  f.respond((path, command) => {
    const data = make(path, command)
    return {
      readReceipt: data.readReceipt,
      result: { state: 'pending', ticket: data.ticket, ticketHash: hash },
    }
  })
  const lookup = await client.numberedIntent({
    tool: 'molda',
    catalogAudience: 'kids',
    itemId: 'item',
    operationId,
  })
  expect(lookup.value.state).toBe('pending')
  for (const changed of [
    { operationId: randomUUID() },
    { authCreatedAtUTC6: '2026-01-01T00:00:00.123457Z' },
    { identity: { kind: 'learner_profile', profileId: id, creatorAccountSnapshotId: authorizer } },
  ]) {
    f.respond((path, command) => {
      const data = make(path, command)
      return {
        readReceipt: data.readReceipt,
        result: { state: 'pending', ticket: { ...data.ticket, ...changed }, ticketHash: hash },
      }
    })
    expect(
      await failure(() =>
        client.numberedIntent({
          tool: 'molda',
          catalogAudience: 'kids',
          itemId: 'item',
          operationId,
        }),
      ),
    ).toBeInstanceOf(NativeFreeClientUnavailableError)
  }
  f.respond((path, command) => reply(path, command, f.now()))
  expect(
    await failure(() =>
      client.confirm({ tool: 'molda', catalogAudience: 'kids', itemId: 'item', revision: 3 }),
    ),
  ).toBeInstanceOf(NativeFreeClientUnavailableError)
})

test('session request signal is captured and original short JWT bounds the actual transport timeout', async () => {
  const f = fixture(),
    controller = new AbortController(),
    options = { signal: controller.signal, clock: f.now },
    client = createNativeFreeCreationsClient(f.transport, f.user, options),
    reason = new Error('original-request-abort')
  options.signal = new AbortController().signal
  controller.abort(reason)
  expect(await failure(() => client.list({ tool: 'molda', catalogAudience: 'kids' }))).toBe(reason)
  expect(f.calls).toHaveLength(0)
  const g = fixture()
  g.user.sessionExpiresAt = new Date(base + 25).toISOString()
  const budgets: CallOpts[] = []
  const gatewayFetchHmac = <T = unknown>(
    path: string,
    opts: CallOpts = {},
  ): Promise<GatewayResponse<T>> => {
    budgets.push(opts)
    return g.transport.gatewayFetchHmac<T>(path, opts)
  }
  const bounded = createNativeFreeCreationsClient({ gatewayFetchHmac }, g.user, { clock: g.now })
  g.respond((path, command) => {
    g.advance(base + 25)
    return reply(path, command, g.now())
  })
  expect(
    await failure(() => bounded.list({ tool: 'molda', catalogAudience: 'kids' })),
  ).toBeInstanceOf(NativeFreeClientUnavailableError)
  expect(budgets).toHaveLength(1)
  expect(budgets[0]?.timeoutMs).toBe(25)
  expect(budgets[0]?.signal).toBeInstanceOf(AbortSignal)
})

test('a frozen wall clock cannot extend the original JWT or an in-flight read', async () => {
  for (const elapsedAfterRpc of [2000, 60_000]) {
    const f = fixture('adult')
    let elapsed = 0
    const options = { clock: f.now, monotonic: () => elapsed }
    const client = createNativeFreeCreationsClient(f.transport, f.user, options)
    if (elapsedAfterRpc === 2000) {
      f.respond((path, command) => {
        elapsed = elapsedAfterRpc
        return reply(path, command, f.now())
      })
    } else elapsed = elapsedAfterRpc
    expect(
      await failure(() => client.list({ tool: 'molda', catalogAudience: 'adult' })),
    ).toBeInstanceOf(NativeFreeClientUnavailableError)
    expect(f.calls).toHaveLength(elapsedAfterRpc === 2000 ? 1 : 0)
  }
})

test('a short factual source lease cannot be rebased onto an ahead source clock', async () => {
  const f = fixture('adult')
  let elapsed = 0
  const options = { clock: f.now, monotonic: () => elapsed }
  const client = createNativeFreeCreationsClient(f.transport, f.user, options)
  f.respond((path, command) => {
    const answer = z
      .object({ readReceipt: FreeToolAccessReadReceiptSchema })
      .passthrough()
      .parse(reply(path, command, base + 1000))
    elapsed = 1050
    f.advance(base + 1050)
    return {
      ...answer,
      readReceipt: { ...answer.readReceipt, validUntil: new Date(base + 1100).toISOString() },
    }
  })
  expect(
    await failure(() => client.list({ tool: 'molda', catalogAudience: 'adult' })),
  ).toBeInstanceOf(NativeFreeClientUnavailableError)
  expect(f.calls).toHaveLength(1)
})

test('download signing inherits the original physical read window through privateRead', async () => {
  for (const expireDuringSigning of [false, true]) {
    const f = fixture('adult')
    let elapsed = 0,
      signatures = 0
    const client = createNativeFreeCreationsClient(f.transport, f.user, {
      clock: f.now,
      monotonic: () => elapsed,
    })
    const response = await client.download({
      tool: 'molda',
      itemId: 'item',
      catalogAudience: 'adult',
    })
    const read = response.privateRead()
    const sign = () =>
      signNativeCreationDownload({
        ...read,
        expected: { tool: 'molda', itemId: 'item', catalogAudience: 'adult' },
        presignGet: async () => {
          signatures++
          elapsed = 1500
          return 'https://storage.example.test/private-download'
        },
      })
    if (!expireDuringSigning) elapsed = 1500
    expect(await failure(sign)).toBeInstanceOf(Error)
    expect(signatures).toBe(expireDuringSigning ? 1 : 0)
    elapsed = 0
    expect(await failure(sign)).toBeInstanceOf(Error)
    expect(signatures).toBe(expireDuringSigning ? 1 : 0)
  }
})
