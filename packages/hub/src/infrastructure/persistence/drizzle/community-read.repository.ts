import { INSTITUTION_GRADES, type InstitutionGrade } from '@sistemazero/core/institutions'
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm'
import type { CommunityReadRepository } from '../../../domain/ports/community-read-repository.port'
import type { Audience, Channel, Space } from '../../../domain/space/space'
import type { Database } from './db'
import { channels, spaces, threads } from './schema'
import { toChannel, toSpace } from './space-mapping'

export class DrizzleCommunityReadRepository implements CommunityReadRepository {
  constructor(private readonly db: Database) {}

  async listActiveSpaces(audience: Audience): Promise<Space[]> {
    const rows = await this.db
      .select()
      .from(spaces)
      .where(
        and(
          eq(spaces.audience, audience),
          eq(spaces.status, 'active'),
          // Lote 17 (regra adotada 67): o mural de uma instituição nunca aparece na lista geral.
          isNull(spaces.institutionId),
        ),
      )
      .orderBy(asc(spaces.sortOrder), asc(spaces.name))
    return rows.map(toSpace)
  }

  async findActiveSpaceById(id: string): Promise<Space | null> {
    const [row] = await this.db
      .select()
      .from(spaces)
      .where(and(eq(spaces.id, id), eq(spaces.status, 'active')))
      .limit(1)
    return row ? toSpace(row) : null
  }

  async findActiveSpaceBySlug(slug: string): Promise<Space | null> {
    const [row] = await this.db
      .select()
      .from(spaces)
      .where(and(eq(spaces.slug, slug), eq(spaces.status, 'active')))
      .limit(1)
    return row ? toSpace(row) : null
  }

  async listActiveChannels(spaceId: string): Promise<Channel[]> {
    const rows = await this.db
      .select()
      .from(channels)
      .where(and(eq(channels.spaceId, spaceId), eq(channels.status, 'active')))
      // Desempate ESTÁVEL: sem ele, canais com o mesmo sortOrder vinham em ordem
      // arbitrária do Postgres → `channels[0]` (a "parede" do Mural) ficava não
      // determinístico se o space ganhasse um 2º canal no sortOrder default.
      .orderBy(asc(channels.sortOrder), asc(channels.createdAt), asc(channels.id))
    return rows.map(toChannel)
  }

  async findActiveChannelById(id: string): Promise<Channel | null> {
    const [row] = await this.db
      .select()
      .from(channels)
      .where(and(eq(channels.id, id), eq(channels.status, 'active')))
      .limit(1)
    return row ? toChannel(row) : null
  }

  async findSpaceByChannelId(channelId: string): Promise<Space | null> {
    const [row] = await this.db
      .select({ space: spaces })
      .from(channels)
      .innerJoin(spaces, eq(spaces.id, channels.spaceId))
      .where(eq(channels.id, channelId))
      .limit(1)
    return row ? toSpace(row.space) : null
  }

  async listInstitutionWalls(institutionIds: readonly string[]): Promise<Space[]> {
    if (institutionIds.length === 0) return []
    const rows = await this.db
      .select()
      .from(spaces)
      .where(and(inArray(spaces.institutionId, [...institutionIds]), eq(spaces.status, 'active')))
      .orderBy(asc(spaces.name))
    return rows.map(toSpace)
  }

  async wallGrades(channelId: string): Promise<InstitutionGrade[]> {
    const rows = await this.db
      .selectDistinct({ grade: threads.authorGrade })
      .from(threads)
      .where(
        and(
          eq(threads.channelId, channelId),
          eq(threads.status, 'visible'),
          sql`${threads.authorGrade} is not null`,
        ),
      )
    const present = new Set(rows.map((r) => r.grade))
    return INSTITUTION_GRADES.filter((grade) => present.has(grade))
  }
}
