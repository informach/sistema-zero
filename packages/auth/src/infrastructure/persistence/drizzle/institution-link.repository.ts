import { ValidationError } from '@sistemazero/core/errors'
import { and, asc, eq, getTableColumns, gt, isNull, lte, ne, or, sql } from 'drizzle-orm'
import type {
  InstitutionLinkRecord,
  InstitutionLinkSubject,
} from '../../../domain/institution-links/institution-link'
import type {
  FindInForceInput,
  InstitutionLinkRepository,
  SaveInstitutionLinkInput,
} from '../../../domain/ports/institution-link-repository.port'
import type { Database } from './db'
import { institutionLinks } from './schema'

type Row = typeof institutionLinks.$inferSelect

/** Vínculos com instituições (Famílias e Escolas, lote 10). */
export class DrizzleInstitutionLinkRepository implements InstitutionLinkRepository {
  constructor(private readonly db: Database) {}

  async listInForce(
    subject: InstitutionLinkSubject,
    at: Date,
    limit: number,
  ): Promise<InstitutionLinkRecord[]> {
    const rows = await this.db
      .select()
      .from(institutionLinks)
      .where(
        and(
          eq(institutionLinks.subjectId, subject.id),
          // O perfil-padrão legado tem o id da conta: o tipo separa os dois.
          eq(institutionLinks.subjectKind, subject.kind),
          inForce(at),
        ),
      )
      .orderBy(
        asc(institutionLinks.startsAt),
        asc(institutionLinks.createdAt),
        asc(institutionLinks.id),
      )
      .limit(limit)
    return rows.map(toRecord)
  }

  async findInForce(input: FindInForceInput): Promise<InstitutionLinkRecord[]> {
    const rows = await this.db
      .select()
      .from(institutionLinks)
      .where(
        and(
          eq(institutionLinks.subjectId, input.subjectId),
          input.subjectKind ? eq(institutionLinks.subjectKind, input.subjectKind) : undefined,
          eq(institutionLinks.institutionId, input.institutionId),
          input.role ? eq(institutionLinks.role, input.role) : undefined,
          inForce(input.at),
        ),
      )
      .orderBy(asc(institutionLinks.startsAt), asc(institutionLinks.id))
    return rows.map(toRecord)
  }

  async save(
    input: SaveInstitutionLinkInput,
  ): Promise<{ link: InstitutionLinkRecord; created: boolean }> {
    // Um INSERT só, atômico: o único parcial (sujeito, instituição, papel) entre os não
    // encerrados decide entre criar e atualizar, inclusive com dois pedidos ao mesmo tempo.
    // `xmax = 0` na linha devolvida = foi criada agora.
    const [row] = await this.insertOrUpdate(input)
    if (!row) throw new Error('Gravação do vínculo não devolveu a linha')
    const { inserted, ...link } = row
    return { link: toRecord(link), created: inserted === true }
  }

  private async insertOrUpdate(input: SaveInstitutionLinkInput) {
    try {
      return await this.upsert(input)
    } catch (error) {
      // O fim antes do início gravado (o pedido sem `startsAt` não sabe o início): o CHECK recusa.
      if (constraintOf(error) === 'institution_links_period_ck')
        throw new ValidationError('O fim do vínculo precisa ser depois do início')
      throw error
    }
  }

  private upsert(input: SaveInstitutionLinkInput) {
    return this.db
      .insert(institutionLinks)
      .values({
        id: input.id,
        subjectId: input.subjectId,
        subjectKind: input.subjectKind,
        institutionId: input.institutionId,
        institutionKind: input.institutionKind,
        role: input.role,
        grade: input.grade ?? null,
        status: input.status ?? 'active',
        startsAt: input.startsAt ?? input.now,
        endsAt: input.endsAt ?? null,
        createdAt: input.now,
        updatedAt: input.now,
      })
      .onConflictDoUpdate({
        target: [institutionLinks.subjectId, institutionLinks.institutionId, institutionLinks.role],
        // Mesmo predicado do índice `institution_links_open_uq` (o Postgres exige para inferi-lo).
        targetWhere: sql`status <> 'ended'`,
        // Só o que o pedido trouxe: o resto da linha aberta continua como estava.
        set: {
          institutionKind: input.institutionKind,
          updatedAt: input.now,
          ...(input.grade !== undefined ? { grade: input.grade } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
          ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
        },
      })
      .returning({ ...getTableColumns(institutionLinks), inserted: sql<boolean>`(xmax = 0)` })
  }

  async end(id: string, at: Date): Promise<InstitutionLinkRecord | null> {
    const [ended] = await this.db
      .update(institutionLinks)
      .set({ status: 'ended', endsAt: at, updatedAt: at })
      .where(and(eq(institutionLinks.id, id), ne(institutionLinks.status, 'ended')))
      .returning()
    if (ended) return toRecord(ended)
    // Já encerrado (repetição do pedido) volta como está; id desconhecido → null.
    const [existing] = await this.db
      .select()
      .from(institutionLinks)
      .where(eq(institutionLinks.id, id))
      .limit(1)
    return existing ? toRecord(existing) : null
  }
}

/** O nome da constraint de um erro do Postgres (o drizzle ENVELOPA o erro em `cause`). */
function constraintOf(error: unknown): string | null {
  let current: unknown = error
  for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth++) {
    const c = current as { code?: unknown; constraint_name?: unknown; constraint?: unknown }
    if (c.code === '23514') {
      const name = c.constraint_name ?? c.constraint
      return typeof name === 'string' ? name : null
    }
    current = (current as { cause?: unknown }).cause
  }
  return null
}

/** Ativo e no prazo (a mesma régua de `isLinkInForce`). */
function inForce(at: Date) {
  return and(
    eq(institutionLinks.status, 'active'),
    lte(institutionLinks.startsAt, at),
    or(isNull(institutionLinks.endsAt), gt(institutionLinks.endsAt, at)),
  )
}

function toRecord(row: Row): InstitutionLinkRecord {
  return {
    id: row.id,
    subjectId: row.subjectId,
    subjectKind: row.subjectKind,
    institutionId: row.institutionId,
    institutionKind: row.institutionKind,
    role: row.role,
    grade: row.grade,
    status: row.status,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}
