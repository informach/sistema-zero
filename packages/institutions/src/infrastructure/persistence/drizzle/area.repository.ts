import { COURTESY_OPEN_STATUSES, type InstitutionAreaRole } from '@sistemazero/core/institutions'
import { and, asc, count, desc, eq, gt, inArray, isNotNull, lte, sql } from 'drizzle-orm'
import type {
  AreaChildRecord,
  AreaCounts,
  AreaEnrollmentRecord,
  AreaInstitutionRecord,
  AreaMemberRef,
  AreaProfessionalRecord,
  AreaRun,
  AreaSystemRepository,
  AreaTenantReads,
  AreaTenantRepository,
  ChildPlanRecord,
  FollowUpRecord,
} from '../../../domain/area'
import type { AssignmentRecord } from '../../../domain/assignment'
import { assignmentRecord } from './assignment.repository'
import type { Database } from './db'
import {
  assignments,
  courtesies,
  courtesyCounts,
  enrollments,
  institutionCodes,
  institutions,
  invitations,
  staffEntries,
} from './schema'
import { type Transaction, withInstitution, withStaff } from './tenant'

// A área das instituições (Famílias e Escolas, lote 19; contrato
// `docs/familias-e-escolas/contratos/lote-19-area.md`, seções 5.7 e 8). ⚠️ Nenhuma migration: tudo
// cabe nas tabelas e permissões de hoje (o espaço já tem `UPDATE` em `enrollments` e lê
// `invitations`, `assignments`, `courtesies`, `courtesy_counts` e `institution_codes`).

const OPEN_PLAN = ['rascunho', 'ativa'] as const
const OPEN_COURTESY = [...COURTESY_OPEN_STATUSES]
/** O nome curto cabe no `varchar(80)` de `enrollments.professional_name`. */
const PROFESSIONAL_NAME_COLUMN = 80

type EnrollmentChildRow = {
  id: string
  profileId: string | null
  childName: string
  confirmedAt: Date | null
  authorizedAt: Date
  professionalUserId: string | null
  professionalName: string | null
}

const childColumns = {
  id: enrollments.id,
  profileId: enrollments.profileId,
  childName: enrollments.childName,
  confirmedAt: enrollments.confirmedAt,
  authorizedAt: enrollments.authorizedAt,
  professionalUserId: enrollments.professionalUserId,
  professionalName: enrollments.professionalName,
}

/** As crianças da área: a inscrição `confirmada` com perfil (a pendente e a cancelada nunca). */
const CONFIRMED_CHILD = and(eq(enrollments.status, 'confirmada'), isNotNull(enrollments.profileId))

/**
 * As leituras e a escrita da área dentro de UMA transação do espaço. ⚠️ Nenhuma consulta filtra por
 * `institution_id`: quem filtra é a política de linha (`withInstitution`). Os filtros por
 * `professional_user_id`, por papel e por `accepted_user_id` são de AUTORIZAÇÃO.
 */
class AreaTxReads implements AreaTenantReads {
  constructor(private readonly tx: Transaction) {}

  /** Os convites aceitos de profissional destas pessoas (o mais antigo de cada uma). */
  private async professionalInvites(
    userIds: readonly string[],
  ): Promise<Map<string, { invitationId: string; name: string | null }>> {
    const ids = [...new Set(userIds)]
    if (ids.length === 0) return new Map()
    const rows = await this.tx
      .select({
        id: invitations.id,
        userId: invitations.acceptedUserId,
        name: invitations.acceptedName,
      })
      .from(invitations)
      .where(
        and(
          eq(invitations.status, 'accepted'),
          eq(invitations.role, 'profissional'),
          inArray(invitations.acceptedUserId, ids),
        ),
      )
      .orderBy(asc(invitations.acceptedAt), asc(invitations.id))
    const out = new Map<string, { invitationId: string; name: string | null }>()
    for (const row of rows)
      if (row.userId && !out.has(row.userId))
        out.set(row.userId, { invitationId: row.id, name: row.name })
    return out
  }

  private async childRecords(rows: EnrollmentChildRow[]): Promise<AreaChildRecord[]> {
    const invites = await this.professionalInvites(
      rows.flatMap((row) => (row.professionalUserId ? [row.professionalUserId] : [])),
    )
    return rows.flatMap((row) => {
      if (!row.profileId || !row.confirmedAt) return []
      return [
        {
          enrollmentId: row.id,
          profileId: row.profileId,
          childName: row.childName,
          confirmedAt: row.confirmedAt.toISOString(),
          authorizedAt: row.authorizedAt.toISOString(),
          professionalUserId: row.professionalUserId,
          professionalName: row.professionalName,
          professional: row.professionalUserId
            ? (invites.get(row.professionalUserId) ?? null)
            : null,
        },
      ]
    })
  }

  async institution(): Promise<AreaInstitutionRecord | null> {
    const [row] = await this.tx
      .select({
        id: institutions.id,
        name: institutions.name,
        kind: institutions.kind,
        status: institutions.status,
        contractModes: institutions.contractModes,
        muralOn: institutions.muralOn,
        createdAt: institutions.createdAt,
      })
      .from(institutions)
      .limit(1)
    return row
      ? { ...row, contractModes: [...row.contractModes], createdAt: row.createdAt.toISOString() }
      : null
  }

  async activeMember(userId: string, role: InstitutionAreaRole): Promise<boolean> {
    const [row] = await this.tx
      .select({ id: invitations.id })
      .from(invitations)
      .where(
        and(
          eq(invitations.status, 'accepted'),
          eq(invitations.acceptedUserId, userId),
          eq(invitations.role, role),
        ),
      )
      .limit(1)
    return Boolean(row)
  }

  async counts(now: Date): Promise<AreaCounts> {
    const children = await this.tx
      .select({
        profileId: enrollments.profileId,
        professionalUserId: enrollments.professionalUserId,
      })
      .from(enrollments)
      .where(CONFIRMED_CHILD)
    const accepted = await this.tx
      .select({ userId: invitations.acceptedUserId })
      .from(invitations)
      .where(and(eq(invitations.status, 'accepted'), eq(invitations.role, 'profissional')))
    const active = await this.tx
      .select({ profileId: assignments.planProfileId })
      .from(assignments)
      .where(and(eq(assignments.kind, 'plano'), eq(assignments.status, 'ativa')))
    const [expired] = await this.tx
      .select({ n: count() })
      .from(invitations)
      .where(
        and(
          eq(invitations.status, 'pending'),
          eq(invitations.role, 'profissional'),
          // `Date` sempre pela coluna (lição do lote 18).
          lte(invitations.expiresAt, now),
        ),
      )
    const [courtesy] = await this.tx
      .select({ n: count() })
      .from(courtesies)
      .where(inArray(courtesies.status, OPEN_COURTESY))
    const professionals = new Set(accepted.flatMap((row) => (row.userId ? [row.userId] : [])))
    const profiles = new Set(children.flatMap((row) => (row.profileId ? [row.profileId] : [])))
    const withPlan = new Set(
      active.flatMap((row) =>
        row.profileId && profiles.has(row.profileId) ? [row.profileId] : [],
      ),
    )
    return {
      children: profiles.size,
      plansActive: withPlan.size,
      waitingPlan: profiles.size - withPlan.size,
      professionals: professionals.size,
      withoutProfessional: children.filter((row) => row.professionalUserId === null).length,
      professionalLeft: children.filter(
        (row) => row.professionalUserId !== null && !professionals.has(row.professionalUserId),
      ).length,
      expiredInvitations: expired?.n ?? 0,
      openCourtesies: courtesy?.n ?? 0,
    }
  }

  async children(
    scope: { professionalUserId: string | null },
    limit: number,
  ): Promise<AreaChildRecord[]> {
    const rows = await this.tx
      .select(childColumns)
      .from(enrollments)
      .where(
        and(
          CONFIRMED_CHILD,
          // O filtro do profissional é de AUTORIZAÇÃO: ele vê só as crianças que atende.
          scope.professionalUserId
            ? eq(enrollments.professionalUserId, scope.professionalUserId)
            : undefined,
        ),
      )
      .orderBy(desc(enrollments.confirmedAt), desc(enrollments.id))
      .limit(limit)
    return this.childRecords(rows)
  }

  async child(profileId: string, professionalUserId: string): Promise<AreaChildRecord | null> {
    const rows = await this.tx
      .select(childColumns)
      .from(enrollments)
      .where(
        and(
          CONFIRMED_CHILD,
          eq(enrollments.profileId, profileId),
          eq(enrollments.professionalUserId, professionalUserId),
        ),
      )
      .orderBy(desc(enrollments.confirmedAt))
      .limit(1)
    const [record] = await this.childRecords(rows)
    return record ?? null
  }

  async enrollment(enrollmentId: string): Promise<AreaEnrollmentRecord | null> {
    const [row] = await this.tx
      .select({
        id: enrollments.id,
        profileId: enrollments.profileId,
        childName: enrollments.childName,
        status: enrollments.status,
        confirmedAt: enrollments.confirmedAt,
      })
      .from(enrollments)
      .where(eq(enrollments.id, enrollmentId))
      .limit(1)
    return row ? { ...row, confirmedAt: row.confirmedAt?.toISOString() ?? null } : null
  }

  async professionals(): Promise<AreaProfessionalRecord[]> {
    const rows = await this.tx
      .select({
        id: invitations.id,
        status: invitations.status,
        email: invitations.email,
        createdAt: invitations.createdAt,
        expiresAt: invitations.expiresAt,
        acceptedAt: invitations.acceptedAt,
        acceptedUserId: invitations.acceptedUserId,
        acceptedName: invitations.acceptedName,
      })
      .from(invitations)
      .where(
        and(
          eq(invitations.role, 'profissional'),
          inArray(invitations.status, ['pending', 'accepted']),
        ),
      )
      .orderBy(asc(invitations.createdAt), asc(invitations.id))
    const userIds = rows.flatMap((row) =>
      row.status === 'accepted' && row.acceptedUserId ? [row.acceptedUserId] : [],
    )
    const childCounts = new Map<string, number>()
    const planCounts = new Map<string, number>()
    if (userIds.length > 0) {
      const children = await this.tx
        .select({ userId: enrollments.professionalUserId, n: count() })
        .from(enrollments)
        .where(and(CONFIRMED_CHILD, inArray(enrollments.professionalUserId, userIds)))
        .groupBy(enrollments.professionalUserId)
      for (const row of children) if (row.userId) childCounts.set(row.userId, row.n)
      const plans = await this.tx
        .select({ userId: enrollments.professionalUserId, n: count() })
        .from(assignments)
        .innerJoin(
          enrollments,
          and(
            eq(enrollments.profileId, assignments.planProfileId),
            eq(enrollments.status, 'confirmada'),
          ),
        )
        .where(
          and(
            eq(assignments.kind, 'plano'),
            eq(assignments.status, 'ativa'),
            inArray(enrollments.professionalUserId, userIds),
          ),
        )
        .groupBy(enrollments.professionalUserId)
      for (const row of plans) if (row.userId) planCounts.set(row.userId, row.n)
    }
    // Os ativos primeiro (pela data do aceite), depois os convites (o mais novo primeiro).
    const active = rows
      .filter((row) => row.status === 'accepted')
      .sort(
        (a, b) =>
          (a.acceptedAt?.getTime() ?? 0) - (b.acceptedAt?.getTime() ?? 0) ||
          a.id.localeCompare(b.id),
      )
    const pending = rows
      .filter((row) => row.status === 'pending')
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id))
    return [...active, ...pending].map((row) => {
      const userId = row.status === 'accepted' ? row.acceptedUserId : null
      return {
        invitationId: row.id,
        status: row.status === 'accepted' ? 'accepted' : 'pending',
        email: row.email,
        createdAt: row.createdAt.toISOString(),
        expiresAt: row.expiresAt.toISOString(),
        acceptedAt: row.acceptedAt?.toISOString() ?? null,
        acceptedUserId: row.acceptedUserId,
        acceptedName: row.acceptedName,
        children: userId ? (childCounts.get(userId) ?? 0) : 0,
        plansActive: userId ? (planCounts.get(userId) ?? 0) : 0,
      }
    })
  }

  async openPlansFor(profileIds: readonly string[]): Promise<AssignmentRecord[]> {
    const ids = [...new Set(profileIds)]
    if (ids.length === 0) return []
    const rows = await this.tx
      .select()
      .from(assignments)
      .where(
        and(
          eq(assignments.kind, 'plano'),
          inArray(assignments.status, [...OPEN_PLAN]),
          inArray(assignments.planProfileId, ids),
        ),
      )
      .orderBy(desc(assignments.createdAt))
    return rows.map(assignmentRecord)
  }

  async oldestActiveCode(): Promise<string | null> {
    const [row] = await this.tx
      .select({ code: institutionCodes.code })
      .from(institutionCodes)
      .where(eq(institutionCodes.status, 'active'))
      .orderBy(asc(institutionCodes.createdAt), asc(institutionCodes.id))
      .limit(1)
    return row?.code ?? null
  }

  async latestCount(): Promise<{ count: number; countedOn: string } | null> {
    const [row] = await this.tx
      .select({ count: courtesyCounts.payingFamilies, countedOn: courtesyCounts.countedOn })
      .from(courtesyCounts)
      .orderBy(desc(courtesyCounts.countedOn))
      .limit(1)
    return row ?? null
  }

  async acceptedProfessional(
    ref: string,
  ): Promise<{ invitationId: string; userId: string; name: string | null } | null> {
    const [row] = await this.tx
      .select({
        id: invitations.id,
        userId: invitations.acceptedUserId,
        name: invitations.acceptedName,
      })
      .from(invitations)
      .where(
        and(
          eq(invitations.id, ref),
          eq(invitations.status, 'accepted'),
          eq(invitations.role, 'profissional'),
        ),
      )
      .limit(1)
    return row?.userId ? { invitationId: row.id, userId: row.userId, name: row.name } : null
  }

  async invitation(invitationId: string) {
    const [row] = await this.tx
      .select({ id: invitations.id, role: invitations.role })
      .from(invitations)
      .where(eq(invitations.id, invitationId))
      .limit(1)
    return row ?? null
  }

  async childPlan(profileId: string): Promise<ChildPlanRecord | null> {
    const institution = await this.institution()
    if (!institution) return null
    const [enrollment] = await this.tx
      .select({
        professionalUserId: enrollments.professionalUserId,
        name: enrollments.professionalName,
      })
      .from(enrollments)
      .where(and(CONFIRMED_CHILD, eq(enrollments.profileId, profileId)))
      .orderBy(desc(enrollments.confirmedAt))
      .limit(1)
    if (!enrollment) return null
    const invites = await this.professionalInvites(
      enrollment.professionalUserId ? [enrollment.professionalUserId] : [],
    )
    const [plan] = await this.tx
      .select()
      .from(assignments)
      .where(
        and(
          eq(assignments.kind, 'plano'),
          eq(assignments.status, 'ativa'),
          eq(assignments.planProfileId, profileId),
        ),
      )
      .limit(1)
    return {
      institution: { name: institution.name, kind: institution.kind },
      professionalName:
        enrollment.professionalUserId && invites.has(enrollment.professionalUserId)
          ? enrollment.name
          : null,
      plan: plan ? assignmentRecord(plan) : null,
    }
  }

  async setProfessional(
    enrollmentId: string,
    professional: { userId: string; name: string | null } | null,
  ): Promise<AreaChildRecord | null> {
    const rows = await this.tx
      .update(enrollments)
      .set({
        professionalUserId: professional?.userId ?? null,
        professionalName: professional?.name?.slice(0, PROFESSIONAL_NAME_COLUMN) ?? null,
        updatedAt: sql`now()`,
      })
      .where(and(eq(enrollments.id, enrollmentId), eq(enrollments.status, 'confirmada')))
      .returning(childColumns)
    const [record] = await this.childRecords(rows)
    return record ?? null
  }
}

/** A porta do espaço para a área: cada `run` é uma transação de `withInstitution`. */
export class DrizzleAreaTenantRepository implements AreaTenantRepository {
  constructor(
    private readonly db: Database,
    readonly institutionId: string,
  ) {}

  run<T>(
    member: AreaMemberRef | null,
    work: (reads: AreaTenantReads) => Promise<T>,
  ): Promise<AreaRun<T>> {
    return withInstitution(this.db, this.institutionId, async (tx): Promise<AreaRun<T>> => {
      const reads = new AreaTxReads(tx)
      // O convite aceito NA MESMA transação (regra adotada 94): tirar da equipe vale na hora.
      if (member && !(await reads.activeMember(member.userId, member.role))) return { ok: false }
      return { ok: true, value: await work(reads) }
    })
  }
}

/** Fábrica do espaço de cada instituição para a área (uma instância por pedido). */
export function areaTenantFactory(db: Database) {
  return (institutionId: string): AreaTenantRepository =>
    new DrizzleAreaTenantRepository(db, institutionId)
}

/**
 * A porta da equipe para a área (`withStaff`). ⚠️ Toda consulta filtra pela instituição E pela
 * pessoa, ou pela conta da sessão: é filtro de AUTORIZAÇÃO (o papel da equipe vê tudo).
 */
export class DrizzleAreaSystemRepository implements AreaSystemRepository {
  constructor(private readonly db: Database) {}

  recentStaffEntry(
    institutionId: string,
    actorId: string,
    since: Date,
  ): Promise<{ at: string } | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select({ at: staffEntries.createdAt })
        .from(staffEntries)
        .where(
          and(
            eq(staffEntries.institutionId, institutionId),
            eq(staffEntries.actorId, actorId),
            gt(staffEntries.createdAt, since),
          ),
        )
        .orderBy(desc(staffEntries.createdAt))
        .limit(1)
      return row ? { at: row.at.toISOString() } : null
    })
  }

  followUpFor(enrollmentId: string, accountId: string): Promise<FollowUpRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select({
          id: enrollments.id,
          institutionId: enrollments.institutionId,
          status: enrollments.status,
          profileId: enrollments.profileId,
          childName: enrollments.childName,
          authorizedAt: enrollments.authorizedAt,
          professionalUserId: enrollments.professionalUserId,
          professionalName: enrollments.professionalName,
          name: institutions.name,
          kind: institutions.kind,
        })
        .from(enrollments)
        .innerJoin(institutions, eq(institutions.id, enrollments.institutionId))
        // A conta é filtro de AUTORIZAÇÃO: a família só lê a própria inscrição.
        .where(and(eq(enrollments.id, enrollmentId), eq(enrollments.accountId, accountId)))
        .limit(1)
      if (!row) return null
      let professionalName: string | null = null
      if (row.professionalUserId) {
        const [invite] = await tx
          .select({ id: invitations.id })
          .from(invitations)
          .where(
            and(
              eq(invitations.institutionId, row.institutionId),
              eq(invitations.status, 'accepted'),
              eq(invitations.role, 'profissional'),
              eq(invitations.acceptedUserId, row.professionalUserId),
            ),
          )
          .limit(1)
        if (invite) professionalName = row.professionalName
      }
      return {
        enrollmentId: row.id,
        institutionId: row.institutionId,
        institution: { name: row.name, kind: row.kind },
        status: row.status,
        profileId: row.profileId,
        childName: row.childName,
        authorizedAt: row.authorizedAt.toISOString(),
        professionalName,
      }
    })
  }

  coordinationNames(institutionId: string, limit: number): Promise<string[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .select({ name: invitations.acceptedName })
        .from(invitations)
        .where(
          and(
            eq(invitations.institutionId, institutionId),
            eq(invitations.status, 'accepted'),
            eq(invitations.role, 'coordenacao'),
          ),
        )
        .orderBy(asc(invitations.acceptedAt), asc(invitations.id))
        .limit(limit)
      return rows.flatMap((row) => (row.name ? [row.name] : []))
    })
  }

  activePlanFor(institutionId: string, profileId: string): Promise<AssignmentRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select()
        .from(assignments)
        .where(
          and(
            eq(assignments.institutionId, institutionId),
            eq(assignments.kind, 'plano'),
            eq(assignments.status, 'ativa'),
            eq(assignments.planProfileId, profileId),
          ),
        )
        .limit(1)
      return row ? assignmentRecord(row) : null
    })
  }
}
