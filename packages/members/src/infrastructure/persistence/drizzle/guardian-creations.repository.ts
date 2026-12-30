import { PINTA_PALETTE_LIBRARY_ITEM_ID } from '@sistemazero/core/creations'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type { GuardianCreationTool } from '@sistemazero/core/parent-controls/guardian-creations'
import {
  GUARDIAN_STUDIO_REMOVED_MS,
  type StudioGameMarkChildResolution,
  type StudioGameMarkTool,
} from '@sistemazero/core/parent-controls/guardian-studio-games'
import { and, asc, desc, eq, gt, inArray, isNotNull, isNull, lte, ne, or, sql } from 'drizzle-orm'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import {
  CreationDropSoDaCriancaError,
  GuardianCreationDropInvalidError,
  GuardianCreationDropsFullError,
  StudioGameMarkNotFoundError,
  StudioGameRemovedFullError,
} from '../../../domain/guardians/guardian-creations.errors'
import type {
  GuardianCreationDropRepository,
  GuardianCreationDropRow,
  GuardianCreationFile,
  GuardianCreationRow,
  GuardianCreationsReader,
  GuardianReadableTool,
  StudioGameMarkRow,
  StudioGameMarksRepository,
} from '../../../domain/ports/guardian-creations.port'
import { canonicalLearnerProfiles } from './canonical-learner-profile.schema'
import { subjectClosedSql } from './creation-history-import-skips'
import { subjectCreationReadSelection } from './creation-source-gate'
import { type CreationSqlStoreSelection, creationStoreSubject } from './creation-sql-store'
import type { Database } from './db'
import { hasLearnerProfileErasureFence } from './learner-profile-erasure-state'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { withPrivateLearningStorage } from './private-learning-storage'
import { guardianCreationDrops, studioGameMarks } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** O prazo das leituras e gravações do responsável, como a janela das leituras do Auth. */
const STATEMENT_MS = 2000

/**
 * O perfil da criança, para quem não tem a sessão dela (o responsável): cercado, excluído ou com as
 * criações fechadas é recusado como "não encontrado" (o mesmo 404 da guarda recusada). Devolve a
 * identidade do armazenamento (a conta criadora é só proveniência).
 */
export async function openLearnerProfile(
  tx: Tx,
  profileId: string,
): Promise<LearningStorageIdentity> {
  await tx.execute(sql`select set_config('statement_timeout', ${`${STATEMENT_MS}ms`}, true)`)
  if (await hasLearnerProfileErasureFence(tx, profileId))
    throw new ContentNotFoundError('Perfil não encontrado.')
  const [profile] = await tx
    .select({
      deletedAt: canonicalLearnerProfiles.deletedAt,
      creator: canonicalLearnerProfiles.creatorAccountSnapshotId,
    })
    .from(canonicalLearnerProfiles)
    .where(eq(canonicalLearnerProfiles.profileId, profileId))
    .limit(1)
  if (profile?.deletedAt) throw new ContentNotFoundError('Perfil não encontrado.')
  const creator = profile?.creator ?? null
  const [closed] = await tx.execute<{ closed: boolean }>(
    sql`select ${subjectClosedSql(
      sql`'learner_profile'`,
      sql`${profileId}::uuid`,
      creator ? sql`${creator}::uuid` : sql`null::uuid`,
    )} as closed`,
  )
  if (closed?.closed !== false) throw new ContentNotFoundError('Perfil não encontrado.')
  // O perfil da escola (sem criador) tem a proveniência da instituição na identidade qualificada,
  // que esta leitura não tem: a seleção da fonte só usa o tipo do sujeito (o filtro
  // `subject_kind`) e o perfil, então a identidade mínima basta. Nada aqui monta chave canônica.
  return {
    kind: 'learner_profile',
    profileId,
    creatorAccountSnapshotId: creator,
  } as LearningStorageIdentity
}

function whereAlive(
  selection: CreationSqlStoreSelection,
  profileId: string,
  tool: Exclude<GuardianReadableTool, 'pensa'>,
) {
  const c = selection.tables.creations
  return and(
    creationStoreSubject(selection, 'creations'),
    eq(c.userId, profileId),
    eq(c.audience, 'kids'),
    eq(c.tool, tool),
    isNull(c.deletedAt),
    isNotNull(c.storageRef),
    // A biblioteca de paletas do Pinta é um item especial da conta, não um desenho.
    ne(c.itemId, PINTA_PALETTE_LIBRARY_ITEM_ID),
    ne(c.kind, 'palette-library'),
    // O arquivo pode aguardar a próxima visita ao Kids para ser apagado. Depois do
    // prazo, não pode reaparecer na lista paralela de arquivos ou no download.
    sql`not exists (
      select 1 from ${studioGameMarks}
      where ${studioGameMarks.profileId} = ${profileId}
        and ${studioGameMarks.tool} = ${tool}
        and ${studioGameMarks.itemId} = ${c.itemId}
        and ${studioGameMarks.kind} = 'removed'
        and ${studioGameMarks.resolvedAt} is null
        and ${studioGameMarks.createdAt} <= now() - ${GUARDIAN_STUDIO_REMOVED_MS / 1000}::int * interval '1 second'
    )`,
  )
}

/**
 * As criações vivas da criança para o responsável (Criações na área do responsável, 16/12/2026).
 * Lê pela MESMA régua da galeria da criança (`subjectCreationReadSelection`: o V1 em `legacy` e
 * `frozen`, o canônico em `canonical`), numa transação só de leitura e REPEATABLE READ: a linha de
 * controle da fonte e as linhas na mesma fotografia. Nunca grava (nem a limpeza que a leitura V1 da
 * criança faria). Os desenhos do Pinta que viraram causais leem igual: a linha do inventário guarda
 * em `storage_ref` o selo imutável do desenho inteiro.
 */
export class DrizzleGuardianCreationsReader implements GuardianCreationsReader {
  constructor(private readonly db: Database) {}

  private read<T>(
    profileId: string,
    work: (tx: Tx, selection: CreationSqlStoreSelection) => Promise<T>,
  ) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(
        async (tx) => {
          const identity = await openLearnerProfile(tx, profileId)
          return work(tx, await subjectCreationReadSelection(tx, identity))
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      ),
    )
  }

  list(profileId: string, tool: GuardianReadableTool, limit: number) {
    // As ideias do Pensa moram em `pensa_boards` (`DrizzlePensaIdeasGuardianReader`), não aqui.
    if (tool === 'pensa') return Promise.resolve([] as GuardianCreationRow[])
    return this.read(profileId, async (tx, selection): Promise<GuardianCreationRow[]> => {
      const c = selection.tables.creations
      return tx
        .select({
          itemId: c.itemId,
          name: c.name,
          kind: c.kind,
          itemUpdatedAt: c.itemUpdatedAt,
          bytes: c.bytes,
          formatVersion: c.formatVersion,
          thumb: c.thumb,
        })
        .from(c)
        .where(whereAlive(selection, profileId, tool))
        .orderBy(desc(c.itemUpdatedAt), desc(c.itemId))
        .limit(limit)
    })
  }

  items(profileId: string, tool: GuardianReadableTool, itemIds: readonly string[]) {
    if (tool === 'pensa' || itemIds.length === 0)
      return Promise.resolve([] as GuardianCreationRow[])
    return this.read(profileId, async (tx, selection): Promise<GuardianCreationRow[]> => {
      const c = selection.tables.creations
      return tx
        .select({
          itemId: c.itemId,
          name: c.name,
          kind: c.kind,
          itemUpdatedAt: c.itemUpdatedAt,
          bytes: c.bytes,
          formatVersion: c.formatVersion,
          thumb: c.thumb,
        })
        .from(c)
        .where(and(whereAlive(selection, profileId, tool), inArray(c.itemId, [...itemIds])))
        .orderBy(desc(c.itemUpdatedAt), desc(c.itemId))
    })
  }

  item(profileId: string, tool: GuardianReadableTool, itemId: string) {
    if (tool === 'pensa') return Promise.resolve(null as GuardianCreationFile | null)
    return this.read(profileId, async (tx, selection): Promise<GuardianCreationFile | null> => {
      const c = selection.tables.creations
      const [row] = await tx
        .select({
          itemId: c.itemId,
          name: c.name,
          kind: c.kind,
          itemUpdatedAt: c.itemUpdatedAt,
          bytes: c.bytes,
          formatVersion: c.formatVersion,
          thumb: c.thumb,
          storageRef: c.storageRef,
          partCount: sql<number>`jsonb_array_length(${c.parts})`,
        })
        .from(c)
        .where(and(whereAlive(selection, profileId, tool), eq(c.itemId, itemId)))
        .limit(1)
      if (!row?.storageRef) return null
      return { ...row, storageRef: row.storageRef, partCount: Number(row.partCount) }
    })
  }
}

const dropColumns = {
  id: guardianCreationDrops.id,
  profileId: guardianCreationDrops.profileId,
  tool: guardianCreationDrops.tool,
  objectKey: guardianCreationDrops.objectKey,
  fileName: guardianCreationDrops.fileName,
  sizeBytes: guardianCreationDrops.sizeBytes,
  createdAt: guardianCreationDrops.createdAt,
}

/**
 * Os envios do responsável para a criança (`guardian_creation_drops`). O lado do responsável lê e
 * grava pela autorização do serviço (sem a sessão da criança), conferindo a cerca do perfil; o lado
 * da criança passa pelo contexto qualificado da sessão dela (`withLearningStorage*`).
 */
export class DrizzleGuardianCreationDropRepository implements GuardianCreationDropRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  pending(profileId: string) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(
        async (tx) => {
          await openLearnerProfile(tx, profileId)
          return tx
            .select(dropColumns)
            .from(guardianCreationDrops)
            .where(
              and(
                eq(guardianCreationDrops.profileId, profileId),
                eq(guardianCreationDrops.status, 'pending'),
              ),
            )
            .orderBy(asc(guardianCreationDrops.createdAt), asc(guardianCreationDrops.id))
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      ),
    )
  }

  create(input: GuardianCreationDropRow & { createdBy: string }, max: number) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        await openLearnerProfile(tx, input.profileId)
        // Serializa os envios do perfil: a contagem e a gravação na mesma vez.
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`guardian-creation-drops:${input.profileId}`}, 0))`,
        )
        const [count] = await tx
          .select({ n: sql<number>`count(*)::int` })
          .from(guardianCreationDrops)
          .where(
            and(
              eq(guardianCreationDrops.profileId, input.profileId),
              eq(guardianCreationDrops.status, 'pending'),
            ),
          )
        if ((count?.n ?? 0) >= max) throw new GuardianCreationDropsFullError(max)
        const [row] = await tx
          .insert(guardianCreationDrops)
          .values({
            id: input.id,
            profileId: input.profileId,
            tool: input.tool,
            objectKey: input.objectKey,
            fileName: input.fileName,
            sizeBytes: input.sizeBytes,
            status: 'pending',
            createdBy: input.createdBy,
            createdAt: input.createdAt,
          })
          .onConflictDoNothing({ target: guardianCreationDrops.id })
          .returning(dropColumns)
        if (!row) throw new GuardianCreationDropInvalidError('Este envio já foi registrado.')
        return row
      }),
    )
  }

  cancel(profileId: string, tool: GuardianCreationTool, dropId: string, at: Date) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        await openLearnerProfile(tx, profileId)
        const [row] = await tx
          .update(guardianCreationDrops)
          .set({ status: 'canceled', canceledAt: at })
          .where(
            and(
              eq(guardianCreationDrops.id, dropId),
              eq(guardianCreationDrops.profileId, profileId),
              eq(guardianCreationDrops.tool, tool),
              eq(guardianCreationDrops.status, 'pending'),
            ),
          )
          .returning({ objectKey: guardianCreationDrops.objectKey })
        return row ?? null
      }),
    )
  }

  pendingForChild(
    context: Parameters<GuardianCreationDropRepository['pendingForChild']>[0],
    tool: GuardianCreationTool,
  ) {
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity, budget) => {
      if (identity.kind !== 'learner_profile') throw new CreationDropSoDaCriancaError()
      await budget()
      return tx
        .select(dropColumns)
        .from(guardianCreationDrops)
        .where(
          and(
            eq(guardianCreationDrops.profileId, identity.profileId),
            eq(guardianCreationDrops.tool, tool),
            eq(guardianCreationDrops.status, 'pending'),
          ),
        )
        .orderBy(asc(guardianCreationDrops.createdAt), asc(guardianCreationDrops.id))
    })
  }

  ack(context: Parameters<GuardianCreationDropRepository['ack']>[0], dropId: string) {
    return withLearningStorageWrite(
      this.db,
      context,
      this.clock,
      async (tx, identity, at, budget) => {
        if (identity.kind !== 'learner_profile') throw new CreationDropSoDaCriancaError()
        await budget()
        const [row] = await tx
          .update(guardianCreationDrops)
          .set({ status: 'imported', importedAt: at })
          .where(
            and(
              eq(guardianCreationDrops.id, dropId),
              eq(guardianCreationDrops.profileId, identity.profileId),
              eq(guardianCreationDrops.status, 'pending'),
            ),
          )
          .returning({ objectKey: guardianCreationDrops.objectKey })
        if (row) return { state: 'imported' as const, objectKey: row.objectKey }
        await budget()
        const [done] = await tx
          .select({ status: guardianCreationDrops.status })
          .from(guardianCreationDrops)
          .where(
            and(
              eq(guardianCreationDrops.id, dropId),
              eq(guardianCreationDrops.profileId, identity.profileId),
            ),
          )
          .limit(1)
        return done?.status === 'imported' ? { state: 'already' as const } : null
      },
    )
  }
}

const markColumns = {
  id: studioGameMarks.id,
  profileId: studioGameMarks.profileId,
  itemId: studioGameMarks.itemId,
  kind: studioGameMarks.kind,
  name: studioGameMarks.name,
  createdAt: studioGameMarks.createdAt,
}

const markLock = (profileId: string) =>
  sql`select pg_advisory_xact_lock(hashtextextended(${`studio-game-marks:${profileId}`}, 0))`

/**
 * As marcas dos jogos do Estúdio (`studio_game_marks`, 18/12/2026). Como os envios: o responsável
 * lê e grava pela autorização do serviço, com a cerca do perfil; a criança passa pelo contexto
 * qualificado da sessão dela. Uma marca aberta por perfil, jogo e tipo (o índice único parcial),
 * e as gravações do perfil passam pela mesma trava.
 */
export class DrizzleStudioGameMarksRepository implements StudioGameMarksRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
    /** A ferramenta das marcas (19/12/2026): os jogos do Estúdio ou os desenhos do Pinta. */
    private readonly tool: StudioGameMarkTool = 'studio',
  ) {}

  private openOn(tx: Tx, profileId: string) {
    return tx
      .select(markColumns)
      .from(studioGameMarks)
      .where(
        and(
          eq(studioGameMarks.profileId, profileId),
          eq(studioGameMarks.tool, this.tool),
          isNull(studioGameMarks.resolvedAt),
        ),
      )
      .orderBy(desc(studioGameMarks.createdAt), desc(studioGameMarks.id))
  }

  open(profileId: string) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(
        async (tx) => {
          await openLearnerProfile(tx, profileId)
          return (await this.openOn(tx, profileId)) as StudioGameMarkRow[]
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      ),
    )
  }

  restore(profileId: string, itemId: string, since: Date, at: Date) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        await openLearnerProfile(tx, profileId)
        await tx.execute(markLock(profileId))
        const rows = await tx
          .update(studioGameMarks)
          .set({ resolvedAt: at, resolution: 'restored' })
          .where(
            and(
              eq(studioGameMarks.profileId, profileId),
              eq(studioGameMarks.tool, this.tool),
              eq(studioGameMarks.itemId, itemId),
              eq(studioGameMarks.kind, 'removed'),
              isNull(studioGameMarks.resolvedAt),
              gt(studioGameMarks.createdAt, since),
            ),
          )
          .returning({ id: studioGameMarks.id })
        return rows.length > 0
      }),
    )
  }

  rename(input: Parameters<StudioGameMarksRepository['rename']>[0]) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        await openLearnerProfile(tx, input.profileId)
        await tx.execute(markLock(input.profileId))
        const [removed] = await tx
          .select({ id: studioGameMarks.id })
          .from(studioGameMarks)
          .where(
            and(
              eq(studioGameMarks.profileId, input.profileId),
              eq(studioGameMarks.tool, this.tool),
              eq(studioGameMarks.itemId, input.itemId),
              eq(studioGameMarks.kind, 'removed'),
              isNull(studioGameMarks.resolvedAt),
            ),
          )
          .limit(1)
        if (removed)
          throw new StudioGameMarkNotFoundError('Traga a criação de volta antes de mudar o nome.')
        await tx
          .update(studioGameMarks)
          .set({ resolvedAt: input.at, resolution: 'replaced' })
          .where(
            and(
              eq(studioGameMarks.profileId, input.profileId),
              eq(studioGameMarks.tool, this.tool),
              eq(studioGameMarks.itemId, input.itemId),
              eq(studioGameMarks.kind, 'rename'),
              isNull(studioGameMarks.resolvedAt),
            ),
          )
        const [row] = await tx
          .insert(studioGameMarks)
          .values({
            id: input.id,
            profileId: input.profileId,
            tool: this.tool,
            itemId: input.itemId,
            kind: 'rename',
            name: input.name,
            createdBy: input.createdBy,
            createdAt: input.at,
          })
          .returning(markColumns)
        if (!row) throw new Error('O nome novo não foi gravado.')
        return row as StudioGameMarkRow
      }),
    )
  }

  cancelRename(profileId: string, itemId: string, at: Date) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        await openLearnerProfile(tx, profileId)
        await tx.execute(markLock(profileId))
        const rows = await tx
          .update(studioGameMarks)
          .set({ resolvedAt: at, resolution: 'canceled' })
          .where(
            and(
              eq(studioGameMarks.profileId, profileId),
              eq(studioGameMarks.tool, this.tool),
              eq(studioGameMarks.itemId, itemId),
              eq(studioGameMarks.kind, 'rename'),
              isNull(studioGameMarks.resolvedAt),
            ),
          )
          .returning({ id: studioGameMarks.id })
        return rows.length > 0
      }),
    )
  }

  openForChild(context: Parameters<StudioGameMarksRepository['openForChild']>[0]) {
    return withLearningStorageRead(this.db, context, this.clock, async (tx, identity, budget) => {
      if (identity.kind !== 'learner_profile') throw new CreationDropSoDaCriancaError()
      await budget()
      return (await this.openOn(tx, identity.profileId)) as StudioGameMarkRow[]
    })
  }

  removeForChild(
    context: Parameters<StudioGameMarksRepository['removeForChild']>[0],
    input: { id: string; itemId: string; name: string },
    max: number,
  ) {
    return withLearningStorageWrite(
      this.db,
      context,
      this.clock,
      async (tx, identity, at, budget) => {
        if (identity.kind !== 'learner_profile') throw new CreationDropSoDaCriancaError()
        const profileId = identity.profileId
        await budget()
        await tx.execute(markLock(profileId))
        await budget()
        return this.removeLocked(tx, profileId, profileId, input, at, max, budget)
      },
    )
  }

  removeForGuardian(
    input: Parameters<StudioGameMarksRepository['removeForGuardian']>[0],
    max: number,
  ) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        await openLearnerProfile(tx, input.profileId)
        await tx.execute(markLock(input.profileId))
        return this.removeLocked(tx, input.profileId, input.createdBy, input, input.at, max)
      }),
    )
  }

  private async removeLocked(
    tx: Tx,
    profileId: string,
    createdBy: string,
    input: { id: string; itemId: string; name: string },
    at: Date,
    max: number,
    budget: () => Promise<unknown> = async () => undefined,
  ) {
    const [already] = await tx
      .select(markColumns)
      .from(studioGameMarks)
      .where(
        and(
          eq(studioGameMarks.profileId, profileId),
          eq(studioGameMarks.tool, this.tool),
          eq(studioGameMarks.itemId, input.itemId),
          eq(studioGameMarks.kind, 'removed'),
          isNull(studioGameMarks.resolvedAt),
        ),
      )
      .limit(1)
    if (already) return already as StudioGameMarkRow
    await budget()
    const [count] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(studioGameMarks)
      .where(
        and(
          eq(studioGameMarks.profileId, profileId),
          eq(studioGameMarks.tool, this.tool),
          eq(studioGameMarks.kind, 'removed'),
          isNull(studioGameMarks.resolvedAt),
        ),
      )
    if ((count?.n ?? 0) >= max) throw new StudioGameRemovedFullError(max)
    await budget()
    // A retirada cancela pedidos de nome ainda pendentes, mesmo em outro aparelho.
    await tx
      .update(studioGameMarks)
      .set({ resolvedAt: at, resolution: 'canceled' })
      .where(
        and(
          eq(studioGameMarks.profileId, profileId),
          eq(studioGameMarks.tool, this.tool),
          eq(studioGameMarks.itemId, input.itemId),
          eq(studioGameMarks.kind, 'rename'),
          isNull(studioGameMarks.resolvedAt),
        ),
      )
    await budget()
    const [row] = await tx
      .insert(studioGameMarks)
      .values({
        id: input.id,
        profileId,
        tool: this.tool,
        itemId: input.itemId,
        kind: 'removed',
        name: input.name,
        createdBy,
        createdAt: at,
      })
      .returning(markColumns)
    if (!row) throw new Error('A marca do jogo tirado não foi gravada.')
    return row as StudioGameMarkRow
  }

  claimRenameForChild(
    context: Parameters<StudioGameMarksRepository['resolveForChild']>[0],
    markId: string,
  ) {
    return withLearningStorageWrite(
      this.db,
      context,
      this.clock,
      async (tx, identity, at, budget) => {
        if (identity.kind !== 'learner_profile') throw new CreationDropSoDaCriancaError()
        const profileId = identity.profileId
        await budget()
        await tx.execute(markLock(profileId))
        await budget()
        // Se o aparelho fechar antes de enviar a criação, outro poderá retomar o pedido.
        const rows = await tx
          .update(studioGameMarks)
          .set({ renameClaimedUntil: new Date(at.getTime() + 30_000) })
          .where(
            and(
              eq(studioGameMarks.id, markId),
              eq(studioGameMarks.profileId, profileId),
              eq(studioGameMarks.tool, this.tool),
              eq(studioGameMarks.kind, 'rename'),
              isNull(studioGameMarks.resolvedAt),
              or(
                isNull(studioGameMarks.renameClaimedUntil),
                lte(studioGameMarks.renameClaimedUntil, at),
              ),
            ),
          )
          .returning({ id: studioGameMarks.id })
        return rows.length > 0
      },
    )
  }

  resolveForChild(
    context: Parameters<StudioGameMarksRepository['resolveForChild']>[0],
    markId: string,
    resolution: StudioGameMarkChildResolution,
  ) {
    const kind = resolution === 'applied' ? 'rename' : 'removed'
    return withLearningStorageWrite(
      this.db,
      context,
      this.clock,
      async (tx, identity, at, budget): Promise<'resolved' | 'already' | null> => {
        if (identity.kind !== 'learner_profile') throw new CreationDropSoDaCriancaError()
        const profileId = identity.profileId
        await budget()
        await tx.execute(markLock(profileId))
        await budget()
        const rows = await tx
          .update(studioGameMarks)
          .set({ resolvedAt: at, resolution })
          .where(
            and(
              eq(studioGameMarks.id, markId),
              eq(studioGameMarks.profileId, profileId),
              eq(studioGameMarks.tool, this.tool),
              eq(studioGameMarks.kind, kind),
              resolution === 'deleted'
                ? lte(
                    studioGameMarks.createdAt,
                    new Date(at.getTime() - GUARDIAN_STUDIO_REMOVED_MS),
                  )
                : resolution === 'restored'
                  ? gt(
                      studioGameMarks.createdAt,
                      new Date(at.getTime() - GUARDIAN_STUDIO_REMOVED_MS),
                    )
                  : undefined,
              isNull(studioGameMarks.resolvedAt),
            ),
          )
          .returning({ id: studioGameMarks.id })
        if (rows.length > 0) return 'resolved'
        await budget()
        const [done] = await tx
          .select({ resolution: studioGameMarks.resolution })
          .from(studioGameMarks)
          .where(
            and(
              eq(studioGameMarks.id, markId),
              eq(studioGameMarks.profileId, profileId),
              eq(studioGameMarks.tool, this.tool),
            ),
          )
          .limit(1)
        return done?.resolution === resolution ? 'already' : null
      },
    )
  }
}
