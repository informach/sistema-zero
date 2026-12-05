import { describe, expect, test } from 'bun:test'
import {
  canonicalSubjectDomainOrigin,
  canonicalSubjectDomainReviewReceipt,
  canonicalSubjectDomainReviewRecord,
  SubjectDomainOriginSchema,
  SubjectDomainReviewReceiptSchema,
  SubjectDomainReviewRecordSchema,
} from '../src/subject-domain-origin'

const a = '11111111-1111-1111-1111-111111111111'
const p = '22222222-2222-2222-2222-222222222222'
const r = '33333333-3333-3333-3333-333333333333'
const key = {
  identity: { kind: 'learner_profile', profileId: p, creatorAccountSnapshotId: a },
  authCreatedAtUTC6: '2026-12-01T12:00:00.123456Z',
  domain: 'gamification',
}
const empty = {
  source: 'members-subject-domain-origin-v1',
  key,
  receiptRef: r,
  proof: {
    kind: 'empty_initialization',
    source: 'learner_materialization_v2',
    sourceFrameSha256: 'a'.repeat(64),
    domainSnapshotHash: 'b'.repeat(64),
  },
  acceptedAtUTC6: '2026-12-03T12:00:00.000001Z',
  originHash: 'c'.repeat(64),
}
/** Metadados sintéticos de contrato, sem alegar captura/revisão SQL. */
function reviewRecord() {
  const metadata = {
      inventoryVersion: 'subject-domain-inventory-v1',
      key,
      tables: [
        { table: 'members.xp_events', rowCount: 0, rowsDigest: 'a'.repeat(64), origins: [] },
      ],
    },
    facts = {
      kind: 'learner_profile',
      profileId: p,
      profile: {
        profileId: p,
        creatorAccountSnapshotId: a,
        status: 'active',
        admissionState: 'ready',
        detailsVersion: 1,
        createdAt: key.authCreatedAtUTC6,
        custody: { kind: 'family_account', familyId: r },
        registrationKind: 'custody',
      },
    },
    window = { checkedAt: '2026-12-03T12:00:00.000Z', validUntil: '2026-12-03T12:00:02.000Z' }
  return SubjectDomainReviewRecordSchema.parse({
    version: 'subject-domain-review-record-v1',
    command: {
      purpose: 'subject_generation_review_v1',
      operationId: r,
      key,
      expectedBeforeSnapshotHash: 'c'.repeat(64),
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
    before: metadata,
    after: metadata,
    evidence: [
      {
        evidenceRef: r,
        kind: 'persisted_source_metadata',
        original: metadata,
      },
    ],
    targetAuth: {
      source: 'auth-learning-event-delivery-lifecycle-v1',
      request: {
        purpose: 'learning_event_delivery_lifecycle',
        operationId: r,
        subjects: [{ kind: 'learner_profile', profileId: p }],
      },
      records: [facts],
      snapshotHash: 'b'.repeat(64),
      ...window,
    },
    operatorAudit: {
      accountId: a,
      role: 'admin',
      userVersion: 0,
      authorityPurpose: 'history_identity_inspection',
      authorityFrameSha256: 'f'.repeat(64),
      sessionCorrelationHash: 'e'.repeat(64),
      ...window,
    },
  })
}

describe('origem por domínio e geração', () => {
  test('a origem escolar conserva a matrícula original no digest sem alterar bytes históricos', () => {
    const old = SubjectDomainOriginSchema.parse(empty)
    const historic = [
      'subject-domain-origin-v1',
      r,
      'learner_profile',
      p,
      a,
      key.authCreatedAtUTC6,
      'gamification',
      'empty_initialization',
      'learner_materialization_v2',
      'a'.repeat(64),
      'b'.repeat(64),
      '-',
      '-',
      '-',
      empty.acceptedAtUTC6,
    ].join('\n')
    expect(canonicalSubjectDomainOrigin(old)).toBe(historic)
    const school = SubjectDomainOriginSchema.parse({
      ...empty,
      key: {
        ...key,
        identity: {
          kind: 'learner_profile',
          profileId: p,
          creatorAccountSnapshotId: null,
          provenance: { kind: 'institution', institutionId: a, registrationId: r },
        },
      },
      proof: { ...empty.proof, source: 'school_learning_scope_v1' },
    })
    const before = canonicalSubjectDomainOrigin(school)
    expect(
      SubjectDomainOriginSchema.safeParse({
        ...school,
        key: { ...school.key, domain: 'parent_controls' },
      }).success,
    ).toBe(false)
    expect(before).toContain(`institution:${a}:${r}`)
    if (
      school.key.identity.kind !== 'learner_profile' ||
      school.key.identity.creatorAccountSnapshotId !== null
    )
      throw new Error('Expected institution')
    expect(
      canonicalSubjectDomainOrigin({
        ...school,
        key: {
          ...school.key,
          identity: {
            ...school.key.identity,
            provenance: { ...school.key.identity.provenance, registrationId: p },
          },
        },
      }),
    ).not.toBe(before)
    expect(
      SubjectDomainOriginSchema.safeParse({
        ...school,
        key: { ...school.key, identity: { kind: 'adult_account', accountId: a } },
      }).success,
    ).toBe(false)
  })
  test('canonicalização inclui namespace, origem A, geração, domínio, recibo e fonte', () => {
    const value = SubjectDomainOriginSchema.parse(empty)
    const before = canonicalSubjectDomainOrigin(value)
    const changed = canonicalSubjectDomainOrigin({
      ...value,
      key: { ...value.key, domain: 'creations' },
    })
    expect(before).not.toBe(changed)
    expect(before.split('\n')).toHaveLength(15)
    expect(before).toContain(`\n${a}\n${key.authCreatedAtUTC6}\ngamification\n`)
    expect(
      canonicalSubjectDomainOrigin({
        ...value,
        key: { ...value.key, identity: { kind: 'adult_account', accountId: p } },
        proof: {
          ...value.proof,
          kind: 'empty_initialization',
          source: 'current_learning_actor',
          sourceFrameSha256: 'a'.repeat(64),
          domainSnapshotHash: 'b'.repeat(64),
        },
      }),
    ).not.toBe(before)
  })
  test('fonte parental só declara parent_controls; materialização não declara adulto', () => {
    const parental = { ...empty, proof: { ...empty.proof, source: 'guardian_subject_context_v1' } }
    expect(SubjectDomainOriginSchema.safeParse(parental).success).toBe(false)
    expect(
      SubjectDomainOriginSchema.safeParse({
        ...parental,
        key: { ...key, domain: 'parent_controls' },
      }).success,
    ).toBe(true)
    expect(
      SubjectDomainOriginSchema.safeParse({
        ...empty,
        key: { ...key, identity: { kind: 'adult_account', accountId: a } },
      }).success,
    ).toBe(false)
  })
  test('revisão inconclusiva é registrável, mas não pode ser origem qualificada', () => {
    const receipt = SubjectDomainReviewReceiptSchema.parse({
      source: 'members-subject-domain-review-v1',
      key,
      receiptRef: r,
      operationId: r,
      requestHash: 'a'.repeat(64),
      reviewScopeHash: 'b'.repeat(64),
      beforeSnapshotHash: 'c'.repeat(64),
      afterSnapshotHash: 'd'.repeat(64),
      dispositionHash: 'e'.repeat(64),
      disposition: 'requires_resolution',
      operatorAccountId: a,
      authorityFrameSha256: 'f'.repeat(64),
      record: reviewRecord(),
      recordHash: 'b'.repeat(64),
      acceptedAtUTC6: empty.acceptedAtUTC6,
      receiptHash: 'a'.repeat(64),
    })
    expect(canonicalSubjectDomainReviewReceipt(receipt).split('\n')).toHaveLength(18)
    expect(
      canonicalSubjectDomainReviewReceipt({ ...receipt, recordHash: 'd'.repeat(64) }),
    ).not.toBe(canonicalSubjectDomainReviewReceipt(receipt))
    expect(
      SubjectDomainOriginSchema.safeParse({
        ...empty,
        proof: {
          kind: 'historical_review',
          source: 'subject_generation_review_v1',
          sourceFrameSha256: receipt.authorityFrameSha256,
          domainSnapshotHash: receipt.afterSnapshotHash,
          reviewReceiptRef: r,
          reviewReceiptHash: receipt.receiptHash,
          disposition: receipt.disposition,
        },
      }).success,
    ).toBe(false)
  })
  test('registro fechado preserva comando/evidência original e recusa documentos, SID e escopos divergentes', () => {
    const record = reviewRecord()
    expect(canonicalSubjectDomainReviewRecord(record)).toContain('"preserve_unresolved"')
    expect(
      SubjectDomainReviewRecordSchema.safeParse({ ...record, document: { text: 'privado' } })
        .success,
    ).toBe(false)
    expect(
      SubjectDomainReviewRecordSchema.safeParse({
        ...record,
        operatorAudit: { ...record.operatorAudit, sessionId: r },
      }).success,
    ).toBe(false)
    expect(
      SubjectDomainReviewRecordSchema.safeParse({
        ...record,
        targetAuth: {
          ...record.targetAuth,
          records: [
            {
              kind: 'adult_account',
              accountId: p,
              account: { active: true, createdAt: key.authCreatedAtUTC6 },
            },
          ],
        },
      }).success,
    ).toBe(false)
    expect(
      SubjectDomainReviewRecordSchema.safeParse({
        ...record,
        before: { ...record.before, tables: [{ ...record.before.tables[0], rowCount: 1 }] },
      }).success,
    ).toBe(false)
  })
  test('origem de arquivo parental não se estende a XP e a fonte de aprendizagem permanece adulta', () => {
    const value = {
      ...empty,
      key: { ...key, identity: { kind: 'adult_account', accountId: a } },
      proof: { ...empty.proof, source: 'own_parent_lesson_creation_v1' },
    }
    expect(SubjectDomainOriginSchema.safeParse(value).success).toBe(false)
    expect(
      SubjectDomainOriginSchema.safeParse({ ...value, key: { ...value.key, domain: 'creations' } })
        .success,
    ).toBe(true)
    expect(
      SubjectDomainOriginSchema.safeParse({
        ...value,
        proof: { ...value.proof, source: 'own_parent_learning_v1' },
      }).success,
    ).toBe(true)
    expect(
      SubjectDomainOriginSchema.safeParse({
        ...value,
        key,
        proof: { ...value.proof, source: 'own_parent_learning_v1' },
      }).success,
    ).toBe(false)
  })
  test('versão/data aproximada ou prova incompleta não substituem o recibo específico', () => {
    expect(
      SubjectDomainOriginSchema.safeParse({
        ...empty,
        key: { ...key, authCreatedAtUTC6: '2026-12-01T12:00:00.123Z' },
      }).success,
    ).toBe(false)
    expect(
      SubjectDomainOriginSchema.safeParse({
        ...empty,
        proof: {
          kind: 'historical_review',
          source: 'subject_generation_review_v1',
          sourceFrameSha256: 'a'.repeat(64),
          domainSnapshotHash: 'b'.repeat(64),
        },
      }).success,
    ).toBe(false)
  })
})
