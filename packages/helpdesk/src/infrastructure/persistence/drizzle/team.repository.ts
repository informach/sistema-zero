import type {
  TeamAbsenceView,
  TeamAssignmentView,
  TeamMemberView,
  TeamPerson,
  TeamQueueView,
  TeamSettingsView,
} from '@sistemazero/core/team-operations'
import { TEAM_QUEUE_LABELS } from '@sistemazero/core/team-operations'
import { asc, eq, gte, inArray, sql } from 'drizzle-orm'
import type { TeamRepository, TeamTicketAccess } from '../../../domain/ports/team-repository.port'
import {
  TeamAuthorityUnavailableError,
  TeamOperationContext,
} from '../../../domain/team/team-operation-context'
import type { Database } from './db'
import {
  protectedHubReports,
  teamAbsences,
  teamItemAssignments,
  teamMembers,
  teamQueues,
  teamSettings,
  ticketAccessExclusions,
  tickets,
} from './schema'

const SETTINGS_KEY = 'equipe'

function person(userId: string | null, name: string | null): TeamPerson | null {
  return userId && name ? { userId, name } : null
}

function toAbsence(row: typeof teamAbsences.$inferSelect): TeamAbsenceView {
  return {
    id: row.id,
    person: { userId: row.userId, name: row.userName },
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    coveredBy: person(row.coveredByUserId, row.coveredByName),
    note: row.note,
    createdBy: { userId: row.createdBy, name: row.createdByName },
    createdAt: row.createdAt.toISOString(),
  }
}

function toAssignment(row: typeof teamItemAssignments.$inferSelect): TeamAssignmentView {
  return {
    itemKey: row.itemKey,
    queue: row.queue,
    assignee: { userId: row.assigneeUserId, name: row.assigneeName },
    assignedBy: { userId: row.assignedBy, name: row.assignedByName },
    assignedAt: row.assignedAt.toISOString(),
  }
}

/** Filas, ausências e "Passar para" no schema `helpdesk` (ver `schema.ts`). */
export class DrizzleTeamRepository implements TeamRepository {
  constructor(
    private readonly db: Database | Parameters<Parameters<Database['transaction']>[0]>[0],
    private readonly context?: TeamOperationContext,
  ) {}

  private async beforeSql() {
    if (!this.context) return
    const remaining = Math.max(
      1,
      Math.floor(this.context.validUntil - this.context.assertCurrent()),
    )
    await this.db.execute(
      sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
    )
    this.context.assertCurrent()
  }
  async withAuthority<T>(
    context: TeamOperationContext,
    work: (repository: TeamRepository) => Promise<T>,
  ): Promise<T> {
    if (!(context instanceof TeamOperationContext)) throw new TeamAuthorityUnavailableError()
    context.assertCurrent()
    try {
      const result = await this.db.transaction(async (tx) => {
        const scoped = new DrizzleTeamRepository(tx, context)
        await scoped.beforeSql()
        const value = await work(scoped)
        context.assertCurrent()
        return value
      })
      context.assertCurrent()
      return result
    } catch (error) {
      const nested = error && typeof error === 'object' && 'cause' in error ? error.cause : error
      if (
        nested &&
        typeof nested === 'object' &&
        'code' in nested &&
        ['55P03', '57014'].includes(String(nested.code))
      )
        throw new TeamAuthorityUnavailableError()
      throw error
    }
  }
  async ticketAccess(
    ticketIds: readonly string[],
    userIds: readonly string[],
  ): Promise<readonly TeamTicketAccess[]> {
    if (!ticketIds.length) return []
    await this.beforeSql()
    const statement = this.db
      .select({ ticketId: tickets.id, protection: tickets.protection })
      .from(tickets)
      .where(inArray(tickets.id, [...ticketIds]))
      .orderBy(asc(tickets.id))
    const found = this.context ? await statement.for('share') : await statement
    if (!userIds.length) return found.map((row) => ({ ...row, excludedUserIds: [] }))
    await this.beforeSql()
    const selectedTickets = sql.join(
        ticketIds.map((id) => sql`${id}::uuid`),
        sql`,`,
      ),
      selectedUsers = sql.join(
        userIds.map((id) => sql`${id}::uuid`),
        sql`,`,
      )
    const hidden = await this.db.execute<{ ticketId: string; userId: string }>(sql`
      select ticket_id as "ticketId",account_id as "userId" from ${ticketAccessExclusions}
        where ticket_id in (${selectedTickets}) and account_id in (${selectedUsers})
      union select p.ticket_id as "ticketId",person.id as "userId" from ${protectedHubReports} p
        cross join lateral unnest(p.automatic_conflicts) as person(id)
        where p.ticket_id in (${selectedTickets}) and person.id in (${selectedUsers})`)
    return found.map((row) => ({
      ...row,
      excludedUserIds: [...hidden]
        .filter((entry) => entry.ticketId === row.ticketId)
        .map((entry) => entry.userId),
    }))
  }

  /** Confere só o alvo sob UPDATE; não trava todo o cadastro para desligar uma pessoa. */
  async hasMember(userId: string): Promise<boolean> {
    await this.beforeSql()
    const statement = this.db
      .select({ id: teamMembers.userId })
      .from(teamMembers)
      .where(eq(teamMembers.userId, userId))
      .limit(1)
    const rows = this.context ? await statement.for('update') : await statement
    return rows.length === 1
  }

  async listMembers(): Promise<TeamMemberView[]> {
    await this.beforeSql()
    const statement = this.db.select().from(teamMembers).orderBy(teamMembers.name)
    const rows = this.context ? await statement.for('share') : await statement
    return rows.map((row) => ({
      userId: row.userId,
      name: row.name,
      active: row.active,
      plannedHours: row.plannedHours,
      reserveHours: row.reserveHours,
      updatedBy: { userId: row.updatedBy, name: row.updatedByName },
      updatedAt: row.updatedAt.toISOString(),
    }))
  }

  async saveMember(member: TeamMemberView): Promise<void> {
    await this.beforeSql()
    const values = {
      userId: member.userId,
      name: member.name,
      active: member.active,
      plannedHours: member.plannedHours,
      reserveHours: member.reserveHours,
      updatedBy: member.updatedBy.userId,
      updatedByName: member.updatedBy.name,
      updatedAt: new Date(member.updatedAt),
    }
    const { userId: _userId, ...set } = values
    await this.db
      .insert(teamMembers)
      .values(values)
      .onConflictDoUpdate({ target: teamMembers.userId, set })
  }

  async listQueues(): Promise<TeamQueueView[]> {
    await this.beforeSql()
    const rows = await this.db.select().from(teamQueues)
    return rows.map((row) => ({
      key: row.key,
      label: TEAM_QUEUE_LABELS[row.key],
      owner: person(row.ownerUserId, row.ownerName),
      substitute: person(row.substituteUserId, row.substituteName),
      deadlineHours: row.deadlineHours,
      updatedBy: { userId: row.updatedBy, name: row.updatedByName },
      updatedAt: row.updatedAt.toISOString(),
    }))
  }

  async saveQueue(queue: TeamQueueView): Promise<void> {
    await this.beforeSql()
    if (!queue.updatedBy || !queue.updatedAt) throw new Error('Fila sem autoria')
    const values = {
      key: queue.key,
      ownerUserId: queue.owner?.userId ?? null,
      ownerName: queue.owner?.name ?? null,
      substituteUserId: queue.substitute?.userId ?? null,
      substituteName: queue.substitute?.name ?? null,
      deadlineHours: queue.deadlineHours,
      updatedBy: queue.updatedBy.userId,
      updatedByName: queue.updatedBy.name,
      updatedAt: new Date(queue.updatedAt),
    }
    const { key: _key, ...set } = values
    await this.db
      .insert(teamQueues)
      .values(values)
      .onConflictDoUpdate({ target: teamQueues.key, set })
  }

  async listAbsences(fromDay: string): Promise<TeamAbsenceView[]> {
    await this.beforeSql()
    const rows = await this.db
      .select()
      .from(teamAbsences)
      .where(gte(teamAbsences.endsOn, fromDay))
      .orderBy(teamAbsences.startsOn)
      .limit(500)
    return rows.map(toAbsence)
  }

  async getAbsence(id: string): Promise<TeamAbsenceView | null> {
    await this.beforeSql()
    const [row] = await this.db.select().from(teamAbsences).where(eq(teamAbsences.id, id)).limit(1)
    return row ? toAbsence(row) : null
  }

  async addAbsence(absence: TeamAbsenceView): Promise<void> {
    await this.beforeSql()
    await this.db.insert(teamAbsences).values({
      id: absence.id,
      userId: absence.person.userId,
      userName: absence.person.name,
      startsOn: absence.startsOn,
      endsOn: absence.endsOn,
      coveredByUserId: absence.coveredBy?.userId ?? null,
      coveredByName: absence.coveredBy?.name ?? null,
      note: absence.note,
      createdBy: absence.createdBy.userId,
      createdByName: absence.createdBy.name,
      createdAt: new Date(absence.createdAt),
    })
  }

  async removeAbsence(id: string): Promise<boolean> {
    await this.beforeSql()
    const removed = await this.db
      .delete(teamAbsences)
      .where(eq(teamAbsences.id, id))
      .returning({ id: teamAbsences.id })
    return removed.length > 0
  }

  async lookupAssignments(itemKeys: readonly string[]): Promise<TeamAssignmentView[]> {
    if (itemKeys.length === 0) return []
    await this.beforeSql()
    const rows = await this.db
      .select()
      .from(teamItemAssignments)
      .where(inArray(teamItemAssignments.itemKey, [...itemKeys]))
    return rows.map(toAssignment)
  }

  async getAssignment(itemKey: string): Promise<TeamAssignmentView | null> {
    await this.beforeSql()
    const [row] = await this.db
      .select()
      .from(teamItemAssignments)
      .where(eq(teamItemAssignments.itemKey, itemKey))
      .limit(1)
    return row ? toAssignment(row) : null
  }

  async saveAssignment(assignment: TeamAssignmentView): Promise<void> {
    await this.beforeSql()
    const values = {
      itemKey: assignment.itemKey,
      queue: assignment.queue,
      assigneeUserId: assignment.assignee.userId,
      assigneeName: assignment.assignee.name,
      assignedBy: assignment.assignedBy.userId,
      assignedByName: assignment.assignedBy.name,
      assignedAt: new Date(assignment.assignedAt),
    }
    const { itemKey: _itemKey, ...set } = values
    await this.db
      .insert(teamItemAssignments)
      .values(values)
      .onConflictDoUpdate({ target: teamItemAssignments.itemKey, set })
  }

  async clearAssignment(itemKey: string): Promise<boolean> {
    await this.beforeSql()
    const removed = await this.db
      .delete(teamItemAssignments)
      .where(eq(teamItemAssignments.itemKey, itemKey))
      .returning({ itemKey: teamItemAssignments.itemKey })
    return removed.length > 0
  }

  async getSettings(): Promise<TeamSettingsView | null> {
    await this.beforeSql()
    const [row] = await this.db
      .select()
      .from(teamSettings)
      .where(eq(teamSettings.key, SETTINGS_KEY))
      .limit(1)
    if (!row) return null
    return {
      usdBrlRateCents: row.usdBrlRateCents,
      updatedBy: { userId: row.updatedBy, name: row.updatedByName },
      updatedAt: row.updatedAt.toISOString(),
    }
  }

  async saveSettings(settings: TeamSettingsView): Promise<void> {
    await this.beforeSql()
    if (settings.usdBrlRateCents === null || !settings.updatedBy || !settings.updatedAt)
      throw new Error('Configuração sem cotação ou sem autoria')
    const set = {
      usdBrlRateCents: settings.usdBrlRateCents,
      updatedBy: settings.updatedBy.userId,
      updatedByName: settings.updatedBy.name,
      updatedAt: new Date(settings.updatedAt),
    }
    await this.db
      .insert(teamSettings)
      .values({ key: SETTINGS_KEY, ...set })
      .onConflictDoUpdate({ target: teamSettings.key, set })
  }

  async hiddenFromProtectedTicket(ticketId: string, userId: string): Promise<boolean> {
    await this.beforeSql()
    const rows = await this.db.execute<{ hidden: boolean }>(sql`
      select exists(
        select 1 from ${ticketAccessExclusions}
        where ${ticketAccessExclusions.ticketId} = ${ticketId}::uuid
          and ${ticketAccessExclusions.accountId} = ${userId}::uuid
      ) or exists(
        select 1 from ${protectedHubReports} p
        where p.ticket_id = ${ticketId}::uuid and p.automatic_conflicts @> array[${userId}::uuid]
      ) as hidden`)
    return Boolean([...rows][0]?.hidden)
  }
}
