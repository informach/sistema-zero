import { randomUUID } from 'node:crypto'
import { PINTA_INVENTORY_READER_VERSION } from '@sistemazero/core/creations'
import {
  PINTA_CAUSAL_LIMITS,
  type PintaCausalArchivePage,
  type PintaCausalBackfillAttestation,
  type PintaCausalEntry,
  type PintaCausalGalleryPage,
  type PintaCausalSnapshotPage,
  pintaCausalBlobKey,
} from '@sistemazero/core/creations/pinta-causal'
import { and, desc, eq, gt, isNotNull, isNull, ne, type SQL, sql } from 'drizzle-orm'
import { CREATION_LIMITS } from '../../../domain/creations/creation'
import { CreationObjectNotPromotableError } from '../../../domain/creations/creation-object-state.errors'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { PALETTE_LIBRARY_ITEM_ID } from '../../../domain/creations/palette-library'
import { PintaCausalError } from '../../../domain/creations/pinta-causal-graph'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { assertCanonicalCreationObjectsPromotable } from './canonical-creation-object-state'
import {
  type CreationSqlStoreSelection,
  canonicalCreationSqlStore,
  creationProtocolObjectKey,
  creationStoreSubject,
  LEGACY_CREATION_STORE,
} from './creation-sql-store'
import { creatorAccountMatches } from './creator-account-matches'
import type { Database } from './db'
import type { LearningStorageSqlBudget } from './learning-storage-context'
import { retirePintaPointer, trackPintaObjects } from './pinta-causal-retirement'
import { bumpPintaEpoch, type PintaCausalActor, pintaScope } from './pinta-causal-scope'
import { type PintaSqlRuntime, withPintaSqlStore } from './pinta-causal-sql-runtime'
import type { creations as c } from './schema'
import { SupportPintaReadScope, withSupportPintaRead } from './support-pinta-read'

export type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export type Actor = PintaCausalActor
export const namespace = (a: Actor) => ({
  userId: a.userId,
  audience: a.audience,
  tool: 'pinta' as const,
})
export function wherePersonal(
  a: Actor,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
) {
  const c = selection.tables.creations
  return and(
    creationStoreSubject(selection, 'creations'),
    eq(c.userId, a.userId),
    creatorAccountMatches(c.accountId, a.accountId),
    eq(c.audience, a.audience),
    eq(c.tool, 'pinta'),
    ne(c.itemId, PALETTE_LIBRARY_ITEM_ID),
  )
}
export function whereUnit(
  a: Actor,
  opId: string,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
) {
  const units = selection.tables.units
  return and(
    creationStoreSubject(selection, 'units'),
    eq(units.userId, a.userId),
    creatorAccountMatches(units.accountId, a.accountId),
    eq(units.audience, a.audience),
    eq(units.opId, opId),
  )
}
export function alive(selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE) {
  const c = selection.tables.creations
  return and(isNull(c.deletedAt), isNotNull(c.storageRef))
}
export function pintaEntryColumns(selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE) {
  const c = selection.tables.creations
  return {
    itemId: c.itemId,
    name: c.name,
    kind: c.kind,
    revision: c.revision,
    formatVersion: c.formatVersion,
    bytes: c.bytes,
    itemUpdatedAt: c.itemUpdatedAt,
    sha256: c.causalSha256,
    layout: c.layoutRevision,
  }
}
export const entryColumns = pintaEntryColumns()
export type EntryRow = Pick<
  typeof c.$inferSelect,
  'itemId' | 'name' | 'kind' | 'revision' | 'formatVersion' | 'bytes' | 'itemUpdatedAt'
> & { sha256: string | null; layout: bigint | null }
export const entry = (r: EntryRow): PintaCausalEntry => ({
  itemId: r.itemId,
  name: r.name,
  kind: r.kind,
  revision: r.revision,
  formatVersion: r.formatVersion,
  bytes: r.bytes,
  itemUpdatedAt: r.itemUpdatedAt.toISOString(),
  sha256: r.sha256,
  layoutRevision: r.layout?.toString() ?? null,
  coverage: r.sha256 ? 'certified' : 'unknown',
})

export { lockLegacyPinta as lock } from './pinta-causal-sql-runtime'

export async function checkEpoch(
  tx: Pick<Database, 'select'>,
  a: Actor,
  expected?: string,
  reader: number | 'archive' = PINTA_INVENTORY_READER_VERSION,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
  budget?: LearningStorageSqlBudget,
) {
  if (selection.kind === 'canonical' && !budget) throw new LearningIdentityUnavailableError()
  await budget?.()
  const state = await pintaScope(tx, a.userId, a.audience, selection)
  if (state.accountId && state.accountId !== a.accountId) throw new PintaCausalError('not-found')
  if (
    reader !== 'archive' &&
    (!Number.isInteger(reader) || reader < state.floor || reader > PINTA_INVENTORY_READER_VERSION)
  )
    throw new PintaCausalError('client-outdated')
  if (expected !== undefined && state.epoch.toString() !== expected)
    throw new PintaCausalError('epoch-changed')
  return state
}

/** A trava/cerca do namespace pertence ao chamador; esta primitiva não presume que o criador ainda tenha login. */
export async function readCommittedPintaItem(
  tx: Pick<Database, 'select'>,
  actor: Actor,
  query: { epoch?: string; itemId: string; revision: number },
  mode: number | 'archive',
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
  budget?: LearningStorageSqlBudget,
) {
  const c = selection.tables.creations,
    fields = pintaEntryColumns(selection)
  await checkEpoch(tx, actor, query.epoch, mode, selection, budget)
  await budget?.()
  const [row] = await tx
    .select({ ...fields, storageRef: c.storageRef })
    .from(c)
    .where(
      and(
        wherePersonal(actor, selection),
        eq(c.itemId, query.itemId),
        alive(selection),
        eq(c.revision, query.revision),
      ),
    )
  if (!row?.storageRef) throw new PintaCausalError('stale-base', query.itemId)
  if (mode !== 'archive' && !row.sha256)
    throw new PintaCausalError('unverified-content', query.itemId)
  return { entry: entry(row), storageRef: row.storageRef }
}

export class DrizzlePintaGraphRepository {
  protected readonly context: LearningCreationContext | null
  protected readonly selection: CreationSqlStoreSelection
  /** Virada, lote V7a: a leitura de suporte do grafo canônico (só leitura, como no V1). */
  protected readonly support: SupportPintaReadScope | null
  constructor(
    protected readonly db: Database,
    protected readonly clock: () => Date = () => new Date(),
    context?: LearningCreationContext | SupportPintaReadScope,
  ) {
    if (context instanceof SupportPintaReadScope) {
      this.context = null
      this.support = context
      this.selection = canonicalCreationSqlStore(context.identity)
      return
    }
    this.support = null
    this.context = context ?? null
    if (this.context) {
      if (!(this.context instanceof LearningCreationContext))
        throw new LearningIdentityUnavailableError()
      this.context.assertCurrent()
      this.selection = canonicalCreationSqlStore(this.context.identity)
    } else this.selection = LEGACY_CREATION_STORE
  }
  protected transaction<T>(
    actor: Actor,
    write: boolean,
    work: (tx: Tx, runtime: PintaSqlRuntime) => Promise<T>,
  ) {
    if (this.support) return withSupportPintaRead(this.db, this.support, actor, write, work)
    return withPintaSqlStore(this.db, this.clock, actor, this.selection, this.context, write, work)
  }

  async page(
    a: Actor,
    p: { epoch?: string; cursor?: string; reader: number },
  ): Promise<PintaCausalSnapshotPage> {
    const { rows, ...page } = await this.readPage(a, p, p.reader)
    return { protocol: 1, ...page, entries: rows.map(entry) }
  }

  async archivePage(
    a: Actor,
    p: { epoch?: string; cursor?: string },
  ): Promise<PintaCausalArchivePage> {
    const { rows, ...page } = await this.readPage(a, p, 'archive')
    return { archive: { ...page, entries: rows.map(entry) } }
  }

  /**
   * Seletor da galeria da aula (23/11/2026): o MESMO inventário do dono, sem o piso de leitor do
   * Pinta (a galeria não abre o documento), com a miniatura da cabeça confirmada de cada unidade.
   * A galeria pagina do mais novo para o mais antigo (`itemUpdatedAt` ao milissegundo, empate pelo
   * id decrescente): o desenho mais novo está sempre na primeira página, e o cursor continua a
   * mesma ordem dentro da época.
   */
  async galleryPage(
    a: Actor,
    p: { epoch?: string; cursor?: string },
  ): Promise<PintaCausalGalleryPage> {
    const { rows, ...page } = await this.readPage(a, p, 'archive', 'gallery')
    return {
      gallery: {
        ...page,
        entries: rows.map((row) => ({
          ...entry(row),
          // A miniatura é enfeite da lista: uma fora do contrato da criação vira `null`.
          thumb:
            row.thumb?.startsWith('data:image/') &&
            row.thumb.length <= CREATION_LIMITS.maxThumbChars
              ? row.thumb
              : null,
        })),
      },
    }
  }

  private readPage(
    a: Actor,
    p: { epoch?: string; cursor?: string },
    mode: number | 'archive',
    view: 'inventory' | 'gallery' = 'inventory',
  ) {
    return this.transaction(a, false, async (tx, { budget }) => {
      const selection = this.selection,
        c = selection.tables.creations,
        entryColumns = pintaEntryColumns(selection)
      if (p.cursor && !p.epoch) throw new PintaCausalError('epoch-changed')
      const state = await checkEpoch(tx, a, p.epoch, mode, selection, budget)
      const key = sql<string>`${c.itemId} collate "C"`
      const gallery = view === 'gallery'
      // A data da galeria é a do fio (milissegundos), para a ordem do banco ser a que o cliente confere.
      const newest = sql<Date>`date_trunc('milliseconds', ${c.itemUpdatedAt})`.mapWith(
        c.itemUpdatedAt,
      )
      let after: SQL | undefined
      if (p.cursor && gallery) {
        await budget()
        const [from] = await tx
          .select({ at: newest })
          .from(c)
          .where(and(wherePersonal(a, selection), alive(selection), eq(c.itemId, p.cursor)))
        // Na mesma época o cursor existe; sem ele a página seguinte pularia desenhos em silêncio.
        if (!from) throw new PintaCausalError('epoch-changed')
        after = sql`(${newest}, ${key}) < (${from.at.toISOString()}::timestamptz, ${p.cursor} collate "C")`
      } else if (p.cursor) after = gt(key, p.cursor)
      await budget()
      const rows = await tx
        // Só a galeria lê a miniatura (TOAST); o inventário do Pinta segue sem ela.
        .select({
          ...entryColumns,
          itemUpdatedAt: gallery ? newest : c.itemUpdatedAt,
          thumb: gallery ? c.thumb : sql<string | null>`null`,
        })
        .from(c)
        .where(and(wherePersonal(a, selection), alive(selection), after))
        .orderBy(...(gallery ? [desc(newest), desc(key)] : [key]))
        .limit(PINTA_CAUSAL_LIMITS.page + 1)
      const selected = rows.slice(0, PINTA_CAUSAL_LIMITS.page)
      return {
        epoch: state.epoch.toString(),
        requiredFormat: state.floor,
        rows: selected,
        nextCursor: rows.length > selected.length ? selected.at(-1)!.itemId : null,
      }
    })
  }

  item(a: Actor, p: { epoch: string; itemId: string; revision: number; reader: number }) {
    return this.readItem(a, p, p.reader)
  }
  async archiveItem(a: Actor, p: { epoch: string; itemId: string; revision: number }) {
    return { archive: await this.readItem(a, p, 'archive') }
  }
  /**
   * A entrega da galeria confere a cabeça confirmada pela revisão e pelo hash que o seletor viu,
   * sem depender da época do grafo: outro desenho editado depois da lista não invalida este.
   */
  galleryItem(a: Actor, p: { itemId: string; revision: number }) {
    return this.readItem(a, p, 'archive')
  }
  private readItem(
    a: Actor,
    p: { epoch?: string; itemId: string; revision: number },
    mode: number | 'archive',
  ) {
    return this.transaction(a, false, async (tx, { budget }) => {
      const selection = this.selection
      return readCommittedPintaItem(tx, a, p, mode, selection, budget)
    })
  }

  backfillTicket(a: Actor, p: { epoch: string; itemId: string; revision: number; reader: number }) {
    return this.transaction(a, true, async (tx, { budget }) => {
      const selection = this.selection,
        c = selection.tables.creations,
        entryColumns = pintaEntryColumns(selection)
      await checkEpoch(tx, a, p.epoch, p.reader, selection, budget)
      await budget()
      const [row] = await tx
        .select({ ...entryColumns, storageRef: c.storageRef, ticket: c.backfillTicket })
        .from(c)
        .where(
          and(
            wherePersonal(a, selection),
            eq(c.itemId, p.itemId),
            alive(selection),
            eq(c.revision, p.revision),
          ),
        )
        .for('update')
      if (!row?.storageRef || row.sha256) throw new PintaCausalError('stale-base', p.itemId)
      const now = this.clock()
      const prev = row.ticket
      const binding =
        prev &&
        prev.storageRef === row.storageRef &&
        prev.binding.revision === p.revision &&
        prev.binding.baseEpoch === p.epoch &&
        Date.parse(prev.binding.expiresAt) > now.getTime()
          ? prev.binding
          : {
              namespace: namespace(a),
              itemId: p.itemId,
              revision: p.revision,
              nonce: randomUUID(),
              baseEpoch: p.epoch,
              expiresAt: new Date(now.getTime() + 600_000).toISOString(),
            }
      if (binding !== prev?.binding) {
        await budget()
        await trackPintaObjects(tx, a, binding, selection)
        await budget()
        await tx
          .update(c)
          .set({ backfillTicket: { binding, storageRef: row.storageRef } })
          .where(and(wherePersonal(a, selection), eq(c.itemId, p.itemId)))
      }
      return { binding, storageRef: row.storageRef, entry: entry(row) }
    })
  }

  backfillAttest(a: Actor, p: PintaCausalBackfillAttestation) {
    return this.transaction(a, true, async (tx, { budget }) => {
      const selection = this.selection,
        c = selection.tables.creations,
        entryColumns = pintaEntryColumns(selection)
      const b = p.binding
      if (b.namespace.userId !== a.userId || b.namespace.audience !== a.audience)
        throw new PintaCausalError('unverified-content')
      await budget()
      const [row] = await tx
        .select({ ...entryColumns, ticket: c.backfillTicket, storageRef: c.storageRef })
        .from(c)
        .where(
          and(
            wherePersonal(a, selection),
            eq(c.itemId, b.itemId),
            eq(c.revision, b.revision),
            alive(selection),
          ),
        )
        .for('update')
      if (
        row?.storageRef === creationProtocolObjectKey(selection, pintaCausalBlobKey(b, 'sealed')) &&
        row.sha256 === p.sha256
      )
        return { entry: entry(row) }
      await checkEpoch(tx, a, b.baseEpoch, PINTA_INVENTORY_READER_VERSION, selection, budget)
      if (
        !row?.ticket ||
        row.ticket.storageRef !== row.storageRef ||
        row.ticket.binding.nonce !== b.nonce ||
        row.ticket.binding.expiresAt !== b.expiresAt ||
        row.ticket.binding.baseEpoch !== b.baseEpoch ||
        Date.parse(b.expiresAt) <= this.clock().getTime() ||
        p.manifest.name !== row.name ||
        p.manifest.kind !== row.kind ||
        p.manifest.itemId !== row.itemId
      )
        throw new PintaCausalError('unverified-content', b.itemId)
      this.context?.restrictUntil(b.expiresAt)
      if (selection.kind === 'canonical') {
        try {
          await assertCanonicalCreationObjectsPromotable(tx, {
            identity: selection.identity,
            tool: 'pinta',
            objectKeys: [creationProtocolObjectKey(selection, pintaCausalBlobKey(b, 'sealed'))],
            beforeSql: budget,
          })
        } catch (error) {
          if (error instanceof CreationObjectNotPromotableError)
            throw new PintaCausalError('operation-expired')
          throw error
        }
      }
      await budget()
      await retirePintaPointer(tx, a, b.itemId, b.revision, row.storageRef, this.clock(), selection)
      await budget()
      const epoch = await bumpPintaEpoch(tx, a, false, 1, selection)
      await budget()
      const patch = {
          storageRef: creationProtocolObjectKey(selection, pintaCausalBlobKey(b, 'sealed')),
          causalSha256: p.sha256,
          causalManifest: p.manifest,
          layoutRevision: p.manifest.sheet ? epoch : null,
          backfillTicket: null,
        },
        where = and(wherePersonal(a, selection), eq(c.itemId, b.itemId))
      const [verified] =
        selection.kind === 'canonical'
          ? await tx
              .update(selection.tables.creations)
              .set(patch)
              .where(where)
              .returning(entryColumns)
          : await tx
              .update(selection.tables.creations)
              .set(patch)
              .where(where)
              .returning(entryColumns)
      if (!verified) throw new PintaCausalError('stale-base', b.itemId)
      return { entry: entry(verified) }
    })
  }
}
