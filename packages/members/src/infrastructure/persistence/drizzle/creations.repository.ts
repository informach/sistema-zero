import { createHash, randomUUID } from 'node:crypto'
import {
  canonicalJson,
  creationStorageKey,
  PINTA_INVENTORY_READER_VERSION,
  pintaInventoryFloor,
} from '@sistemazero/core/creations'
import { FreeToolSchema } from '@sistemazero/core/creations/free-tool-access'
import type {
  LessonCreationIntentView,
  LessonCreationProof,
  LessonCreationRequest,
} from '@sistemazero/core/creations/lesson-creation-intent'
import {
  type NumberedCreationIntentView,
  type NumberedCreationProof,
  NumberedCreationProofSchema,
} from '@sistemazero/core/creations/numbered-intent'
import type { PintaLessonDraftSealProof } from '@sistemazero/core/creations/pinta-lesson-storage'
import {
  type PintaPaletteBase,
  type PintaPaletteCommitProof,
  type PintaPaletteTicket,
  pintaPaletteBlobKey,
} from '@sistemazero/core/creations/pinta-palette-writer'
import {
  type CanonicalCreationViewer,
  CanonicalCreationViewerSchema,
} from '@sistemazero/core/creations/storage-owner'
import {
  resolveCreationPartKey,
  StudioSealedPartRefSchema,
  StudioSealedReceiptSchema,
  studioSealedBlobKey,
} from '@sistemazero/core/creations/studio-sealed-storage'
import {
  type StudioSealedBase,
  type StudioSealedCommitProof,
  type StudioSealedPlannedPart,
  StudioSealedTicketSchema,
} from '@sistemazero/core/creations/studio-sealed-writer'
import {
  type LearningStorageContext,
  LearningStorageContextSchema,
  type LearningStorageIdentity,
  learningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { STUDIO_PROJECT_FORMAT_VERSION } from '@sistemazero/core/studio'
import { and, desc, eq, inArray, isNotNull, isNull, lt, or, sql } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import {
  CREATION_LIMITS,
  type CreationDraftState,
  type CreationPartRef,
  type CreationRecord,
  type CreationSummary,
  type CreationTool,
  emptyCountByTool,
  hasStudioSealedStorage,
  isLessonCreationTool,
  isStudioFormatTool,
} from '../../../domain/creations/creation'
import { StudioStorageProtocolError } from '../../../domain/creations/creation.errors'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { AuthorizedLessonCreationContext } from '../../../domain/creations/lesson-creation-context'
import {
  LessonCreationStoreOrigin,
  lessonCreationHash,
  lessonCreationPublication,
  verifyLessonCreationProof,
} from '../../../domain/creations/lesson-creation-protocol'
import {
  classifyPintaPaletteLibraryCreation,
  isPintaPaletteLibraryCreation,
  PALETTE_LIBRARY_ITEM_ID,
  PALETTE_LIBRARY_KIND,
  PALETTE_LIBRARY_TOOL,
} from '../../../domain/creations/palette-library'
import { PintaCausalError } from '../../../domain/creations/pinta-causal-graph'
import { authorizePintaLessonSeal } from '../../../domain/creations/pinta-lesson-seal'
import { PintaPaletteWriteError } from '../../../domain/creations/pinta-palette-write'
import { StudioSealedWriteError } from '../../../domain/creations/studio-sealed-write'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import type {
  CreationCommitResult,
  CreationListPage,
  CreationsRepository,
  CreationUploadInput,
  CreationUploadReservation,
  CreationUsage,
} from '../../../domain/ports/creations-repository.port'
import { isAdultNamespaceClosed } from './adult-namespace-lifecycle'
import { assertCanonicalCreationObjectsPromotable } from './canonical-creation-object-state'
import {
  retireCanonicalCreationReferences,
  trackCanonicalNumberedReservation,
} from './canonical-numbered-objects'
import { aliveCommittedCreations, readCreationDraftStateRows } from './creation-draft-state-store'
import {
  refuseLegacyCreationWriteWhenCanonical,
  withLegacyCreationWrite,
} from './creation-source-control'
import {
  type CreationSqlStoreSelection,
  canonicalCreationSqlStore,
  canonicalLessonCreationSqlStore,
  creationProtocolObjectKey,
  creationStoreSubject,
  floorConflict,
  insertCreation,
  insertCreationFloor,
  LEGACY_CREATION_STORE,
} from './creation-sql-store'
import { qualifyCreationSubjectGeneration } from './creation-subject-generation'
import type { Database } from './db'
import { assertFreeToolReservationOn } from './free-tool-reservation-policy'
import {
  assertCanonicalCreationProvenance,
  assertLearningCreationProvenance,
  assertLearningCreationWindow,
  bindNewLearningCreation,
} from './learning-creation-context'
import {
  type LearningStorageSqlBudget,
  withLearningStorageRead,
  withLearningStorageWrite,
} from './learning-storage-context'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { assertLegacyCreationProfileOrigin } from './legacy-creation-profile-origin'
import {
  acceptLessonCreationIntent,
  finishLessonCreationIntent,
  readLessonCreationIntent,
  type StoredLessonCreationIntent,
} from './lesson-creation-intent'
import {
  assertLessonCreationObjectsPromotable,
  retireLessonCreationReferences,
  trackLessonCreationTicket,
} from './lesson-creation-objects'
import {
  assertCanonicalCreationRead,
  assertCanonicalCreationWrite,
  assertCurrentOwnedLessonCurriculum,
  assertLessonCreationSource,
  assertLessonCreationSqlContext,
} from './lesson-creation-sql-context'
import {
  acceptNumberedIntent,
  finishNumberedIntent,
  numberedAckItem,
  numberedHash,
  numberedRequest,
  readNumberedIntent,
  verifyNumberedProof,
} from './numbered-creation-intent'
import { recordPedagogicalCreationEvent } from './pedagogical-creation-events'
import { clearPending, expirePintaUnits } from './pinta-causal-leases'
import { retirePintaPointer, trackPaletteTicket } from './pinta-causal-retirement'
import { assertIndividualPinta } from './pinta-causal-scope'
import {
  authorizePaletteTransaction,
  checkPaletteBase,
  newPaletteTicket,
  paletteGeneration,
  paletteHead,
  publishPaletteGeneration,
  requireLegacyPaletteWriter,
} from './pinta-palette-write-state'
import { withPrivateLearningStorage } from './private-learning-storage'
import { accountDeletionFences, canonicalLearnerProfiles, type creations } from './schema'
import { retireStudioRevision, trackStudioSeal } from './studio-sealed-retirement'
import {
  activeStudioTicket,
  authorizeStudioTransaction,
  checkStudioBase,
  newStudioTicket,
  proveStudioSealedParts,
  publishStudioGeneration,
  requireLegacyStudioWriter,
  studioGeneration,
  studioHead,
} from './studio-sealed-write-state'

async function inventoryFloor(
  db: Pick<Database, 'select'>,
  userId: string,
  audience: CourseAudience,
  tool: CreationTool,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
  budget: LearningStorageSqlBudget = async () => {},
) {
  const creationInventoryFloors = selection.tables.floors
  if (tool !== 'pinta') return 1
  await budget()
  const [row] = await db
    .select({ version: creationInventoryFloors.requiredVersion })
    .from(creationInventoryFloors)
    .where(
      and(
        creationStoreSubject(selection, 'floors'),
        eq(creationInventoryFloors.userId, userId),
        eq(creationInventoryFloors.audience, audience),
        eq(creationInventoryFloors.tool, tool),
      ),
    )
  return row?.version ?? 1
}

export async function raiseInventoryFloor(
  db: Pick<Database, 'insert'>,
  input: { userId: string; accountId: string | null; tool: CreationTool },
  audience: CourseAudience,
  version: number,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
  budget: LearningStorageSqlBudget = async () => {},
) {
  const creationInventoryFloors = selection.tables.floors
  await budget()
  await insertCreationFloor(db, selection, {
    userId: input.userId,
    accountId: input.accountId,
    tool: input.tool,
    audience,
    requiredVersion: version,
  }).onConflictDoUpdate({
    target: floorConflict(selection),
    set: {
      requiredVersion: sql`greatest(${creationInventoryFloors.requiredVersion}, ${version})`,
    },
  })
}

type Row = Omit<typeof creations.$inferSelect, 'accountId'> & { accountId: string | null }

function reservedReader(row: Row): number | undefined {
  const receipt = row.pendingInventoryReader
  return receipt &&
    receipt.revision === row.pendingRevision &&
    Number.isInteger(receipt.version) &&
    receipt.version >= 1 &&
    receipt.version <= PINTA_INVENTORY_READER_VERSION
    ? receipt.version
    : undefined
}

function samePaletteTicket(left: PintaPaletteTicket, right: PintaPaletteTicket) {
  return (
    left.nonce === right.nonce &&
    left.protocol === right.protocol &&
    left.baseGeneration === right.baseGeneration &&
    left.baseRevision === right.baseRevision &&
    left.revision === right.revision &&
    left.expiresAt === right.expiresAt &&
    left.itemUpdatedAt === right.itemUpdatedAt &&
    left.bytes === right.bytes
  )
}
type SummaryRow = Pick<
  Row,
  | 'tool'
  | 'itemId'
  | 'name'
  | 'kind'
  | 'itemUpdatedAt'
  | 'revision'
  | 'formatVersion'
  | 'bytes'
  | 'thumb'
  | 'syncedAt'
  | 'deletedAt'
> &
  Partial<Pick<Row, 'contentFingerprint'>>

const toSummary = (row: SummaryRow): CreationSummary => {
  const summary: CreationSummary = {
    tool: row.tool,
    itemId: row.itemId,
    name: row.name,
    kind: row.kind,
    itemUpdatedAt: row.itemUpdatedAt,
    revision: row.revision,
    formatVersion: row.formatVersion,
    bytes: row.bytes,
    thumb: row.thumb,
    syncedAt: row.syncedAt,
  }
  if (row.deletedAt) summary.deletedAt = row.deletedAt
  if (row.contentFingerprint) summary.contentFingerprint = row.contentFingerprint
  return summary
}

const toRecord = (
  row: Row,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
): CreationRecord => ({
  ...toSummary(row),
  id: row.id,
  audience: row.audience,
  userId: row.userId,
  accountId: row.accountId,
  pending:
    row.pendingRevision !== null &&
    row.pendingBytes !== null &&
    row.pendingName !== null &&
    row.pendingKind !== null &&
    row.pendingItemUpdatedAt !== null
      ? {
          revision: row.pendingRevision,
          formatVersion: row.pendingFormatVersion ?? 1,
          ...(reservedReader(row) === undefined
            ? {}
            : { maxReadFormatVersion: reservedReader(row) }),
          bytes: row.pendingBytes,
          name: row.pendingName,
          kind: row.pendingKind,
          itemUpdatedAt: row.pendingItemUpdatedAt,
          thumb: row.pendingThumb,
          parts: sanitizeParts(row.pendingParts),
          contentFingerprint: row.pendingContentFingerprint,
        }
      : null,
  lastReservedRevision: row.lastReservedRevision,
  storageRef: row.storageRef,
  ...confirmedParts(row, selection),
  deletedAt: row.deletedAt,
  createdAt: row.createdAt,
})

const sealedParts = StudioSealedPartRefSchema.array().max(128)

function confirmedParts(
  row: Pick<
    Row,
    | 'studioSealReceipt'
    | 'storageRef'
    | 'parts'
    | 'tool'
    | 'userId'
    | 'itemId'
    | 'audience'
    | 'formatVersion'
    | 'bytes'
  >,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
): Pick<CreationRecord, 'parts' | 'studioSealReceipt'> {
  if (!hasStudioSealedStorage(row)) return { parts: sanitizeParts(row.parts) }
  const receipt = StudioSealedReceiptSchema.safeParse(row.studioSealReceipt)
  const parts = sealedParts.safeParse(row.parts)
  if (
    row.tool !== 'studio' ||
    !receipt.success ||
    !parts.success ||
    row.storageRef !==
      creationProtocolObjectKey(
        selection,
        studioSealedBlobKey(row, receipt.data.nonce, 'sealed'),
      ) ||
    row.formatVersion !== receipt.data.requirements.projectFormat ||
    row.bytes > CREATION_LIMITS.maxItemBytes ||
    new Set(parts.data.map((part) => part.hash)).size !== parts.data.length ||
    row.bytes !== receipt.data.manifestBytes + parts.data.reduce((sum, part) => sum + part.bytes, 0)
  ) {
    throw new StudioStorageProtocolError()
  }
  return { studioSealReceipt: receipt.data, parts: parts.data }
}

function planStudioParts(
  parts: readonly CreationPartRef[],
  missing: readonly CreationPartRef[],
): StudioSealedPlannedPart[] {
  const uploaded = new Set(missing.map((part) => part.hash))
  return parts.map((part) => {
    if (uploaded.has(part.hash)) return { source: 'upload', hash: part.hash, bytes: part.bytes }
    if ('rev' in part) return { source: 'legacy', ...part }
    return { source: 'sealed', ...part }
  })
}

/**
 * O JSONB vem de nós mesmos, mas o tipo é defensivo: só `{hash, bytes, rev}` válidos passam.
 * Uma entrada sem `rev` (não deveria existir) é descartada: a parte vira "faltante" e o
 * cliente a sobe de novo — o lado seguro.
 */
function sanitizeParts(raw: unknown): CreationPartRef[] {
  if (!Array.isArray(raw)) return []
  const out: CreationPartRef[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const { hash, bytes, rev } = entry as { hash?: unknown; bytes?: unknown; rev?: unknown }
    if (typeof hash !== 'string' || typeof bytes !== 'number') continue
    if (typeof rev !== 'number' || !Number.isInteger(rev) || rev < 1) continue
    out.push({ hash, bytes, rev })
  }
  return out
}

/** As mesmas três condições em toda query: o dono é sempre parte da chave. */
const whereItem = (
  userId: string,
  tool: CreationTool,
  itemId: string,
  audience: CourseAudience,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
) => {
  const creations = selection.tables.creations
  return and(
    creationStoreSubject(selection, 'creations'),
    eq(creations.userId, userId),
    eq(creations.audience, audience),
    eq(creations.tool, tool),
    eq(creations.itemId, itemId),
  )
}

/** Só o que já COMMITOU alguma vez e está vivo: reserva sem upload não é uma criação guardada. */
/** Itens vivos confirmados + lápides que precisam convergir nos outros aparelhos. */
const whereIndexed = (selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE) =>
  and(
    creationStoreSubject(selection, 'creations'),
    or(aliveCommittedCreations(selection), isNotNull(selection.tables.creations.deletedAt)),
  )

/** Mesma projeção da criação confirmada; a autoridade do leitor permanece com o chamador. */
export async function readCreationRecord(
  store: Pick<Database, 'select'>,
  userId: string,
  tool: CreationTool,
  itemId: string,
  audience: CourseAudience,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
  budget: LearningStorageSqlBudget = async () => {},
): Promise<CreationRecord | null> {
  const creations = selection.tables.creations
  await budget()
  const [row] = await store
    .select()
    .from(creations)
    .where(whereItem(userId, tool, itemId, audience, selection))
    .limit(1)
  await budget()
  await assertIndividualPinta(store, userId, audience, tool, itemId, selection)
  return row ? toRecord(row, selection) : null
}

/**
 * Índice das criações "guardadas na conta". Toda operação é keyada por
 * (user_id, tool, item_id) — a unique — então o dono é sempre parte da chave e um
 * perfil nunca alcança a linha de outro.
 */
type CreationTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]

class FreeToolCreationStoreOrigin {
  readonly kind = 'free_tool'
  #qualified: LearningCreationContext
  constructor(qualified: LearningCreationContext) {
    if (!(qualified instanceof LearningCreationContext))
      throw new LearningIdentityUnavailableError()
    qualified.assertCurrent()
    this.#qualified = qualified
  }
  assertCurrent() {
    return this.#qualified.assertCurrent()
  }
}
type CreationStoreScope =
  | { kind: 'legacy' }
  | {
      kind: 'subject'
      context: LearningStorageContext
      clock: () => Date
      canonical?: false
      qualified?: LearningCreationContext
      ownedLesson?: AuthorizedLessonCreationContext
    }
  | {
      kind: 'subject'
      context: LearningStorageContext
      clock: () => Date
      canonical: true
      qualified: LearningCreationContext
      origin: FreeToolCreationStoreOrigin | LessonCreationStoreOrigin
    }

/** As duas portas compartilham o mesmo SQL; apenas a porta nova exige a prova original por sujeito. */
class CreationSqlStore implements CreationsRepository {
  private readonly selection: CreationSqlStoreSelection
  constructor(
    private readonly db: Database,
    readonly audience: CourseAudience,
    private readonly scope: CreationStoreScope,
  ) {
    this.selection =
      scope.kind === 'subject' && scope.canonical
        ? scope.origin instanceof LessonCreationStoreOrigin
          ? canonicalLessonCreationSqlStore(scope.origin)
          : canonicalCreationSqlStore(
              scope.context.kind === 'adult_account'
                ? { kind: 'adult_account', accountId: scope.context.accountId }
                : scope.context.scope.identity,
            )
        : LEGACY_CREATION_STORE
  }

  private lessonOrigin() {
    const scope = this.scope
    return scope.kind === 'subject' &&
      scope.canonical &&
      scope.origin instanceof LessonCreationStoreOrigin
      ? scope.origin
      : null
  }
  private assertCanonicalTool(tool: CreationTool, itemId?: string) {
    const scope = this.scope
    if (scope.kind === 'subject' && !scope.canonical && scope.qualified) {
      if (!isLessonCreationTool(tool)) throw new LearningConflictError()
      if (
        scope.ownedLesson &&
        (scope.ownedLesson.selection.tool !== tool ||
          (itemId !== undefined && scope.ownedLesson.selection.blockId !== itemId))
      )
        throw new LearningConflictError()
      scope.qualified.assertCurrent()
    }
    if (this.selection.kind !== 'canonical') return
    const lesson = this.lessonOrigin()
    if (!lesson) {
      FreeToolSchema.parse(tool)
      return
    }
    lesson.assertCurrent()
    if (
      tool !== lesson.context.selection.tool ||
      (itemId !== undefined && itemId !== lesson.context.selection.blockId)
    )
      throw new LearningConflictError()
  }
  private sameLessonPending(row: Row, stored: StoredLessonCreationIntent) {
    const request = stored.request,
      ticket = stored.ticket
    return (
      row.pendingRevision === ticket.revision &&
      row.revision === ticket.baseRevision &&
      row.pendingBytes === ticket.totalBytes &&
      row.pendingName === request.name &&
      row.pendingKind === request.kind &&
      row.pendingFormatVersion === request.formatVersion &&
      row.pendingItemUpdatedAt?.getTime() === Date.parse(request.itemUpdatedAt) &&
      row.pendingThumb === request.thumb &&
      row.pendingContentFingerprint === request.contentFingerprint &&
      canonicalJson(sanitizeParts(row.pendingParts)) ===
        canonicalJson(ticket.parts.map(({ hash, bytes, rev }) => ({ hash, bytes, rev })))
    )
  }
  getLessonIntent(operationId: string): Promise<LessonCreationIntentView> {
    const origin = this.lessonOrigin()
    if (!origin) throw new LearningConflictError()
    return this.inspect(async (tx, budget) => {
      const stored = await readLessonCreationIntent(tx, origin.context, operationId, budget)
      if (!stored) throw new LearningConflictError()
      if (stored.ack) return { state: 'committed', ack: stored.ack }
      if (origin.assertCurrent() >= Date.parse(stored.ticket.expiresAt))
        return { state: 'expired', operationId }
      origin.context
        .creationContext(origin.context.selection.operation)
        .restrictUntil(stored.ticket.expiresAt)
      await budget()
      const [row] = await tx
        .select()
        .from(this.selection.tables.creations)
        .where(
          whereItem(
            learningSubjectCoordinates(origin.context.identity).userId,
            stored.ticket.tool,
            stored.ticket.blockId,
            this.audience,
            this.selection,
          ),
        )
        .limit(1)
      if (!row || !this.sameLessonPending(row, stored)) return { state: 'superseded', operationId }
      await assertLessonCreationObjectsPromotable(tx, origin.context, stored.ticket, budget)
      return { state: 'pending', ticket: stored.ticket, ticketHash: stored.ticketHash }
    })
  }

  private coordinates(
    userId: string,
    accountId?: string | null,
    audience: CourseAudience = this.audience,
  ) {
    if (this.scope.kind === 'legacy') {
      if (accountId === null) throw new LearningConflictError()
      return
    }
    const identity =
      this.scope.context.kind === 'adult_account'
        ? { kind: 'adult_account' as const, accountId: this.scope.context.accountId }
        : this.scope.context.scope.identity
    const owner = learningSubjectCoordinates(identity)
    if (
      owner.userId !== userId ||
      (accountId !== undefined && owner.accountId !== accountId) ||
      learningAudience(identity.kind) !== audience
    )
      throw new LearningConflictError()
  }
  private storageViewer(userId: string, accountId: string | null): CanonicalCreationViewer {
    this.coordinates(userId, accountId)
    if (accountId !== null)
      return CanonicalCreationViewerSchema.parse({ userId, accountId, audience: this.audience })
    const scope = this.scope
    if (scope.kind !== 'subject' || !scope.canonical) throw new LearningConflictError()
    const identity = scope.qualified.identity
    if (identity.kind !== 'learner_profile' || identity.creatorAccountSnapshotId !== null)
      throw new LearningConflictError()
    return CanonicalCreationViewerSchema.parse({
      userId,
      accountId: null,
      audience: this.audience,
      provenance: identity.provenance,
      authCreatedAtUTC6: scope.qualified.authCreatedAtUTC6,
    })
  }

  private numbered(tool: CreationTool, itemId: string) {
    return (
      this.selection.kind === 'canonical' &&
      !this.lessonOrigin() &&
      (tool === 'molda' || (tool === 'pinta' && itemId !== PALETTE_LIBRARY_ITEM_ID))
    )
  }
  private numberedContext() {
    if (this.scope.kind !== 'subject' || !this.scope.canonical) throw new LearningConflictError()
    return this.scope.qualified
  }
  private sameNumberedPending(
    row: Row,
    ticket: import('@sistemazero/core/creations/numbered-intent').NumberedCreationTicket,
  ) {
    return (
      row.pendingRevision === ticket.revision &&
      row.revision === ticket.baseRevision &&
      row.pendingBytes === ticket.totalBytes &&
      row.pendingName === ticket.metadata.name &&
      row.pendingKind === ticket.metadata.kind &&
      row.pendingFormatVersion === ticket.metadata.formatVersion &&
      row.pendingItemUpdatedAt?.toISOString() === ticket.metadata.itemUpdatedAt &&
      numberedHash(row.pendingThumb) === ticket.metadata.thumbSha256 &&
      row.pendingContentFingerprint === ticket.metadata.contentFingerprint &&
      (reservedReader(row) ?? null) === ticket.metadata.maxReadFormatVersion &&
      canonicalJson(row.pendingParts ?? []) ===
        canonicalJson(ticket.parts.map(({ hash, bytes, rev }) => ({ hash, bytes, rev })))
    )
  }
  getNumberedIntent(input: {
    tool: 'pinta' | 'molda'
    itemId: string
    operationId: string
  }): Promise<NumberedCreationIntentView> {
    if (!this.numbered(input.tool, input.itemId)) throw new LearningConflictError()
    return this.inspect(async (tx, budget) => {
      const context = this.numberedContext(),
        stored = await readNumberedIntent(tx, context, input.operationId, budget)
      if (!stored || stored.ticket.tool !== input.tool || stored.ticket.itemId !== input.itemId)
        throw new LearningConflictError()
      if (stored.ack) return { state: 'committed', ack: stored.ack }
      if (context.assertCurrent() >= Date.parse(stored.ticket.expiresAt))
        return { state: 'expired', operationId: input.operationId }
      await budget()
      const [row] = await tx
        .select()
        .from(this.selection.tables.creations)
        .where(
          whereItem(
            learningSubjectCoordinates(context.identity).userId,
            input.tool,
            input.itemId,
            this.audience,
            this.selection,
          ),
        )
        .limit(1)
      if (!row || !this.sameNumberedPending(row, stored.ticket))
        return { state: 'superseded', operationId: input.operationId }
      context.restrictUntil(stored.ticket.expiresAt)
      return { state: 'pending', ticket: stored.ticket, ticketHash: stored.ticketHash }
    })
  }

  private currentBudget(original: LearningStorageSqlBudget): LearningStorageSqlBudget {
    const scope = this.scope
    if (scope.kind !== 'subject' || !scope.qualified) return original
    const qualified = scope.qualified
    return async (validUntil) => {
      qualified.assertCurrent()
      if (validUntil !== undefined) await original(validUntil)
      await original(qualified.validUntil)
      qualified.assertCurrent()
    }
  }

  private read<T>(
    work: (store: Pick<Database, 'select'>, budget: LearningStorageSqlBudget) => Promise<T>,
  ): Promise<T> {
    const scope = this.scope
    if (scope.kind === 'legacy') return work(this.db, async () => {})
    return withPrivateLearningStorage(() =>
      withLearningStorageRead(
        this.db,
        scope.context,
        scope.clock,
        async (tx, identity, originalBudget) => {
          const budget = this.currentBudget(originalBudget)
          if (
            scope.canonical &&
            (this.lessonOrigin() ||
              (scope.qualified.identity.kind === 'learner_profile' &&
                scope.qualified.identity.creatorAccountSnapshotId === null))
          )
            await assertLessonCreationSource(tx, budget, false, scope.qualified)
          // Virada, lote V5 (Bloqueio A fechado): a leitura do store canônico livre da família e
          // do adulto só com a fonte em `canonical` (o institucional fica na regra acima).
          else if (scope.canonical)
            await assertCanonicalCreationRead(tx, () => budget(), scope.qualified)
          if (scope.qualified)
            await qualifyCreationSubjectGeneration(tx, scope.qualified, false, budget)
          await budget()
          await this.provenance(tx, identity)
          const result = await work(tx, budget)
          if (scope.qualified) scope.qualified.assertCurrent()
          await this.finishCurrentOwned(tx, budget)
          return result
        },
      ),
    )
  }
  /**
   * Virada, lote V1: o store antigo (o escopo legado e o rascunho da aula do adulto no V1) passa
   * pelo embrulho único dos gravadores V1: a recusa dos gatilhos (fonte pausada ou virada, perfil
   * removido) vira erro tipado depois do rollback. O store canônico não toca as tabelas V1.
   */
  private guarded<T>(run: () => Promise<T>): Promise<T> {
    return this.selection.kind === 'legacy' ? withLegacyCreationWrite(this.db, run) : run()
  }
  private inspect<T>(
    work: (tx: CreationTransaction, budget: LearningStorageSqlBudget) => Promise<T>,
  ): Promise<T> {
    const scope = this.scope
    if (scope.kind === 'legacy')
      return this.guarded(() => this.db.transaction((tx) => work(tx, async () => {})))
    return this.inspectSubject(scope, work)
  }
  /**
   * Revisão do lote V1: o embrulho dos gravadores V1 fica DENTRO de `withPrivateLearningStorage`,
   * que troca qualquer erro que não seja de domínio (o PZ003 do 0219 incluso) por
   * `LEARNING_STORAGE_UNAVAILABLE`. Do lado de fora, o rascunho da aula do adulto no V1 nunca
   * recebia o 503 da pausa nem o 409 de reabrir. Os erros tipados são de domínio e atravessam.
   */
  private inspectSubject<T>(
    scope: Extract<CreationStoreScope, { kind: 'subject' }>,
    work: (tx: CreationTransaction, budget: LearningStorageSqlBudget) => Promise<T>,
  ): Promise<T> {
    return withPrivateLearningStorage(() =>
      this.guarded(() => this.inspectSubjectOnce(scope, work)),
    )
  }
  private inspectSubjectOnce<T>(
    scope: Extract<CreationStoreScope, { kind: 'subject' }>,
    work: (tx: CreationTransaction, budget: LearningStorageSqlBudget) => Promise<T>,
  ): Promise<T> {
    return withLearningStorageRead(
      this.db,
      scope.context,
      scope.clock,
      async (tx, identity, originalBudget) => {
        const budget = this.currentBudget(originalBudget)
        if (
          scope.canonical &&
          (this.lessonOrigin() ||
            (scope.qualified.identity.kind === 'learner_profile' &&
              scope.qualified.identity.creatorAccountSnapshotId === null))
        )
          await assertLessonCreationSource(tx, budget, false, scope.qualified)
        // Virada, lote V5 (Bloqueio A fechado): a leitura do store canônico livre da família e do
        // adulto só com a fonte em `canonical` (o institucional fica na regra acima).
        else if (scope.canonical)
          await assertCanonicalCreationRead(tx, () => budget(), scope.qualified)
        if (scope.qualified)
          await qualifyCreationSubjectGeneration(tx, scope.qualified, false, budget)
        await budget()
        await this.provenance(tx, identity)
        const result = await work(tx, budget)
        if (scope.qualified) scope.qualified.assertCurrent()
        await this.finishCurrentOwned(tx, budget)
        return result
      },
    )
  }
  private write<T>(
    work: (tx: CreationTransaction, budget: LearningStorageSqlBudget) => Promise<T>,
    after?: (
      tx: CreationTransaction,
      identity: LearningStorageIdentity,
      result: T,
      budget: LearningStorageSqlBudget,
    ) => Promise<void>,
  ): Promise<T> {
    const scope = this.scope
    // Virada, lote V8: com a fonte em `canonical`, toda escrita V1 recusa antes do trabalho
    // (`refuseLegacyCreationWriteWhenCanonical`); o gatilho 0219 segue a cerca.
    if (scope.kind === 'legacy')
      return this.guarded(() =>
        this.db.transaction(async (tx) => {
          await refuseLegacyCreationWriteWhenCanonical(tx)
          return work(tx, async () => {})
        }),
      )
    if (!scope.canonical && scope.qualified && !scope.ownedLesson) throw new LearningConflictError()
    // Revisão do lote V1: o embrulho fica DENTRO do privado (ver `inspectSubject`).
    return withPrivateLearningStorage(() =>
      this.guarded(() => this.writeSubject(scope, work, after)),
    )
  }
  private writeSubject<T>(
    scope: Extract<CreationStoreScope, { kind: 'subject' }>,
    work: (tx: CreationTransaction, budget: LearningStorageSqlBudget) => Promise<T>,
    after?: (
      tx: CreationTransaction,
      identity: LearningStorageIdentity,
      result: T,
      budget: LearningStorageSqlBudget,
    ) => Promise<void>,
  ): Promise<T> {
    return withLearningStorageWrite(
      this.db,
      scope.context,
      scope.clock,
      async (tx, identity, _at, originalBudget) => {
        const budget = this.currentBudget(originalBudget)
        // Virada, lote V8: o rascunho da aula do adulto no V1 (e todo escopo de sujeito no store
        // antigo) recusa em `canonical` antes de qualquer trabalho, como o escopo legado.
        if (this.selection.kind === 'legacy')
          await refuseLegacyCreationWriteWhenCanonical(tx, () => budget())
        if (scope.qualified)
          await qualifyCreationSubjectGeneration(tx, scope.qualified, true, budget)
        if (!scope.canonical && scope.ownedLesson)
          await assertCurrentOwnedLessonCurriculum(tx, scope.ownedLesson, budget)
        const lesson = this.lessonOrigin()
        if (lesson) await assertLessonCreationSqlContext(tx, lesson, budget)
        else if (
          scope.canonical &&
          scope.qualified.identity.kind === 'learner_profile' &&
          scope.qualified.identity.creatorAccountSnapshotId === null
        )
          await assertLessonCreationSource(tx, budget, true, scope.qualified)
        // Virada, lotes V1 e V5 (Bloqueio A): a família e o adulto só gravam no canônico com a
        // fonte global em `canonical` (o institucional fica na regra acima).
        else if (scope.canonical)
          await assertCanonicalCreationWrite(tx, () => budget(), scope.qualified)
        await budget()
        await this.provenance(tx, identity)
        const result = await work(tx, budget)
        await after?.(tx, identity, result, budget)
        await budget()
        await this.provenance(tx, identity)
        if (scope.qualified) scope.qualified.assertCurrent()
        await this.finishCurrentOwned(tx, budget)
        return result
      },
    )
  }
  /** Flush deferred work BEFORE the final original-window check, while rollback is possible. */
  private async finishCurrentOwned(tx: CreationTransaction, budget: LearningStorageSqlBudget) {
    const scope = this.scope
    if (scope.kind !== 'subject' || scope.canonical || !scope.qualified) return
    await budget()
    await tx.execute(sql`set constraints all immediate`)
    await budget()
    const [window] = await tx.execute<{ current: boolean }>(
      sql`select clock_timestamp() < ${scope.qualified.validUntil}::timestamptz as current`,
    )
    if (!window?.current) throw new LearningIdentityUnavailableError()
    scope.qualified.assertCurrent()
  }
  private provenance(tx: CreationTransaction, identity: LearningStorageIdentity) {
    return this.selection.kind === 'canonical'
      ? assertCanonicalCreationProvenance(tx, identity)
      : assertLearningCreationProvenance(tx, identity)
  }
  private async accountClosed(
    tx: CreationTransaction,
    accountId: string | null,
    budget: LearningStorageSqlBudget,
  ): Promise<boolean> {
    await budget()
    if (this.scope.kind === 'legacy') {
      if (accountId === null) throw new LearningConflictError()
      const [row] = await tx
        .select({ id: accountDeletionFences.accountId })
        .from(accountDeletionFences)
        .where(eq(accountDeletionFences.accountId, accountId))
        .limit(1)
      return Boolean(row)
    }
    const context = this.scope.context
    if (context.kind === 'adult_account') {
      this.coordinates(context.accountId, accountId)
      return isAdultNamespaceClosed(tx, context.accountId)
    }
    this.coordinates(context.scope.identity.profileId, accountId)
    const [profile] = await tx
      .select()
      .from(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, context.scope.identity.profileId))
      .limit(1)
    return Boolean(profile && (profile.deletedAt || profile.creatorAccountSnapshotId !== accountId))
  }
  private async paletteAccount(
    tx: CreationTransaction,
    accountId: string | null,
    budget: LearningStorageSqlBudget,
  ) {
    if (await this.accountClosed(tx, accountId, budget))
      throw new PintaPaletteWriteError('account-deleting')
  }
  private async studioAccount(
    tx: CreationTransaction,
    accountId: string | null,
    budget: LearningStorageSqlBudget,
  ) {
    if (await this.accountClosed(tx, accountId, budget))
      throw new StudioSealedWriteError('account-deleting')
  }

  async isAccountDeleting(accountId: string): Promise<boolean> {
    const [fence] = await this.db
      .select({ accountId: accountDeletionFences.accountId })
      .from(accountDeletionFences)
      .where(eq(accountDeletionFences.accountId, accountId))
      .limit(1)
    return Boolean(fence)
  }

  async list(userId: string, tool: CreationTool): Promise<CreationSummary[]> {
    this.assertCanonicalTool(tool)
    // Só as colunas do resumo público: nada de `pending_*`/`storage_ref`/ids internos — e o
    // `thumb` pendente (TOAST) não atravessa o banco à toa a cada carga de galeria.
    this.coordinates(userId)
    return this.read(async (store, budget) => {
      await budget()
      const rows = await store
        .select({
          tool: this.selection.tables.creations.tool,
          itemId: this.selection.tables.creations.itemId,
          name: this.selection.tables.creations.name,
          kind: this.selection.tables.creations.kind,
          itemUpdatedAt: this.selection.tables.creations.itemUpdatedAt,
          revision: this.selection.tables.creations.revision,
          formatVersion: this.selection.tables.creations.formatVersion,
          bytes: this.selection.tables.creations.bytes,
          thumb: this.selection.tables.creations.thumb,
          syncedAt: this.selection.tables.creations.syncedAt,
          deletedAt: this.selection.tables.creations.deletedAt,
        })
        .from(this.selection.tables.creations)
        .where(
          and(
            eq(this.selection.tables.creations.userId, userId),
            eq(this.selection.tables.creations.audience, this.audience),
            eq(this.selection.tables.creations.tool, tool),
            whereIndexed(this.selection),
          ),
        )
        .orderBy(desc(this.selection.tables.creations.itemUpdatedAt))
      await budget()
      await assertIndividualPinta(store, userId, this.audience, tool, undefined, this.selection)
      return rows.map((row) => {
        const summary: CreationSummary = { ...row }
        if (row.deletedAt === null) delete summary.deletedAt
        return summary
      })
    })
  }

  async listPage(
    userId: string,
    tool: CreationTool,
    options: { limit: number; cursor?: { itemUpdatedAt: Date; itemId: string } },
  ): Promise<CreationListPage> {
    this.assertCanonicalTool(tool)
    this.coordinates(userId)
    return this.read(async (store, budget) => {
      const cursorWhere = options.cursor
        ? or(
            lt(this.selection.tables.creations.itemUpdatedAt, options.cursor.itemUpdatedAt),
            and(
              eq(this.selection.tables.creations.itemUpdatedAt, options.cursor.itemUpdatedAt),
              lt(this.selection.tables.creations.itemId, options.cursor.itemId),
            ),
          )
        : undefined
      await budget()
      const rows = await store
        .select({
          tool: this.selection.tables.creations.tool,
          itemId: this.selection.tables.creations.itemId,
          name: this.selection.tables.creations.name,
          kind: this.selection.tables.creations.kind,
          itemUpdatedAt: this.selection.tables.creations.itemUpdatedAt,
          revision: this.selection.tables.creations.revision,
          bytes: this.selection.tables.creations.bytes,
          // A lápide não precisa buscar a miniatura TOAST; o payload público também a omite.
          formatVersion: this.selection.tables.creations.formatVersion,
          thumb: sql<
            string | null
          >`case when ${this.selection.tables.creations.deletedAt} is null then ${this.selection.tables.creations.thumb} else null end`,
          syncedAt: this.selection.tables.creations.syncedAt,
          deletedAt: this.selection.tables.creations.deletedAt,
        })
        .from(this.selection.tables.creations)
        .where(
          and(
            eq(this.selection.tables.creations.userId, userId),
            eq(this.selection.tables.creations.audience, this.audience),
            eq(this.selection.tables.creations.tool, tool),
            whereIndexed(this.selection),
            cursorWhere,
          ),
        )
        .orderBy(
          desc(this.selection.tables.creations.itemUpdatedAt),
          desc(this.selection.tables.creations.itemId),
        )
        .limit(options.limit + 1)
      await budget()
      await assertIndividualPinta(store, userId, this.audience, tool, undefined, this.selection)
      const hasNext = rows.length > options.limit
      const pageRows = hasNext ? rows.slice(0, options.limit) : rows
      const last = pageRows.at(-1)
      return {
        items: pageRows.map(toSummary),
        nextCursor:
          hasNext && last ? { itemUpdatedAt: last.itemUpdatedAt, itemId: last.itemId } : null,
      }
    })
  }

  async compactTombstones(cutoff: Date, limit: number): Promise<number> {
    return this.write(async (tx, budget) => {
      await budget()
      const doomed = await tx
        .select({ id: this.selection.tables.creations.id })
        .from(this.selection.tables.creations)
        .where(
          and(
            creationStoreSubject(this.selection, 'creations'),
            isNotNull(this.selection.tables.creations.deletedAt),
            isNull(this.selection.tables.creations.pendingUnit),
            or(
              isNull(this.selection.tables.creations.pendingPaletteWrite),
              sql`(${this.selection.tables.creations.pendingPaletteWrite}->>'expiresAt')::timestamptz <= clock_timestamp()`,
            ),
            or(
              isNull(this.selection.tables.creations.pendingStudioSeal),
              sql`(${this.selection.tables.creations.pendingStudioSeal}->>'expiresAt')::timestamptz <= clock_timestamp()`,
            ),
            lt(this.selection.tables.creations.deletedAt, cutoff),
          ),
        )
        .orderBy(this.selection.tables.creations.deletedAt)
        .limit(limit)
        .for('update', { skipLocked: true })
      if (doomed.length === 0) return 0
      await budget()
      const removed = await tx
        .delete(this.selection.tables.creations)
        .where(
          inArray(
            this.selection.tables.creations.id,
            doomed.map((row) => row.id),
          ),
        )
        .returning({ id: this.selection.tables.creations.id })
      return removed.length
    })
  }

  async get(
    userId: string,
    tool: CreationTool,
    itemId: string,
    audience: CourseAudience = this.audience,
  ): Promise<CreationRecord | null> {
    this.assertCanonicalTool(tool, itemId)
    this.coordinates(userId, undefined, audience)
    return this.read(async (store, budget) => {
      const record = await readCreationRecord(
        store,
        userId,
        tool,
        itemId,
        audience,
        this.selection,
        budget,
      )
      if (record?.storageRef && this.lessonOrigin()) {
        const expected = creationProtocolObjectKey(
          this.selection,
          creationStorageKey(userId, tool, itemId, record.revision, audience),
        )
        if (record.storageRef !== expected) throw new LearningConflictError()
        for (const part of record.parts)
          creationProtocolObjectKey(
            this.selection,
            resolveCreationPartKey({ userId, tool, itemId, audience }, part),
          )
      }
      return record
    })
  }

  async getPaletteHead(actor: {
    userId: string
    accountId: string | null
    audience: CourseAudience
  }) {
    this.coordinates(actor.userId, actor.accountId, actor.audience)
    return this.inspect(async (tx, budget) => {
      await budget()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${actor.userId}`}, 0))`,
      )
      await this.paletteAccount(tx, actor.accountId, budget)
      await budget()
      const [row] = await tx
        .select()
        .from(this.selection.tables.creations)
        .where(
          whereItem(actor.userId, 'pinta', PALETTE_LIBRARY_ITEM_ID, actor.audience, this.selection),
        )
        .limit(1)
      if (row && row.accountId !== actor.accountId)
        throw new PintaPaletteWriteError('ticket-invalid')
      const head = paletteHead(row, await paletteGeneration(tx, actor, this.selection, budget))
      const download =
        head.exists && row?.storageRef
          ? {
              storageKey: row.storageRef,
              revision: head.revision,
              bytes: row.bytes,
              summary: toSummary(row),
              parts: [],
            }
          : null
      return { paletteHead: head, download }
    })
  }

  private readStudioState<T>(
    owner: { userId: string; accountId: string | null; audience: CourseAudience; itemId: string },
    read: (row: Row | undefined, generation: string | null) => T,
  ): Promise<T> {
    this.coordinates(owner.userId, owner.accountId, owner.audience)
    if (owner.audience !== this.audience) throw new StudioSealedWriteError('ticket-invalid')
    return this.inspect(async (tx, budget) => {
      await budget()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${owner.userId}`}, 0))`,
      )
      await this.studioAccount(tx, owner.accountId, budget)
      await budget()
      const [row] = await tx
        .select()
        .from(this.selection.tables.creations)
        .where(whereItem(owner.userId, 'studio', owner.itemId, owner.audience, this.selection))
        .limit(1)
      if (row && row.accountId !== owner.accountId)
        throw new StudioSealedWriteError('ticket-invalid')
      return read(row, await studioGeneration(tx, owner, this.selection, budget))
    })
  }

  getStudioSealHead(owner: {
    userId: string
    accountId: string | null
    audience: CourseAudience
    itemId: string
  }) {
    return this.readStudioState(owner, (row, generation) => ({
      studioHead: studioHead(row, generation),
    }))
  }

  getStudioSealTicket(
    owner: { userId: string; accountId: string | null; audience: CourseAudience; itemId: string },
    nonce: string,
    revision: number,
    now: Date,
  ) {
    return this.readStudioState(owner, (row, generation) => {
      if (!row) throw new StudioSealedWriteError('ticket-invalid')
      // Coordenadas SQL também carregam subjectKind. O tíquete usa o viewer canônico,
      // incluindo proveniência institucional quando não existe conta criadora.
      const expectedScope = {
        ...this.storageViewer(owner.userId, owner.accountId),
        itemId: owner.itemId,
      }
      const head = studioHead(row, generation)
      if (
        head.adopted &&
        head.exists &&
        head.revision === revision &&
        row.studioSealReceipt?.nonce === nonce
      ) {
        const receipt = confirmedParts(row, this.selection).studioSealReceipt
        if (!receipt) throw new StudioSealedWriteError('ticket-invalid')
        return {
          committed: true as const,
          studioHead: head,
          item: toSummary(row),
          studioSealReceipt: receipt,
        }
      }
      const pending = StudioSealedTicketSchema.safeParse(row.pendingStudioSeal)
      if (
        !pending.success ||
        pending.data.nonce !== nonce ||
        pending.data.revision !== revision ||
        row.pendingRevision !== revision ||
        canonicalJson(pending.data.scope) !== canonicalJson(expectedScope) ||
        !activeStudioTicket(pending.data, now)
      )
        throw new StudioSealedWriteError('ticket-invalid')
      checkStudioBase(head, pending.data.baseRevision, pending.data.baseGeneration)
      return { committed: false as const, ticket: pending.data }
    })
  }

  async getPaletteTicket(
    actor: { userId: string; accountId: string | null; audience: CourseAudience },
    nonce: string,
    revision: number,
    now: Date,
  ) {
    this.coordinates(actor.userId, actor.accountId, actor.audience)
    return this.inspect(async (tx, budget) => {
      await budget()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${actor.userId}`}, 0))`,
      )
      await this.paletteAccount(tx, actor.accountId, budget)
      await budget()
      const [row] = await tx
        .select()
        .from(this.selection.tables.creations)
        .where(
          whereItem(actor.userId, 'pinta', PALETTE_LIBRARY_ITEM_ID, actor.audience, this.selection),
        )
        .limit(1)
      if (!row || row.accountId !== actor.accountId)
        throw new PintaPaletteWriteError('ticket-invalid')
      const authority = await paletteGeneration(tx, actor, this.selection, budget)
      const receipt = row.paletteWriteReceipt
      if (
        receipt &&
        receipt.ticket.nonce === nonce &&
        receipt.ticket.revision === revision &&
        row.deletedAt === null &&
        row.revision === revision &&
        row.storageRef ===
          creationProtocolObjectKey(
            this.selection,
            pintaPaletteBlobKey(actor, receipt.ticket, 'sealed'),
          )
      ) {
        return {
          committed: true as const,
          paletteHead: paletteHead(row, authority),
          item: toSummary(row),
        }
      }
      const ticket = row.pendingPaletteWrite
      if (
        !ticket ||
        ticket.nonce !== nonce ||
        ticket.revision !== revision ||
        row.pendingRevision !== revision ||
        Date.parse(ticket.expiresAt) <= Math.max(now.getTime(), Date.now())
      )
        throw new PintaPaletteWriteError('ticket-invalid')
      checkPaletteBase(paletteHead(row, authority), ticket.baseRevision, ticket.baseGeneration)
      return { committed: false as const, ticket }
    })
  }

  async usage(userId: string): Promise<CreationUsage> {
    this.coordinates(userId)
    return this.read((store, budget) =>
      usageWith(store, userId, this.audience, this.selection, budget),
    )
  }

  async getDraftStates(
    userId: string,
    tool: CreationTool,
    itemIds: readonly string[],
    audience: CourseAudience = this.audience,
  ): Promise<CreationDraftState[]> {
    this.coordinates(userId, undefined, audience)
    return this.read(async (store, budget) => {
      await budget()
      const rows = await readCreationDraftStateRows(
        store,
        userId,
        tool,
        itemIds,
        audience,
        this.selection,
      )
      return rows.map((row) => ({
        itemId: row.itemId,
        fingerprint: row.fingerprint,
        syncedAt: row.syncedAt,
      }))
    })
  }

  async reserveUpload(input: CreationUploadInput): Promise<CreationUploadReservation> {
    this.assertCanonicalTool(input.tool, input.itemId)
    if (
      this.scope.kind === 'subject' &&
      !this.scope.canonical &&
      this.scope.ownedLesson &&
      this.scope.ownedLesson.selection.operation !== 'reserve'
    )
      throw new LearningConflictError()
    this.coordinates(input.userId, input.accountId)
    const lessonOrigin = this.lessonOrigin(),
      lessonRequest = lessonOrigin?.request
    if (
      lessonOrigin &&
      (!lessonRequest ||
        lessonRequest.tool !== input.tool ||
        lessonRequest.blockId !== input.itemId ||
        lessonRequest.baseRevision !== input.baseRevision ||
        lessonRequest.bytes !== input.bytes ||
        lessonRequest.name !== input.name ||
        lessonRequest.kind !== input.kind ||
        lessonRequest.thumb !== input.thumb ||
        Date.parse(lessonRequest.itemUpdatedAt) !== input.itemUpdatedAt.getTime() ||
        lessonRequest.formatVersion !== input.formatVersion ||
        lessonRequest.contentFingerprint !== input.contentFingerprint ||
        (lessonRequest.maxReadFormatVersion ?? undefined) !== input.maxReadFormatVersion ||
        canonicalJson(lessonRequest.limits) !== canonicalJson(input.limits) ||
        canonicalJson(
          lessonRequest.parts.map(({ hash, bytes, upload }) => ({
            hash,
            bytes,
            ...(upload ? { upload: true } : {}),
          })),
        ) !== canonicalJson(input.parts ?? []))
    )
      throw new LearningConflictError()
    const numberedRequestValue = this.numbered(input.tool, input.itemId)
      ? numberedRequest(input)
      : null
    return this.write<CreationUploadReservation>(
      async (tx, budget) => {
        if (lessonOrigin && lessonRequest) {
          const stored = await readLessonCreationIntent(
            tx,
            lessonOrigin.context,
            lessonRequest.operationId,
            budget,
          )
          if (stored) {
            if (stored.ticket.requestHash !== lessonCreationHash(lessonRequest))
              throw new LearningConflictError()
            if (stored.ack) return { ok: true, revision: stored.ticket.revision, missingParts: [] }
            if (lessonOrigin.assertCurrent() >= Date.parse(stored.ticket.expiresAt))
              throw new LearningConflictError()
            lessonOrigin.context.creationContext('reserve').restrictUntil(stored.ticket.expiresAt)
            await budget()
            const [pending] = await tx
              .select()
              .from(this.selection.tables.creations)
              .where(
                whereItem(input.userId, input.tool, input.itemId, this.audience, this.selection),
              )
              .limit(1)
            if (!pending || !this.sameLessonPending(pending, stored))
              throw new LearningConflictError()
            await assertLessonCreationObjectsPromotable(
              tx,
              lessonOrigin.context,
              stored.ticket,
              budget,
            )
            return {
              ok: true,
              revision: stored.ticket.revision,
              missingParts: stored.ticket.parts
                .filter((p) => p.upload)
                .map(({ hash, bytes, rev }) => ({ hash, bytes, rev })),
            }
          }
        }
        if (numberedRequestValue) {
          const stored = await readNumberedIntent(
            tx,
            this.numberedContext(),
            numberedRequestValue.acceptance.operationId,
            budget,
          )
          if (stored) {
            if (
              stored.ticket.requestHash !== numberedHash(numberedRequestValue) ||
              stored.ack ||
              this.numberedContext().assertCurrent() >= Date.parse(stored.ticket.expiresAt)
            )
              throw new LearningConflictError()
            await budget()
            const [pending] = await tx
              .select()
              .from(this.selection.tables.creations)
              .where(
                whereItem(input.userId, input.tool, input.itemId, this.audience, this.selection),
              )
              .limit(1)
            if (!pending || !this.sameNumberedPending(pending, stored.ticket))
              throw new LearningConflictError()
            this.numberedContext().restrictUntil(stored.ticket.expiresAt)
            return {
              ok: true,
              revision: stored.ticket.revision,
              missingParts: stored.ticket.parts
                .filter((p) => p.upload)
                .map(({ hash, bytes, rev }) => ({ hash, bytes, rev })),
              numberedTicket: stored.ticket,
              numberedTicketHash: stored.ticketHash,
            }
          }
        }
        if (this.scope.kind === 'subject' && this.scope.canonical && !lessonOrigin) {
          await assertFreeToolReservationOn(
            tx,
            this.scope.qualified,
            {
              resource: { kind: 'free_tool', tool: FreeToolSchema.parse(input.tool) },
              operation: 'reserve',
              catalogAudience: this.scope.qualified.presentationAudience,
            },
            budget,
          )
        }
        // A quota é por PERFIL. Serializa a fotografia preliminar da reserva com os
        // commits do mesmo perfil; o commit volta a conferir porque o PUT acontece
        // fora desta transação.
        await budget()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${input.userId}`}, 0))`,
        )
        // Revisão do C3: o perfil de origem da escola nunca grava pelo V1 (recusa tipada, sem 500;
        // desde o lote V8, só fora de `canonical`).
        if (this.selection.kind === 'legacy')
          await assertLegacyCreationProfileOrigin(tx, input.userId, this.audience, budget)
        await budget()
        await assertIndividualPinta(
          tx,
          input.userId,
          this.audience,
          input.tool,
          input.itemId,
          this.selection,
        )
        if (await this.accountClosed(tx, input.accountId, budget))
          return { ok: false, reason: 'account-deleting' as const }
        // Lock por CHAVE (não por linha): a primeira reserva de um item novo não tem linha
        // para o `FOR UPDATE` segurar, e duas abas reconciliando o mesmo item só-local
        // batiam na unique com 500. Mesmo idioma do studio-submission.repository.
        await budget()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation:${input.userId}:${input.tool}:${input.itemId}`}, 0))`,
        )
        await budget()
        const [existing] = await tx
          .select({
            revision: this.selection.tables.creations.revision,
            id: this.selection.tables.creations.id,
            accountId: this.selection.tables.creations.accountId,
            formatVersion: this.selection.tables.creations.formatVersion,
            pendingRevision: this.selection.tables.creations.pendingRevision,
            pendingFormatVersion: this.selection.tables.creations.pendingFormatVersion,
            pendingUnit: this.selection.tables.creations.pendingUnit,
            pendingPaletteWrite: this.selection.tables.creations.pendingPaletteWrite,
            lastReservedRevision: this.selection.tables.creations.lastReservedRevision,
            bytes: this.selection.tables.creations.bytes,
            storageRef: this.selection.tables.creations.storageRef,
            kind: this.selection.tables.creations.kind,
            parts: this.selection.tables.creations.parts,
            deletedAt: this.selection.tables.creations.deletedAt,
            studioSealReceipt: this.selection.tables.creations.studioSealReceipt,
            pendingStudioSeal: this.selection.tables.creations.pendingStudioSeal,
          })
          .from(this.selection.tables.creations)
          .where(whereItem(input.userId, input.tool, input.itemId, this.audience, this.selection))
          .limit(1)
          .for('update')

        const actor = this.storageViewer(input.userId, input.accountId)
        const studioOwner = { ...actor, itemId: input.itemId }
        const studioAuthority =
          input.tool === 'studio'
            ? await studioGeneration(tx, studioOwner, this.selection, budget)
            : null
        const observedStudio =
          input.tool === 'studio' ? studioHead(existing, studioAuthority) : undefined
        if (input.studioSeal) {
          if (
            !observedStudio ||
            (existing && existing.accountId !== input.accountId) ||
            input.studioSeal.requirements.projectFormat !== input.formatVersion ||
            (existing && hasStudioSealedStorage(existing) && !observedStudio.adopted)
          )
            throw new StudioSealedWriteError('ticket-invalid')
          checkStudioBase(observedStudio, input.baseRevision, input.studioSeal.baseGeneration)
        } else {
          if (observedStudio)
            requireLegacyStudioWriter(observedStudio, existing?.pendingStudioSeal, input.now)
          if (existing && hasStudioSealedStorage(existing)) throw new StudioStorageProtocolError()
        }
        const reservedPalette =
          input.tool === PALETTE_LIBRARY_TOOL && input.itemId === PALETTE_LIBRARY_ITEM_ID
        const authority = reservedPalette
          ? await paletteGeneration(tx, actor, this.selection, budget)
          : null
        const observedPalette = reservedPalette ? paletteHead(existing, authority) : undefined
        if (input.paletteWrite) {
          if (!observedPalette || (existing && existing.accountId !== input.accountId))
            throw new PintaPaletteWriteError('ticket-invalid')
          checkPaletteBase(observedPalette, input.baseRevision, input.paletteWrite.baseGeneration)
        } else if (observedPalette) {
          requireLegacyPaletteWriter(observedPalette, existing?.pendingPaletteWrite, input.now)
        }

        if (existing?.pendingUnit) {
          const expired = await expirePintaUnits(
            tx,
            { userId: input.userId, accountId: input.accountId, audience: this.audience },
            input.now,
            true,
            this.selection,
            budget,
          )
          if (!expired.includes(existing.pendingUnit))
            throw new PintaCausalError('operation-conflict', input.itemId)
          existing.pendingFormatVersion = null
        }
        const formatVersion = input.formatVersion ?? 1
        const floor = await inventoryFloor(
          tx,
          input.userId,
          this.audience,
          input.tool,
          this.selection,
          budget,
        )
        if (!input.paletteWrite && (input.maxReadFormatVersion ?? formatVersion) < floor)
          return { ok: false, reason: 'client-outdated', requiredVersion: floor }
        // Sob o mesmo lock da reserva: uma aba velha não cancela um upload novo em voo.
        const requiredVersion = Math.max(
          isStudioFormatTool(input.tool) ? STUDIO_PROJECT_FORMAT_VERSION : 1,
          existing?.formatVersion ?? 1,
          existing?.pendingFormatVersion ?? 1,
        )
        if (formatVersion < requiredVersion) {
          return { ok: false, reason: 'client-outdated', requiredVersion }
        }
        const nextIdentity = classifyPintaPaletteLibraryCreation(input)
        if (nextIdentity === 'invalid-partial') {
          return { ok: false, reason: 'palette-library-identity' }
        }
        const currentIdentity = existing
          ? classifyPintaPaletteLibraryCreation({
              tool: input.tool,
              itemId: input.itemId,
              kind: existing.kind,
            })
          : null
        if (
          existing &&
          currentIdentity !== nextIdentity &&
          (currentIdentity === 'palette-library' || nextIdentity === 'palette-library')
        ) {
          return { ok: false, reason: 'palette-library-identity' }
        }

        const alive = existing !== undefined && existing.deletedAt === null
        // PARTES: quais o item já tem (revisão corrente, viva e confirmada) e quais faltam. As
        // conhecidas levam os bytes do servidor; as faltantes precisam vir com `bytes` (senão
        // o cliente volta com eles — nada reservado até lá).
        const committedParts = new Map<string, CreationPartRef>(
          alive && existing.storageRef
            ? confirmedParts(
                { ...existing, ...studioOwner, tool: input.tool },
                this.selection,
              ).parts.map((part) => [part.hash, part] as const)
            : [],
        )
        if (input.studioSeal || lessonRequest?.tool === 'lesson-studio')
          for (const part of input.parts ?? []) if (part.upload) committedParts.delete(part.hash)
        // A revisão desta reserva (1 para linha nova; o contador NUNCA volta): é a chave no R2
        // do manifesto e das partes que subirem agora.
        const lastRevision = existing?.lastReservedRevision ?? 0
        // Uma reserva de paletas deve ultrapassar a revisão publicada e a pendente,
        // inclusive em linhas históricas com contador desalinhado.
        const revision =
          (reservedPalette || input.studioSeal
            ? Math.max(lastRevision, existing?.revision ?? 0, existing?.pendingRevision ?? 0)
            : lastRevision) + 1
        const paletteTicket =
          input.paletteWrite && observedPalette
            ? newPaletteTicket(
                observedPalette,
                revision,
                input.bytes,
                input.itemUpdatedAt,
                input.now,
              )
            : undefined
        const resolved = resolveParts(input.parts ?? [], committedParts, revision)
        if (resolved.unsized.length > 0) {
          return { ok: false, reason: 'parts-need-bytes', hashes: resolved.unsized }
        }
        const totalBytes = input.bytes + resolved.all.reduce((sum, part) => sum + part.bytes, 0)
        if (totalBytes > input.limits.maxItemBytes) return { ok: false, reason: 'item-bytes' }

        // Quota DENTRO da transação (atômica com o lock): o total do perfil TROCA os bytes
        // correntes deste item pelos novos (reenviar 20 MB por 20 MB não gasta 40).
        const usage = await usageWith(tx, input.userId, this.audience, this.selection, budget)
        const currentBytes = alive && existing.storageRef ? existing.bytes : 0
        if (usage.totalBytes - currentBytes + totalBytes > input.limits.maxTotalBytes) {
          return { ok: false, reason: 'total-bytes' }
        }
        const committedAlive = alive && existing.storageRef !== null
        // Projeta a contribuição desta linha: atualização comum troca 1 por 1;
        // biblioteca troca 0 por 0; item novo soma conforme a identidade exata.
        const currentItemCount =
          committedAlive &&
          !isPintaPaletteLibraryCreation({
            tool: input.tool,
            itemId: input.itemId,
            kind: existing.kind,
          })
            ? 1
            : 0
        const nextItemCount = nextIdentity === 'palette-library' ? 0 : 1
        if (
          usage.countByTool[input.tool] - currentItemCount + nextItemCount >
          input.limits.maxItemsPerTool
        ) {
          return { ok: false, reason: 'items-per-tool' }
        }
        // A base é sempre comparada à revisão autoritativa, inclusive depois da compactação.
        // Isso impede uma edição velha de ressuscitar uma lápide ou item já removido do índice.
        const currentRevision = existing?.revision ?? 0
        if (
          !paletteTicket &&
          !input.studioSeal &&
          input.baseRevision !== undefined &&
          input.baseRevision !== currentRevision
        ) {
          return { ok: false, reason: 'stale-base', currentRevision }
        }

        const nextFloor = pintaInventoryFloor(input.tool, input.kind, formatVersion)
        if (nextFloor > floor)
          await raiseInventoryFloor(tx, input, this.audience, nextFloor, this.selection, budget)
        const studioSealTicket =
          input.studioSeal && observedStudio
            ? newStudioTicket(
                studioOwner,
                observedStudio,
                { ...input, revision },
                input.studioSeal.requirements,
                planStudioParts(resolved.all, resolved.missing),
              )
            : undefined
        const numberedAccepted = numberedRequestValue
          ? await acceptNumberedIntent(
              tx,
              this.numberedContext(),
              input,
              revision,
              resolved.all,
              resolved.missing,
              input.now,
              budget,
            )
          : null
        const lessonAccepted = lessonOrigin
          ? await acceptLessonCreationIntent(
              tx,
              lessonOrigin,
              revision,
              resolved.all,
              resolved.missing,
              input.now,
              budget,
            )
          : null
        if (lessonAccepted && lessonOrigin)
          await trackLessonCreationTicket(
            tx,
            lessonOrigin.context,
            lessonAccepted.ticket,
            lessonAccepted.ticketHash,
            budget,
          )
        const receipt = {
          ...(numberedAccepted
            ? {
                numberedTicket: numberedAccepted.ticket,
                numberedTicketHash: numberedAccepted.ticketHash,
              }
            : {}),
          ...(Math.max(floor, nextFloor) > 1 ? { inventoryFloor: Math.max(floor, nextFloor) } : {}),
          ...(paletteTicket ? { paletteTicket } : {}),
          ...(studioSealTicket ? { studioSealTicket } : {}),
        }
        if (paletteTicket) {
          await authorizePaletteTransaction(tx, budget)
          await trackPaletteTicket(tx, actor, paletteTicket, this.selection, budget)
        }
        if (studioSealTicket) {
          await authorizeStudioTransaction(tx, budget)
          await trackStudioSeal(tx, studioSealTicket, this.selection, budget)
        }
        if (
          this.selection.kind === 'canonical' &&
          !lessonOrigin &&
          !studioSealTicket &&
          !paletteTicket
        ) {
          const tool = input.tool
          if (tool !== 'pinta' && tool !== 'studio' && tool !== 'molda')
            throw new LearningConflictError()
          await trackCanonicalNumberedReservation(
            tx,
            this.selection.identity,
            {
              tool,
              itemId: input.itemId,
              revision,
              missingParts: resolved.missing,
              at: input.now,
            },
            budget,
          )
        }
        const pending = {
          pendingRevision: 0,
          pendingInventoryReader:
            input.maxReadFormatVersion === undefined
              ? null
              : { revision, version: input.maxReadFormatVersion },
          pendingFormatVersion: formatVersion,
          pendingPaletteWrite: paletteTicket ?? null,
          pendingStudioSeal: studioSealTicket ?? null,
          pendingBytes: totalBytes,
          pendingName: input.name,
          pendingKind: input.kind,
          pendingItemUpdatedAt: input.itemUpdatedAt,
          pendingThumb: input.thumb,
          pendingParts: studioSealTicket ? null : resolved.all,
          pendingContentFingerprint: input.contentFingerprint ?? null,
        }
        if (!existing) {
          // Linha nova: as colunas "vivas" recebem os mesmos valores só porque são NOT NULL —
          // a lista não a mostra (sem `storage_ref`) até o primeiro commit.
          await budget()
          await insertCreation(tx, this.selection, {
            id: randomUUID(),
            userId: input.userId,
            audience: this.audience,
            accountId: input.accountId,
            tool: input.tool,
            itemId: input.itemId,
            name: input.name,
            kind: input.kind,
            itemUpdatedAt: input.itemUpdatedAt,
            revision: 0,
            lastReservedRevision: 1,
            ...pending,
            pendingRevision: 1,
            bytes: 0,
            storageRef: null,
            thumb: null,
            parts: [],
            deletedAt: null,
            createdAt: input.now,
            syncedAt: input.now,
          })
          return {
            ok: true,
            revision: 1,
            missingParts: studioSealTicket ? [] : resolved.missing,
            ...receipt,
          }
        }
        // Contador que NUNCA volta: mesmo com uma reserva em voo (ou depois de apagar e
        // ressuscitar), a próxima ganha número — e chave no R2 — novos.
        await budget()
        await tx
          .update(this.selection.tables.creations)
          .set({ ...pending, pendingRevision: revision, lastReservedRevision: revision })
          .where(whereItem(input.userId, input.tool, input.itemId, this.audience, this.selection))
        return {
          ok: true,
          revision,
          missingParts: studioSealTicket ? [] : resolved.missing,
          ...receipt,
        }
      },
      async (tx, identity, result, budget) => {
        if (result.ok && this.selection.kind === 'legacy')
          await bindNewLearningCreation(tx, identity, input, input.now, budget)
      },
    )
  }

  async commit(input: {
    userId: string
    tool: CreationTool
    itemId: string
    revision: number
    storageRef: string
    uploadedParts?: readonly string[]
    verifiedPartHashes?: readonly string[]
    verifiedFormatVersion?: number
    pedagogicalContent?: import('@sistemazero/core/pedagogical-events').PedagogicalVerifiedContent
    numberedProof?: NumberedCreationProof
    paletteProof?: PintaPaletteCommitProof & { accountId: string | null }
    studioProof?: StudioSealedCommitProof
    pintaLessonProof?: PintaLessonDraftSealProof
    now: Date
    limits: CreationUploadInput['limits']
  }): Promise<CreationCommitResult> {
    this.assertCanonicalTool(input.tool, input.itemId)
    if (
      this.scope.kind === 'subject' &&
      !this.scope.canonical &&
      this.scope.ownedLesson &&
      this.scope.ownedLesson.selection.operation !== 'confirm_accepted'
    )
      throw new LearningConflictError()
    this.coordinates(input.userId)
    const lessonOrigin = this.lessonOrigin(),
      lessonProof = lessonOrigin?.proof
    if (lessonOrigin && !lessonProof) throw new LearningConflictError()
    const numberedProof = this.numbered(input.tool, input.itemId)
      ? NumberedCreationProofSchema.parse(input.numberedProof)
      : null
    if (
      input.pedagogicalContent &&
      input.pedagogicalContent.jsonSha256 !==
        (input.numberedProof?.jsonSha256 ?? input.studioProof?.receipt.jsonSha256)
    )
      throw new LearningConflictError()
    return this.write(async (tx, budget) => {
      const lessonAccepted =
        lessonOrigin && lessonProof
          ? await readLessonCreationIntent(
              tx,
              lessonOrigin.context,
              lessonProof.operationId,
              budget,
            )
          : null
      let lessonProofHash: string | null = null
      if (lessonOrigin && lessonProof) {
        if (
          input.verifiedFormatVersion !== lessonProof.verifiedFormatVersion ||
          canonicalJson(input.verifiedPartHashes ?? []) !==
            canonicalJson(lessonProof.parts.map((part) => part.hash)) ||
          canonicalJson(input.uploadedParts ?? []) !==
            canonicalJson(lessonProof.parts.map((part) => part.hash))
        )
          throw new LearningConflictError()
        if (
          !lessonAccepted ||
          lessonAccepted.ticket.revision !== input.revision ||
          lessonAccepted.ticket.tool !== input.tool ||
          lessonAccepted.ticket.blockId !== input.itemId
        )
          throw new LearningConflictError()
        lessonProofHash = verifyLessonCreationProof(
          lessonProof,
          lessonAccepted.ticket,
          lessonAccepted.ticketHash,
          lessonAccepted.request,
        ).proofHash
        if (lessonAccepted.ack) {
          if (lessonAccepted.ack.proofHash !== lessonProofHash) throw new LearningConflictError()
          return {
            ok: true,
            alreadyCommitted: true,
            previousStorageRef: null,
            releasedPartRefs: [],
          }
        }
        if (
          lessonOrigin.assertCurrent() >= Date.parse(lessonAccepted.ticket.expiresAt) ||
          input.storageRef !== lessonAccepted.ticket.storageKey
        )
          throw new LearningConflictError()
        lessonOrigin.context
          .creationContext('confirm_accepted')
          .restrictUntil(lessonAccepted.ticket.expiresAt)
        if (
          lessonOrigin.context.curriculum &&
          canonicalJson(lessonCreationPublication(lessonOrigin.context)) !==
            canonicalJson(lessonAccepted.ticket.curriculum)
        )
          throw new LearningConflictError()
      }
      const accepted = numberedProof
        ? await readNumberedIntent(tx, this.numberedContext(), numberedProof.operationId, budget)
        : null
      if (
        numberedProof &&
        (!accepted ||
          accepted.ticket.tool !== input.tool ||
          accepted.ticket.itemId !== input.itemId ||
          accepted.ticket.revision !== input.revision)
      )
        throw new LearningConflictError()
      if (numberedProof && accepted) {
        const verified = verifyNumberedProof(numberedProof, accepted)
        if (accepted.ack) {
          if (accepted.ack.proofHash !== verified.proofHash) throw new LearningConflictError()
          return {
            ok: true,
            alreadyCommitted: true,
            previousStorageRef: null,
            releasedPartRefs: [],
            numberedItem: numberedAckItem(accepted.ack),
            numberedAck: accepted.ack,
          }
        }
        this.numberedContext().restrictUntil(accepted.ticket.expiresAt)
      }
      // Dois itens diferentes podem ter sido reservados antes de qualquer PUT. O
      // lock por PERFIL faz os commits entrarem um por vez e torna a quota final
      // atômica; confiar só na reserva permitiria confirmar todos os tickets.
      await budget()
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${input.userId}`}, 0))`,
      )
      // Revisão do C3: o perfil de origem da escola nunca grava pelo V1 (recusa tipada, sem 500;
      // desde o lote V8, só fora de `canonical`).
      if (this.selection.kind === 'legacy')
        await assertLegacyCreationProfileOrigin(tx, input.userId, this.audience, budget)
      await budget()
      const [row] = await tx
        .select()
        .from(this.selection.tables.creations)
        .where(whereItem(input.userId, input.tool, input.itemId, this.audience, this.selection))
        .limit(1)
        .for('update')
      await budget()
      await assertIndividualPinta(
        tx,
        input.userId,
        this.audience,
        input.tool,
        input.itemId,
        this.selection,
      )
      const reservedPalette =
        input.tool === PALETTE_LIBRARY_TOOL && input.itemId === PALETTE_LIBRARY_ITEM_ID
      const owner = { userId: input.userId, audience: this.audience } as const
      const studioProof = input.studioProof
      const studioScope = { ...owner, itemId: input.itemId }
      const studioOwner = studioProof
        ? {
            ...this.storageViewer(input.userId, studioProof.ticket.scope.accountId),
            itemId: input.itemId,
          }
        : undefined
      const studioAuthority =
        input.tool === 'studio'
          ? await studioGeneration(tx, studioOwner ?? studioScope, this.selection, budget)
          : null
      const observedStudio = input.tool === 'studio' ? studioHead(row, studioAuthority) : undefined
      const studioProofSha256 = studioProof
        ? createHash('sha256').update(canonicalJson(studioProof)).digest('hex')
        : undefined
      if (studioProof && studioOwner) {
        if (
          !row ||
          !observedStudio ||
          canonicalJson(studioProof.ticket.scope) !== canonicalJson(studioOwner) ||
          row.accountId !== studioOwner.accountId ||
          studioProof.ticket.revision !== input.revision
        )
          throw new StudioSealedWriteError('ticket-invalid')
        await this.studioAccount(tx, studioOwner.accountId, budget)
        if (
          observedStudio.exists &&
          observedStudio.adopted &&
          row.revision === input.revision &&
          row.studioSealProofSha256 === studioProofSha256 &&
          row.studioSealReceipt?.nonce === studioProof.ticket.nonce
        ) {
          const studioSealReceipt = confirmedParts(row, this.selection).studioSealReceipt
          if (!studioSealReceipt) throw new StudioSealedWriteError('ticket-invalid')
          return {
            ok: true,
            alreadyCommitted: true,
            previousStorageRef: null,
            releasedPartRefs: [],
            studioSeal: { studioHead: observedStudio, item: toSummary(row), studioSealReceipt },
          }
        }
        if (
          !row.pendingStudioSeal ||
          canonicalJson(row.pendingStudioSeal) !== canonicalJson(studioProof.ticket) ||
          !activeStudioTicket(row.pendingStudioSeal, input.now) ||
          row.pendingRevision !== input.revision ||
          row.pendingBytes !==
            studioProof.ticket.bytes +
              studioProof.ticket.parts.reduce((sum, part) => sum + part.bytes, 0)
        )
          throw new StudioSealedWriteError('ticket-invalid')
        checkStudioBase(
          observedStudio,
          studioProof.ticket.baseRevision,
          studioProof.ticket.baseGeneration,
        )
        if (this.scope.kind === 'subject' && this.scope.canonical)
          this.scope.qualified.restrictUntil(studioProof.ticket.expiresAt)
        await authorizeStudioTransaction(tx, budget)
      } else if (observedStudio) {
        requireLegacyStudioWriter(observedStudio, row?.pendingStudioSeal, input.now, input.revision)
      }
      const authority = reservedPalette
        ? await paletteGeneration(tx, owner, this.selection, budget)
        : null
      const observedPalette = reservedPalette ? paletteHead(row, authority) : undefined
      const proof = input.paletteProof
      const actor = proof ? { ...owner, accountId: proof.accountId } : undefined
      if (proof && actor) {
        if (
          !observedPalette ||
          !row ||
          row.accountId !== actor.accountId ||
          input.revision !== proof.ticket.revision
        )
          throw new PintaPaletteWriteError('ticket-invalid')
        await this.paletteAccount(tx, actor.accountId, budget)
        const sealed = creationProtocolObjectKey(
          this.selection,
          pintaPaletteBlobKey(actor, proof.ticket, 'sealed'),
        )
        if (
          row.revision === input.revision &&
          row.storageRef === sealed &&
          row.paletteWriteReceipt &&
          samePaletteTicket(row.paletteWriteReceipt.ticket, proof.ticket) &&
          row.paletteWriteReceipt.sha256 === proof.sha256
        ) {
          return {
            ok: true,
            alreadyCommitted: true,
            previousStorageRef: null,
            releasedPartRefs: [],
            paletteHead: observedPalette,
            paletteItem: toSummary(row),
          }
        }
        if (
          !row.pendingPaletteWrite ||
          !samePaletteTicket(row.pendingPaletteWrite, proof.ticket) ||
          Date.parse(proof.ticket.expiresAt) <= Math.max(input.now.getTime(), Date.now()) ||
          row.pendingBytes !== proof.ticket.bytes
        )
          throw new PintaPaletteWriteError('ticket-invalid')
        checkPaletteBase(observedPalette, proof.ticket.baseRevision, proof.ticket.baseGeneration)
        if (this.scope.kind === 'subject' && this.scope.canonical)
          this.scope.qualified.restrictUntil(proof.ticket.expiresAt)
        await authorizePaletteTransaction(tx, budget)
      } else if (observedPalette) {
        requireLegacyPaletteWriter(
          observedPalette,
          row?.pendingPaletteWrite,
          input.now,
          input.revision,
        )
      }
      if (row?.pendingUnit) throw new PintaCausalError('operation-conflict', input.itemId)
      if (!row) return { ok: false }
      if (input.pintaLessonProof && (await this.accountClosed(tx, row.accountId, budget)))
        return { ok: false, reason: 'account-deleting' as const }
      const lessonSeal = lessonAccepted
        ? { ok: true as const, storageRef: lessonAccepted.ticket.storageKey }
        : authorizePintaLessonSeal(toRecord(row, this.selection), {
            ...input,
            audience: this.audience,
            otherProof: Boolean(input.studioProof || input.paletteProof),
          })
      if (!lessonSeal.ok) return lessonSeal
      if (
        lessonAccepted &&
        (!this.sameLessonPending(row, lessonAccepted) ||
          input.verifiedFormatVersion !== lessonAccepted.request.formatVersion)
      )
        throw new LearningConflictError()
      if (!studioProof && hasStudioSealedStorage(row)) throw new StudioStorageProtocolError()
      if (accepted && (!row || !this.sameNumberedPending(row, accepted.ticket)))
        throw new LearningConflictError()
      // Retry de um 200 perdido: a revisão pedida JÁ é a corrente. Idempotente — MESMO com
      // outra reserva em voo (`pending_revision` de outra aba): dizer 409 aqui faria o BFF
      // tratar a revisão corrente como "recusada" e apagar o blob VIVO do R2.
      if (row.revision === input.revision && row.storageRef) {
        if (isStudioFormatTool(input.tool) && input.verifiedFormatVersion !== row.formatVersion)
          return { ok: false, reason: 'manifest-mismatch' }
        return { ok: true, alreadyCommitted: true, previousStorageRef: null, releasedPartRefs: [] }
      }
      // Só a revisão RESERVADA confirma: um upload velho (ou de outro navegador) não
      // pode virar corrente por cima de uma reserva mais nova.
      if (
        row.pendingRevision !== input.revision ||
        row.pendingBytes === null ||
        row.pendingName === null ||
        row.pendingKind === null ||
        row.pendingItemUpdatedAt === null
      ) {
        return { ok: false }
      }
      const floor = await inventoryFloor(
        tx,
        input.userId,
        this.audience,
        input.tool,
        this.selection,
        budget,
      )
      if (!proof && (reservedReader(row) ?? row.pendingFormatVersion ?? 1) < floor) {
        await budget()
        await tx
          .update(this.selection.tables.creations)
          .set({ ...clearPending(), pendingStudioSeal: null })
          .where(whereItem(input.userId, input.tool, input.itemId, this.audience, this.selection))
        return { ok: false, reason: 'client-outdated', requiredVersion: floor }
      }
      const usage = await usageWith(tx, input.userId, this.audience, this.selection, budget)
      const committedAlive = row.deletedAt === null && row.storageRef !== null
      const currentBytes = committedAlive ? row.bytes : 0
      const overBytes =
        usage.totalBytes - currentBytes + row.pendingBytes > input.limits.maxTotalBytes
      const currentIdentity = classifyPintaPaletteLibraryCreation(row)
      const pendingIdentity = classifyPintaPaletteLibraryCreation({
        tool: row.tool,
        itemId: row.itemId,
        kind: row.pendingKind,
      })
      const invalidIdentity =
        pendingIdentity === 'invalid-partial' ||
        (currentIdentity !== pendingIdentity &&
          (currentIdentity === 'palette-library' || pendingIdentity === 'palette-library'))
      if (invalidIdentity) {
        await budget()
        await tx
          .update(this.selection.tables.creations)
          .set({ ...clearPending(), pendingStudioSeal: null })
          .where(whereItem(input.userId, input.tool, input.itemId, this.audience, this.selection))
        return { ok: false, reason: 'palette-library-identity' }
      }
      const currentItemCount = committedAlive && currentIdentity !== 'palette-library' ? 1 : 0
      const nextItemCount = pendingIdentity === 'palette-library' ? 0 : 1
      const overItems =
        usage.countByTool[input.tool] - currentItemCount + nextItemCount >
        input.limits.maxItemsPerTool
      if (overBytes || overItems) {
        // A reserva recusada por quota MORRE aqui: o BFF apaga o blob dela do R2, então
        // um `commit(N)` que chegasse depois de a criança abrir espaço promoveria uma chave
        // inexistente. Limpa o pendente — o cliente reserva de novo (revisão nova).
        await budget()
        await tx
          .update(this.selection.tables.creations)
          .set({ ...clearPending(), pendingStudioSeal: null })
          .where(whereItem(input.userId, input.tool, input.itemId, this.audience, this.selection))
        return { ok: false, reason: overBytes ? 'total-bytes' : 'items-per-tool' }
      }
      // PARTES: as que a reserva exigia e o item ainda não tinha precisam ter sido PUTadas
      // (o cliente confirma em `uploadedParts`; o BFF confere no R2 best-effort). A reserva
      // NÃO morre: um retry honesto pode passar.
      const formatVersion = row.pendingFormatVersion ?? 1
      if (
        isStudioFormatTool(input.tool) &&
        (studioProof?.receipt.requirements.projectFormat ?? input.verifiedFormatVersion) !==
          formatVersion
      )
        return { ok: false, reason: 'manifest-mismatch' }
      // Defesa contra reservas legadas de um deploy misto; o corpo do commit não escolhe formato.
      const requiredVersion = Math.max(
        row.formatVersion,
        isStudioFormatTool(input.tool) ? STUDIO_PROJECT_FORMAT_VERSION : 1,
      )
      if (formatVersion < requiredVersion) {
        await budget()
        await tx
          .update(this.selection.tables.creations)
          .set({ ...clearPending(), pendingStudioSeal: null })
          .where(whereItem(input.userId, input.tool, input.itemId, this.audience, this.selection))
        return { ok: false, reason: 'client-outdated', requiredVersion }
      }
      const committed =
        row.deletedAt === null && row.storageRef ? confirmedParts(row, this.selection).parts : []
      const committedSet = new Set(committed.map((part) => part.hash))
      const pendingParts = studioProof
        ? proveStudioSealedParts(studioProof)
        : sanitizeParts(row.pendingParts)
      if (
        input.verifiedPartHashes &&
        (input.verifiedPartHashes.length !== pendingParts.length ||
          pendingParts.some((part) => !input.verifiedPartHashes?.includes(part.hash)))
      )
        return { ok: false, reason: 'manifest-mismatch' }
      const uploaded = new Set(
        numberedProof ? numberedProof.parts.map((p) => p.hash) : (input.uploadedParts ?? []),
      )
      const missing = pendingParts
        .filter((part) => !committedSet.has(part.hash) && !uploaded.has(part.hash))
        .map((part) => part.hash)
      if (!studioProof && missing.length > 0)
        return { ok: false, reason: 'parts-missing', hashes: missing }
      const storageRef =
        studioProof && studioOwner
          ? creationProtocolObjectKey(
              this.selection,
              studioSealedBlobKey(studioOwner, studioProof.ticket.nonce, 'sealed'),
            )
          : proof && actor
            ? creationProtocolObjectKey(
                this.selection,
                pintaPaletteBlobKey(actor, proof.ticket, 'sealed'),
              )
            : lessonSeal.storageRef
      if (this.selection.kind === 'canonical' && !lessonOrigin) {
        const tool = input.tool
        if (tool !== 'pinta' && tool !== 'studio' && tool !== 'molda')
          throw new LearningConflictError()
        const locator = {
          userId: input.userId,
          audience: this.audience,
          itemId: input.itemId,
          tool: input.tool,
        }
        const objectKeys = [
          storageRef,
          ...pendingParts.map((part) =>
            creationProtocolObjectKey(this.selection, resolveCreationPartKey(locator, part)),
          ),
        ]
        await assertCanonicalCreationObjectsPromotable(tx, {
          identity: this.selection.identity,
          tool,
          objectKeys,
          beforeSql: budget,
        })
      }
      if (lessonOrigin && lessonAccepted)
        await assertLessonCreationObjectsPromotable(
          tx,
          lessonOrigin.context,
          lessonAccepted.ticket,
          budget,
          'update',
        )
      if (
        this.selection.kind === 'canonical' &&
        this.scope.kind === 'subject' &&
        this.scope.canonical &&
        !lessonOrigin &&
        !actor &&
        (input.tool === 'studio' || input.tool === 'pinta' || input.tool === 'molda')
      ) {
        await recordPedagogicalCreationEvent(
          tx,
          this.scope.qualified,
          {
            tool: input.tool,
            itemId: input.itemId,
            revision: input.revision,
            at: input.now,
            documentVersion: formatVersion,
            source: 'native_commit',
            content: input.pedagogicalContent,
            firstProjectSave: row.storageRef !== null ? false : input.revision === 1 ? true : null,
          },
          budget,
        )
      }
      const publish = tx
        .update(this.selection.tables.creations)
        .set({
          revision: input.revision,
          causalManifest: null,
          causalSha256: null,
          layoutRevision: null,
          backfillTicket: null,
          formatVersion,
          storageRef,
          ...(proof ? { paletteWriteReceipt: { ticket: proof.ticket, sha256: proof.sha256 } } : {}),
          ...(studioProof
            ? { studioSealReceipt: studioProof.receipt, studioSealProofSha256: studioProofSha256 }
            : {}),
          bytes: row.pendingBytes,
          name: row.pendingName,
          kind: row.pendingKind,
          itemUpdatedAt: row.pendingItemUpdatedAt,
          thumb: row.pendingThumb,
          parts: pendingParts,
          contentFingerprint: row.pendingContentFingerprint,
          ...clearPending(),
          pendingStudioSeal: null,
          // Item na lixeira que voltou a ser editado ressuscita — AGORA, com o blob no lugar.
          deletedAt: null,
          syncedAt: input.now,
        })
        .where(whereItem(input.userId, input.tool, input.itemId, this.audience, this.selection))
      const previous = row.storageRef && row.storageRef !== storageRef ? row.storageRef : null
      if (studioProof && studioOwner) {
        const generation = studioAuthority ?? randomUUID()
        await publishStudioGeneration(tx, studioOwner, generation, this.selection, budget)
        await budget()
        const [published] = await publish.returning()
        if (!published) throw new StudioSealedWriteError('ticket-invalid')
        await retireStudioRevision(
          tx,
          studioOwner,
          { storageRef: previous, revision: row.revision, parts: committed },
          pendingParts,
          input.now,
          this.selection,
          budget,
        )
        return {
          ok: true,
          alreadyCommitted: false,
          previousStorageRef: null,
          releasedPartRefs: [],
          studioSeal: {
            studioHead: studioHead(published, generation),
            item: toSummary(published),
            studioSealReceipt: studioProof.receipt,
          },
        }
      }
      if (actor) {
        const generation = authority ?? randomUUID()
        await publishPaletteGeneration(tx, actor, generation, this.selection, budget)
        await budget()
        const [published] = await publish.returning()
        if (!published) throw new PintaPaletteWriteError('ticket-invalid')
        await retirePintaPointer(
          tx,
          actor,
          input.itemId,
          row.revision,
          previous,
          input.now,
          this.selection,
          budget,
        )
        return {
          ok: true,
          alreadyCommitted: false,
          previousStorageRef: null,
          releasedPartRefs: [],
          paletteHead: paletteHead(published, generation),
          paletteItem: toSummary(published),
        }
      }
      await budget()
      let numberedPublished: Row | undefined
      if (accepted || lessonAccepted) [numberedPublished] = await publish.returning()
      else await publish
      if (accepted && !numberedPublished) throw new LearningConflictError()
      if (lessonAccepted) {
        if (!lessonOrigin || !lessonProofHash || !numberedPublished)
          throw new LearningConflictError()
        await finishLessonCreationIntent(
          tx,
          lessonOrigin.context,
          lessonAccepted,
          lessonProofHash,
          toSummary(numberedPublished),
          budget,
        )
      }
      const numberedAck =
        accepted && numberedProof && numberedPublished
          ? await finishNumberedIntent(
              tx,
              this.numberedContext(),
              accepted.ticket,
              accepted.ticketHash,
              numberedProof,
              toSummary(numberedPublished),
              budget,
            )
          : null
      const nextFloor = pintaInventoryFloor(input.tool, row.pendingKind, formatVersion)
      if (nextFloor > floor)
        await raiseInventoryFloor(tx, row, this.audience, nextFloor, this.selection, budget)
      if (this.selection.kind === 'canonical' && lessonOrigin) {
        const locator = {
            userId: input.userId,
            tool: input.tool,
            itemId: input.itemId,
            audience: this.audience,
          },
          partKey = (part: CreationPartRef) =>
            creationProtocolObjectKey(this.selection, resolveCreationPartKey(locator, part))
        await retireLessonCreationReferences(
          tx,
          lessonOrigin.context,
          [...(previous ? [previous] : []), ...committed.map(partKey)],
          [storageRef, ...pendingParts.map(partKey)],
          input.now,
          budget,
        )
        return { ok: true, alreadyCommitted: false, previousStorageRef: null, releasedPartRefs: [] }
      }
      if (this.selection.kind === 'canonical') {
        const tool = input.tool
        if (tool !== 'pinta' && tool !== 'studio' && tool !== 'molda')
          throw new LearningConflictError()
        await retireCanonicalCreationReferences(
          tx,
          this.selection.identity,
          {
            tool,
            itemId: input.itemId,
            previousStorageRef: previous,
            previousParts: committed,
            retainedStorageRef: storageRef,
            retainedParts: pendingParts,
            at: input.now,
          },
          budget,
        )
        return {
          ok: true,
          alreadyCommitted: false,
          previousStorageRef: null,
          releasedPartRefs: [],
          ...(numberedAck ? { numberedAck, numberedItem: numberedAckItem(numberedAck) } : {}),
        }
      }
      const nextSet = new Set(pendingParts.map((part) => part.hash))
      return {
        ok: true,
        alreadyCommitted: false,
        previousStorageRef: previous,
        releasedPartRefs: committed.filter((part) => !nextSet.has(part.hash)),
      }
    })
  }

  async softDelete(
    userId: string,
    tool: CreationTool,
    itemId: string,
    baseRevision: number,
    now: Date,
    maxFormatVersion = 1,
    paletteWrite?: PintaPaletteBase & { accountId: string | null },
    studioSeal?: StudioSealedBase & { accountId: string | null },
  ): ReturnType<CreationsRepository['softDelete']> {
    this.assertCanonicalTool(tool, itemId)
    if (
      this.scope.kind === 'subject' &&
      !this.scope.canonical &&
      this.scope.ownedLesson &&
      this.scope.ownedLesson.selection.operation !== 'remove_own'
    )
      throw new LearningConflictError()
    const lessonOrigin = this.lessonOrigin()
    if (lessonOrigin && lessonOrigin.context.selection.operation !== 'remove_own')
      throw new LearningConflictError()
    this.coordinates(userId)
    return this.write(async (tx, budget) => {
      if (tool === 'pinta' || tool === 'studio') {
        await budget()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${userId}`}, 0))`,
        )
      }
      await budget()
      await assertIndividualPinta(tx, userId, this.audience, tool, itemId, this.selection)
      const floor = await inventoryFloor(tx, userId, this.audience, tool, this.selection, budget)
      await budget()
      const [row] = await tx
        .select({
          storageRef: this.selection.tables.creations.storageRef,
          id: this.selection.tables.creations.id,
          parts: this.selection.tables.creations.parts,
          accountId: this.selection.tables.creations.accountId,
          pendingUnit: this.selection.tables.creations.pendingUnit,
          revision: this.selection.tables.creations.revision,
          deletedAt: this.selection.tables.creations.deletedAt,
          formatVersion: this.selection.tables.creations.formatVersion,
          pendingFormatVersion: this.selection.tables.creations.pendingFormatVersion,
          pendingRevision: this.selection.tables.creations.pendingRevision,
          pendingPaletteWrite: this.selection.tables.creations.pendingPaletteWrite,
          studioSealReceipt: this.selection.tables.creations.studioSealReceipt,
          pendingStudioSeal: this.selection.tables.creations.pendingStudioSeal,
          bytes: this.selection.tables.creations.bytes,
        })
        .from(this.selection.tables.creations)
        .where(whereItem(userId, tool, itemId, this.audience, this.selection))
        .limit(1)
        .for('update')
      const reservedPalette = tool === PALETTE_LIBRARY_TOOL && itemId === PALETTE_LIBRARY_ITEM_ID
      const owner = { userId, audience: this.audience } as const
      const studioScope = { ...owner, itemId }
      const studioOwner = studioSeal
        ? { ...this.storageViewer(userId, studioSeal.accountId), itemId }
        : undefined
      const studioAuthority =
        tool === 'studio'
          ? await studioGeneration(tx, studioOwner ?? studioScope, this.selection, budget)
          : null
      const observedStudio = tool === 'studio' ? studioHead(row, studioAuthority) : undefined
      if (studioSeal && studioOwner) {
        if (
          !observedStudio ||
          (row && row.accountId !== studioOwner.accountId) ||
          (row && hasStudioSealedStorage(row) && !observedStudio.adopted)
        )
          throw new StudioSealedWriteError('ticket-invalid')
        await this.studioAccount(tx, studioOwner.accountId, budget)
        checkStudioBase(observedStudio, baseRevision, studioSeal.baseGeneration)
        if (!row || (!observedStudio.exists && row.pendingRevision === null)) {
          return {
            ok: true,
            deleted: false,
            storageRef: null,
            partRefs: [],
            revision: 0,
            studioHead: observedStudio,
          }
        }
        await authorizeStudioTransaction(tx, budget)
      } else {
        if (observedStudio) requireLegacyStudioWriter(observedStudio, row?.pendingStudioSeal, now)
        if (row && hasStudioSealedStorage(row)) throw new StudioStorageProtocolError()
      }
      const authority = reservedPalette
        ? await paletteGeneration(tx, owner, this.selection, budget)
        : null
      const observed = reservedPalette ? paletteHead(row, authority) : undefined
      const actor = paletteWrite ? { ...owner, accountId: paletteWrite.accountId } : undefined
      if (paletteWrite && actor) {
        if (!observed || (row && row.accountId !== actor.accountId))
          throw new PintaPaletteWriteError('ticket-invalid')
        await this.paletteAccount(tx, actor.accountId, budget)
        checkPaletteBase(observed, baseRevision, paletteWrite.baseGeneration)
        if (!row || (!observed.exists && row.pendingRevision === null))
          return {
            ok: true,
            deleted: false,
            storageRef: null,
            partRefs: [],
            revision: 0,
            paletteHead: observed,
          }
        await authorizePaletteTransaction(tx, budget)
      } else if (observed) {
        requireLegacyPaletteWriter(observed, row?.pendingPaletteWrite, now)
      }
      if (!row) {
        return baseRevision === 0
          ? { ok: true, deleted: false, storageRef: null, partRefs: [], revision: 0 }
          : { ok: false, reason: 'stale-base', currentRevision: 0 }
      }
      if (row.pendingUnit) {
        const expired = await expirePintaUnits(
          tx,
          { userId, accountId: row.accountId, audience: this.audience },
          now,
          true,
          this.selection,
          budget,
        )
        if (!expired.includes(row.pendingUnit))
          throw new PintaCausalError('operation-conflict', itemId)
        row.pendingFormatVersion = null
        row.pendingRevision = null
      }
      if (!actor && !studioOwner && baseRevision !== row.revision) {
        return { ok: false, reason: 'stale-base', currentRevision: row.revision }
      }
      const requiredVersion = Math.max(floor, row.formatVersion, row.pendingFormatVersion ?? 1)
      if (!actor && maxFormatVersion < requiredVersion) {
        return { ok: false, reason: 'client-outdated', requiredVersion }
      }
      if (row.deletedAt !== null && row.pendingRevision === null) {
        return { ok: true, deleted: false, storageRef: null, partRefs: [], revision: row.revision }
      }
      const confirmedStudio =
        studioOwner && row.storageRef
          ? confirmedParts({ ...row, ...studioOwner, tool }, this.selection)
          : undefined
      await budget()
      await tx
        .update(this.selection.tables.creations)
        .set({
          deletedAt: row.deletedAt ?? now,
          causalManifest: null,
          causalSha256: null,
          layoutRevision: null,
          backfillTicket: null,
          ...(actor ? { paletteWriteReceipt: null } : {}),
          ...(studioOwner ? { studioSealReceipt: null, studioSealProofSha256: null } : {}),
          // Cancela a reserva em voo (o commit dela cai em 409); o contador NÃO volta.
          ...clearPending(),
          pendingStudioSeal: null,
          // O blob (e as partes) saem da linha — e do R2, pelo BFF: apagado não ocupa espaço
          // fora da quota.
          storageRef: null,
          parts: [],
          bytes: 0,
          thumb: null,
          syncedAt: now,
        })
        .where(whereItem(userId, tool, itemId, this.audience, this.selection))
      if (studioOwner) {
        const generation = randomUUID()
        await publishStudioGeneration(tx, studioOwner, generation, this.selection, budget)
        await retireStudioRevision(
          tx,
          studioOwner,
          { ...row, parts: confirmedStudio?.parts ?? [] },
          [],
          now,
          this.selection,
          budget,
        )
        return {
          ok: true,
          deleted: row.deletedAt === null && row.storageRef !== null,
          storageRef: null,
          partRefs: [],
          revision: 0,
          studioHead: studioHead(undefined, generation),
        }
      }
      if (actor) {
        const generation = randomUUID()
        await publishPaletteGeneration(tx, actor, generation, this.selection, budget)
        await retirePintaPointer(
          tx,
          actor,
          itemId,
          row.revision,
          row.storageRef,
          now,
          this.selection,
          budget,
        )
        return {
          ok: true,
          deleted: row.deletedAt === null && row.storageRef !== null,
          storageRef: null,
          partRefs: [],
          revision: 0,
          paletteHead: paletteHead(undefined, generation),
        }
      }
      if (this.selection.kind === 'canonical' && lessonOrigin) {
        const locator = { userId, tool, itemId, audience: this.audience }
        await retireLessonCreationReferences(
          tx,
          lessonOrigin.context,
          [
            ...(row.storageRef ? [row.storageRef] : []),
            ...sanitizeParts(row.parts).map((part) =>
              creationProtocolObjectKey(this.selection, resolveCreationPartKey(locator, part)),
            ),
          ],
          [],
          now,
          budget,
        )
        return {
          ok: true,
          deleted: row.deletedAt === null,
          storageRef: null,
          partRefs: [],
          revision: row.revision,
        }
      }
      if (this.selection.kind === 'canonical') {
        if (tool !== 'pinta' && tool !== 'studio' && tool !== 'molda')
          throw new LearningConflictError()
        await retireCanonicalCreationReferences(
          tx,
          this.selection.identity,
          {
            tool,
            itemId,
            previousStorageRef: row.storageRef,
            previousParts: sanitizeParts(row.parts),
            retainedParts: [],
            at: now,
          },
          budget,
        )
        return {
          ok: true,
          deleted: row.deletedAt === null,
          storageRef: null,
          partRefs: [],
          revision: row.revision,
        }
      }
      return {
        ok: true,
        deleted: row.deletedAt === null,
        storageRef: row.storageRef,
        partRefs: sanitizeParts(row.parts),
        revision: row.revision,
      }
    })
  }
}

export class DrizzleCreationsRepository extends CreationSqlStore {
  constructor(db: Database, audience: CourseAudience = 'kids') {
    super(db, audience, { kind: 'legacy' })
  }
}

/** Primitiva interna. A porta nativa deriva todos os IDs de proprietário da prova atual. */
export function learningCreationStore(
  db: Database,
  input: LearningStorageContext,
  clock: () => Date,
): Pick<
  DrizzleCreationsRepository,
  | 'listPage'
  | 'get'
  | 'usage'
  | 'reserveUpload'
  | 'commit'
  | 'softDelete'
  | 'getPaletteHead'
  | 'getPaletteTicket'
  | 'getStudioSealHead'
  | 'getStudioSealTicket'
  | 'getNumberedIntent'
> {
  const context = LearningStorageContextSchema.parse(input)
  assertLearningCreationWindow(context)
  return new CreationSqlStore(db, learningAudience(learningStorageIdentity(context).kind), {
    kind: 'subject',
    context,
    clock,
  })
}

/** Regular own authority, original SQL budget, same physical legacy engine/keys/quota. */
export function currentOwnedLessonCreationStore(
  db: Database,
  input: LearningCreationContext | AuthorizedLessonCreationContext,
  clock: () => Date,
): CreationsRepository {
  const lesson = input instanceof AuthorizedLessonCreationContext ? input : undefined,
    qualified = lesson ? lesson.creationContext(lesson.selection.operation) : input
  if (!(qualified instanceof LearningCreationContext) || qualified.adultSelfAccountId === null)
    throw new LearningIdentityUnavailableError()
  qualified.assertCurrent()
  const context = qualified.accountSessionStorage
  if (context.kind === 'learner_profile') throw new LearningIdentityUnavailableError()
  return new CreationSqlStore(db, learningAudience(qualified.identity.kind), {
    kind: 'subject',
    context,
    clock,
    qualified,
    ...(lesson ? { ownedLesson: lesson } : {}),
  })
}

/** Store físico novo: sem fallback para a fonte ou reaproveitamento de um endereço antigo. */
export function canonicalLearningCreationStore(
  db: Database,
  input: LearningCreationContext,
  clock: () => Date,
): ReturnType<typeof learningCreationStore> {
  if (!(input instanceof LearningCreationContext)) throw new LearningIdentityUnavailableError()
  input.assertCurrent()
  const context = input.storage
  assertLearningCreationWindow(context)
  return new CreationSqlStore(db, learningAudience(input.identity.kind), {
    kind: 'subject',
    context,
    clock,
    canonical: true,
    qualified: input,
    origin: new FreeToolCreationStoreOrigin(input),
  })
}

/** Nominal curriculum origin, separate from the FREE factory and all historical writers. */
export function canonicalLessonCreationStore(
  db: Database,
  input: AuthorizedLessonCreationContext,
  clock: () => Date,
  protocol?: { request: LessonCreationRequest } | { proof: LessonCreationProof },
): Pick<
  CreationSqlStore,
  'listPage' | 'get' | 'usage' | 'reserveUpload' | 'commit' | 'softDelete' | 'getLessonIntent'
> {
  if (!(input instanceof AuthorizedLessonCreationContext))
    throw new LearningIdentityUnavailableError()
  const origin = new LessonCreationStoreOrigin(input, protocol),
    qualified = input.creationContext(input.selection.operation),
    context = qualified.storage
  return new CreationSqlStore(db, learningAudience(qualified.identity.kind), {
    kind: 'subject',
    context,
    clock,
    canonical: true,
    qualified,
    origin,
  })
}

/**
 * Resolve as partes pedidas contra as que o item já tem: as conhecidas levam os bytes do
 * servidor (o declarado é ignorado); as faltantes precisam de `bytes` declarados.
 * Hashes repetidos contam uma vez.
 */
export function resolveParts(
  requested: ReadonlyArray<{ hash: string; bytes?: number }>,
  committed: ReadonlyMap<string, CreationPartRef>,
  revision: number,
): { all: CreationPartRef[]; missing: CreationPartRef[]; unsized: string[] } {
  const all: CreationPartRef[] = []
  const missing: CreationPartRef[] = []
  const unsized: string[] = []
  const seen = new Set<string>()
  for (const part of requested) {
    if (seen.has(part.hash)) continue
    seen.add(part.hash)
    const known = committed.get(part.hash)
    if (known !== undefined) {
      // Conhecida: bytes e CHAVE (rev) são os do servidor — o declarado é ignorado.
      all.push({ ...known })
      continue
    }
    if (part.bytes === undefined) {
      unsized.push(part.hash)
      continue
    }
    // Faltante: sobe nesta reserva, com a chave desta revisão.
    all.push({ hash: part.hash, bytes: part.bytes, rev: revision })
    missing.push({ hash: part.hash, bytes: part.bytes, rev: revision })
  }
  return { all, missing, unsized }
}

/**
 * Uso do perfil: só itens vivos e JÁ CONFIRMADOS (reserva sem upload não ocupa vaga nem byte).
 * A biblioteca de paletas do Pinta (kind `palette-library`, item especial do canal) fica FORA da
 * CONTAGEM de itens — não é desenho e não pode ocupar vaga do teto por ferramenta (alinha com o
 * cartão do admin em tool-usage.repository). Os BYTES dela CONTAM: `totalBytes` é o retrato do
 * que ocupa o R2, e a aritmética `totalBytes - currentBytes + novos` assume a própria linha
 * dentro do total.
 */
export async function usageWith(
  db: Pick<Database, 'select'>,
  userId: string,
  audience: CourseAudience,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
  budget: LearningStorageSqlBudget = async () => {},
): Promise<CreationUsage> {
  const creations = selection.tables.creations
  await budget()
  const rows = await db
    .select({
      tool: creations.tool,
      count: sql<number>`count(*) filter (where not (
        ${creations.tool} = ${PALETTE_LIBRARY_TOOL}
        and ${creations.itemId} = ${PALETTE_LIBRARY_ITEM_ID}
        and ${creations.kind} = ${PALETTE_LIBRARY_KIND}
      ))::int`,
      bytes: sql<number>`coalesce(sum(${creations.bytes}), 0)::bigint`,
    })
    .from(creations)
    .where(
      and(
        eq(creations.userId, userId),
        eq(creations.audience, audience),
        aliveCommittedCreations(selection),
      ),
    )
    .groupBy(creations.tool)
  const countByTool = emptyCountByTool()
  let totalBytes = 0
  for (const row of rows) {
    countByTool[row.tool] = Number(row.count)
    totalBytes += Number(row.bytes)
  }
  return { totalBytes, countByTool }
}
