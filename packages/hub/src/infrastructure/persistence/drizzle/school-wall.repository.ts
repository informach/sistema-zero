import {
  isSchoolWallCursor,
  type SchoolWallHubCount,
  type SchoolWallHubCounts,
  type SchoolWallHubDecide,
  type SchoolWallHubPage,
  type SchoolWallHubPost,
  type SchoolWallHubQuery,
  type SchoolWallHubSubmit,
  type SchoolWallHubWithdraw,
} from '@sistemazero/core/institutions'
import {
  type AnyColumn,
  and,
  desc,
  eq,
  ilike,
  inArray,
  notExists,
  type SQL,
  sql,
} from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { ValidationError } from '../../../domain/shared/errors'
import {
  SchoolWallAlreadyDecidedError,
  SchoolWallPostNotFoundError,
  type SchoolWallRepository,
  SchoolWallRequestConflictError,
  SchoolWallSourceChangedError,
} from '../../../domain/space/school-wall'
import type { Database } from './db'
import { escapeLike, isUniqueViolation } from './pg-errors'
import { schoolWallPosts } from './school-wall.schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Runner = Database | Transaction

/** O instante com os microssegundos, em UTC (o `Date` do JavaScript arredonda para ms). */
function exactInstant(column: AnyColumn) {
  return sql<string>`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`
}

const columns = {
  id: schoolWallPosts.id,
  institutionId: schoolWallPosts.institutionId,
  profileId: schoolWallPosts.profileId,
  classId: schoolWallPosts.classId,
  lessonId: schoolWallPosts.lessonId,
  blockId: schoolWallPosts.blockId,
  revision: schoolWallPosts.sourceRevision,
  contentFingerprint: schoolWallPosts.sourceFingerprint,
  title: schoolWallPosts.title,
  status: schoolWallPosts.status,
  reason: schoolWallPosts.reason,
  decidedByAccountId: schoolWallPosts.decidedByAccountId,
  decidedRole: schoolWallPosts.decidedRole,
  decidedAt: sql<
    string | null
  >`case when ${schoolWallPosts.decidedAt} is null then null else ${exactInstant(schoolWallPosts.decidedAt)} end`,
  createdAt: exactInstant(schoolWallPosts.createdAt),
  updatedAt: exactInstant(schoolWallPosts.updatedAt),
}

function encodeCursor(post: SchoolWallHubPost): string {
  return `${post.createdAt}|${post.id}`
}

/** Revisão do C4: o cursor torto é recusado aqui também (nunca vira "sem cursor"). */
function decodeCursor(cursor: string): { at: string; id: string } {
  if (!isSchoolWallCursor(cursor)) throw new ValidationError('Cursor do mural inválido.')
  const [at = '', id = ''] = cursor.split('|')
  return { at, id }
}

/** Um envio mais novo do mesmo jogo (o mesmo perfil, aula e bloco), para o "só o mais novo". */
const newer = alias(schoolWallPosts, 'newer')

function select(runner: Runner) {
  return runner.select(columns).from(schoolWallPosts)
}

/**
 * C4: o mural da escola no PostgreSQL. ⚠️ Toda leitura e toda escrita filtram pela escola E pela
 * lista de autores que o serviço das escolas mandou (a autoridade de agora). A busca pelo título é
 * literal (os curingas do LIKE escapados).
 */
export class DrizzleSchoolWallRepository implements SchoolWallRepository {
  constructor(private readonly db: Database) {}

  async submit(
    input: SchoolWallHubSubmit & { id: string; now: Date },
  ): Promise<{ post: SchoolWallHubPost; created: boolean }> {
    try {
      return await this.db.transaction(async (tx) => {
        const [same] = await select(tx)
          .where(
            and(
              eq(schoolWallPosts.institutionId, input.institutionId),
              eq(schoolWallPosts.profileId, input.profileId),
              eq(schoolWallPosts.requestId, input.requestId),
            ),
          )
          .limit(1)
        if (same) {
          // O mesmo pedido só devolve o mesmo envio do mesmo jogo.
          if (
            same.blockId !== input.blockId ||
            same.lessonId !== input.lessonId ||
            same.revision !== input.revision ||
            same.contentFingerprint !== input.contentFingerprint
          )
            throw new SchoolWallRequestConflictError()
          return { post: same as SchoolWallHubPost, created: false }
        }
        const [live] = await select(tx)
          .where(
            and(
              eq(schoolWallPosts.institutionId, input.institutionId),
              eq(schoolWallPosts.profileId, input.profileId),
              eq(schoolWallPosts.blockId, input.blockId),
              inArray(schoolWallPosts.status, ['esperando', 'aprovado']),
            ),
          )
          .for('update')
          .limit(1)
        // A mesma versão ainda viva: nada muda (a aprovação não volta a esperar).
        if (
          live &&
          live.revision === input.revision &&
          live.contentFingerprint === input.contentFingerprint
        )
          return { post: live as SchoolWallHubPost, created: false }
        if (live)
          await tx
            .update(schoolWallPosts)
            .set({ status: 'substituido', updatedAt: input.now })
            .where(eq(schoolWallPosts.id, live.id))
        await tx.insert(schoolWallPosts).values({
          id: input.id,
          institutionId: input.institutionId,
          profileId: input.profileId,
          classId: input.classId,
          lessonId: input.lessonId,
          blockId: input.blockId,
          sourceRevision: input.revision,
          sourceFingerprint: input.contentFingerprint,
          title: input.title,
          status: 'esperando',
          reason: null,
          requestId: input.requestId,
          decidedByAccountId: null,
          decidedRole: null,
          decidedAt: null,
          createdAt: input.now,
          updatedAt: input.now,
        })
        const [created] = await select(tx).where(eq(schoolWallPosts.id, input.id)).limit(1)
        if (!created) throw new SchoolWallRequestConflictError()
        return { post: created as SchoolWallHubPost, created: true }
      })
    } catch (error) {
      // O mesmo jogo (ou o mesmo pedido) ao mesmo tempo: um vence no índice único.
      if (isUniqueViolation(error)) throw new SchoolWallRequestConflictError()
      throw error
    }
  }

  /** O filtro da autoridade (a escola, os autores e as situações), o mesmo da consulta e da conta. */
  private scope(input: SchoolWallHubCount): SQL[] {
    return [
      eq(schoolWallPosts.institutionId, input.institutionId),
      inArray(schoolWallPosts.profileId, [...input.authors]),
      inArray(schoolWallPosts.status, [...input.statuses]),
    ]
  }

  async query(input: SchoolWallHubQuery): Promise<SchoolWallHubPage> {
    const cursor = input.cursor ? decodeCursor(input.cursor) : null
    if (!input.authors.length || !input.statuses.length) return { items: [], nextCursor: null }
    const filters = this.scope(input)
    // A aba "Meus": o envio que tem um mais novo do mesmo jogo (em qualquer situação) fica de fora.
    if (input.latestPerGame)
      filters.push(
        notExists(
          this.db
            .select({ one: sql`1` })
            .from(newer)
            .where(
              and(
                eq(newer.institutionId, schoolWallPosts.institutionId),
                eq(newer.profileId, schoolWallPosts.profileId),
                eq(newer.lessonId, schoolWallPosts.lessonId),
                eq(newer.blockId, schoolWallPosts.blockId),
                sql`(${newer.createdAt}, ${newer.id}) > (${schoolWallPosts.createdAt}, ${schoolWallPosts.id})`,
              ),
            ),
        ),
      )
    if (input.postId) filters.push(eq(schoolWallPosts.id, input.postId))
    if (input.q) filters.push(ilike(schoolWallPosts.title, `%${escapeLike(input.q)}%`))
    if (cursor)
      filters.push(
        sql`(${schoolWallPosts.createdAt}, ${schoolWallPosts.id}) < (${cursor.at}::timestamptz, ${cursor.id}::uuid)`,
      )
    const rows = (await select(this.db)
      .where(and(...filters))
      .orderBy(desc(schoolWallPosts.createdAt), desc(schoolWallPosts.id))
      .limit(input.limit + 1)) as SchoolWallHubPost[]
    const items = rows.slice(0, input.limit)
    const last = items.at(-1)
    return {
      items,
      nextCursor: rows.length > input.limit && last ? encodeCursor(last) : null,
    }
  }

  async count(input: SchoolWallHubCount): Promise<SchoolWallHubCounts> {
    if (!input.authors.length || !input.statuses.length) return { counts: [] }
    const rows = await this.db
      .select({ profileId: schoolWallPosts.profileId, count: sql<number>`count(*)::int` })
      .from(schoolWallPosts)
      .where(and(...this.scope(input)))
      .groupBy(schoolWallPosts.profileId)
    return { counts: rows.map((row) => ({ profileId: row.profileId, count: Number(row.count) })) }
  }

  async decide(input: SchoolWallHubDecide & { now: Date }): Promise<SchoolWallHubPost> {
    return this.db.transaction(async (tx) => {
      const [row] = await select(tx)
        .where(
          and(
            eq(schoolWallPosts.id, input.postId),
            eq(schoolWallPosts.institutionId, input.institutionId),
          ),
        )
        .for('update')
        .limit(1)
      const post = row as SchoolWallHubPost | undefined
      if (!post || !input.authors.includes(post.profileId)) throw new SchoolWallPostNotFoundError()
      const sameSource =
        post.revision === input.revision && post.contentFingerprint === input.contentFingerprint
      const target =
        input.decision === 'aprovar'
          ? 'aprovado'
          : input.decision === 'recusar'
            ? 'recusado'
            : 'retirado'
      // A mesma decisão de novo (resposta perdida): o mesmo envio, sem mudar nada.
      if (post.status === target && sameSource) return post
      if (input.decision === 'retirar') {
        if (post.status !== 'aprovado') throw new SchoolWallAlreadyDecidedError()
      } else {
        if (post.status !== 'esperando') throw new SchoolWallAlreadyDecidedError()
        // A aprovação prende a revisão e a impressão que a pessoa viu.
        if (!sameSource) throw new SchoolWallSourceChangedError()
      }
      await tx
        .update(schoolWallPosts)
        .set({
          status: target,
          reason: target === 'aprovado' ? null : input.reason,
          decidedByAccountId: input.actor.accountId,
          decidedRole: input.actor.role,
          decidedAt: input.now,
          updatedAt: input.now,
        })
        .where(eq(schoolWallPosts.id, post.id))
      const [updated] = await select(tx).where(eq(schoolWallPosts.id, post.id)).limit(1)
      if (!updated) throw new SchoolWallPostNotFoundError()
      return updated as SchoolWallHubPost
    })
  }

  async withdraw(input: SchoolWallHubWithdraw & { now: Date }): Promise<SchoolWallHubPost> {
    return this.db.transaction(async (tx) => {
      const [row] = await select(tx)
        .where(
          and(
            eq(schoolWallPosts.id, input.postId),
            eq(schoolWallPosts.institutionId, input.institutionId),
            eq(schoolWallPosts.profileId, input.profileId),
          ),
        )
        .for('update')
        .limit(1)
      const post = row as SchoolWallHubPost | undefined
      if (!post) throw new SchoolWallPostNotFoundError()
      if (post.status === 'cancelado') return post
      if (post.status !== 'esperando' && post.status !== 'aprovado')
        throw new SchoolWallAlreadyDecidedError()
      // Tirar o envio aprovado guarda a decisão que havia; a linha só sai do mural.
      await tx
        .update(schoolWallPosts)
        .set({ status: 'cancelado', updatedAt: input.now })
        .where(eq(schoolWallPosts.id, post.id))
      const [updated] = await select(tx).where(eq(schoolWallPosts.id, post.id)).limit(1)
      if (!updated) throw new SchoolWallPostNotFoundError()
      return updated as SchoolWallHubPost
    })
  }
}
