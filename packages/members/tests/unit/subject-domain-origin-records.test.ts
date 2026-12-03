import { describe, expect, test } from 'bun:test'
import { canonicalJson } from '@sistemazero/core/creations'
import { canonicalLearningEventDeliveryLifecycle } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalSubjectDomainReviewReceipt,
  canonicalSubjectDomainReviewRecord,
  SubjectDomainKeySchema,
  SubjectDomainReviewRecordSchema,
} from '@sistemazero/core/subject-domain-origin'
import {
  parseSubjectDomainReviewRecord,
  SubjectDomainOriginIntegrityError,
} from '../../src/infrastructure/persistence/drizzle/subject-domain-origin-records'

const a = '11111111-1111-1111-1111-111111111111',
  r = '22222222-2222-2222-2222-222222222222'
/** Registro sintético de integridade. Não concede origem nem substitui produtor/revisão PostgreSQL. */
function fixture() {
  const key = SubjectDomainKeySchema.parse({
      identity: { kind: 'adult_account', accountId: a },
      authCreatedAtUTC6: '2026-12-01T12:00:00.123456Z',
      domain: 'gamification',
    }),
    before = {
      inventoryVersion: 'subject-domain-inventory-v1',
      key,
      tables: [
        { table: 'members.xp_events', rowCount: 0, rowsDigest: 'a'.repeat(64), origins: [] },
      ],
    },
    facts = {
      kind: 'adult_account',
      accountId: a,
      account: { active: true, createdAt: key.authCreatedAtUTC6 },
    },
    window = { checkedAt: '2026-12-03T12:00:00.000Z', validUntil: '2026-12-03T12:00:02.000Z' },
    lifecycle = {
      source: 'auth-learning-event-delivery-lifecycle-v1',
      request: {
        purpose: 'learning_event_delivery_lifecycle',
        operationId: r,
        subjects: [{ kind: 'adult_account', accountId: a }],
      },
      records: [facts],
      ...window,
    },
    record = SubjectDomainReviewRecordSchema.parse({
      version: 'subject-domain-review-record-v1',
      command: {
        purpose: 'subject_generation_review_v1',
        operationId: r,
        key,
        expectedBeforeSnapshotHash: sha256Hex(canonicalJson(before)),
        disposition: {
          state: 'requires_resolution',
          rows: [
            {
              table: 'members.xp_events',
              selectedRowsDigest: 'a'.repeat(64),
              selectedRowCount: 0,
              action: 'preserve_unresolved',
              evidenceRefs: [r],
            },
          ],
        },
      },
      before,
      after: before,
      evidence: [
        {
          evidenceRef: r,
          kind: 'persisted_source_metadata',
          original: before,
        },
      ],
      targetAuth: {
        ...lifecycle,
        snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle(lifecycle)),
      },
      operatorAudit: {
        accountId: a,
        role: 'admin',
        userVersion: 0,
        authorityPurpose: 'history_identity_inspection',
        authorityFrameSha256: 'b'.repeat(64),
        sessionCorrelationHash: 'c'.repeat(64),
        ...window,
      },
    }),
    receipt = {
      source: 'members-subject-domain-review-v1' as const,
      key,
      receiptRef: r,
      operationId: r,
      requestHash: sha256Hex(canonicalJson(record.command)),
      reviewScopeHash: sha256Hex(
        canonicalJson({
          key,
          inventoryVersion: record.before.inventoryVersion,
          tables: record.before.tables.map((table) => table.table),
        }),
      ),
      beforeSnapshotHash: sha256Hex(canonicalJson(record.before)),
      afterSnapshotHash: sha256Hex(canonicalJson(record.after)),
      dispositionHash: sha256Hex(canonicalJson(record.command.disposition)),
      disposition: record.command.disposition.state,
      operatorAccountId: a,
      authorityFrameSha256: record.operatorAudit.authorityFrameSha256,
      record,
      recordHash: sha256Hex(canonicalSubjectDomainReviewRecord(record)),
      acceptedAtUTC6: '2026-12-03T12:00:00.000001Z',
    }
  return { ...receipt, receiptHash: sha256Hex(canonicalSubjectDomainReviewReceipt(receipt)) }
}

describe('reconstrução privada do recibo por domínio', () => {
  test('reconstrói hashes completos e conserva requires_resolution sem conferir origem', () => {
    const row = fixture()
    expect(parseSubjectDomainReviewRecord(row)).toEqual(row)
    expect(parseSubjectDomainReviewRecord(row).disposition).toBe('requires_resolution')
  })
  test('recusa JSON bruto extra ou alterado mesmo com cabeçalho/hash antigo intactos', () => {
    const row = fixture()
    expect(() =>
      parseSubjectDomainReviewRecord({ ...row, record: { ...row.record, hidden: 'restrito' } }),
    ).toThrow(SubjectDomainOriginIntegrityError)
    expect(() =>
      parseSubjectDomainReviewRecord({
        ...row,
        record: {
          ...row.record,
          operatorAudit: { ...row.record.operatorAudit, role: 'superadmin' },
        },
      }),
    ).toThrow(SubjectDomainOriginIntegrityError)
  })
  test('recalcular somente recordHash/receiptHash não esconde alteração no snapshot nem fonte Auth', () => {
    const row = fixture(),
      changed = {
        ...row.record,
        after: {
          ...row.record.after,
          tables: row.record.after.tables
            .slice(0, 1)
            .map((table) => ({ ...table, rowsDigest: 'd'.repeat(64) })),
        },
      },
      changedRow = {
        ...row,
        record: changed,
        recordHash: sha256Hex(canonicalSubjectDomainReviewRecord(changed)),
      }
    changedRow.receiptHash = sha256Hex(canonicalSubjectDomainReviewReceipt(changedRow))
    expect(() => parseSubjectDomainReviewRecord(changedRow)).toThrow(
      SubjectDomainOriginIntegrityError,
    )
    const forged = {
        ...row.record,
        targetAuth: { ...row.record.targetAuth, snapshotHash: '0'.repeat(64) },
      },
      forgedRow = {
        ...row,
        record: forged,
        recordHash: sha256Hex(canonicalSubjectDomainReviewRecord(forged)),
      }
    forgedRow.receiptHash = sha256Hex(canonicalSubjectDomainReviewReceipt(forgedRow))
    expect(() => parseSubjectDomainReviewRecord(forgedRow)).toThrow(
      SubjectDomainOriginIntegrityError,
    )
  })
  test('erro publicável não leva o registro privado como causa', () => {
    let error: unknown
    try {
      parseSubjectDomainReviewRecord({ record: { private: 'nome restrito' } })
    } catch (caught) {
      error = caught
    }
    expect(error).toBeInstanceOf(SubjectDomainOriginIntegrityError)
    expect(JSON.stringify(error)).not.toContain('nome restrito')
    expect(error instanceof Error && error.cause).toBeUndefined()
  })
})
