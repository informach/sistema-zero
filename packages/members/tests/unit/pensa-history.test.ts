import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  HistoryIdentityRecordSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  ClassifyPensaHistorySchema,
  comparePensaHistoryKeys,
  PENSA_HISTORY_SOURCES,
  PensaHistoryDecisionRecordSchema,
  PensaHistoryItemSchema,
  PensaHistoryKeySchema,
  PensaHistoryPlanSchema,
  pensaHistoryPageHash,
} from '../../src/domain/pensa/pensa-history'

test('histórico Pensa tem versão e chaves físicas próprias, sem classificar UUID/audiência', () => {
  const id = randomUUID(),
    other = randomUUID()
  expect(PENSA_HISTORY_SOURCES).toHaveLength(15)
  expect(PensaHistoryKeySchema.parse({ source: 'roles', parts: [id, other, 'art'] })).toEqual({
    source: 'roles',
    parts: [id, other, 'art'],
  })
  expect(
    Object.isFrozen(PensaHistoryKeySchema.parse({ source: 'projects', parts: [id] }).parts),
  ).toBe(true)
  expect(PensaHistoryKeySchema.safeParse({ source: 'roles', parts: [id, 'art'] }).success).toBe(
    false,
  )
  expect(PensaHistoryKeySchema.safeParse({ source: 'narrations', parts: [id] }).success).toBe(false)
  expect(
    PensaHistoryKeySchema.safeParse({ source: 'daily', parts: [id, '2026-12-03', 'studio'] })
      .success,
  ).toBe(false)
  expect(
    PensaHistoryKeySchema.safeParse({
      source: 'projects',
      parts: [id],
      subjectKind: 'adult_account',
    }).success,
  ).toBe(false)
})

test('decisão infantil conserva A ausente e exige sua geração factual exata, sem aprovação automática', () => {
  const profileId = randomUUID(),
    creator = randomUUID(),
    actor = randomUUID(),
    born = '2020-01-01T00:00:00.123456Z',
    facts = [
      HistoryIdentityRecordSchema.parse({
        id: profileId,
        account: null,
        profile: {
          id: profileId,
          recordCreatorAccountId: creator,
          createdAt: born,
          status: 'active',
          detailsVersion: 1,
        },
        creation: null,
      }),
    ],
    command = ClassifyPensaHistorySchema.parse({
      id: randomUUID(),
      planId: randomUUID(),
      key: { source: 'projects', parts: [randomUUID()] },
      expectedRowSha256: 'a'.repeat(64),
      expectedIdentitySha256: sha256Hex(canonicalHistoryIdentityRecords(facts)),
      expectedHeadId: null,
      decision: {
        kind: 'assign_references',
        references: [
          {
            slot: '/user_id',
            physicalId: profileId,
            subject: {
              identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
              generationCreatedAt: born,
            },
          },
        ],
        review: {
          kind: 'operator_attestation',
          reference: 'Documento sintético revisado',
          sha256: 'b'.repeat(64),
        },
      },
    }),
    record = {
      version: 'pensa_history_decision_v1',
      command,
      facts,
      audit: {
        actorId: actor,
        role: 'admin',
        userVersion: 1,
        checkedAt: '2026-12-03T12:00:00Z',
        validUntil: '2026-12-03T12:00:02Z',
        sourceRequestSha256: 'c'.repeat(64),
      },
      createdAt: '2026-12-03T12:00:00.000001Z',
    }
  expect(PensaHistoryDecisionRecordSchema.safeParse(record).success).toBe(true)
  if (command.decision.kind !== 'assign_references') throw new Error('Fixture sem escolha')
  const references = command.decision.references.map((reference) => ({
    ...reference,
    subject: { ...reference.subject, generationCreatedAt: '2020-01-01T00:00:00.123457Z' },
  }))
  expect(
    PensaHistoryDecisionRecordSchema.safeParse({
      ...record,
      command: { ...command, decision: { ...command.decision, references } },
    }).success,
  ).toBe(false)
  expect(
    PensaHistoryDecisionRecordSchema.safeParse({ ...record, facts: [...facts, ...facts] }).success,
  ).toBe(false)
  expect(
    PensaHistoryDecisionRecordSchema.safeParse({
      ...record,
      audit: { ...record.audit, role: 'staff' },
    }).success,
  ).toBe(false)
})

test('plano exige cursor e selo da página inteira; safeParse recusa duplicação sem lançar fora do Zod', () => {
  const id = randomUUID(),
    projectId = randomUUID(),
    item = PensaHistoryItemSchema.parse({
      key: { source: 'projects', parts: [projectId] },
      projectId,
      projectPresent: true,
      relation: 'project',
      rowSha256: 'a'.repeat(64),
    }),
    plan = {
      id,
      capturedBy: randomUUID(),
      createdAt: '2026-12-03T12:00:00.123456Z',
      command: { id, after: null, limit: 1 },
      requestSha256: 'b'.repeat(64),
      source: { mode: 'legacy', version: 0, operationId: null },
      pageSha256: pensaHistoryPageHash([item]),
      items: [item],
      nextCursor: item.key,
    }
  expect(PensaHistoryPlanSchema.safeParse(plan).success).toBe(true)
  expect(PensaHistoryPlanSchema.safeParse({ ...plan, pageSha256: 'c'.repeat(64) }).success).toBe(
    false,
  )
  expect(
    PensaHistoryPlanSchema.safeParse({
      ...plan,
      items: [item, item],
      command: { ...plan.command, limit: 2 },
    }).success,
  ).toBe(false)
  expect(
    PensaHistoryPlanSchema.safeParse({
      ...plan,
      nextCursor: { source: 'projects', parts: [randomUUID()] },
    }).success,
  ).toBe(false)
})

test('decisão explícita não troca pessoa física, repete slot nem transforma custo em dono', () => {
  const physicalId = randomUUID(),
    command = {
      id: randomUUID(),
      planId: randomUUID(),
      key: { source: 'projects', parts: [randomUUID()] },
      expectedRowSha256: 'a'.repeat(64),
      expectedIdentitySha256: 'b'.repeat(64),
      expectedHeadId: null,
      decision: {
        kind: 'assign_references',
        references: [
          {
            slot: '/user_id',
            physicalId,
            subject: {
              identity: { kind: 'adult_account', accountId: physicalId },
              generationCreatedAt: '2020-01-01T00:00:00.123456Z',
            },
          },
        ],
        review: {
          kind: 'operator_attestation',
          reference: 'Prova operacional sintética',
          sha256: 'c'.repeat(64),
        },
      },
    }
  expect(ClassifyPensaHistorySchema.safeParse(command).success).toBe(true)
  expect(
    ClassifyPensaHistorySchema.safeParse({
      ...command,
      decision: {
        ...command.decision,
        references: command.decision.references.map((value) => ({
          ...value,
          physicalId: randomUUID(),
        })),
      },
    }).success,
  ).toBe(false)
  expect(
    ClassifyPensaHistorySchema.safeParse({
      ...command,
      decision: {
        ...command.decision,
        references: [...command.decision.references, ...command.decision.references],
      },
    }).success,
  ).toBe(false)
  expect(
    ClassifyPensaHistorySchema.safeParse({
      ...command,
      key: { source: 'providerUsage', parts: [physicalId, '2026-12-03'] },
    }).success,
  ).toBe(false)
  expect(
    ClassifyPensaHistorySchema.safeParse({ ...command, sessionId: randomUUID() }).success,
  ).toBe(false)
})
test('narração destacada e razão financeira não se tornam projetos ou classificação', () => {
  const item = {
    key: { source: 'narrations', parts: ['a'.repeat(64)] },
    projectId: null,
    projectPresent: null,
    relation: 'shared_unresolved',
    rowSha256: 'b'.repeat(64),
  }
  expect(PensaHistoryItemSchema.parse(item).relation).toBe('shared_unresolved')
  expect(PensaHistoryItemSchema.safeParse({ ...item, relation: 'project' }).success).toBe(false)
  expect(PensaHistoryItemSchema.safeParse({ ...item, projectPresent: false }).success).toBe(false)
  expect(
    PensaHistoryItemSchema.safeParse({
      ...item,
      key: { source: 'providerUsage', parts: [randomUUID(), '2026-12-03'] },
      relation: 'project',
    }).success,
  ).toBe(false)
})
test('selo de página exige ordem/sem duplicata e muda com qualquer SHA observado', () => {
  const first = PensaHistoryItemSchema.parse({
      key: { source: 'cleanup', parts: [randomUUID()] },
      projectId: null,
      projectPresent: null,
      relation: 'cleanup_reference',
      rowSha256: 'a'.repeat(64),
    }),
    projectId = randomUUID(),
    second = PensaHistoryItemSchema.parse({
      key: { source: 'projects', parts: [projectId] },
      projectId,
      projectPresent: true,
      relation: 'project',
      rowSha256: 'b'.repeat(64),
    })
  expect(comparePensaHistoryKeys(first.key, second.key)).toBe(-1)
  const hash = pensaHistoryPageHash([first, second])
  expect(pensaHistoryPageHash([first, { ...second, rowSha256: 'c'.repeat(64) }])).not.toBe(hash)
  expect(() => pensaHistoryPageHash([second, first])).toThrow()
  expect(() => pensaHistoryPageHash([first, first])).toThrow()
})
