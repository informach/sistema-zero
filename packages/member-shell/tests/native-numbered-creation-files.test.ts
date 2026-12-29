/** Contratos privados sintéticos + armazenamento dublê + codecs reais. Não são provas Auth/R2 reais. */
import { afterEach, expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { novoArranjo } from '@sistemazero/core/activity-games/sonora'
import { canonicalJson, creationStorageKey } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import {
  ARQUITETO_FORMATO,
  CONSTRUTOR_FORMATO,
  INVENTOR_FORMATO,
  VISIONARIO_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import {
  NumberedCreationRequestSchema,
  NumberedCreationTicketSchema,
} from '@sistemazero/core/creations/numbered-intent'
import { createTextureAsset, assetToJson as moldaJson } from '@sistemazero/molda/assets'
import { createLessonSceneDocument, sceneToJson } from '@sistemazero/molda/scene-document'
import { createAsset, assetToJson as pintaJson } from '@sistemazero/pinta/assets'
import { saveSceneVersion } from '../../molda/src/scene/sceneVersions'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const {
  captureNativeNumberedReservation,
  captureNativeNumberedIntent,
  signNativeNumberedUpload,
  verifyNativeNumberedUpload,
  readNativeNumberedConfirmation,
  NativeNumberedFileInvalidError,
  NativeNumberedFileFormatError,
  NativeNumberedFileUnavailableError,
} = await import('../src/server/native-numbered-creation-files')
const { createNativeFreeCreationsClient } = await import(
  '../src/server/native-free-creations-client'
)
const base = Date.parse('2027-05-01T12:00:00Z'),
  sha = (input: string | Uint8Array) => createHash('sha256').update(input).digest('hex'),
  hash = (input: unknown) => sha(canonicalJson(input))
async function failed(work: () => Promise<unknown> | unknown) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}
function blob(
  bytes: Uint8Array,
  options: { length?: number; mime?: string; abort?: () => void } = {},
) {
  let sent = false,
    cancelled = false
  return {
    body: new ReadableStream<Uint8Array>({
      pull(controller) {
        if (sent) controller.close()
        else {
          sent = true
          controller.enqueue(bytes)
          options.abort?.()
        }
      },
      cancel() {
        cancelled = true
      },
    }),
    contentLength: options.length ?? bytes.byteLength,
    contentType: options.mime ?? 'application/gzip',
    cancelled: () => cancelled,
  }
}
function documentFixture(
  kind: 'sonora' | 'pinta' | 'molda1' | 'molda2' | 'molda3' | 'molda4' | 'molda5' | 'molda6',
  itemId: string,
) {
  if (kind === 'sonora') {
    const musica = {
      ...novoArranjo('realizador'),
      id: itemId,
      band: 'realizador',
      nome: 'Minha música',
    }
    return {
      text: JSON.stringify({ v: 1, musica, versoes: [{ p: musica, data: base }] }),
      name: musica.nome,
      documentKind: 'sonora-realizador',
      formatVersion: 1,
    }
  }
  if (kind === 'pinta') {
    const asset = {
      ...createAsset({ kind: 'pixel-sprite', name: 'heroi', frameSize: 16 }),
      id: itemId,
      createdAt: base,
      updatedAt: base,
    }
    return { text: pintaJson(asset), name: asset.name, documentKind: asset.kind, formatVersion: 1 }
  }
  if (kind === 'molda1') {
    const asset = { ...createTextureAsset({ name: 'parede', size: 16, now: base }), id: itemId }
    return {
      text: JSON.stringify(moldaJson(asset)),
      name: asset.name,
      documentKind: asset.kind,
      formatVersion: 1,
    }
  }
  const plain = {
    ...createLessonSceneDocument({ start: { kind: 'empty' }, modelName: 'Casa', id: itemId }),
    createdAt: base,
    updatedAt: base,
  }
  // molda3: a cena com uma versão nomeada do Construtor (o gravador só escreve 3 no passo B).
  // molda4: a cena com o trabalho do Inventor (o gravador só escreve 4 com `INVENTOR_FORMATO`).
  // molda5: a cena com o trabalho do Arquiteto (o gravador só escreve 5 com `ARQUITETO_FORMATO`).
  // molda6: a cena com o trabalho do Visionário (o gravador só escreve 6 com `VISIONARIO_FORMATO`).
  const scene =
    kind === 'molda3'
      ? saveSceneVersion(plain, { name: 'Primeira', now: base, id: 'v1' })
      : kind === 'molda4'
        ? {
            ...plain,
            formatVersion: 4 as const,
            credits: [{ id: 'c1', kind: 'mim' as const, text: 'Fiz a casa' }],
          }
        : kind === 'molda5'
          ? {
              ...plain,
              formatVersion: 5 as const,
              arquiteto: {
                pendencias: [{ id: 'p1', texto: 'Telhado', lado: 'minima' as const }],
              },
            }
          : kind === 'molda6'
            ? {
                ...plain,
                formatVersion: 6 as const,
                visionario: { escala: 0.5 as const, proximo: 'Testar com a turma' },
              }
            : plain
  if (!scene) throw new Error('não guardou a versão')
  const json = sceneToJson(scene)
  return {
    text: JSON.stringify(json),
    name: scene.name,
    documentKind: scene.kind,
    formatVersion: json.formatVersion,
  }
}
function fixture(
  kind:
    | 'sonora'
    | 'pinta'
    | 'molda1'
    | 'molda2'
    | 'molda3'
    | 'molda4'
    | 'molda5'
    | 'molda6' = 'molda1',
  child = false,
  /** A versão declarada, quando difere da do JSON (o piso do passo publicado). */
  declared?: number,
) {
  let now = base
  const id = randomUUID(),
    creator = randomUUID(),
    authorizer = randomUUID(),
    sid = randomUUID(),
    itemId = randomUUID(),
    tool: 'pinta' | 'sonora' | 'molda' = kind === 'pinta' || kind === 'sonora' ? kind : 'molda',
    audience: 'kids' | 'adult' = child ? 'kids' : 'adult',
    identity = child
      ? { kind: 'learner_profile' as const, profileId: id, creatorAccountSnapshotId: creator }
      : { kind: 'adult_account' as const, accountId: id },
    user: SessionUser = {
      id,
      email: '',
      firstName: '',
      lastName: '',
      role: 'customer',
      status: 'active',
      sessionExpiresAt: new Date(base + 3600000).toISOString(),
      ...(child
        ? {
            activeProfile: { accountId: authorizer },
            kids: {
              kind: 'student' as const,
              sessionId: sid,
              deviceId: randomUUID(),
              grantId: randomUUID(),
            },
          }
        : { regularSessionId: sid }),
    },
    actor = child
      ? {
          kind: 'learner_profile' as const,
          actor: { userId: authorizer, profileId: id, sessionId: sid },
          sessionExpiresAt: user.sessionExpiresAt,
        }
      : {
          kind: 'adult_account' as const,
          accountId: id,
          sessionId: sid,
          sessionExpiresAt: user.sessionExpiresAt,
        },
    document = documentFixture(kind, itemId),
    text = document.text,
    gzip = gzipSync(text),
    formatVersion = declared ?? document.formatVersion,
    name = document.name,
    documentKind = document.documentKind,
    request = NumberedCreationRequestSchema.parse({
      acceptance: { operationId: randomUUID(), gzipSha256: sha(gzip), parts: [] },
      limits: {
        maxItemBytes: 40 * 1024 * 1024,
        maxTotalBytes: 1024 * 1024 * 1024,
        maxItemsPerTool: 2000,
      },
      tool,
      itemId,
      baseRevision: 0,
      name,
      kind: documentKind,
      itemUpdatedAt: new Date(base).toISOString(),
      bytes: gzip.byteLength,
      formatVersion,
      maxReadFormatVersion: null,
      thumbSha256: hash(null),
      contentFingerprint: null,
      parts: [],
    }),
    ticket = NumberedCreationTicketSchema.parse({
      protocol: 'numbered-creation-intent-v1',
      operationId: request.acceptance.operationId,
      identity,
      authCreatedAtUTC6: '2020-01-01T00:00:00.123456Z',
      requestHash: hash(request),
      acceptedAt: new Date(base).toISOString(),
      expiresAt: new Date(base + 600000).toISOString(),
      tool,
      itemId,
      baseRevision: 0,
      revision: 1,
      storageKey: canonicalCreationObjectKey(
        identity,
        creationStorageKey(id, tool, itemId, 1, audience),
      ),
      manifestBytes: gzip.byteLength,
      totalBytes: gzip.byteLength,
      gzipSha256: sha(gzip),
      metadata: {
        name,
        kind: documentKind,
        itemUpdatedAt: request.itemUpdatedAt,
        formatVersion,
        maxReadFormatVersion: null,
        thumbSha256: hash(null),
        contentFingerprint: null,
      },
      parts: [],
    }),
    readReceipt = {
      purpose: 'free_tool_access_read_v1' as const,
      request: {
        purpose: 'free_tool_access_v1' as const,
        actor,
        selection: {
          resource: { kind: 'free_tool' as const, tool },
          operation: 'reserve' as const,
          catalogAudience: audience,
        },
      },
      identity,
      generationCreatedAt: ticket.authCreatedAtUTC6,
      observationHash: 'a'.repeat(64),
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 1500).toISOString(),
    },
    raw = {
      readReceipt,
      result: {
        revision: 1,
        formatVersion,
        bytes: gzip.byteLength,
        storageKey: ticket.storageKey,
        parts: [],
        numberedTicket: ticket,
        numberedTicketHash: hash(ticket),
      },
    }
  function capture() {
    return captureNativeNumberedReservation({
      raw,
      user,
      expected: request,
      catalogAudience: audience,
      started: base,
      clock: () => now,
    })
  }
  function replaceGzip(bytes: Uint8Array) {
    request.bytes = bytes.byteLength
    request.acceptance.gzipSha256 = sha(bytes)
    ticket.manifestBytes = bytes.byteLength
    ticket.totalBytes = bytes.byteLength
    ticket.gzipSha256 = sha(bytes)
    ticket.requestHash = hash(request)
    raw.result.bytes = bytes.byteLength
    raw.result.numberedTicketHash = hash(ticket)
    return bytes
  }
  function replaceBody(next: string) {
    return replaceGzip(gzipSync(next))
  }
  return {
    raw,
    user,
    request,
    ticket,
    identity,
    itemId,
    tool,
    audience,
    text,
    gzip,
    capture,
    replaceBody,
    replaceGzip,
    clock: () => now,
    setTime: (at: number) => {
      now = at
    },
  }
}
const gravaPublicado = CONSTRUTOR_FORMATO.grava
const inventorPublicado = INVENTOR_FORMATO.grava
const arquitetoPublicado = ARQUITETO_FORMATO.grava
const visionarioPublicado = VISIONARIO_FORMATO.grava
afterEach(() => {
  CONSTRUTOR_FORMATO.grava = gravaPublicado
  INVENTOR_FORMATO.grava = inventorPublicado
  ARQUITETO_FORMATO.grava = arquitetoPublicado
  VISIONARIO_FORMATO.grava = visionarioPublicado
})
test.each([
  'pinta',
  'sonora',
  'molda1',
  'molda2',
  'molda3',
  'molda4',
  'molda5',
  'molda6',
] as const)('documento %s usa codec real e mantém hashes gzip/JSON distintos', async (kind) => {
  // O passo B do rollout liga a gravação do formato 3 (e do 4 e do 5); o `afterEach` volta ao publicado.
  if (kind === 'molda3') CONSTRUTOR_FORMATO.grava = true
  if (kind === 'molda4') INVENTOR_FORMATO.grava = true
  if (kind === 'molda5') ARQUITETO_FORMATO.grava = true
  if (kind === 'molda6') VISIONARIO_FORMATO.grava = true
  const f = fixture(kind),
    intent = f.capture(),
    proof = await verifyNativeNumberedUpload({
      intent,
      signal: new AbortController().signal,
      open: async (key) => {
        expect(key).toBe(f.ticket.storageKey)
        return blob(f.gzip)
      },
    })
  if (kind === 'molda3') expect(f.ticket.metadata.formatVersion).toBe(3)
  if (kind === 'molda4') expect(f.ticket.metadata.formatVersion).toBe(4)
  if (kind === 'molda5') expect(f.ticket.metadata.formatVersion).toBe(5)
  if (kind === 'molda6') expect(f.ticket.metadata.formatVersion).toBe(6)
  expect(proof.gzipSha256).toBe(sha(f.gzip))
  expect(proof.jsonSha256).toBe(sha(f.text))
  expect(proof.gzipSha256).not.toBe(proof.jsonSha256)
  expect(proof.parts).toEqual([])
  expect(proof.manifestBytes).toBe(f.gzip.byteLength)
})
test('PUT deriva chave exata e devolve checksum Base64/If-None-Match sem fonte privada', async () => {
  const f = fixture('pinta', true),
    intent = f.capture(),
    calls: Parameters<Parameters<typeof signNativeNumberedUpload>[0]['presignPut']>[0][] = []
  const signed = await signNativeNumberedUpload({
    intent,
    presignPut: async (input) => {
      calls.push(input)
      return 'https://storage.example.test/upload'
    },
  })
  expect(calls[0]).toMatchObject({
    key: f.ticket.storageKey,
    checksumSha256: sha(f.gzip),
    contentLength: f.gzip.byteLength,
    criarUmaVez: true,
    expiresInSeconds: 600,
  })
  expect(signed.headers).toEqual({
    'content-type': 'application/gzip',
    'if-none-match': '*',
    'x-amz-checksum-sha256': Buffer.from(sha(f.gzip), 'hex').toString('base64'),
  })
  expect(JSON.stringify(signed)).not.toContain('readReceipt')
  expect(JSON.stringify(signed)).not.toContain('subject-creations/')
  expect(JSON.stringify(signed)).not.toContain(
    f.identity.kind === 'learner_profile' ? f.identity.creatorAccountSnapshotId : 'sem-origem',
  )
})
test('conta regular de equipe na Kids conserva namespace adulto, sem fabricar perfil pela aparência', async () => {
  const f = fixture()
  f.user.role = 'admin'
  const raw = {
    ...f.raw,
    readReceipt: {
      ...f.raw.readReceipt,
      request: {
        ...f.raw.readReceipt.request,
        selection: { ...f.raw.readReceipt.request.selection, catalogAudience: 'kids' },
      },
    },
  }
  const intent = captureNativeNumberedReservation({
    raw,
    user: f.user,
    expected: f.request,
    catalogAudience: 'kids',
    started: base,
    clock: f.clock,
  })
  expect(intent.ticket.identity.kind).toBe('adult_account')
  await signNativeNumberedUpload({
    intent,
    presignPut: async (input) => {
      expect(input.key).toContain('subject-creations/v1/adult_account/creations/adult/')
      return 'https://storage.example.test/upload'
    },
  })
})
test('operação, hash integral independente, chave, namespace e geração UTC6 divergentes recusam antes do PUT', async () => {
  const changes = [
    (f: ReturnType<typeof fixture>) => {
      f.request.name = 'outro'
    },
    (f: ReturnType<typeof fixture>) => {
      f.ticket.operationId = randomUUID()
    },
    (f: ReturnType<typeof fixture>) => {
      f.ticket.storageKey = 'outro/arquivo'
    },
    (f: ReturnType<typeof fixture>) => {
      f.ticket.authCreatedAtUTC6 = '2020-01-01T00:00:00.123457Z'
    },
    (f: ReturnType<typeof fixture>) => {
      const actor = f.raw.readReceipt.request.actor
      if (actor.kind !== 'adult_account') throw new Error('Adulto necessário nesta fixture.')
      actor.sessionId = randomUUID()
    },
    (f: ReturnType<typeof fixture>) => {
      f.ticket.metadata.kind = 'sky'
    },
  ]
  for (const change of changes) {
    const f = fixture()
    change(f)
    f.raw.result.numberedTicketHash = hash(f.ticket)
    let calls = 0
    expect(
      await failed(async () =>
        signNativeNumberedUpload({
          intent: f.capture(),
          presignPut: async () => {
            calls++
            return 'https://storage.example.test/upload'
          },
        }),
      ),
    ).toBeInstanceOf(NativeNumberedFileInvalidError)
    expect(calls).toBe(0)
  }
})
test('recuperação exige lookup exato atual; receipt genérico e nonce alheio não assinam', async () => {
  const f = fixture(),
    expected = {
      tool: f.tool,
      itemId: f.itemId,
      operationId: f.ticket.operationId,
      catalogAudience: f.audience,
    },
    raw = {
      readReceipt: {
        ...f.raw.readReceipt,
        request: {
          ...f.raw.readReceipt.request,
          selection: { ...f.raw.readReceipt.request.selection, operation: 'read_own' },
        },
      },
      result: { state: 'pending', ticket: f.ticket, ticketHash: hash(f.ticket) },
    }
  const intent = captureNativeNumberedIntent({
    raw,
    user: f.user,
    expected,
    started: base,
    clock: f.clock,
  })
  expect(intent.ticketHash).toBe(hash(f.ticket))
  expect(
    await failed(() =>
      captureNativeNumberedIntent({
        raw,
        user: f.user,
        expected: { ...expected, operationId: randomUUID() },
        started: base,
        clock: f.clock,
      }),
    ),
  ).toBeInstanceOf(NativeNumberedFileInvalidError)
  expect(
    await failed(() =>
      captureNativeNumberedIntent({
        raw: { readReceipt: raw.readReceipt },
        user: f.user,
        expected,
        started: base,
        clock: f.clock,
      }),
    ),
  ).toBeInstanceOf(NativeNumberedFileInvalidError)
})
test('2s originais limitam assinatura, mas bytes podem demorar e a confirmação usa frame novo', async () => {
  const f = fixture(),
    intent = f.capture()
  const proof = await verifyNativeNumberedUpload({
    intent,
    signal: new AbortController().signal,
    open: async () => {
      f.setTime(base + 3000)
      return blob(f.gzip)
    },
  })
  expect(proof.gzipSha256).toBe(sha(f.gzip))
  expect(
    await failed(() =>
      signNativeNumberedUpload({
        intent,
        presignPut: async () => 'https://storage.example.test/upload',
      }),
    ),
  ).toBeInstanceOf(Error)
  const now = base + 700000
  f.setTime(now)
  const freshUser = {
      ...f.user,
      regularSessionId: randomUUID(),
      sessionExpiresAt: new Date(now + 60000).toISOString(),
    },
    ack = {
      operationId: f.ticket.operationId,
      ticketHash: intent.ticketHash,
      proofHash: hash(proof),
      item: {
        tool: f.tool,
        itemId: f.itemId,
        name: f.ticket.metadata.name,
        kind: f.ticket.metadata.kind,
        itemUpdatedAt: f.ticket.metadata.itemUpdatedAt,
        revision: 1,
        formatVersion: f.ticket.metadata.formatVersion,
        bytes: f.gzip.byteLength,
        thumb: null,
        syncedAt: new Date(base + 3000).toISOString(),
      },
    },
    freshReceipt = {
      ...f.raw.readReceipt,
      request: {
        ...f.raw.readReceipt.request,
        actor: {
          ...f.raw.readReceipt.request.actor,
          sessionId: freshUser.regularSessionId,
          sessionExpiresAt: freshUser.sessionExpiresAt,
        },
        selection: { ...f.raw.readReceipt.request.selection, operation: 'confirm_accepted' },
      },
      checkedAt: new Date(now).toISOString(),
      validUntil: new Date(now + 1500).toISOString(),
    }
  const result = readNativeNumberedConfirmation({
    intent,
    proof,
    raw: { readReceipt: freshReceipt, result: { item: ack.item, numberedAck: ack } },
    user: freshUser,
    catalogAudience: f.audience,
    started: now,
    clock: f.clock,
  })
  expect(result).toEqual({ item: ack.item })
  expect(
    await failed(() =>
      readNativeNumberedConfirmation({
        intent,
        proof: { ...proof, jsonSha256: 'f'.repeat(64) },
        raw: { readReceipt: freshReceipt, result: { item: ack.item, numberedAck: ack } },
        user: freshUser,
        catalogAudience: f.audience,
        started: now,
        clock: f.clock,
      }),
    ),
  ).toBeInstanceOf(NativeNumberedFileInvalidError)
})
test('cliente privado não leva o prazo RPC de 2s à verificação dos bytes já aceitos', async () => {
  const f = fixture()
  const expiresAt = new Date(base + 1000).toISOString()
  f.user.sessionExpiresAt = expiresAt
  f.raw.readReceipt.request.actor.sessionExpiresAt = expiresAt
  f.raw.readReceipt.validUntil = expiresAt
  const client = createNativeFreeCreationsClient(
    { gatewayFetchHmac: async <T>() => ({ status: 200, body: f.raw as T }) },
    f.user,
    { clock: f.clock },
  )
  const response = await client.reserve({
    tool: f.tool,
    itemId: f.itemId,
    catalogAudience: f.audience,
    name: f.request.name,
    kind: f.request.kind,
    itemUpdatedAt: f.request.itemUpdatedAt,
    bytes: f.request.bytes,
    formatVersion: f.request.formatVersion,
    baseRevision: 0,
    numberedIntent: f.request.acceptance,
  })
  const intent = captureNativeNumberedReservation({
    ...response.privateRead(),
    expected: f.request,
    catalogAudience: f.audience,
  })
  const proof = await verifyNativeNumberedUpload({
    intent,
    signal: new AbortController().signal,
    open: async () => {
      f.setTime(base + 3000)
      return blob(f.gzip)
    },
  })
  expect(proof.jsonSha256).toBe(sha(f.text))
  expect(() => response.privateRead()).toThrow()
  expect(
    await failed(() => signNativeNumberedUpload({ intent, presignPut: async () => 'unexpected' })),
  ).toBeInstanceOf(Error)
})
test('multipart externo é recusado com formato explícito, sem inventar manifesto', async () => {
  const f = fixture()
  f.request.parts = [{ hash: 'a'.repeat(64), bytes: 8, upload: true }]
  f.request.acceptance.parts = [{ hash: 'a'.repeat(64), gzipSha256: 'b'.repeat(64) }]
  expect(await failed(() => f.capture())).toBeInstanceOf(NativeNumberedFileFormatError)
})
test('imutabilidade cobre alterações no envelope e no getter durante await da assinatura', async () => {
  const f = fixture(),
    intent = f.capture(),
    key = f.ticket.storageKey
  await signNativeNumberedUpload({
    intent,
    presignPut: async (input) => {
      f.ticket.storageKey = 'outra-chave'
      const copy = intent.ticket
      copy.storageKey = 'outra-copia'
      expect(input.key).toBe(key)
      return 'https://storage.example.test/upload'
    },
  })
  expect(intent.ticket.storageKey).toBe(key)
})
test('vencimento durante presign não devolve URL; clock regressivo/NaN e TTL não são renovados', async () => {
  const f = fixture(),
    intent = f.capture()
  expect(
    await failed(() =>
      signNativeNumberedUpload({
        intent,
        presignPut: async () => {
          f.setTime(base + 1500)
          return 'https://storage.example.test/upload'
        },
      }),
    ),
  ).toBeInstanceOf(Error)
  for (const value of [base - 1, Number.NaN, base + 600000]) {
    const f = fixture(),
      intent = f.capture()
    f.setTime(value)
    expect(
      await failed(() =>
        verifyNativeNumberedUpload({
          intent,
          signal: new AbortController().signal,
          open: async () => blob(f.gzip),
        }),
      ),
    ).toBeInstanceOf(NativeNumberedFileInvalidError)
  }
})
test('bytes divergentes, truncados, extras, tipo incorreto e gzip concatenado não produzem proof', async () => {
  for (const change of ['digest', 'short', 'extra', 'mime', 'members']) {
    const f = fixture(),
      intent = f.capture(),
      bytes =
        change === 'digest'
          ? gzipSync(`${f.text} `)
          : change === 'short'
            ? f.gzip.subarray(0, -1)
            : change === 'extra' || change === 'members'
              ? Buffer.concat([f.gzip, f.gzip])
              : f.gzip
    expect(
      await failed(() =>
        verifyNativeNumberedUpload({
          intent,
          signal: new AbortController().signal,
          open: async () =>
            blob(bytes, {
              length: change === 'members' ? bytes.byteLength : f.gzip.byteLength,
              mime: change === 'mime' ? 'application/json' : undefined,
            }),
        }),
      ),
    ).toBeInstanceOf(NativeNumberedFileInvalidError)
  }
})
test('gzip concatenado e expansão acima do orçamento são recusados mesmo com SHA/bytes aceitos', async () => {
  const f = fixture(),
    members = f.replaceGzip(Buffer.concat([f.gzip, f.gzip]))
  expect(
    await failed(() =>
      verifyNativeNumberedUpload({
        intent: f.capture(),
        signal: new AbortController().signal,
        open: async () => blob(members),
      }),
    ),
  ).toBeInstanceOf(NativeNumberedFileInvalidError)
  const p = fixture('pinta'),
    inflated = p.replaceBody(`${p.text}${' '.repeat(32 * 1024 * 1024)}`)
  expect(
    await failed(() =>
      verifyNativeNumberedUpload({
        intent: p.capture(),
        signal: new AbortController().signal,
        open: async () => blob(inflated),
      }),
    ),
  ).toBeInstanceOf(NativeNumberedFileInvalidError)
})
test('codec recusa futuro, identidade/metadados trocados e envelope multiasset com SHA correto', async () => {
  for (const kind of ['pinta', 'molda1', 'molda2'] as const) {
    const f = fixture(kind),
      raw: unknown = JSON.parse(f.text)
    if (!raw || typeof raw !== 'object') throw new Error('Documento da fixture ausente.')
    const changed = kind === 'pinta' ? { ...raw, version: 99 } : { ...raw, formatVersion: 99 },
      bytes = f.replaceBody(JSON.stringify(changed))
    expect(
      await failed(() =>
        verifyNativeNumberedUpload({
          intent: f.capture(),
          signal: new AbortController().signal,
          open: async () => blob(bytes),
        }),
      ),
    ).toBeInstanceOf(NativeNumberedFileInvalidError)
  }
  const f = fixture('molda1'),
    raw: unknown = JSON.parse(f.text)
  if (!raw || typeof raw !== 'object') throw new Error('Objeto Molda ausente na fixture.')
  const bytes = f.replaceBody(JSON.stringify({ ...raw, name: 'outro-modelo' }))
  expect(
    await failed(() =>
      verifyNativeNumberedUpload({
        intent: f.capture(),
        signal: new AbortController().signal,
        open: async () => blob(bytes),
      }),
    ),
  ).toBeInstanceOf(NativeNumberedFileInvalidError)
  const p = fixture('pinta'),
    doc: unknown = JSON.parse(p.text)
  if (!doc || typeof doc !== 'object' || !('assets' in doc) || !Array.isArray(doc.assets))
    throw new Error('Assets Pinta ausentes na fixture.')
  const both = p.replaceBody(JSON.stringify({ ...doc, assets: [...doc.assets, ...doc.assets] }))
  expect(
    await failed(() =>
      verifyNativeNumberedUpload({
        intent: p.capture(),
        signal: new AbortController().signal,
        open: async () => blob(both),
      }),
    ),
  ).toBeInstanceOf(NativeNumberedFileInvalidError)
})
test('expiração durante abertura fecha o stream retornado e não emite prova', async () => {
  const f = fixture(),
    intent = f.capture()
  let source: ReturnType<typeof blob> | undefined
  expect(
    await failed(() =>
      verifyNativeNumberedUpload({
        intent,
        signal: new AbortController().signal,
        open: async () => {
          source = blob(f.gzip)
          f.setTime(base + 600000)
          return source
        },
      }),
    ),
  ).toBeInstanceOf(NativeNumberedFileInvalidError)
  expect(source?.cancelled()).toBe(true)
})
test('abort cancela stream; indisponibilidade não expõe cause, chave privada ou conteúdo em erro', async () => {
  const f = fixture(),
    controller = new AbortController()
  let source: ReturnType<typeof blob> | undefined
  expect(
    await failed(() =>
      verifyNativeNumberedUpload({
        intent: f.capture(),
        signal: controller.signal,
        open: async () => {
          source = blob(f.gzip, {
            abort: () => controller.abort(new DOMException('Cancelado', 'AbortError')),
          })
          return source
        },
      }),
    ),
  ).toBeInstanceOf(DOMException)
  expect(source?.cancelled()).toBe(true)
  const error = await failed(() =>
    verifyNativeNumberedUpload({
      intent: f.capture(),
      signal: new AbortController().signal,
      open: async () => {
        throw new Error('SQL corpo confidencial subject-creations/segredo')
      },
    }),
  )
  expect(error).toBeInstanceOf(NativeNumberedFileUnavailableError)
  expect(error).not.toHaveProperty('cause')
  expect(error instanceof Error ? error.message : '').not.toContain('confidencial')
})
// 18/12/2026: a criação livre do Molda declara a geração do JSON com o piso do passo publicado
// (`moldaDeclaredFormatVersion`). A criança que apagou a última versão manda um JSON 2 para um item
// que a conta já tem em 4: a declarada 4 passa; o JSON acima da declarada continua recusado.
test('Molda livre: declarada acima do JSON passa; JSON acima da declarada é recusado', async () => {
  for (const declared of [3, 4, 5, 6]) {
    const f = fixture('molda2', false, declared)
    expect(JSON.parse(f.text).formatVersion).toBe(2)
    const proof = await verifyNativeNumberedUpload({
      intent: f.capture(),
      signal: new AbortController().signal,
      open: async () => blob(f.gzip),
    })
    expect(proof.verifiedFormatVersion).toBe(declared)
  }
  ARQUITETO_FORMATO.grava = true
  const acima = fixture('molda5', false, 4)
  expect(JSON.parse(acima.text).formatVersion).toBe(5)
  expect(
    await failed(() =>
      verifyNativeNumberedUpload({
        intent: acima.capture(),
        signal: new AbortController().signal,
        open: async () => blob(acima.gzip),
      }),
    ),
  ).toBeInstanceOf(NativeNumberedFileInvalidError)
  // Acima do que o Molda lê (6 desde o Visionário), nem a intenção é aceita.
  expect(await failed(async () => fixture('molda2', false, 7).capture())).toBeInstanceOf(
    NativeNumberedFileFormatError,
  )
})
