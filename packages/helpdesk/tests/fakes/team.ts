import type {
  TeamAbsenceView,
  TeamAssignmentView,
  TeamMemberView,
  TeamQueueView,
  TeamSettingsView,
} from '@sistemazero/core/team-operations'
import type { TeamRepository } from '../../src/domain/ports/team-repository.port'

/** Filas, ausências e "Passar para" em memória (mesmo contrato do Drizzle). */
export class InMemoryTeamRepository implements TeamRepository {
  readonly members = new Map<string, TeamMemberView>()
  readonly queues = new Map<string, TeamQueueView>()
  readonly absences = new Map<string, TeamAbsenceView>()
  readonly assignments = new Map<string, TeamAssignmentView>()
  settings: TeamSettingsView | null = null
  /** Pares `chamado:pessoa` afastados de um caso protegido. */
  readonly hiddenProtected = new Set<string>()

  async listMembers(): Promise<TeamMemberView[]> {
    return [...this.members.values()]
      .map((member) => structuredClone(member))
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  async saveMember(member: TeamMemberView): Promise<void> {
    this.members.set(member.userId, structuredClone(member))
  }

  async listQueues(): Promise<TeamQueueView[]> {
    return [...this.queues.values()].map((queue) => structuredClone(queue))
  }

  async saveQueue(queue: TeamQueueView): Promise<void> {
    this.queues.set(queue.key, structuredClone(queue))
  }

  async listAbsences(fromDay: string): Promise<TeamAbsenceView[]> {
    return [...this.absences.values()]
      .filter((absence) => absence.endsOn >= fromDay)
      .map((absence) => structuredClone(absence))
  }

  async getAbsence(id: string): Promise<TeamAbsenceView | null> {
    const found = this.absences.get(id)
    return found ? structuredClone(found) : null
  }

  async addAbsence(absence: TeamAbsenceView): Promise<void> {
    this.absences.set(absence.id, structuredClone(absence))
  }

  async removeAbsence(id: string): Promise<boolean> {
    return this.absences.delete(id)
  }

  async lookupAssignments(itemKeys: readonly string[]): Promise<TeamAssignmentView[]> {
    return itemKeys.flatMap((key) => {
      const found = this.assignments.get(key)
      return found ? [structuredClone(found)] : []
    })
  }

  async getAssignment(itemKey: string): Promise<TeamAssignmentView | null> {
    const found = this.assignments.get(itemKey)
    return found ? structuredClone(found) : null
  }

  async saveAssignment(assignment: TeamAssignmentView): Promise<void> {
    this.assignments.set(assignment.itemKey, structuredClone(assignment))
  }

  async clearAssignment(itemKey: string): Promise<boolean> {
    return this.assignments.delete(itemKey)
  }

  async getSettings(): Promise<TeamSettingsView | null> {
    return this.settings ? structuredClone(this.settings) : null
  }

  async saveSettings(settings: TeamSettingsView): Promise<void> {
    this.settings = structuredClone(settings)
  }

  async hiddenFromProtectedTicket(ticketId: string, userId: string): Promise<boolean> {
    return this.hiddenProtected.has(`${ticketId}:${userId}`)
  }
}
