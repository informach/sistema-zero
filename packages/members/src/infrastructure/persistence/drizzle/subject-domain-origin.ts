import { randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LearningStorageIdentitySchema } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalSubjectDomainOrigin,
  type SubjectDomain,
  type SubjectDomainOrigin,
} from '@sistemazero/core/subject-domain-origin'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import { GuardianSubjectContext } from '../../../domain/parent-controls/guardian-subject-context'
import {
  INSTITUTIONAL_ADMISSION_DOMAINS,
  InstitutionalFamilyAdmissionContext,
} from '../../../domain/school-access/institutional-family-admission-context'
import {
  insertCreationSubjectGenerationOn,
  readCreationSubjectGenerationOn,
} from './creation-subject-generation-sql'
import type { Database } from './db'
import { institutionalProfileProvenance } from './institutional-profile-provenance'
import type { LearningStorageSqlBudget } from './learning-storage-context'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import {
  creationSubjectGenerations,
  subjectDomainOrigins,
  subjectDomainReviewReceipts,
} from './schema'
import { readSubjectDomainInventoryOn } from './subject-domain-inventory'
import {
  parseSubjectDomainOriginRecord,
  parseSubjectDomainReviewRecord,
  SubjectDomainOriginIntegrityError,
} from './subject-domain-origin-records'
import { hasUnanchoredSubjectHistoryOn } from './unanchored-subject-history'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export type SubjectDomainAuthority =
  | LearningCreationContext
  | GuardianSubjectContext
  | InstitutionalFamilyAdmissionContext
function scope(context: SubjectDomainAuthority, domain: SubjectDomain) {
  if (
    !(
      context instanceof LearningCreationContext ||
      context instanceof GuardianSubjectContext ||
      context instanceof InstitutionalFamilyAdmissionContext
    )
  )
    throw new SubjectDomainOriginIntegrityError()
  context.assertCurrent()
  const source = context.originSourceKind
  // A admissão do perfil assumido da escola (C3) só prepara os cinco domínios do crachá.
  if (
    context instanceof InstitutionalFamilyAdmissionContext &&
    !(INSTITUTIONAL_ADMISSION_DOMAINS as readonly string[]).includes(domain)
  )
    throw new SubjectDomainOriginIntegrityError()
  if (
    (source === 'school_learning_scope_v1' &&
      !['learning', 'curriculum', 'gamification', 'creations', 'persona'].includes(domain)) ||
    (source === 'guardian_subject_context_v1' && domain !== 'parent_controls')
  )
    throw new SubjectDomainOriginIntegrityError()
  return {
    identity: LearningStorageIdentitySchema.parse(context.identity),
    authCreatedAtUTC6: context.authCreatedAtUTC6,
    domain,
  }
}
const columns = {
  origin: subjectDomainOrigins,
  birth: sql<string>`to_char(${subjectDomainOrigins.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
  accepted: sql<string>`to_char(${subjectDomainOrigins.acceptedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
  review: subjectDomainReviewReceipts,
  reviewBirth: sql<
    string | null
  >`to_char(${subjectDomainReviewReceipts.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
  reviewAccepted: sql<
    string | null
  >`to_char(${subjectDomainReviewReceipts.acceptedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
  anchorBirth: sql<string>`to_char(${creationSubjectGenerations.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
  anchorOrigin: creationSubjectGenerations.creatorAccountSnapshotId,
  anchorInstitutionHash: creationSubjectGenerations.institutionOriginSha256,
  anchorHashValid: sql<boolean>`${creationSubjectGenerations.generationHash}=encode(sha256(convert_to(case when ${creationSubjectGenerations.creatorAccountSnapshotId} is null then jsonb_build_array(
    'creation-subject-generation-institution-v1',${creationSubjectGenerations.subjectKind},${creationSubjectGenerations.subjectId},
    ${creationSubjectGenerations.institutionOriginSha256},to_char(${creationSubjectGenerations.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')) else jsonb_build_array(
    'creation-subject-generation-v1',${creationSubjectGenerations.subjectKind},${creationSubjectGenerations.subjectId},
    ${creationSubjectGenerations.creatorAccountSnapshotId},to_char(${creationSubjectGenerations.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')) end::text,'UTF8')),'hex')`,
}
function query(tx: Tx) {
  return tx
    .select(columns)
    .from(subjectDomainOrigins)
    .innerJoin(
      creationSubjectGenerations,
      and(
        eq(creationSubjectGenerations.subjectKind, subjectDomainOrigins.subjectKind),
        eq(creationSubjectGenerations.subjectId, subjectDomainOrigins.subjectId),
      ),
    )
    .leftJoin(
      subjectDomainReviewReceipts,
      eq(subjectDomainReviewReceipts.receiptRef, subjectDomainOrigins.reviewReceiptRef),
    )
}
type Row = Awaited<ReturnType<ReturnType<typeof query>['execute']>>[number]
function decode(row: Row): SubjectDomainOrigin {
  const value = row.origin,
    identity = LearningStorageIdentitySchema.parse(
      value.subjectKind === 'adult_account'
        ? { kind: 'adult_account' as const, accountId: value.subjectId }
        : {
            kind: 'learner_profile' as const,
            profileId: value.subjectId,
            creatorAccountSnapshotId: value.creatorAccountSnapshotId,
            ...(value.creatorAccountSnapshotId === null
              ? {
                  provenance: {
                    kind: 'institution',
                    institutionId: value.originInstitutionId,
                    registrationId: value.originRegistrationId,
                  },
                }
              : {}),
          },
    ),
    key = { identity, authCreatedAtUTC6: row.birth, domain: value.domain }
  if (
    row.anchorHashValid !== true ||
    row.anchorOrigin !== value.creatorAccountSnapshotId ||
    row.anchorInstitutionHash !== value.institutionOriginSha256 ||
    row.anchorBirth !== row.birth
  )
    throw new SubjectDomainOriginIntegrityError()
  const origin = parseSubjectDomainOriginRecord({
    source: 'members-subject-domain-origin-v1',
    key,
    receiptRef: value.receiptRef,
    proof:
      value.originKind === 'empty_initialization'
        ? {
            kind: 'empty_initialization',
            source: value.sourceKind,
            sourceFrameSha256: value.sourceFrameSha256,
            domainSnapshotHash: value.domainSnapshotHash,
          }
        : {
            kind: 'historical_review',
            source: value.sourceKind,
            sourceFrameSha256: value.sourceFrameSha256,
            domainSnapshotHash: value.domainSnapshotHash,
            reviewReceiptRef: value.reviewReceiptRef,
            reviewReceiptHash: value.reviewReceiptHash,
            disposition: value.reviewDisposition,
          },
    acceptedAtUTC6: row.accepted,
    originHash: value.originHash,
  })
  if (origin.proof.kind === 'historical_review') {
    const review = row.review
    if (!review || !row.reviewBirth || !row.reviewAccepted)
      throw new SubjectDomainOriginIntegrityError()
    const receipt = parseSubjectDomainReviewRecord({
      source: 'members-subject-domain-review-v1',
      key: { identity, authCreatedAtUTC6: row.reviewBirth, domain: review.domain },
      receiptRef: review.receiptRef,
      operationId: review.operationId,
      requestHash: review.requestHash,
      reviewScopeHash: review.reviewScopeHash,
      beforeSnapshotHash: review.beforeSnapshotHash,
      afterSnapshotHash: review.afterSnapshotHash,
      dispositionHash: review.dispositionHash,
      disposition: review.disposition,
      operatorAccountId: review.operatorAccountId,
      authorityFrameSha256: review.authorityFrameSha256,
      record: review.record,
      recordHash: review.recordHash,
      acceptedAtUTC6: row.reviewAccepted,
      receiptHash: review.receiptHash,
    })
    if (
      receipt.disposition !== 'confirmed_for_generation' ||
      canonicalJson(receipt.key) !== canonicalJson(origin.key) ||
      receipt.receiptHash !== origin.proof.reviewReceiptHash ||
      receipt.afterSnapshotHash !== origin.proof.domainSnapshotHash ||
      receipt.authorityFrameSha256 !== origin.proof.sourceFrameSha256 ||
      review.subjectKind !== value.subjectKind ||
      review.subjectId !== value.subjectId ||
      review.creatorAccountSnapshotId !== value.creatorAccountSnapshotId
    )
      throw new SubjectDomainOriginIntegrityError()
  }
  return origin
}

/** Não cria/adota nada. O chamador conserva a mesma TX/RR e sua própria autoridade. */
export async function readSubjectDomainOriginOn(
  tx: Tx,
  context: SubjectDomainAuthority,
  domain: SubjectDomain,
  budget: LearningStorageSqlBudget,
) {
  return readSubjectDomainOriginByKeyOn(tx, scope(context, domain), {
    before: async () => {
      await budget(context.validUntil)
      context.assertCurrent()
    },
    after: () => {
      context.assertCurrent()
    },
  })
}
/**
 * Revisão do C3b: o mesmo leitor pela chave inteira (sujeito, origem e geração) que o chamador já
 * qualificou sob a própria autoridade (a sessão do perfil na leitura da aula, a transação do
 * gravador). Só lê; não cria nem adota nada.
 */
export async function readSubjectDomainOriginByKeyOn(
  tx: Tx,
  input: { identity: unknown; authCreatedAtUTC6: string; domain: SubjectDomain },
  window: { before: () => Promise<void>; after: () => void },
) {
  const key = {
      identity: LearningStorageIdentitySchema.parse(input.identity),
      authCreatedAtUTC6: input.authCreatedAtUTC6,
      domain: input.domain,
    },
    owner = learningSubjectCoordinates(key.identity)
  await window.before()
  const rows = await query(tx)
    .where(
      and(
        eq(subjectDomainOrigins.subjectKind, key.identity.kind),
        eq(subjectDomainOrigins.subjectId, owner.userId),
        eq(subjectDomainOrigins.domain, key.domain),
      ),
    )
    .limit(2)
  window.after()
  const [row, extra] = rows
  if (!row) return null
  if (extra) throw new SubjectDomainOriginIntegrityError()
  const result = decode(row)
  if (canonicalJson(result.key) !== canonicalJson(key))
    throw new LearningSubjectClassificationRequiredError()
  return result
}
export async function requireSubjectDomainOriginOn(
  tx: Tx,
  context: SubjectDomainAuthority,
  domain: SubjectDomain,
  budget: LearningStorageSqlBudget,
) {
  const result = await readSubjectDomainOriginOn(tx, context, domain, budget)
  if (!result) throw new LearningSubjectClassificationRequiredError()
  return result
}

/** Caller detém A→perfil→quota; origem vazia é aceita ANTES do efeito, na MESMA TX. */
export async function initializeEmptySubjectDomainOn(
  tx: Tx,
  context: SubjectDomainAuthority,
  domain: SubjectDomain,
  budget: LearningStorageSqlBudget,
) {
  const key = scope(context, domain),
    owner = learningSubjectCoordinates(key.identity),
    beforeSql = async () => {
      context.assertCurrent()
      await budget(context.validUntil)
      context.assertCurrent()
    },
    existing = await readSubjectDomainOriginOn(tx, context, domain, budget)
  if (existing) return existing
  const snapshot = await readSubjectDomainInventoryOn(tx, key, beforeSql)
  context.assertCurrent()
  if (snapshot.tables.some((table) => table.rowCount !== 0))
    throw new LearningSubjectClassificationRequiredError()
  const anchor = await readCreationSubjectGenerationOn(tx, key.identity, beforeSql)
  if (!anchor) {
    if (await hasUnanchoredSubjectHistoryOn(tx, key.identity, beforeSql))
      throw new LearningSubjectClassificationRequiredError()
    await insertCreationSubjectGenerationOn(
      tx,
      {
        identity: key.identity,
        authCreatedAtUTC6: key.authCreatedAtUTC6,
        sourceFrameSha256: context.sourceFrameSha256,
        acceptedAt: new Date(context.assertCurrent()),
      },
      beforeSql,
    )
  } else if (
    anchor.hashValid !== true ||
    anchor.origin !== owner.accountId ||
    anchor.birth !== key.authCreatedAtUTC6
  )
    throw new LearningSubjectClassificationRequiredError()
  const proposed = {
      source: 'members-subject-domain-origin-v1' as const,
      key,
      receiptRef: randomUUID(),
      proof: {
        kind: 'empty_initialization' as const,
        source: context.originSourceKind,
        sourceFrameSha256: context.sourceFrameSha256,
        domainSnapshotHash: sha256Hex(canonicalJson(snapshot)),
      },
      acceptedAtUTC6: new Date(context.assertCurrent()).toISOString().replace('Z', '000Z'),
    },
    originHash = sha256Hex(canonicalSubjectDomainOrigin(proposed))
  await beforeSql()
  await tx
    .insert(subjectDomainOrigins)
    .values({
      subjectKind: key.identity.kind,
      subjectId: owner.userId,
      creatorAccountSnapshotId: owner.accountId,
      ...(key.identity.kind === 'learner_profile' && key.identity.creatorAccountSnapshotId === null
        ? (() => {
            const origin = institutionalProfileProvenance(key.identity, key.authCreatedAtUTC6)
            return {
              originInstitutionId: origin.originInstitutionId,
              originRegistrationId: origin.originRegistrationId,
              institutionOriginSha256: origin.institutionOriginSha256,
            }
          })()
        : {}),
      authCreatedAt: key.authCreatedAtUTC6,
      domain,
      receiptRef: proposed.receiptRef,
      originKind: 'empty_initialization',
      sourceKind: context.originSourceKind,
      sourceFrameSha256: context.sourceFrameSha256,
      domainSnapshotHash: proposed.proof.domainSnapshotHash,
      acceptedAt: proposed.acceptedAtUTC6,
      originHash,
    })
    .onConflictDoNothing()
  context.assertCurrent()
  return requireSubjectDomainOriginOn(tx, context, domain, budget)
}

export type SubjectDomainPhysicalKey = Readonly<{
  physicalAudience: 'kids' | 'adult'
  userId: string
  accountId: string | null
}>
/** Em lote na RR do chamador. Namespace vem da origem íntegra; audiência só confere compatibilidade depois. */
export function readSubjectDomainOriginsOn(
  tx: Tx,
  keys: readonly SubjectDomainPhysicalKey[],
  beforeSql: () => Promise<void>,
) {
  return readDomainOriginsOn(tx, keys, beforeSql, 'gamification', false)
}
/** Decoração opcional: ausência de persona qualificada deixa avatar padrão, sem adotar dado legado. */
export function readAvailablePersonaOriginsOn(
  tx: Tx,
  keys: readonly SubjectDomainPhysicalKey[],
  beforeSql: () => Promise<void>,
) {
  return readDomainOriginsOn(tx, keys, beforeSql, 'persona', true)
}
async function readDomainOriginsOn(
  tx: Tx,
  keys: readonly SubjectDomainPhysicalKey[],
  beforeSql: () => Promise<void>,
  domain: SubjectDomain,
  allowMissing: boolean,
) {
  if (keys.length > 200) throw new SubjectDomainOriginIntegrityError()
  if (!keys.length) return []
  const normalized = keys.map((key) => ({
      ...key,
      userId: IdentityUuidSchema.parse(key.userId),
      accountId:
        key.accountId === null && key.physicalAudience === 'kids'
          ? null
          : IdentityUuidSchema.parse(key.accountId),
    })),
    ids = [...new Set(normalized.map((key) => key.userId))]
  await beforeSql()
  const rows = await query(tx).where(
      and(inArray(subjectDomainOrigins.subjectId, ids), eq(subjectDomainOrigins.domain, domain)),
    ),
    origins = rows.map(decode)
  return normalized.flatMap((key) => {
    const matching = origins.filter((origin) => {
      const owner = learningSubjectCoordinates(origin.key.identity)
      return (
        owner.userId === key.userId &&
        owner.accountId === key.accountId &&
        learningAudience(origin.key.identity.kind) === key.physicalAudience
      )
    })
    const [origin, extra] = matching
    if (!origin && allowMissing) return []
    if (!origin || extra) throw new LearningSubjectClassificationRequiredError()
    return [
      {
        key,
        target: {
          identity: origin.key.identity,
          generationCreatedAt: origin.key.authCreatedAtUTC6,
        },
        originHash: origin.originHash,
        receiptRef: origin.receiptRef,
      },
    ]
  })
}
