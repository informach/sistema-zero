import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import {
  ADMIN_ONLY_TEAM_QUEUES,
  queueOfItemKey,
  TEAM_QUEUE_LABELS,
  type TeamAbsenceView,
  type TeamAssignmentView,
  type TeamMemberView,
  type TeamPerson,
  type TeamQueueKey,
  type TeamQueueView,
  type TeamSettingsView,
  teamAbsenceInputSchema,
  teamAssignmentInputSchema,
  teamAssignmentLookupSchema,
  teamItemKeyBodySchema,
  teamMemberUpsertSchema,
  teamQueueKeySchema,
  teamQueueUpdateSchema,
  teamSettingsUpdateSchema,
  withDefaultQueues,
} from '@sistemazero/core/team-operations'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { z } from 'zod'
import { TeamAbsenceNotFoundError, TeamInputInvalidError } from '../../domain/helpdesk-errors'
import type { TeamRepository } from '../../domain/ports/team-repository.port'
import type { Actor } from '../actor'

const ADMIN_ROLES = new Set<string>(TEAM_ADMIN_ROLES)
const PROTECTED_MESSAGE = 'Casos protegidos são passados só pela administração.'

function isAdmin(actor: Actor): boolean {
  return actor.status === 'active' && actor.role !== undefined && ADMIN_ROLES.has(actor.role)
}

function requireAdmin(actor: Actor, message: string): void {
  if (!isAdmin(actor)) throw new ForbiddenError(message)
}

function adminOnly(queue: TeamQueueKey | null): boolean {
  return queue !== null && ADMIN_ONLY_TEAM_QUEUES.includes(queue)
}

/** O chamado de uma chave de caso protegido (`protegidos:chamado:<id>`), ou `null`. */
function protectedTicketOf(itemKey: string): string | null {
  const match = /^protegidos:chamado:([0-9a-f-]{36})$/i.exec(itemKey)
  return match?.[1] ?? null
}

/** A fila declarada E a fila da chave: se qualquer uma for só da administração, o item é. */
function itemIsAdminOnly(itemKey: string, queue?: TeamQueueKey | null): boolean {
  return adminOnly(queueOfItemKey(itemKey)) || adminOnly(queue ?? null)
}

/**
 * Os contratos vêm do core, que usa outra versão do zod: o tipo aqui é estrutural (só o
 * `safeParse`), para não amarrar um zod ao outro.
 */
interface SafeParser<T> {
  safeParse(
    input: unknown,
  ):
    | { success: true; data: T }
    | { success: false; error: { issues: readonly { message: string }[] } }
}

function parse<T>(schema: SafeParser<T>, input: unknown): T {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  const issue = result.error.issues[0]
  throw new TeamInputInvalidError(issue?.message ?? 'Dados da equipe inválidos')
}

function personOf(actor: Actor): TeamPerson {
  return { userId: actor.userId, name: actor.displayName }
}

/**
 * Operação da equipe (proposta de melhoria do admin, 03/12/2026). A administração mantém o
 * cadastro da equipe, configura o dono, o substituto e o prazo de cada fila e registra ausências
 * de qualquer pessoa; quem é da equipe registra e retira a própria ausência e passa um item para
 * outra pessoa. Toda pessoa citada (dono, substituto, cobertura, quem recebe) precisa estar no
 * cadastro, ativa, e o nome gravado é o do cadastro, nunca o que veio na requisição. A fila de
 * casos protegidos (denúncia e privacidade, P1-14) é invisível para quem não é da administração.
 */
export class TeamService {
  constructor(
    private readonly repo: TeamRepository,
    private readonly now: () => Date,
    private readonly idGen: () => string,
  ) {}

  async listMembers(_actor: Actor): Promise<{ members: TeamMemberView[] }> {
    return { members: await this.repo.listMembers() }
  }

  async upsertMember(actor: Actor, rawUserId: string, input: unknown): Promise<TeamMemberView> {
    requireAdmin(actor, 'Só a administração mantém o cadastro da equipe.')
    const userId = parse(z.string().uuid(), rawUserId)
    const data = parse(teamMemberUpsertSchema, input)
    const member: TeamMemberView = {
      userId,
      ...data,
      updatedBy: personOf(actor),
      updatedAt: this.now().toISOString(),
    }
    await this.repo.saveMember(member)
    return member
  }

  /** A pessoa como está no cadastro (ativa), ou erro de validação dizendo o papel dela. */
  private async member(
    person: TeamPerson,
    role: string,
    members?: TeamMemberView[],
  ): Promise<TeamPerson> {
    const found = (members ?? (await this.repo.listMembers())).find(
      (member) => member.userId === person.userId,
    )
    if (!found?.active)
      throw new TeamInputInvalidError(`${role} precisa estar no cadastro da equipe, ativo.`)
    return { userId: found.userId, name: found.name }
  }

  async listQueues(actor: Actor): Promise<{ queues: TeamQueueView[] }> {
    const queues = withDefaultQueues(await this.repo.listQueues())
    return { queues: isAdmin(actor) ? queues : queues.filter((queue) => !adminOnly(queue.key)) }
  }

  async updateQueue(actor: Actor, rawKey: string, input: unknown): Promise<TeamQueueView> {
    requireAdmin(actor, 'Só a administração configura as filas.')
    const key = parse(teamQueueKeySchema, rawKey)
    const update = parse(teamQueueUpdateSchema, input)
    const members = await this.repo.listMembers()
    const queue: TeamQueueView = {
      key,
      label: TEAM_QUEUE_LABELS[key],
      owner: update.owner ? await this.member(update.owner, 'O dono', members) : null,
      substitute: update.substitute
        ? await this.member(update.substitute, 'O substituto', members)
        : null,
      deadlineHours: update.deadlineHours,
      updatedBy: personOf(actor),
      updatedAt: this.now().toISOString(),
    }
    await this.repo.saveQueue(queue)
    return queue
  }

  /** A nota da ausência (motivo) só aparece para a administração e para a própria pessoa. */
  async listAbsences(actor: Actor): Promise<{ absences: TeamAbsenceView[] }> {
    const today = saoPauloDayKey(this.now())
    const absences = await this.repo.listAbsences(today)
    const admin = isAdmin(actor)
    return {
      absences: absences
        .sort((a, b) => a.startsOn.localeCompare(b.startsOn))
        .map((absence) =>
          admin || absence.person.userId === actor.userId ? absence : { ...absence, note: null },
        ),
    }
  }

  async addAbsence(actor: Actor, input: unknown): Promise<TeamAbsenceView> {
    const data = parse(teamAbsenceInputSchema, input)
    if (!isAdmin(actor) && data.person.userId !== actor.userId)
      throw new ForbiddenError(
        'Você registra a sua ausência; a de outra pessoa é com a administração.',
      )
    const members = await this.repo.listMembers()
    const absence: TeamAbsenceView = {
      id: this.idGen(),
      person: await this.member(data.person, 'Quem se ausenta', members),
      startsOn: data.startsOn,
      endsOn: data.endsOn,
      coveredBy: data.coveredBy ? await this.member(data.coveredBy, 'Quem cobre', members) : null,
      note: data.note ?? null,
      createdBy: personOf(actor),
      createdAt: this.now().toISOString(),
    }
    await this.repo.addAbsence(absence)
    return absence
  }

  async removeAbsence(actor: Actor, id: string): Promise<{ removed: true }> {
    const absence = await this.repo.getAbsence(id)
    if (!absence) throw new TeamAbsenceNotFoundError()
    if (!isAdmin(actor) && absence.person.userId !== actor.userId)
      throw new ForbiddenError(
        'Você retira a sua ausência; a de outra pessoa é com a administração.',
      )
    if (!(await this.repo.removeAbsence(id))) throw new TeamAbsenceNotFoundError()
    return { removed: true }
  }

  async lookupAssignments(
    actor: Actor,
    input: unknown,
  ): Promise<{ assignments: TeamAssignmentView[] }> {
    const { itemKeys } = parse(teamAssignmentLookupSchema, input)
    const admin = isAdmin(actor)
    const keys = [...new Set(itemKeys)].filter((key) => admin || !itemIsAdminOnly(key))
    if (keys.length === 0) return { assignments: [] }
    const found = await this.repo.lookupAssignments(keys)
    const visible = admin
      ? found
      : found.filter((entry) => !itemIsAdminOnly(entry.itemKey, entry.queue))
    // Quem foi afastado de um caso protegido não sabe nem com quem ele está.
    const allowed = await Promise.all(
      visible.map(async (entry) => !(await this.hiddenFrom(entry.itemKey, actor.userId))),
    )
    return { assignments: visible.filter((_entry, index) => allowed[index]) }
  }

  /** A pessoa foi afastada do caso protegido desta chave (falso para as outras filas). */
  private async hiddenFrom(itemKey: string, userId: string): Promise<boolean> {
    const ticketId = protectedTicketOf(itemKey)
    return ticketId !== null && (await this.repo.hiddenFromProtectedTicket(ticketId, userId))
  }

  /** Caso protegido: nem quem passa nem quem recebe pode estar afastado dele. */
  private async assertProtectedAccess(itemKey: string, userIds: readonly string[]) {
    for (const userId of userIds)
      if (await this.hiddenFrom(itemKey, userId))
        throw new ForbiddenError('Este caso não pode passar por esta pessoa.')
  }

  async assign(actor: Actor, input: unknown): Promise<TeamAssignmentView> {
    const data = parse(teamAssignmentInputSchema, input)
    if (itemIsAdminOnly(data.itemKey, data.queue)) requireAdmin(actor, PROTECTED_MESSAGE)
    const previous = await this.repo.getAssignment(data.itemKey)
    if (previous && itemIsAdminOnly(previous.itemKey, previous.queue))
      requireAdmin(actor, PROTECTED_MESSAGE)
    await this.assertProtectedAccess(data.itemKey, [actor.userId, data.assignee.userId])
    const assignment: TeamAssignmentView = {
      itemKey: data.itemKey,
      queue: data.queue,
      assignee: await this.member(data.assignee, 'Quem recebe o item'),
      assignedBy: personOf(actor),
      assignedAt: this.now().toISOString(),
    }
    await this.repo.saveAssignment(assignment)
    return assignment
  }

  async clearAssignment(actor: Actor, input: unknown): Promise<{ cleared: boolean }> {
    const { itemKey } = parse(teamItemKeyBodySchema, input)
    if (itemIsAdminOnly(itemKey)) requireAdmin(actor, PROTECTED_MESSAGE)
    await this.assertProtectedAccess(itemKey, [actor.userId])
    const previous = await this.repo.getAssignment(itemKey)
    if (!previous) return { cleared: false }
    if (itemIsAdminOnly(previous.itemKey, previous.queue)) requireAdmin(actor, PROTECTED_MESSAGE)
    return { cleared: await this.repo.clearAssignment(itemKey) }
  }

  /** A configuração da equipe: qualquer pessoa da equipe lê (os Indicadores usam a cotação). */
  async getSettings(_actor: Actor): Promise<TeamSettingsView> {
    return (
      (await this.repo.getSettings()) ?? { usdBrlRateCents: null, updatedBy: null, updatedAt: null }
    )
  }

  async updateSettings(actor: Actor, input: unknown): Promise<TeamSettingsView> {
    requireAdmin(actor, 'Só a administração muda a cotação do dólar.')
    const data = parse(teamSettingsUpdateSchema, input)
    const settings: TeamSettingsView = {
      usdBrlRateCents: data.usdBrlRateCents,
      updatedBy: personOf(actor),
      updatedAt: this.now().toISOString(),
    }
    await this.repo.saveSettings(settings)
    return settings
  }
}
