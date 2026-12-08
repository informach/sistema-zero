import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { creationStorageKey } from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import {
  canonicalLessonCreationObjectKey,
  LessonCreationRequestSchema,
  LessonCreationTicketSchema,
} from '@sistemazero/core/creations/lesson-creation-intent'
import { getTableConfig } from 'drizzle-orm/pg-core'
import {
  buildLessonCreationTicket,
  LessonCreationStoreOrigin,
  lessonCreationHash,
  verifyLessonCreationProof,
} from '../../src/domain/creations/lesson-creation-protocol'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import {
  learningLessonCreationObjects,
  lessonCreationIntents,
} from '../../src/infrastructure/persistence/drizzle/lesson-creation-intent.schema'
import {
  assertLessonCreationObjectRow,
  lessonCreationObjectDeclarations,
} from '../../src/infrastructure/persistence/drizzle/lesson-creation-objects'
import { lessonCreationProtocolFixture } from '../support/lesson-creation-protocol-fixture'

for (const tool of ['lesson-studio', 'lesson-pinta', 'lesson-molda'] as const)
  test(`aceite ${tool} conserva formato/contexto e janela de bytes separada`, () => {
    const f = lessonCreationProtocolFixture(tool),
      ticket = buildLessonCreationTicket(f.origin(), 1, [], [], f.clock())
    expect(ticket.identity).toEqual(f.source.identity)
    expect(ticket.generationCreatedAt).toBe(f.source.generationCreatedAt)
    expect(ticket.curriculum.blockId).toBe(f.request.blockId)
    expect(ticket.encoding).toEqual(f.request.encoding)
    expect(ticket.requestHash).toBe(lessonCreationHash(f.request))
    expect(Date.parse(ticket.expiresAt) - Date.parse(ticket.acceptedAt)).toBe(600000)
    expect(ticket.uploadKey === ticket.storageKey).toBe(tool !== 'lesson-pinta')
    f.time(f.start + 3000)
    expect(() => f.context.assertCurrent()).toThrow()
    expect(LessonCreationTicketSchema.safeParse(ticket).success).toBe(true)
  })
test('FREE e aula são namespaces incompatíveis, inclusive UUID adulto igual ao perfil', () => {
  const shared = randomUUID(),
    a = lessonCreationProtocolFixture('lesson-molda', 'reserve', {
      id: shared,
      kind: 'adult_account',
    }),
    p = lessonCreationProtocolFixture('lesson-molda', 'reserve', {
      id: shared,
      kind: 'learner_profile',
    }),
    adult = buildLessonCreationTicket(a.origin(), 1, [], [], a.clock()),
    child = buildLessonCreationTicket(p.origin(), 1, [], [], p.clock())
  expect(adult.storageKey).not.toBe(child.storageKey)
  expect(() =>
    canonicalCreationObjectKey(
      p.source.identity,
      creationStorageKey(shared, 'lesson-molda', p.request.blockId, 1),
    ),
  ).toThrow()
  expect(() =>
    canonicalLessonCreationObjectKey(
      p.source.identity,
      p.source.generationCreatedAt,
      creationStorageKey(shared, 'molda', p.request.blockId, 1),
    ),
  ).toThrow()
  expect(() =>
    canonicalLessonCreationObjectKey(
      p.source.identity,
      p.source.generationCreatedAt,
      creationStorageKey(randomUUID(), 'lesson-molda', p.request.blockId, 1),
    ),
  ).toThrow()
})
test('schema rejeita FREE, Pinta inline, partes fora Studio e autoridade alternativa', () => {
  const f = lessonCreationProtocolFixture()
  for (const patch of [
    { tool: 'pinta' },
    { formatVersion: 7 },
    { maxReadFormatVersion: null },
    { encoding: { kind: 'molda_document' } },
    { actor: f.source.actor },
    { accountId: randomUUID() },
    { parts: [{ hash: 'c'.repeat(64), gzipSha256: 'd'.repeat(64), bytes: 1, upload: true }] },
  ])
    expect(LessonCreationRequestSchema.safeParse({ ...f.request, ...patch }).success).toBe(false)
})
test('ticket não admite trocar geração/sujeito/bloco/revisão/ferramenta/chave ou prazo', () => {
  const f = lessonCreationProtocolFixture(),
    ticket = buildLessonCreationTicket(f.origin(), 1, [], [], f.clock())
  for (const patch of [
    { generationCreatedAt: '2020-01-01T00:00:00.123457Z' },
    { blockId: randomUUID() },
    { revision: 2 },
    { tool: 'lesson-molda' },
    { storageKey: ticket.uploadKey },
    { uploadKey: ticket.storageKey },
    { expiresAt: new Date(f.start + 601000).toISOString() },
    { identity: { kind: 'adult_account', accountId: randomUUID() } },
  ])
    expect(LessonCreationTicketSchema.safeParse({ ...ticket, ...patch }).success).toBe(false)
})
test('Studio conserva partes reutilizadas e novas com bytes/gzip e cópias imutáveis por revisão', () => {
  const f = lessonCreationProtocolFixture('lesson-studio'),
    parts = [
      { hash: 'c'.repeat(64), bytes: 2, rev: 1 },
      { hash: 'd'.repeat(64), bytes: 3, rev: 2 },
    ]
  f.request.parts = [
    { hash: parts[0]!.hash, gzipSha256: 'e'.repeat(64), bytes: 2, upload: false },
    { hash: parts[1]!.hash, gzipSha256: 'f'.repeat(64), bytes: 3, upload: true },
  ]
  const ticket = buildLessonCreationTicket(
    new LessonCreationStoreOrigin(f.context, { request: f.request }),
    2,
    parts,
    [parts[1]!],
    f.clock(),
  )
  expect(ticket.totalBytes).toBe(17)
  expect(ticket.parts.map((p) => p.upload)).toEqual([false, true])
  expect(ticket.parts[0]!.storageKey).toEndWith(`${parts[0]!.hash}.1.gz`)
  expect(ticket.parts[1]!.storageKey).toEndWith(`${parts[1]!.hash}.2.gz`)
  expect(() =>
    buildLessonCreationTicket(f.origin(), 2, [{ ...parts[0]!, bytes: 9 }], [], f.clock()),
  ).toThrow(LearningConflictError)
})
test('prova liga nonce, ticketHash, gzip, bytes, formato e partes ao aceite exato', () => {
  const f = lessonCreationProtocolFixture(),
    ticket = buildLessonCreationTicket(f.origin(), 1, [], [], f.clock()),
    ticketHash = lessonCreationHash(ticket),
    proof = {
      operationId: ticket.operationId,
      ticketHash,
      gzipSha256: ticket.gzipSha256,
      jsonSha256: 'c'.repeat(64),
      manifestBytes: ticket.manifestBytes,
      verifiedFormatVersion: 8,
      parts: [],
    }
  expect(verifyLessonCreationProof(proof, ticket, ticketHash, f.request).proofHash).toBe(
    lessonCreationHash(proof),
  )
  for (const patch of [
    { operationId: randomUUID() },
    { ticketHash: 'd'.repeat(64) },
    { gzipSha256: 'd'.repeat(64) },
    { manifestBytes: 13 },
    { verifiedFormatVersion: 7 },
    { parts: [{ hash: 'e'.repeat(64), gzipSha256: 'f'.repeat(64), bytes: 1 }] },
  ])
    expect(() =>
      verifyLessonCreationProof({ ...proof, ...patch }, ticket, ticketHash, f.request),
    ).toThrow()
})
test('origem nominal recusa inspect como reserva, objeto estrutural e comando de outro bloco', () => {
  const f = lessonCreationProtocolFixture(),
    read = lessonCreationProtocolFixture('lesson-molda', 'read_own')
  expect(() => new LessonCreationStoreOrigin(read.context, { request: read.request })).toThrow()
  expect(() => Reflect.construct(LessonCreationStoreOrigin, [{}])).toThrow()
  expect(
    () =>
      new LessonCreationStoreOrigin(f.context, {
        request: { ...f.request, blockId: randomUUID() },
      }),
  ).toThrow()
  expect(() => new LessonCreationStoreOrigin(f.context)).toThrow()
})
test('metadados Drizzle têm somente duas tabelas, geração tuple4, intenção tuple9 e nenhuma cascade editorial', () => {
  const intents = getTableConfig(lessonCreationIntents),
    objects = getTableConfig(learningLessonCreationObjects)
  expect(intents.name).toBe('lesson_creation_intents')
  expect(objects.name).toBe('learning_lesson_creation_objects')
  expect(intents.foreignKeys.map((key) => key.reference().columns.length)).toEqual([4])
  expect(objects.foreignKeys.map((key) => key.reference().columns.length)).toEqual([9, 4])
  expect(
    [...intents.foreignKeys, ...objects.foreignKeys].every((key) => key.onDelete !== 'cascade'),
  ).toBe(true)
  expect(
    objects.columns.some((c) => /request|ticket$|document|payload|session|token/.test(c.name)),
  ).toBe(false)
})
test('promoção usa o aceite original do objeto; liberar lease após DELETE incerto não o ressuscita', () => {
  const f = lessonCreationProtocolFixture(),
    ticket = buildLessonCreationTicket(f.origin(), 1, [], [], f.clock()),
    identity = f.context.identity,
    id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    creator =
      identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId,
    row: typeof learningLessonCreationObjects.$inferSelect = {
      id: randomUUID(),
      subjectKind: identity.kind,
      subjectId: id,
      creatorAccountSnapshotId: creator,
      storageOriginKey: creator ?? 'institution',
      authCreatedAt: ticket.generationCreatedAt,
      operationId: ticket.operationId,
      tool: ticket.tool,
      blockId: ticket.blockId,
      revision: ticket.revision,
      ticketHash: lessonCreationHash(ticket),
      objectKey: ticket.storageKey,
      role: 'main',
      gzipSha256: ticket.gzipSha256,
      bytes: ticket.manifestBytes,
      notBefore: new Date(Date.parse(ticket.expiresAt) + 1200000),
      lockedAt: null,
      attempts: 0,
      completedAt: null,
      receiptHash: null,
      // Virada, lote V4: a proveniência da fila da aula (o gravador nativo, sem admissão).
      provenance: 'native_intent',
      importAdmissionId: null,
      // Lote M (0309): só a parte copiada pela junção do perfil da escola leva a junção que a gravou.
      profileMergeRunId: null,
    }
  expect(() => assertLessonCreationObjectRow(row, ticket, ticket.generationCreatedAt)).not.toThrow()
  const changes: Partial<typeof row>[] = [
    { attempts: 1, lockedAt: null },
    { lockedAt: f.clock() },
    { completedAt: f.clock(), receiptHash: 'd'.repeat(64) },
    { operationId: randomUUID() },
    { tool: 'lesson-molda' },
    { blockId: randomUUID() },
    { revision: 2 },
    { subjectKind: 'adult_account' },
    { creatorAccountSnapshotId: randomUUID() },
    { gzipSha256: 'e'.repeat(64) },
    { bytes: 13 },
    { role: 'part' },
    { objectKey: ticket.uploadKey },
  ]
  for (const change of changes)
    expect(() =>
      assertLessonCreationObjectRow({ ...row, ...change }, ticket, ticket.generationCreatedAt),
    ).toThrow()
  expect(() => assertLessonCreationObjectRow(row, ticket, '2020-01-01T00:00:00.123457Z')).toThrow()
  expect(lessonCreationObjectDeclarations(ticket).map((record) => record.role)).toEqual([
    'main',
    'staged',
  ])
})

test('metadata de nomes conserva o limite atual em caracteres Unicode e fingerprint nativo', () => {
  const f = lessonCreationProtocolFixture()
  expect(
    LessonCreationRequestSchema.safeParse({ ...f.request, name: '🎨'.repeat(120) }).success,
  ).toBe(true)
  expect(
    LessonCreationRequestSchema.safeParse({ ...f.request, name: '🎨'.repeat(121) }).success,
  ).toBe(false)
  expect(
    LessonCreationRequestSchema.safeParse({ ...f.request, contentFingerprint: 'texto arbitrário' })
      .success,
  ).toBe(false)
})
