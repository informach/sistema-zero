import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalLearnerRemovalConfirmation,
  LEARNER_REMOVAL_GRACE_MS,
  LearnerAttachmentCleanupJobSchema,
  LearnerRemovalConfirmationRecordSchema,
  LearnerRemovalListSchema,
  type LearnerRemovalPeerReceipt,
  LearnerRemovalPurposeSchema,
  LearnerRemovalReplySchema,
  learnerRemovalCancelable,
  learnerRemovalFinalizable,
  learnerRemovalPeerReceiptHash,
  learnerRemovalPeerReceiptMatches,
  learnerRemovalPurposeHash,
  RequestLearnerRemovalSchema,
} from './learner'

const profileId = randomUUID(),
  operationId = randomUUID(),
  guardian = randomUUID()
const at = Date.parse('2026-12-06T12:00:00.000Z')
const record = {
  operationId,
  target: { kind: 'learner_profile' as const, profileId },
  requestedBy: guardian,
  requestedAt: new Date(at).toISOString(),
  eraseAfter: new Date(at + LEARNER_REMOVAL_GRACE_MS).toISOString(),
}

describe('exclusão definitiva do perfil da criança (contrato)', () => {
  test('titularidade própria fica no propósito sem alterar os bytes parentais anteriores', () => {
    expect(canonicalLearnerRemovalConfirmation(record)).toBe(
      JSON.stringify({ purpose: 'learner_removal_confirmation_v1', record }),
    )
    const own = { ...record, author: { kind: 'adult_learner' as const, ownershipVersion: 3 } }
    expect(LearnerRemovalConfirmationRecordSchema.parse(own)).toEqual(own)
    expect(learnerRemovalPurposeHash(own)).not.toBe(learnerRemovalPurposeHash(record))
    expect(
      LearnerRemovalConfirmationRecordSchema.safeParse({
        ...own,
        author: { kind: 'adult_learner', ownershipVersion: 0 },
      }).success,
    ).toBe(false)
    expect(
      LearnerRemovalConfirmationRecordSchema.safeParse({
        ...own,
        author: { kind: 'guardian', ownershipVersion: 3 },
      }).success,
    ).toBe(false)
    expect(
      RequestLearnerRemovalSchema.safeParse({ operationId, acknowledged: true, author: own.author })
        .success,
    ).toBe(false)
  })
  test('respostas não expõem dados adicionais nem repetem o perfil ou incluem uma operação encerrada na fila', () => {
    const removal = {
      operationId,
      target: record.target,
      state: 'scheduled',
      requestedAt: record.requestedAt,
      eraseAfter: record.eraseAfter,
      cancelledAt: null,
      finalizedAt: null,
    }
    const row = { name: 'Apelido', removal }
    expect(LearnerRemovalReplySchema.safeParse({ removal: null }).success).toBe(true)
    expect(LearnerRemovalReplySchema.safeParse({ removal, author: guardian }).success).toBe(false)
    expect(LearnerRemovalListSchema.safeParse({ removals: [row] }).success).toBe(true)
    for (const removals of [
      [row, row],
      [row, { ...row, removal: { ...removal, operationId: randomUUID() } }],
      [{ ...row, removal: { ...removal, state: 'finalized' } }],
    ])
      expect(LearnerRemovalListSchema.safeParse({ removals }).success).toBe(false)
  })
  test('o pedido exige o "entendi"; o prazo para desistir é exatamente de 7 dias', () => {
    expect(RequestLearnerRemovalSchema.safeParse({ operationId, acknowledged: true }).success).toBe(
      true,
    )
    expect(
      RequestLearnerRemovalSchema.safeParse({ operationId, acknowledged: false }).success,
    ).toBe(false)
    expect(LearnerRemovalConfirmationRecordSchema.safeParse(record).success).toBe(true)
    expect(
      LearnerRemovalConfirmationRecordSchema.safeParse({
        ...record,
        eraseAfter: new Date(at + 86_400_000).toISOString(),
      }).success,
    ).toBe(false)
  })

  test('cancelar só agendada e dentro do prazo', () => {
    const view = {
      operationId,
      target: record.target,
      state: 'scheduled' as const,
      requestedAt: record.requestedAt,
      eraseAfter: record.eraseAfter,
      cancelledAt: null,
      finalizedAt: null,
    }
    expect(learnerRemovalCancelable(view, new Date(at + 1000))).toBe(true)
    expect(learnerRemovalCancelable(view, new Date(at + LEARNER_REMOVAL_GRACE_MS))).toBe(false)
    expect(learnerRemovalCancelable({ ...view, state: 'erasing' }, new Date(at + 1000))).toBe(false)
  })

  test('o propósito só vale depois do prazo, com o hash da confirmação e janela de 2 s', () => {
    const purposeHash = learnerRemovalPurposeHash(record)
    const frame = (checked: number, over: Record<string, unknown> = {}) => ({
      source: 'auth-learner-removal-purpose-v1',
      request: { purpose: 'learner_removal_purpose_v1', operationId, target: record.target },
      confirmation: { record, purposeHash },
      checkedAt: new Date(checked).toISOString(),
      validUntil: new Date(checked + 2000).toISOString(),
      ...over,
    })
    const after = at + LEARNER_REMOVAL_GRACE_MS + 1
    expect(LearnerRemovalPurposeSchema.safeParse(frame(after)).success).toBe(true)
    // Dentro do prazo não há o que apagar.
    expect(LearnerRemovalPurposeSchema.safeParse(frame(at + 1000)).success).toBe(false)
    expect(
      LearnerRemovalPurposeSchema.safeParse(
        frame(after, { confirmation: { record, purposeHash: 'f'.repeat(64) } }),
      ).success,
    ).toBe(false)
    expect(
      LearnerRemovalPurposeSchema.safeParse(
        frame(after, { validUntil: new Date(after + 2001).toISOString() }),
      ).success,
    ).toBe(false)
    expect(LearnerRemovalPurposeSchema.safeParse(frame(at, { confirmation: null })).success).toBe(
      true,
    )
  })

  test('o recibo do par confere pelo hash; finaliza só com todos os pares e nada retido', () => {
    const base = {
      namespace: 'members' as const,
      operationId,
      target: record.target,
      state: 'peer_purged' as const,
      purposeHash: learnerRemovalPurposeHash(record),
      policy: 'members-learner-v1',
      completedAt: new Date(at).toISOString(),
      deleted: { lesson_progress: 3, activity_attempts: 2 },
      queued: { activity_attempt_objects: 4 },
      retained: {},
    }
    const receipt: LearnerRemovalPeerReceipt = {
      ...base,
      receiptHash: learnerRemovalPeerReceiptHash(base),
    }
    // A ordem das chaves não muda o hash.
    expect(
      learnerRemovalPeerReceiptHash({
        ...base,
        deleted: { activity_attempts: 2, lesson_progress: 3 },
      }),
    ).toBe(receipt.receiptHash)
    const request = {
      purpose: 'learner_removal_peer_v1' as const,
      namespace: 'members' as const,
      operationId,
      target: record.target,
      expectedPurposeHash: base.purposeHash,
    }
    expect(learnerRemovalPeerReceiptMatches(receipt, request)).toBe(true)
    expect(
      learnerRemovalPeerReceiptMatches({ ...receipt, deleted: { lesson_progress: 9 } }, request),
    ).toBe(false)
    expect(learnerRemovalFinalizable([receipt], ['members'])).toBe('finalize')
    expect(learnerRemovalFinalizable([receipt], ['members', 'hub'])).toBe('incomplete')
    expect(
      learnerRemovalFinalizable([{ ...receipt, retained: { creations: 1 } }], ['members']),
    ).toBe('review')
    expect(learnerRemovalFinalizable([], [])).toBe('incomplete')
  })
})

describe('fila dos anexos da criança excluída', () => {
  test('só aceita o prefixo do próprio perfil', () => {
    const profileId = '44444444-aaaa-4444-8444-444444444444'
    expect(
      LearnerAttachmentCleanupJobSchema.safeParse({
        profileId,
        prefix: `hub/${profileId}/`,
        attempts: 1,
      }).success,
    ).toBe(true)
    for (const prefix of ['hub/', `hub/${profileId}`, 'hub/55555555-aaaa-4555-8555-555555555555/'])
      expect(
        LearnerAttachmentCleanupJobSchema.safeParse({ profileId, prefix, attempts: 1 }).success,
      ).toBe(false)
  })
})
