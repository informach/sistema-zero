import { randomUUID } from 'node:crypto'
import {
  ACTIVITY_AUTHORING_PAGE_LIMIT,
  ActivityAuthoringActivitiesPageSchema,
  ActivityAuthoringLibrariesPageSchema,
  ActivityAuthoringMaterialsPageSchema,
  type ActivityAuthoringQuery,
  type ActivityDraftContent,
  ActivityDraftContentSchema,
  type ActivityDraftView,
  ActivityLibraryActivitySummarySchema,
  type ActivityLibraryCommercialQuery,
  type ActivityLibraryCommercialSearch,
  type ActivityLibraryView,
  type ActivityMaterialBinding,
  type ActivityMaterialRecord,
  type ActivityPreviewView,
  type ActivityPublicationContent,
  ActivityPublicationContentSchema,
  type ActivityPublicationIssue,
  type ActivityRevisionView,
  activityAuthoringCursor,
  activityMaterialBindings,
  type ChangeActivityLibraryStateCommand,
  type CreateActivityDraftCommand,
  type CreateActivityLibraryCommand,
  diagnoseActivityDraft,
  type EditorialCriterionObservation,
  type EditorialReviewView,
  emptyActivityDraftContent,
  type PreviewActivityDraftCommand,
  type PublishActivityDraftCommand,
  parseActivityAuthoringQuery,
  qualifyEditorialReview,
  type RecordEditorialReviewCommand,
  type ReserveActivityMaterialCommand,
  type SaveActivityDraftCommand,
  type UpdateActivityLibraryCommand,
  type WithdrawActivityRevisionCommand,
} from '@sistemazero/core/activity-library'
import { validateGuidePlanningReference } from '@sistemazero/core/pedagogical-guide/planning'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, desc, eq, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm'
import {
  ActivityLibraryConflictError,
  ActivityLibraryNotFoundError,
  ActivityPublicationRefusedError,
} from '../../../domain/activity-library/errors'
import { activityInteractionAuthoringIssues } from '../../../domain/activity-library/interaction-authoring'
import { canonicalJson } from '../../../domain/shared/stable-json'
import {
  isStagingPublicationEnvironment,
  type StagingPublicationEnvironment,
} from '../../../domain/shared/staging-publication-environment'
import { readCommercialActivityLibraries } from './activity-library-commercial-directory'
import { searchCommercialActivityLibraries } from './activity-library-commercial-search'
import type { Database } from './db'
import {
  lockEditorialTargets,
  withEditorialPublicationInTransaction,
} from './editorial-publication-transaction'
import {
  activities,
  activityDraftAuthors,
  activityDrafts,
  activityEditorialReviews,
  activityLibraries,
  activityLibraryOperations,
  activityMaterials,
  activityPreviews,
  activityRevisions,
  activityRevisionWithdrawals,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * Biblioteca vendável: publicada e com ao menos uma atividade vigente. É a mesma régua do
 * diretório da venda e da entrega comercial (o id que o funil recebe é o que a entrega aceita).
 */
export const publishableLibrary = and(
  eq(activityLibraries.state, 'published'),
  sql`exists (select 1 from ${activities} where ${activities.libraryId} = ${activityLibraries.id} and ${activities.currentRevisionId} is not null)`,
)

/**
 * Na entrega, trava as bibliotecas em UPDATE, na ordem da autoria (biblioteca → atividade).
 * Assim arquivamento e retirada/publicação de atividade (SHARE da biblioteca) não cruzam a entrega.
 * A elegibilidade é relida em outra instrução READ COMMITTED: uma retirada que terminou durante
 * a espera pode ter mudado somente a atividade, sem atualizar a linha da biblioteca.
 * A autoria nunca toma locks do ledger de direitos, então não há ciclo com os callers da entrega.
 */
export async function lockPublishableActivityLibraries(
  tx: Transaction,
  libraryIds: readonly string[],
): Promise<ReadonlySet<string>> {
  const ids = [...new Set(libraryIds.map((id) => id.toLowerCase()))].sort()
  if (ids.length === 0) return new Set()
  await tx
    .select({ id: activityLibraries.id })
    .from(activityLibraries)
    .where(inArray(activityLibraries.id, ids))
    .orderBy(asc(activityLibraries.id))
    .for('update')
  const rows = await tx
    .select({ id: activityLibraries.id })
    .from(activityLibraries)
    .where(and(inArray(activityLibraries.id, ids), publishableLibrary))
  return new Set(rows.map((row) => row.id.toLowerCase()))
}
type Executor = Database | Transaction
type LibraryRow = typeof activityLibraries.$inferSelect
type RevisionRow = typeof activityRevisions.$inferSelect
type WithdrawalRow = typeof activityRevisionWithdrawals.$inferSelect
type MaterialRow = typeof activityMaterials.$inferSelect

/** Reserva de material vale uma hora: o envio ao R2 e a conferência do hash cabem nela. */
export const ACTIVITY_MATERIAL_RESERVATION_MS = 60 * 60 * 1000
const LIST_LIMIT = 200

// A fila editorial inclui inéditos em trabalho e toda publicação vigente.
// Arquivar um rascunho retirado preserva o acesso direto ao histórico por ID.
const inEditorialList = or(
  eq(activityDrafts.state, 'active'),
  isNotNull(activities.currentRevisionId),
)

const contentHash = (value: unknown) => sha256Hex(canonicalJson(value))
const iso = (value: Date) => value.toISOString()
const refused = (
  code: ActivityPublicationIssue['code'],
  message: string,
  issues: readonly ActivityPublicationIssue[] = [],
) => new ActivityPublicationRefusedError(code, message, issues)
const versionConflict = () =>
  refused('VERSION_CONFLICT', 'Outra pessoa mudou isto agora. Recarregue e tente de novo.')

/** Material conferido na prévia e congelado na revisão (sem URL: o arquivo sai por hash). */
export type ActivityMaterialSnapshot = ActivityMaterialBinding &
  Readonly<{ title: string; mime: string; bytes: number; licenseRef: string; licenseNote: string }>

/** Revisão vigente de uma atividade, como a lista infantil precisa (sem conteúdo). */
export type PublishedActivitySummary = Readonly<{
  activityId: string
  revisionId: string
  number: number
  title: string
  publishedAt: string
}>

export type PinnedActivityRevision = Readonly<{
  revision: ActivityRevisionView
  content: ActivityPublicationContent
  materials: readonly ActivityMaterialSnapshot[]
}>

export type ConfirmActivityMaterial = Readonly<{
  materialId: string
  sha256: string
  mime: string
  bytes: number
}>

/**
 * Persistência da autoria das bibliotecas de atividades (P1-10).
 *
 * - Toda escrita passa pelo ledger `activity_library_operations`: o mesmo `requestId` com o mesmo
 *   comando e o mesmo ator devolve o resultado gravado; qualquer diferença é conflito. Recusas
 *   não entram no ledger (repetir recusa de novo).
 * - Ordem das travas: operação (advisory) → biblioteca → atividade → rascunho. Publicar e retirar
 *   revisão tomam a biblioteca em SHARE; publicar/arquivar a biblioteca a toma em UPDATE.
 * - `activities.current_revision_id` nunca aponta para revisão retirada: retirar a vigente troca
 *   o ponteiro pela substituta (ou `null`) na mesma transação.
 * - Nenhuma revisão é alterada depois de inserida.
 */
export class DrizzleActivityLibraryRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly publicationEnvironment: StagingPublicationEnvironment = {},
  ) {}

  // ── Ledger ─────────────────────────────────────────────────────────────────────────────────

  private async operation<T>(
    input: Readonly<{ requestId: string; kind: string; actorId: string; command: unknown }>,
    run: (tx: Transaction, now: Date) => Promise<T>,
  ): Promise<T> {
    const fingerprint = contentHash({ kind: input.kind, command: input.command })
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`activity-library-op:${input.requestId}`}, 0))`,
      )
      const [previous] = await tx
        .select()
        .from(activityLibraryOperations)
        .where(eq(activityLibraryOperations.requestId, input.requestId))
      if (previous) {
        if (
          previous.kind !== input.kind ||
          previous.actorId !== input.actorId ||
          previous.fingerprint !== fingerprint
        )
          throw new ActivityLibraryConflictError(
            'Este pedido já foi usado para outra operação. Gere um novo e tente de novo.',
          )
        return previous.result as T
      }
      const now = this.clock()
      const result = await run(tx, now)
      await tx.insert(activityLibraryOperations).values({
        requestId: input.requestId,
        kind: input.kind,
        actorId: input.actorId,
        fingerprint,
        result: result as unknown as Record<string, unknown>,
        createdAt: now,
      })
      return result
    })
  }

  // ── Bibliotecas ────────────────────────────────────────────────────────────────────────────

  private async libraryView(db: Executor, row: LibraryRow): Promise<ActivityLibraryView> {
    const [counts] = await db
      .select({
        activityCount: sql<number>`count(*)::int`,
        publishedActivityCount: sql<number>`count(${activities.currentRevisionId})::int`,
      })
      .from(activities)
      .innerJoin(activityDrafts, eq(activityDrafts.activityId, activities.id))
      .where(and(eq(activities.libraryId, row.id), inEditorialList))
    return this.projectLibrary(row, counts)
  }

  private projectLibrary(
    row: LibraryRow,
    counts: { activityCount: number; publishedActivityCount: number } | undefined,
  ): ActivityLibraryView {
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      description: row.description,
      ...(row.learner ? { learner: row.learner } : {}),
      ...(row.trailBadge ? { trailBadge: row.trailBadge } : {}),
      curriculumFramework: row.curriculumFramework,
      state: row.state as ActivityLibraryView['state'],
      version: row.version,
      publishedAt: row.publishedAt ? iso(row.publishedAt) : null,
      publishedActivityCount: counts?.publishedActivityCount ?? 0,
      activityCount: counts?.activityCount ?? 0,
      updatedAt: iso(row.updatedAt),
    }
  }

  private async lockLibrary(tx: Transaction, libraryId: string, mode: 'share' | 'update') {
    const [row] = await tx
      .select()
      .from(activityLibraries)
      .where(eq(activityLibraries.id, libraryId))
      .for(mode)
    if (!row) throw new ActivityLibraryNotFoundError('Não encontramos esta biblioteca.')
    return row
  }

  async listLibraries(input: ActivityAuthoringQuery = { limit: ACTIVITY_AUTHORING_PAGE_LIMIT }) {
    const query = parseActivityAuthoringQuery(input),
      cursor = activityAuthoringCursor(query, 'libraries')
    return this.db.transaction(
      async (tx) => {
        const rows = await tx
          .select({
            row: activityLibraries,
            at: sql<string>`to_char(${activityLibraries.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
          })
          .from(activityLibraries)
          .where(
            cursor
              ? sql`(${activityLibraries.createdAt},${activityLibraries.id})>(${cursor.createdAt}::timestamptz,${cursor.id}::uuid)`
              : undefined,
          )
          .orderBy(asc(activityLibraries.createdAt), asc(activityLibraries.id))
          .limit(query.limit + 1)
        const page = rows.slice(0, query.limit),
          ids = page.map((item) => item.row.id)
        const counts = ids.length
          ? await tx
              .select({
                libraryId: activities.libraryId,
                activityCount: sql<number>`count(*)::int`,
                publishedActivityCount: sql<number>`count(${activities.currentRevisionId})::int`,
              })
              .from(activities)
              .innerJoin(activityDrafts, eq(activityDrafts.activityId, activities.id))
              .where(and(inArray(activities.libraryId, ids), inEditorialList))
              .groupBy(activities.libraryId)
          : []
        const byId = new Map(counts.map((item) => [item.libraryId, item]))
        const last = page.at(-1),
          hasMore = rows.length > query.limit
        return ActivityAuthoringLibrariesPageSchema.parse({
          items: page.map((item) => this.projectLibrary(item.row, byId.get(item.row.id))),
          hasMore,
          nextCursor:
            hasMore && last
              ? { kind: 'libraries', libraryId: null, id: last.row.id, createdAt: last.at }
              : null,
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  async getLibrary(libraryId: string): Promise<ActivityLibraryView> {
    const [row] = await this.db
      .select()
      .from(activityLibraries)
      .where(eq(activityLibraries.id, libraryId))
    if (!row) throw new ActivityLibraryNotFoundError('Não encontramos esta biblioteca.')
    return this.libraryView(this.db, row)
  }

  createLibrary(actorId: string, command: CreateActivityLibraryCommand) {
    return this.operation(
      { requestId: command.requestId, kind: 'library.create', actorId, command },
      async (tx, now) => {
        const [taken] = await tx
          .select({ id: activityLibraries.id })
          .from(activityLibraries)
          .where(eq(activityLibraries.slug, command.slug))
        if (taken)
          throw new ActivityLibraryConflictError(
            'Já existe uma biblioteca com este endereço. Escolha outro.',
          )
        const [row] = await tx
          .insert(activityLibraries)
          .values({
            id: randomUUID(),
            slug: command.slug,
            title: command.title,
            description: command.description,
            learner: command.learner,
            trailBadge: command.trailBadge,
            curriculumFramework: command.curriculumFramework,
            state: 'draft',
            version: 1,
            publishedAt: null,
            createdBy: actorId,
            updatedBy: actorId,
            createdAt: now,
            updatedAt: now,
          })
          .returning()
        return this.libraryView(tx, row as LibraryRow)
      },
    )
  }

  updateLibrary(actorId: string, command: UpdateActivityLibraryCommand) {
    return this.operation(
      { requestId: command.requestId, kind: 'library.update', actorId, command },
      async (tx, now) => {
        const current = await this.lockLibrary(tx, command.libraryId, 'update')
        if (current.version !== command.expectedVersion) throw versionConflict()
        const [row] = await tx
          .update(activityLibraries)
          .set({
            title: command.title,
            description: command.description,
            learner: command.learner,
            trailBadge: command.trailBadge,
            curriculumFramework: command.curriculumFramework,
            version: current.version + 1,
            updatedBy: actorId,
            updatedAt: now,
          })
          .where(eq(activityLibraries.id, current.id))
          .returning()
        return this.libraryView(tx, row as LibraryRow)
      },
    )
  }

  /**
   * Publicar exige pelo menos uma atividade com revisão vigente: só então a venda recebe o id.
   * Arquivar tira da venda nova; quem já tem direito continua lendo as revisões vigentes.
   */
  changeLibraryState(actorId: string, command: ChangeActivityLibraryStateCommand) {
    return this.operation(
      { requestId: command.requestId, kind: 'library.state', actorId, command },
      async (tx, now) => {
        const current = await this.lockLibrary(tx, command.libraryId, 'update')
        if (current.version !== command.expectedVersion) throw versionConflict()
        const target = command.action === 'publish' ? 'published' : 'archived'
        if (current.state === target)
          throw new ActivityLibraryConflictError(
            target === 'published'
              ? 'A biblioteca já está publicada.'
              : 'A biblioteca já está arquivada.',
          )
        if (target === 'published') {
          const [available] = await tx
            .select({ count: sql<number>`count(*)::int` })
            .from(activities)
            .where(
              and(eq(activities.libraryId, current.id), isNotNull(activities.currentRevisionId)),
            )
          if ((available?.count ?? 0) === 0)
            throw refused(
              'LIBRARY_NOT_PUBLISHABLE',
              'Publique pelo menos uma atividade antes de publicar a biblioteca.',
            )
        }
        return withEditorialPublicationInTransaction(
          tx,
          { kind: 'library', id: current.id },
          target === 'published' ? { goingLive: true } : null,
          async () => {
            const [row] = await tx
              .update(activityLibraries)
              .set({
                state: target,
                publishedAt: target === 'published' ? now : current.publishedAt,
                version: current.version + 1,
                updatedBy: actorId,
                updatedAt: now,
              })
              .where(eq(activityLibraries.id, current.id))
              .returning()
            return this.libraryView(tx, row as LibraryRow)
          },
        )
      },
    )
  }

  /** Venda: id da biblioteca publicada com pelo menos uma atividade vigente; senão `null`. */
  async publishedLibraryId(slug: string): Promise<string | null> {
    const [row] = await this.db
      .select({ id: activityLibraries.id })
      .from(activityLibraries)
      .where(and(eq(activityLibraries.slug, slug), publishableLibrary))
    return row?.id ?? null
  }

  commercialDirectory(query: ActivityLibraryCommercialQuery) {
    return readCommercialActivityLibraries(this.db, this.clock, query)
  }
  commercialSearch(query: ActivityLibraryCommercialSearch) {
    return searchCommercialActivityLibraries(this.db, this.clock, query)
  }

  // ── Materiais ──────────────────────────────────────────────────────────────────────────────

  private materialView(row: MaterialRow): ActivityMaterialRecord {
    return {
      id: row.id,
      sha256: row.sha256,
      mime: row.mime,
      bytes: row.bytes,
      audience: row.audience as ActivityMaterialRecord['audience'],
      title: row.title,
      licenseRef: row.licenseRef,
      licenseNote: row.licenseNote,
      state: row.state as ActivityMaterialRecord['state'],
      createdAt: iso(row.createdAt),
      confirmedAt: row.confirmedAt ? iso(row.confirmedAt) : null,
    }
  }

  async listMaterials(input: ActivityAuthoringQuery = { limit: ACTIVITY_AUTHORING_PAGE_LIMIT }) {
    const query = parseActivityAuthoringQuery(input),
      cursor = activityAuthoringCursor(query, 'materials')
    const rows = await this.db
      .select({
        row: activityMaterials,
        at: sql<string>`to_char(${activityMaterials.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(activityMaterials)
      .where(
        cursor
          ? sql`(${activityMaterials.createdAt}<${cursor.createdAt}::timestamptz or (${activityMaterials.createdAt}=${cursor.createdAt}::timestamptz and ${activityMaterials.id}>${cursor.id}::uuid))`
          : undefined,
      )
      .orderBy(desc(activityMaterials.createdAt), asc(activityMaterials.id))
      .limit(query.limit + 1)
    const page = rows.slice(0, query.limit),
      last = page.at(-1),
      hasMore = rows.length > query.limit
    return ActivityAuthoringMaterialsPageSchema.parse({
      items: page.map((item) => this.materialView(item.row)),
      hasMore,
      nextCursor:
        hasMore && last
          ? { kind: 'materials', libraryId: null, id: last.row.id, createdAt: last.at }
          : null,
    })
  }

  /** Nenhum material existe sem licença; o mesmo arquivo (hash) é um registro só. */
  async reserveMaterial(
    actorId: string,
    command: ReserveActivityMaterialCommand,
  ): Promise<ActivityMaterialRecord> {
    const licenseRef = command.licenseRef?.trim() ?? ''
    const licenseNote = command.licenseNote?.trim() ?? ''
    if (!licenseRef || !licenseNote)
      throw refused(
        'ASSET_LICENSE_REQUIRED',
        'Informe a licença e de onde veio o arquivo antes de enviar.',
        [
          {
            code: 'ASSET_LICENSE_REQUIRED',
            path: [licenseRef ? 'licenseNote' : 'licenseRef'],
            message: 'Licença obrigatória.',
          },
        ],
      )
    return this.operation(
      { requestId: command.requestId, kind: 'material.reserve', actorId, command },
      async (tx, now) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`activity-material:${command.sha256}`}, 0))`,
        )
        const [existing] = await tx
          .select()
          .from(activityMaterials)
          .where(eq(activityMaterials.sha256, command.sha256))
        if (existing) {
          if (
            existing.mime !== command.mime ||
            existing.bytes !== command.bytes ||
            existing.audience !== command.audience
          )
            throw new ActivityLibraryConflictError(
              'Este arquivo já foi enviado com outro tipo ou outro público.',
            )
          if (existing.state === 'reserved') {
            const [renewed] = await tx
              .update(activityMaterials)
              .set({ reservedUntil: new Date(now.getTime() + ACTIVITY_MATERIAL_RESERVATION_MS) })
              .where(eq(activityMaterials.id, existing.id))
              .returning()
            return this.materialView(renewed as MaterialRow)
          }
          return this.materialView(existing)
        }
        const [row] = await tx
          .insert(activityMaterials)
          .values({
            id: randomUUID(),
            sha256: command.sha256,
            mime: command.mime,
            bytes: command.bytes,
            audience: command.audience,
            title: command.title,
            licenseRef,
            licenseNote,
            state: 'reserved',
            createdBy: actorId,
            createdAt: now,
            reservedUntil: new Date(now.getTime() + ACTIVITY_MATERIAL_RESERVATION_MS),
            confirmedAt: null,
          })
          .returning()
        return this.materialView(row as MaterialRow)
      },
    )
  }

  /**
   * Chamado pelo BFF do Admin depois de reler o objeto e conferir o SHA-256 (rota interna HMAC).
   * Repetir com os mesmos fatos devolve o registro confirmado.
   */
  async confirmMaterial(input: ConfirmActivityMaterial): Promise<ActivityMaterialRecord> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(activityMaterials)
        .where(eq(activityMaterials.id, input.materialId))
        .for('update')
      if (!row) throw new ActivityLibraryNotFoundError('Não encontramos este material.')
      if (row.sha256 !== input.sha256 || row.mime !== input.mime || row.bytes !== input.bytes)
        throw refused('MATERIAL_UNVERIFIED', 'O arquivo enviado não confere com o reservado.')
      if (row.state === 'confirmed') return this.materialView(row)
      const now = this.clock()
      if (row.reservedUntil.getTime() < now.getTime())
        throw new ActivityLibraryConflictError('A reserva deste arquivo venceu. Envie de novo.')
      const [confirmed] = await tx
        .update(activityMaterials)
        .set({ state: 'confirmed', confirmedAt: now })
        .where(eq(activityMaterials.id, row.id))
        .returning()
      return this.materialView(confirmed as MaterialRow)
    })
  }

  // ── Rascunhos ──────────────────────────────────────────────────────────────────────────────

  private async draftView(
    db: Executor,
    draft: typeof activityDrafts.$inferSelect,
  ): Promise<ActivityDraftView> {
    const [activity] = await db
      .select({ libraryId: activities.libraryId })
      .from(activities)
      .where(eq(activities.id, draft.activityId))
    return {
      id: draft.id,
      activityId: draft.activityId,
      libraryId: activity?.libraryId as string,
      version: draft.version,
      content: ActivityDraftContentSchema.parse(draft.content),
      state: draft.state as ActivityDraftView['state'],
      updatedAt: iso(draft.updatedAt),
    }
  }

  private activitySummaryQuery(db: Executor) {
    return db
      .select({
        activityId: activities.id,
        libraryId: activities.libraryId,
        draftId: activityDrafts.id,
        draftVersion: activityDrafts.version,
        title: sql<string>`${activityDrafts.content}->>'title'`,
        currentRevisionId: activities.currentRevisionId,
        currentRevisionNumber: activityRevisions.number,
        updatedAt: activities.updatedAt,
        at: sql<string>`to_char(${activities.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(activities)
      .innerJoin(activityDrafts, eq(activityDrafts.activityId, activities.id))
      .leftJoin(activityRevisions, eq(activityRevisions.id, activities.currentRevisionId))
  }
  async listActivities(
    libraryId: string,
    input: ActivityAuthoringQuery = { limit: ACTIVITY_AUTHORING_PAGE_LIMIT },
  ) {
    const query = parseActivityAuthoringQuery(input),
      cursor = activityAuthoringCursor(query, 'activities', libraryId)
    const rows = await this.activitySummaryQuery(this.db)
      .where(
        and(
          eq(activities.libraryId, libraryId),
          inEditorialList,
          cursor
            ? sql`(${activities.createdAt},${activities.id})>(${cursor.createdAt}::timestamptz,${cursor.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(asc(activities.createdAt), asc(activities.id))
      .limit(query.limit + 1)
    const page = rows.slice(0, query.limit),
      last = page.at(-1),
      hasMore = rows.length > query.limit
    return ActivityAuthoringActivitiesPageSchema.parse({
      items: page.map(({ at: _at, ...row }) => ({ ...row, updatedAt: iso(row.updatedAt) })),
      hasMore,
      nextCursor:
        hasMore && last
          ? { kind: 'activities', libraryId, id: last.activityId, createdAt: last.at }
          : null,
    })
  }
  async getActivitySummary(libraryId: string, activityId: string) {
    const [row] = await this.activitySummaryQuery(this.db)
      .where(and(eq(activities.libraryId, libraryId), eq(activities.id, activityId)))
      .limit(1)
    if (!row)
      throw new ActivityLibraryNotFoundError('Não encontramos esta atividade nesta biblioteca.')
    const { at: _at, ...summary } = row
    return ActivityLibraryActivitySummarySchema.parse({
      ...summary,
      updatedAt: iso(summary.updatedAt),
    })
  }

  async getDraft(draftId: string): Promise<ActivityDraftView> {
    const [draft] = await this.db
      .select()
      .from(activityDrafts)
      .where(eq(activityDrafts.id, draftId))
    if (!draft) throw new ActivityLibraryNotFoundError('Não encontramos este rascunho.')
    return this.draftView(this.db, draft)
  }

  createDraft(actorId: string, command: CreateActivityDraftCommand) {
    return this.operation(
      { requestId: command.requestId, kind: 'draft.create', actorId, command },
      async (tx, now) => {
        const library = await this.lockLibrary(tx, command.libraryId, 'share')
        if (library.state === 'archived')
          throw new ActivityLibraryConflictError('Esta biblioteca está arquivada.')
        const activityId = randomUUID()
        await tx.insert(activities).values({
          id: activityId,
          libraryId: library.id,
          currentRevisionId: null,
          createdBy: actorId,
          createdAt: now,
          updatedAt: now,
        })
        const content = emptyActivityDraftContent(command.title)
        const [draft] = await tx
          .insert(activityDrafts)
          .values({
            id: randomUUID(),
            activityId,
            version: 1,
            content,
            contentSha256: contentHash(content),
            state: 'active',
            updatedBy: actorId,
            createdAt: now,
            updatedAt: now,
          })
          .returning()
        const row = draft as typeof activityDrafts.$inferSelect
        await tx.insert(activityDraftAuthors).values({ draftId: row.id, actorId, firstAt: now })
        return this.draftView(tx, row)
      },
    )
  }

  saveDraft(actorId: string, command: SaveActivityDraftCommand) {
    return this.operation(
      { requestId: command.requestId, kind: 'draft.save', actorId, command },
      async (tx, now) => {
        const [peek] = await tx
          .select({ activityId: activityDrafts.activityId })
          .from(activityDrafts)
          .where(eq(activityDrafts.id, command.draftId))
        if (!peek) throw new ActivityLibraryNotFoundError('Não encontramos este rascunho.')
        // Mesma ordem de publicação/importação: biblioteca → atividade → rascunho.
        // O UPDATE da atividade ao fim não pode inverter a ordem segurando o rascunho.
        const { library } = await this.lockActivity(tx, peek.activityId)
        if (library.state === 'archived')
          throw new ActivityLibraryConflictError('Esta biblioteca está arquivada.')
        const [draft] = await tx
          .select()
          .from(activityDrafts)
          .where(eq(activityDrafts.id, command.draftId))
          .for('update')
        if (!draft) throw new ActivityLibraryNotFoundError('Não encontramos este rascunho.')
        if (draft.state !== 'active')
          throw new ActivityLibraryConflictError('Este rascunho está arquivado.')
        if (draft.version !== command.expectedVersion) throw versionConflict()
        const content: ActivityDraftContent = ActivityDraftContentSchema.parse(command.content)
        const [saved] = await tx
          .update(activityDrafts)
          .set({
            content,
            contentSha256: contentHash(content),
            version: draft.version + 1,
            updatedBy: actorId,
            updatedAt: now,
          })
          .where(eq(activityDrafts.id, draft.id))
          .returning()
        await tx
          .insert(activityDraftAuthors)
          .values({ draftId: draft.id, actorId, firstAt: now })
          .onConflictDoNothing()
        await tx
          .update(activities)
          .set({ updatedAt: now })
          .where(eq(activities.id, draft.activityId))
        return this.draftView(tx, saved as typeof activityDrafts.$inferSelect)
      },
    )
  }

  // ── Prévia ─────────────────────────────────────────────────────────────────────────────────

  private previewView(row: typeof activityPreviews.$inferSelect): ActivityPreviewView {
    return {
      id: row.id,
      draftId: row.draftId,
      draftVersion: row.draftVersion,
      libraryVersion: row.libraryVersion,
      contentSha256: row.contentSha256,
      ready: row.ready,
      issues: row.issues as ActivityPublicationIssue[],
      createdAt: iso(row.createdAt),
    }
  }

  private async materialIssues(
    tx: Transaction,
    bindings: readonly ActivityMaterialBinding[],
  ): Promise<{ issues: ActivityPublicationIssue[]; snapshot: ActivityMaterialSnapshot[] }> {
    const ids = [...new Set(bindings.map((binding) => binding.materialId))]
    const rows = ids.length
      ? await tx.select().from(activityMaterials).where(inArray(activityMaterials.id, ids))
      : []
    const byId = new Map(rows.map((row) => [row.id, row]))
    const issues: ActivityPublicationIssue[] = []
    const snapshot: ActivityMaterialSnapshot[] = []
    for (const binding of bindings) {
      const row = byId.get(binding.materialId)
      const problem = !row
        ? 'Material não encontrado: envie o arquivo pela biblioteca.'
        : row.state !== 'confirmed'
          ? 'O envio deste material ainda não foi conferido.'
          : row.sha256 !== binding.sha256
            ? 'A referência não confere com o arquivo enviado.'
            : row.audience !== binding.audience
              ? `Este material foi enviado para outro público (precisa ser ${binding.audience}).`
              : null
      if (problem || !row) {
        issues.push({
          code: 'MATERIAL_UNVERIFIED',
          path: ['materials', binding.materialId],
          message: problem ?? 'Material não conferido.',
        })
        continue
      }
      snapshot.push({
        ...binding,
        title: row.title,
        mime: row.mime,
        bytes: row.bytes,
        licenseRef: row.licenseRef,
        licenseNote: row.licenseNote,
      })
    }
    return { issues, snapshot }
  }

  /**
   * A prévia é o relatório: devolve `ready:false` com as faltas em vez de recusar. Só uma prévia
   * pronta pode receber aprovação editorial, e só vale enquanto rascunho e biblioteca não mudam.
   */
  preview(actorId: string, command: PreviewActivityDraftCommand) {
    return this.operation(
      { requestId: command.requestId, kind: 'draft.preview', actorId, command },
      async (tx, now) => {
        const [draft] = await tx
          .select()
          .from(activityDrafts)
          .where(eq(activityDrafts.id, command.draftId))
          .for('share')
        if (!draft) throw new ActivityLibraryNotFoundError('Não encontramos este rascunho.')
        if (draft.version !== command.expectedVersion) throw versionConflict()
        const [activity] = await tx
          .select({ libraryId: activities.libraryId })
          .from(activities)
          .where(eq(activities.id, draft.activityId))
        const [library] = await tx
          .select()
          .from(activityLibraries)
          .where(eq(activityLibraries.id, activity?.libraryId as string))
        if (!library) throw new ActivityLibraryNotFoundError('Não encontramos esta biblioteca.')
        const draftContent = ActivityDraftContentSchema.parse(draft.content)
        for (const classification of draftContent.record?.pedagogicalClassifications ?? []) {
          const problem = classification.guidePlanning
            ? validateGuidePlanningReference(classification.guidePlanning, classification.ageBand)
            : null
          if (problem) throw new ActivityPublicationRefusedError('SCHEMA_INVALID', problem)
        }
        const diagnosis = diagnoseActivityDraft(draftContent, {
          curriculumFramework: library.curriculumFramework,
        })
        const materials = diagnosis.content
          ? await this.materialIssues(tx, activityMaterialBindings(diagnosis.content))
          : { issues: [], snapshot: [] }
        const issues = [
          ...diagnosis.issues,
          ...(diagnosis.content ? activityInteractionAuthoringIssues(diagnosis.content) : []),
          ...materials.issues,
        ].slice(0, 200)
        const content = diagnosis.content ?? draftContent
        const [row] = await tx
          .insert(activityPreviews)
          .values({
            id: randomUUID(),
            draftId: draft.id,
            draftVersion: draft.version,
            libraryVersion: library.version,
            content,
            contentSha256: contentHash(content),
            ready: issues.length === 0,
            issues,
            materials: materials.snapshot,
            createdBy: actorId,
            createdAt: now,
          })
          .returning()
        return this.previewView(row as typeof activityPreviews.$inferSelect)
      },
    )
  }

  async listPreviews(draftId: string): Promise<readonly ActivityPreviewView[]> {
    const rows = await this.db
      .select()
      .from(activityPreviews)
      .where(eq(activityPreviews.draftId, draftId))
      .orderBy(desc(activityPreviews.createdAt), asc(activityPreviews.id))
      .limit(20)
    return rows.map((row) => this.previewView(row))
  }

  /** Prévia com o conteúdo, para o revisor ler o que vai aprovar (Admin, nunca a criança). */
  async getPreview(previewId: string): Promise<
    Readonly<{
      preview: ActivityPreviewView
      content: unknown
      materials: readonly ActivityMaterialSnapshot[]
    }>
  > {
    const [row] = await this.db
      .select()
      .from(activityPreviews)
      .where(eq(activityPreviews.id, previewId))
    if (!row) throw new ActivityLibraryNotFoundError('Não encontramos esta prévia.')
    return {
      preview: this.previewView(row),
      content: row.content,
      materials: row.materials as ActivityMaterialSnapshot[],
    }
  }

  // ── Revisão editorial ──────────────────────────────────────────────────────────────────────

  private reviewView(row: typeof activityEditorialReviews.$inferSelect): EditorialReviewView {
    return {
      id: row.id,
      previewId: row.previewId,
      contentSha256: row.contentSha256,
      reviewerId: row.reviewerId,
      decision: row.decision as EditorialReviewView['decision'],
      summary: row.summary,
      criteria: row.criteria as EditorialCriterionObservation[],
      createdAt: iso(row.createdAt),
    }
  }

  private async assertNotAuthor(tx: Transaction, draftId: string, reviewerId: string) {
    const [author] = await tx
      .select({ actorId: activityDraftAuthors.actorId })
      .from(activityDraftAuthors)
      .where(
        and(
          eq(activityDraftAuthors.draftId, draftId),
          eq(activityDraftAuthors.actorId, reviewerId),
        ),
      )
    if (author && !isStagingPublicationEnvironment(this.publicationEnvironment))
      throw refused(
        'SELF_REVIEW',
        'Quem escreveu a atividade não pode aprová-la. Peça a outra pessoa da equipe.',
      )
  }

  recordReview(actorId: string, command: RecordEditorialReviewCommand) {
    return this.operation(
      { requestId: command.requestId, kind: 'review.record', actorId, command },
      async (tx, now) => {
        const [preview] = await tx
          .select()
          .from(activityPreviews)
          .where(eq(activityPreviews.id, command.previewId))
        if (!preview) throw new ActivityLibraryNotFoundError('Não encontramos esta prévia.')
        const [draft] = await tx
          .select()
          .from(activityDrafts)
          .where(eq(activityDrafts.id, preview.draftId))
          .for('share')
        const [activity] = await tx
          .select({ libraryId: activities.libraryId })
          .from(activities)
          .where(eq(activities.id, draft?.activityId as string))
        const [library] = await tx
          .select({ version: activityLibraries.version })
          .from(activityLibraries)
          .where(eq(activityLibraries.id, activity?.libraryId as string))
        if (
          preview.contentSha256 !== command.contentSha256 ||
          draft?.version !== preview.draftVersion ||
          library?.version !== preview.libraryVersion
        )
          throw refused(
            'PREVIEW_STALE',
            'O rascunho mudou depois desta prévia. Gere outra e revise de novo.',
          )
        if (!preview.ready) {
          const issues = preview.issues as ActivityPublicationIssue[]
          const first = issues[0]
          throw refused(
            first?.code ?? 'SCHEMA_INVALID',
            'A prévia ainda tem pendências: resolva antes de revisar.',
            issues,
          )
        }
        await this.assertNotAuthor(tx, preview.draftId, actorId)
        const content = ActivityPublicationContentSchema.parse(preview.content)
        const qualification = [
          ...activityInteractionAuthoringIssues(content),
          ...qualifyEditorialReview(content, command.criteria),
        ]
        if (command.decision === 'approved' && qualification.length > 0) {
          const first = qualification[0] as ActivityPublicationIssue
          throw refused(first.code, first.message, qualification)
        }
        const [existing] = await tx
          .select({ id: activityEditorialReviews.id })
          .from(activityEditorialReviews)
          .where(
            and(
              eq(activityEditorialReviews.previewId, preview.id),
              eq(activityEditorialReviews.reviewerId, actorId),
            ),
          )
        if (existing) throw new ActivityLibraryConflictError('Você já revisou esta prévia.')
        const [row] = await tx
          .insert(activityEditorialReviews)
          .values({
            id: randomUUID(),
            previewId: preview.id,
            contentSha256: preview.contentSha256,
            reviewerId: actorId,
            decision: command.decision,
            summary: command.summary,
            criteria: command.criteria,
            qualification,
            createdAt: now,
          })
          .returning()
        return this.reviewView(row as typeof activityEditorialReviews.$inferSelect)
      },
    )
  }

  async listReviews(previewId: string): Promise<readonly EditorialReviewView[]> {
    const rows = await this.db
      .select()
      .from(activityEditorialReviews)
      .where(eq(activityEditorialReviews.previewId, previewId))
      .orderBy(asc(activityEditorialReviews.createdAt), asc(activityEditorialReviews.id))
    return rows.map((row) => this.reviewView(row))
  }

  // ── Revisões publicadas ────────────────────────────────────────────────────────────────────

  private revisionView(
    row: RevisionRow,
    currentRevisionId: string | null,
    withdrawal: WithdrawalRow | null,
  ): ActivityRevisionView {
    return {
      id: row.id,
      activityId: row.activityId,
      libraryId: row.libraryId,
      number: row.number,
      title: row.title,
      contentSha256: row.contentSha256,
      previewId: row.previewId,
      reviewId: row.reviewId,
      publishedBy: row.publishedBy,
      approvedBy: row.approvedBy,
      publishedAt: iso(row.publishedAt),
      current: row.id === currentRevisionId,
      withdrawal: withdrawal
        ? {
            reason: withdrawal.reason as NonNullable<ActivityRevisionView['withdrawal']>['reason'],
            impact: withdrawal.impact,
            replacementRevisionId: withdrawal.replacementRevisionId,
            blocksExecution: withdrawal.blocksExecution,
            withdrawnBy: withdrawal.withdrawnBy,
            withdrawnAt: iso(withdrawal.withdrawnAt),
          }
        : null,
    }
  }

  /** Atividade travada depois da biblioteca (SHARE): a ordem de todas as escritas de revisão. */
  private async lockActivity(tx: Transaction, activityId: string) {
    const [peek] = await tx
      .select({ libraryId: activities.libraryId })
      .from(activities)
      .where(eq(activities.id, activityId))
    if (!peek) throw new ActivityLibraryNotFoundError('Não encontramos esta atividade.')
    const library = await this.lockLibrary(tx, peek.libraryId, 'share')
    const [activity] = await tx
      .select()
      .from(activities)
      .where(eq(activities.id, activityId))
      .for('update')
    return { library, activity: activity as typeof activities.$inferSelect }
  }

  /**
   * Publica a prévia aprovada como nova revisão imutável. CAS na versão do rascunho e no ponteiro
   * vigente: de duas publicações concorrentes, uma grava e a outra recebe `VERSION_CONFLICT`.
   */
  publish(actorId: string, command: PublishActivityDraftCommand) {
    return this.operation(
      { requestId: command.requestId, kind: 'draft.publish', actorId, command },
      async (tx, now) => {
        const [peek] = await tx
          .select({ activityId: activityDrafts.activityId })
          .from(activityDrafts)
          .where(eq(activityDrafts.id, command.draftId))
        if (!peek) throw new ActivityLibraryNotFoundError('Não encontramos este rascunho.')
        const { library, activity } = await this.lockActivity(tx, peek.activityId)
        const [draft] = await tx
          .select()
          .from(activityDrafts)
          .where(eq(activityDrafts.id, command.draftId))
          .for('update')
        if (
          !draft ||
          draft.version !== command.expectedVersion ||
          activity.currentRevisionId !== command.expectedCurrentRevisionId
        )
          throw versionConflict()
        if (draft.state !== 'active' || library.state === 'archived')
          throw new ActivityLibraryConflictError('Rascunho ou biblioteca arquivados.')
        const [preview] = await tx
          .select()
          .from(activityPreviews)
          .where(eq(activityPreviews.id, command.previewId))
        if (
          !preview ||
          preview.draftId !== draft.id ||
          preview.draftVersion !== draft.version ||
          preview.libraryVersion !== library.version ||
          preview.contentSha256 !== command.contentSha256 ||
          !preview.ready
        )
          throw refused(
            'PREVIEW_STALE',
            'A prévia não corresponde ao rascunho atual. Gere outra e peça nova revisão.',
          )
        const [review] = await tx
          .select()
          .from(activityEditorialReviews)
          .where(eq(activityEditorialReviews.id, command.reviewId))
        if (
          !review ||
          review.previewId !== preview.id ||
          review.decision !== 'approved' ||
          review.contentSha256 !== preview.contentSha256
        )
          throw refused(
            'EDITORIAL_APPROVAL_MISSING',
            'Falta a aprovação editorial desta prévia por outra pessoa da equipe.',
          )
        await this.assertNotAuthor(tx, draft.id, review.reviewerId)
        return withEditorialPublicationInTransaction(
          tx,
          { kind: 'activity', id: activity.id },
          { goingLive: activity.currentRevisionId === null },
          async () => {
            const [last] = await tx
              .select({ number: sql<number>`coalesce(max(${activityRevisions.number}), 0)::int` })
              .from(activityRevisions)
              .where(eq(activityRevisions.activityId, activity.id))
            const content = ActivityPublicationContentSchema.parse(preview.content)
            const authoringIssues = activityInteractionAuthoringIssues(content)
            const firstIssue = authoringIssues[0]
            if (firstIssue) throw refused(firstIssue.code, firstIssue.message, authoringIssues)
            const [row] = await tx
              .insert(activityRevisions)
              .values({
                id: randomUUID(),
                activityId: activity.id,
                libraryId: library.id,
                number: (last?.number ?? 0) + 1,
                title: content.title,
                content: preview.content,
                contentSha256: preview.contentSha256,
                materials: preview.materials,
                previewId: preview.id,
                reviewId: review.id,
                publishedBy: actorId,
                approvedBy: review.reviewerId,
                publishedAt: now,
              })
              .returning()
            const revision = row as RevisionRow
            await tx
              .update(activities)
              .set({ currentRevisionId: revision.id, updatedAt: now })
              .where(eq(activities.id, activity.id))
            return this.revisionView(revision, revision.id, null)
          },
        )
      },
    )
  }

  /**
   * Retirada: linha própria, a revisão continua intacta. Só `safety` bloqueia a leitura fixada.
   * Substituta só ao retirar a vigente, e precisa ser posterior, da mesma atividade e não retirada.
   */
  withdraw(actorId: string, command: WithdrawActivityRevisionCommand) {
    return this.operation(
      { requestId: command.requestId, kind: 'revision.withdraw', actorId, command },
      async (tx, now) => {
        const [peek] = await tx
          .select()
          .from(activityRevisions)
          .where(eq(activityRevisions.id, command.revisionId))
        if (!peek) throw new ActivityLibraryNotFoundError('Não encontramos esta revisão.')
        const { activity } = await this.lockActivity(tx, peek.activityId)
        await lockEditorialTargets(tx, [{ kind: 'activity', id: activity.id }])
        if (activity.currentRevisionId !== command.expectedCurrentRevisionId)
          throw versionConflict()
        const [already] = await tx
          .select({ id: activityRevisionWithdrawals.revisionId })
          .from(activityRevisionWithdrawals)
          .where(eq(activityRevisionWithdrawals.revisionId, peek.id))
        if (already) throw new ActivityLibraryConflictError('Esta revisão já foi retirada.')
        const isCurrent = activity.currentRevisionId === peek.id
        let nextCurrent = activity.currentRevisionId
        if (command.replacementRevisionId) {
          if (!isCurrent)
            throw new ActivityLibraryConflictError(
              'Substituta só vale ao retirar a revisão vigente.',
            )
          const [replacement] = await tx
            .select({ id: activityRevisions.id, number: activityRevisions.number })
            .from(activityRevisions)
            .leftJoin(
              activityRevisionWithdrawals,
              eq(activityRevisionWithdrawals.revisionId, activityRevisions.id),
            )
            .where(
              and(
                eq(activityRevisions.id, command.replacementRevisionId),
                eq(activityRevisions.activityId, activity.id),
                isNull(activityRevisionWithdrawals.revisionId),
              ),
            )
          if (!replacement || replacement.number <= peek.number)
            throw new ActivityLibraryConflictError(
              'A substituta precisa ser uma revisão posterior, não retirada, desta atividade.',
            )
          nextCurrent = replacement.id
        } else if (isCurrent) nextCurrent = null
        const [withdrawal] = await tx
          .insert(activityRevisionWithdrawals)
          .values({
            revisionId: peek.id,
            reason: command.reason,
            impact: command.impact,
            replacementRevisionId: command.replacementRevisionId,
            blocksExecution: command.reason === 'safety',
            withdrawnBy: actorId,
            withdrawnAt: now,
          })
          .returning()
        if (nextCurrent !== activity.currentRevisionId)
          await tx
            .update(activities)
            .set({ currentRevisionId: nextCurrent, updatedAt: now })
            .where(eq(activities.id, activity.id))
        return this.revisionView(peek, nextCurrent, withdrawal as WithdrawalRow)
      },
    )
  }

  async listRevisions(activityId: string): Promise<readonly ActivityRevisionView[]> {
    const [activity] = await this.db
      .select({ currentRevisionId: activities.currentRevisionId })
      .from(activities)
      .where(eq(activities.id, activityId))
    if (!activity) throw new ActivityLibraryNotFoundError('Não encontramos esta atividade.')
    const rows = await this.db
      .select({ revision: activityRevisions, withdrawal: activityRevisionWithdrawals })
      .from(activityRevisions)
      .leftJoin(
        activityRevisionWithdrawals,
        eq(activityRevisionWithdrawals.revisionId, activityRevisions.id),
      )
      .where(eq(activityRevisions.activityId, activityId))
      .orderBy(desc(activityRevisions.number))
    return rows.map(({ revision, withdrawal }) =>
      this.revisionView(revision, activity.currentRevisionId, withdrawal),
    )
  }

  // ── Leitura da criança (o serviço decide o acesso antes) ───────────────────────────────────

  async listPublishedActivities(libraryId: string): Promise<readonly PublishedActivitySummary[]> {
    const rows = await this.db
      .select({
        activityId: activities.id,
        revisionId: activityRevisions.id,
        number: activityRevisions.number,
        title: activityRevisions.title,
        publishedAt: activityRevisions.publishedAt,
      })
      .from(activities)
      .innerJoin(activityRevisions, eq(activityRevisions.id, activities.currentRevisionId))
      .where(eq(activities.libraryId, libraryId))
      .orderBy(asc(activityRevisions.title), asc(activities.id))
      .limit(LIST_LIMIT)
    return rows.map((row) => ({ ...row, publishedAt: iso(row.publishedAt) }))
  }

  /** Antes do acesso e sob trava de medição, só interessa a retirada. O conteúdo
   * da variante é lido e validado à parte, após a conferência da licença. */
  async revisionExecution(
    revisionId: string,
    executor: Database | Transaction = this.db,
    beforeSql: () => Promise<void> = async () => {},
  ) {
    await beforeSql()
    const [row] = await executor
      .select({ blocksExecution: activityRevisionWithdrawals.blocksExecution })
      .from(activityRevisions)
      .innerJoin(activities, eq(activities.id, activityRevisions.activityId))
      .leftJoin(
        activityRevisionWithdrawals,
        eq(activityRevisionWithdrawals.revisionId, activityRevisions.id),
      )
      .where(eq(activityRevisions.id, revisionId))
    return row ?? null
  }

  async pinnedRevision(
    revisionId: string,
    executor: Database | Transaction = this.db,
    beforeSql: () => Promise<void> = async () => {},
  ): Promise<PinnedActivityRevision | null> {
    await beforeSql()
    const [row] = await executor
      .select({
        revision: activityRevisions,
        withdrawal: activityRevisionWithdrawals,
        currentRevisionId: activities.currentRevisionId,
      })
      .from(activityRevisions)
      .innerJoin(activities, eq(activities.id, activityRevisions.activityId))
      .leftJoin(
        activityRevisionWithdrawals,
        eq(activityRevisionWithdrawals.revisionId, activityRevisions.id),
      )
      .where(eq(activityRevisions.id, revisionId))
    if (!row) return null
    return {
      revision: this.revisionView(row.revision, row.currentRevisionId, row.withdrawal),
      content: ActivityPublicationContentSchema.parse(row.revision.content),
      materials: row.revision.materials as ActivityMaterialSnapshot[],
    }
  }
}
