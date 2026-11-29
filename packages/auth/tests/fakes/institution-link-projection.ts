// Semente SQL explícita para testar a projeção e os CHECKs; não existe na API produtiva.
import { ValidationError } from '@sistemazero/core/errors'
import type {
  InstitutionGrade,
  InstitutionKind,
  InstitutionLinkRole,
} from '@sistemazero/core/institutions'
import { and, eq, getTableColumns, ne, sql } from 'drizzle-orm'
import type {
  InstitutionLinkRecord,
  InstitutionLinkSubjectKind,
} from '../../src/domain/institution-links/institution-link'
import type { Database } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleInstitutionLinkRepository } from '../../src/infrastructure/persistence/drizzle/institution-link.repository'
import { institutionLinks } from '../../src/infrastructure/persistence/drizzle/schema'
/** Gravar: cria ou atualiza o vínculo NÃO encerrado do mesmo sujeito, instituição e papel. */
export interface SaveInstitutionLinkInput {
  /** Usado só quando cria (o atualizado conserva o seu). */
  id: string
  subjectId: string
  subjectKind: InstitutionLinkSubjectKind
  institutionId: string
  institutionKind: InstitutionKind
  role: InstitutionLinkRole
  /** Ausente: ao criar `null`; ao atualizar, o gravado continua. `null` apaga. */
  grade?: InstitutionGrade | null
  /** Ausente: ao criar `active`; ao atualizar, o gravado continua. */
  status?: 'pending' | 'active'
  /** Ausente: ao criar vale `now`; ao atualizar, o início gravado continua. */
  startsAt?: Date
  /** Ausente: ao criar sem fim; ao atualizar, o fim gravado continua. `null` tira o fim. */
  endsAt?: Date | null
  now: Date
}

export class InstitutionLinkProjectionFixture extends DrizzleInstitutionLinkRepository {
  constructor(private readonly fixtureDb: Database) {
    super(fixtureDb)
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
    return this.fixtureDb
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
    const [ended] = await this.fixtureDb
      .update(institutionLinks)
      .set({ status: 'ended', endsAt: at, updatedAt: at })
      .where(and(eq(institutionLinks.id, id), ne(institutionLinks.status, 'ended')))
      .returning()
    if (ended) return toRecord(ended)
    // Já encerrado (repetição do pedido) volta como está; id desconhecido → null.
    const [existing] = await this.fixtureDb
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

function toRecord(row: typeof institutionLinks.$inferSelect): InstitutionLinkRecord {
  return row
}
