import {
  ageInYears,
  type FamilyDirectoryDetail,
  type FamilyDirectoryItem,
  type FamilyDirectoryPage,
} from '@sistemazero/core/family-directory'
import type { FamilyMemberPermission } from '@sistemazero/core/family-identity'
import { and, asc, count, desc, eq, inArray, isNull, or, type SQL, sql } from 'drizzle-orm'
import type { FamilyDirectoryReader } from '../../../domain/ports/family-directory.port'
import type { Database } from './db'
import { familyAccounts, familyMembers, profiles, studyDevices, studyGrants, users } from './schema'

/** `%` e `_` digitados viram literais na busca (o ILIKE não interpreta o que a pessoa digitou). */
function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (char) => `\\${char}`)}%`
}

const activeMembership = () =>
  or(isNull(familyMembers.endsAt), sql`${familyMembers.endsAt} > now()`) as SQL

/**
 * Leitura da família para a equipe, só no schema `auth`: famílias, responsáveis com vínculo
 * ativo, crianças ativas e aparelhos de estudo. Nada aqui decide autoridade.
 */
export class DrizzleFamilyDirectoryReader implements FamilyDirectoryReader {
  constructor(private readonly db: Database) {}

  async search(input: {
    q: string | null
    limit: number
    offset: number
    today: string
  }): Promise<FamilyDirectoryPage> {
    const filter = input.q ? this.matches(likePattern(input.q)) : undefined
    const [rows, totals] = await Promise.all([
      this.db
        .select({
          id: familyAccounts.id,
          state: familyAccounts.state,
          principalUserId: familyAccounts.principalUserId,
          createdAt: familyAccounts.createdAt,
        })
        .from(familyAccounts)
        .where(filter)
        .orderBy(desc(familyAccounts.createdAt), asc(familyAccounts.id))
        .limit(input.limit)
        .offset(input.offset),
      this.db.select({ total: count() }).from(familyAccounts).where(filter),
    ])
    return {
      items: await this.hydrate(rows, input.today),
      total: Number(totals[0]?.total ?? 0),
    }
  }

  async get(familyId: string, today: string): Promise<FamilyDirectoryDetail | null> {
    const rows = await this.db
      .select({
        id: familyAccounts.id,
        state: familyAccounts.state,
        principalUserId: familyAccounts.principalUserId,
        createdAt: familyAccounts.createdAt,
      })
      .from(familyAccounts)
      .where(eq(familyAccounts.id, familyId))
      .limit(1)
    const [item] = await this.hydrate(rows, today)
    if (!item) return null
    const devices = await this.db
      .select({
        id: studyDevices.id,
        createdAt: studyDevices.createdAt,
        expiresAt: studyDevices.expiresAt,
        retiredAt: studyDevices.retiredAt,
      })
      .from(studyDevices)
      .where(eq(studyDevices.familyId, familyId))
      .orderBy(desc(studyDevices.createdAt))
      .limit(50)
    const grants = devices.length
      ? await this.db
          .select({
            deviceId: studyGrants.deviceId,
            profileId: studyGrants.profileId,
            name: profiles.name,
            label: studyGrants.label,
            lastUsedAt: studyGrants.lastUsedAt,
            revokedAt: studyGrants.revokedAt,
          })
          .from(studyGrants)
          .innerJoin(profiles, eq(profiles.id, studyGrants.profileId))
          .where(
            inArray(
              studyGrants.deviceId,
              devices.map((device) => device.id),
            ),
          )
      : []
    return {
      ...item,
      devices: devices.map((device) => ({
        deviceId: device.id,
        createdAt: device.createdAt.toISOString(),
        expiresAt: device.expiresAt.toISOString(),
        retiredAt: device.retiredAt?.toISOString() ?? null,
        profiles: grants
          .filter((grant) => grant.deviceId === device.id)
          .map((grant) => ({
            profileId: grant.profileId,
            name: grant.name,
            label: grant.label,
            lastUsedAt: grant.lastUsedAt?.toISOString() ?? null,
            revokedAt: grant.revokedAt?.toISOString() ?? null,
          })),
      })),
    }
  }

  async familiesOfUser(userId: string): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ id: familyAccounts.id })
      .from(familyAccounts)
      .leftJoin(
        familyMembers,
        and(eq(familyMembers.familyId, familyAccounts.id), activeMembership()),
      )
      .where(or(eq(familyAccounts.principalUserId, userId), eq(familyMembers.userId, userId)))
      .orderBy(asc(familyAccounts.id))
      .limit(20)
    return rows.map((row) => row.id)
  }

  /**
   * Responsável (vínculo ativo) ou titular por nome ou e-mail, ou criança ativa por nome ou
   * apelido.
   */
  private matches(pattern: string): SQL {
    return sql`(
      exists (
        select 1 from ${users}
        where ${users.id} = ${familyAccounts.principalUserId}
          and (${users.email} ilike ${pattern}
            or (${users.firstName} || ' ' || ${users.lastName}) ilike ${pattern})
      )
      or exists (
        select 1 from ${familyMembers}
        join ${users} on ${users.id} = ${familyMembers.userId}
        where ${familyMembers.familyId} = ${familyAccounts.id}
          and (${familyMembers.endsAt} is null or ${familyMembers.endsAt} > now())
          and (${users.email} ilike ${pattern}
            or (${users.firstName} || ' ' || ${users.lastName}) ilike ${pattern})
      )
      or exists (
        select 1 from ${profiles}
        where ${profiles.familyId} = ${familyAccounts.id}
          and ${profiles.status} = 'active'
          and (${profiles.name} ilike ${pattern} or coalesce(${profiles.publicNickname}, '') ilike ${pattern})
      )
    )`
  }

  private async hydrate(
    rows: {
      id: string
      state: FamilyDirectoryItem['state']
      principalUserId: string | null
      createdAt: Date
    }[],
    today: string,
  ): Promise<FamilyDirectoryItem[]> {
    if (rows.length === 0) return []
    const ids = rows.map((row) => row.id)
    const [members, children] = await Promise.all([
      this.db
        .select({
          familyId: familyMembers.familyId,
          userId: familyMembers.userId,
          permissions: familyMembers.permissions,
          startsAt: familyMembers.startsAt,
          firstName: users.firstName,
          lastName: users.lastName,
          email: users.email,
        })
        .from(familyMembers)
        .innerJoin(users, eq(users.id, familyMembers.userId))
        .where(and(inArray(familyMembers.familyId, ids), activeMembership()))
        .orderBy(asc(familyMembers.startsAt)),
      this.db
        .select({
          familyId: profiles.familyId,
          id: profiles.id,
          name: profiles.name,
          nickname: profiles.publicNickname,
          birthDate: profiles.birthDate,
        })
        .from(profiles)
        .where(and(inArray(profiles.familyId, ids), eq(profiles.status, 'active')))
        .orderBy(asc(profiles.sortOrder), asc(profiles.createdAt)),
    ])
    // O titular sem vínculo ativo (família migrada ou vínculo encerrado) aparece mesmo assim. A
    // conferência é pela PRÓPRIA família: ser membro de outra família da mesma página não conta.
    const principalIds = [
      ...new Set(
        rows.flatMap((row) =>
          row.principalUserId &&
          !members.some(
            (member) => member.familyId === row.id && member.userId === row.principalUserId,
          )
            ? [row.principalUserId]
            : [],
        ),
      ),
    ]
    const principals = principalIds.length
      ? await this.db
          .select({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
          })
          .from(users)
          .where(inArray(users.id, principalIds))
      : []
    return rows.map((row) => ({
      familyId: row.id,
      state: row.state,
      createdAt: row.createdAt.toISOString(),
      guardians: [
        ...principals
          .filter(
            (principal) =>
              principal.id === row.principalUserId &&
              !members.some(
                (member) => member.familyId === row.id && member.userId === principal.id,
              ),
          )
          .map((principal) => ({
            userId: principal.id,
            name: `${principal.firstName} ${principal.lastName}`.trim() || principal.email,
            email: principal.email,
            permissions: [] as FamilyMemberPermission[],
            principal: true,
            since: row.createdAt.toISOString(),
          })),
        ...members
          .filter((member) => member.familyId === row.id)
          .map((member) => ({
            userId: member.userId,
            name: `${member.firstName} ${member.lastName}`.trim() || member.email,
            email: member.email,
            permissions: [...member.permissions] as FamilyMemberPermission[],
            principal: member.userId === row.principalUserId,
            since: member.startsAt.toISOString(),
          })),
      ],
      children: children
        .filter((child) => child.familyId === row.id)
        .map((child) => ({
          profileId: child.id,
          name: child.name,
          nickname: child.nickname,
          ageYears: ageInYears(child.birthDate, today),
        })),
    }))
  }
}
