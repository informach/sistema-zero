import { and, eq, sql } from 'drizzle-orm'
import type {
  CreateInstitutionWallInput,
  InstitutionWallRecord,
  InstitutionWallRepository,
  InstitutionWallTransaction,
  UpdateInstitutionWallInput,
} from '../../../domain/ports/institution-wall-repository.port'
import type { Database } from './db'
import { channels, spaces, wallParticipants } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * O acesso gravado no servidor da instituição: `role_gated` sem papel (ninguém). Quem decide é a
 * regra do vínculo; um caminho que esquecesse a regra cairia FECHADO, nunca aberto (seção 2.3).
 */
const NOBODY = { visibility: 'role_gated' as const, courses: [], communities: [], roles: [] }

class DrizzleInstitutionWallTransaction implements InstitutionWallTransaction {
  constructor(private readonly tx: Transaction) {}

  async findByInstitution(institutionId: string): Promise<InstitutionWallRecord | null> {
    const [row] = await this.tx
      .select({
        spaceId: spaces.id,
        slug: spaces.slug,
        syncVersion: spaces.institutionSyncVersion,
      })
      .from(spaces)
      .where(eq(spaces.institutionId, institutionId))
      .for('update')
      .limit(1)
    if (!row) return null
    return { spaceId: row.spaceId, slug: row.slug, syncVersion: row.syncVersion ?? 0 }
  }

  async createWall(input: CreateInstitutionWallInput): Promise<void> {
    await this.tx.insert(spaces).values({
      id: input.spaceId,
      version: 0,
      slug: input.slug,
      // O nome do servidor é o da instituição (a fila de moderação da equipe mostra este nome).
      name: input.name,
      description: null,
      iconUrl: null,
      audience: 'kids',
      accessConfig: NOBODY,
      // Comentário de criança passa pela equipe, como em todo espaço Kids.
      requiresApproval: true,
      teaserWhenLocked: false,
      sortOrder: sql`coalesce((select max(${spaces.sortOrder}) + 1 from ${spaces} where ${spaces.audience} = 'kids'), 0)`,
      status: 'active',
      wallKind: 'instituicao',
      institutionId: input.institutionId,
      institutionKind: input.kind,
      institutionName: input.name,
      institutionStatus: input.status,
      wallOpen: input.open,
      institutionSyncVersion: input.version,
      createdAt: input.now,
      updatedAt: input.now,
    })
    if (input.channels.length === 0) return
    await this.tx.insert(channels).values(
      input.channels.map((channel, index) => ({
        id: channel.id,
        version: 0,
        spaceId: input.spaceId,
        slug: channel.slug,
        name: channel.name,
        topic: null,
        // Herda o "ninguém" do servidor; a regra do vínculo decide.
        accessConfig: null,
        // A criança não posta livre: só a publicação de projeto vira post.
        postingPolicy: 'staff_only' as const,
        requiresApproval: null,
        sortOrder: index,
        status: 'active' as const,
        segment: channel.segment,
        createdAt: input.now,
        updatedAt: input.now,
      })),
    )
  }

  async updateWall(input: UpdateInstitutionWallInput): Promise<void> {
    await this.tx
      .update(spaces)
      .set({
        name: input.name,
        institutionKind: input.kind,
        institutionName: input.name,
        institutionStatus: input.status,
        // Encerrada: o servidor sai do ar para todos menos a equipe; os posts ficam guardados.
        status: input.status === 'encerrada' ? 'archived' : 'active',
        wallOpen: input.open,
        institutionSyncVersion: input.version,
        version: sql`${spaces.version} + 1`,
        updatedAt: input.now,
      })
      .where(eq(spaces.id, input.spaceId))
  }

  async replaceParticipants(
    spaceId: string,
    profileIds: readonly string[],
    now: Date,
  ): Promise<void> {
    await this.tx.delete(wallParticipants).where(eq(wallParticipants.spaceId, spaceId))
    if (profileIds.length === 0) return
    await this.tx
      .insert(wallParticipants)
      .values(profileIds.map((profileId) => ({ spaceId, profileId, createdAt: now })))
      .onConflictDoNothing()
  }
}

/** O mural de cada instituição (lote 17): a sincronização e o participante da clínica. */
export class DrizzleInstitutionWallRepository implements InstitutionWallRepository {
  constructor(private readonly db: Database) {}

  async inTransaction<T>(
    institutionId: string,
    work: (tx: InstitutionWallTransaction) => Promise<T>,
  ): Promise<T> {
    return this.db.transaction(async (tx) => {
      // Duas sincronizações da mesma instituição em corrida, sem servidor ainda: a trava por
      // instituição serializa as duas (o `FOR UPDATE` só trava linha que já existe).
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`hub-institution-wall:${institutionId}`}, 0))`,
      )
      return work(new DrizzleInstitutionWallTransaction(tx))
    })
  }

  async isParticipant(spaceId: string, profileId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ spaceId: wallParticipants.spaceId })
      .from(wallParticipants)
      .where(and(eq(wallParticipants.spaceId, spaceId), eq(wallParticipants.profileId, profileId)))
      .limit(1)
    return Boolean(row)
  }
}
