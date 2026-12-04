import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import {
  ADMIN_ONLY_TEAM_QUEUES,
  queueOfItemKey,
  resolveTeamOwner,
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
import {
  TeamOwnerResolutionRequestSchema,
  type TeamOwnerResolutions,
} from '@sistemazero/core/team-operations/authority'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { z } from 'zod'
import {
  TeamAbsenceNotFoundError,
  TeamInputInvalidError,
  TicketNotFoundError,
} from '../../domain/helpdesk-errors'
import type { TeamAuthorityPort } from '../../domain/ports/team-authority.port'
import type { TeamRepository } from '../../domain/ports/team-repository.port'
import {
  TeamAuthorityUnavailableError,
  TeamOperationContext,
} from '../../domain/team/team-operation-context'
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
    private readonly authority?: TeamAuthorityPort,
  ) {}

  private context(actor: Actor, ids: readonly string[]) {
    return TeamOperationContext.resolve(actor, ids, this.authority, this.now)
  }
  private ticketId(itemKey: string): string | null {
    const match =
      /^[a-z]+:chamado:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(
        itemKey,
      )
    return match?.[1]?.toLowerCase() ?? null
  }
  private async assertCase(
    repo: TeamRepository,
    context: TeamOperationContext,
    itemKey: string,
    recipients: readonly string[] = [],
  ) {
    const ticketId = this.ticketId(itemKey)
    if (!ticketId) throw new TeamInputInvalidError('Escolha um chamado protegido válido.')
    const [ticket] = await repo.ticketAccess([ticketId], [context.actor.userId, ...recipients])
    if (ticket?.protection !== 'protected' || ticket.excludedUserIds.includes(context.actor.userId))
      throw new TicketNotFoundError()
    requireAdmin(context.actor, PROTECTED_MESSAGE)
    for (const id of recipients)
      if (!context.eligible(id, true) || ticket.excludedUserIds.includes(id))
        throw new ForbiddenError('Esta pessoa não pode cuidar deste caso protegido.')
  }

  async listMembers(_actor: Actor): Promise<{ members: TeamMemberView[] }> {
    return { members: await this.repo.listMembers() }
  }

  async upsertMember(actor: Actor, rawUserId: string, input: unknown): Promise<TeamMemberView> {
    requireAdmin(actor, 'Só a administração mantém o cadastro da equipe.')
    const userId = parse(z.string().uuid(), rawUserId)
    const data = parse(teamMemberUpsertSchema, input)
    const context = await this.context(actor, [userId])
    requireAdmin(context.actor, 'Só a administração mantém o cadastro da equipe.')
    if (data.active && !context.eligibleMember(userId))
      throw new TeamInputInvalidError('Escolha uma conta ativa da equipe ou de professor no Auth.')
    return this.repo.withAuthority(context, async (repo) => {
      if (!data.active && !(await repo.hasMember(userId)))
        throw new TeamInputInvalidError('Só é possível desativar alguém já cadastrado na equipe.')
      const member: TeamMemberView = {
        userId,
        ...data,
        updatedBy: personOf(context.actor),
        updatedAt: new Date(context.assertCurrent()).toISOString(),
      }
      await repo.saveMember(member)
      context.assertCurrent()
      return member
    })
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
    {
      const ids = [update.owner?.userId, update.substitute?.userId].filter(
          (id): id is string => !!id,
        ),
        context = await this.context(actor, ids)
      requireAdmin(context.actor, 'Só a administração configura as filas.')
      return this.repo.withAuthority(context, async (repo) => {
        const members = await repo.listMembers()
        for (const id of ids)
          if (!context.eligible(id, adminOnly(key)))
            throw new ForbiddenError(
              adminOnly(key)
                ? 'Dono e substituto de casos protegidos precisam poder lê-los.'
                : 'Dono e substituto precisam ser da equipe atual.',
            )
        const queue: TeamQueueView = {
          key,
          label: TEAM_QUEUE_LABELS[key],
          owner: update.owner ? await this.member(update.owner, 'O dono', members) : null,
          substitute: update.substitute
            ? await this.member(update.substitute, 'O substituto', members)
            : null,
          deadlineHours: update.deadlineHours,
          updatedBy: personOf(context.actor),
          updatedAt: new Date(context.assertCurrent()).toISOString(),
        }
        await repo.saveQueue(queue)
        context.assertCurrent()
        return queue
      })
    }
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
    const ids = [data.person.userId, ...(data.coveredBy ? [data.coveredBy.userId] : [])]
    const context = await this.context(actor, ids)
    if (!isAdmin(context.actor) && data.person.userId !== context.actor.userId)
      throw new ForbiddenError('Você registra apenas a própria ausência.')
    if (
      !context.eligibleMember(data.person.userId) ||
      (data.coveredBy && !context.eligible(data.coveredBy.userId, false))
    )
      throw new TeamInputInvalidError('Ausência e cobertura precisam de pessoas atuais elegíveis.')
    return this.repo.withAuthority(context, async (repo) => {
      const members = await repo.listMembers()
      const absence: TeamAbsenceView = {
        id: this.idGen(),
        person: await this.member(data.person, 'Quem se ausenta', members),
        startsOn: data.startsOn,
        endsOn: data.endsOn,
        coveredBy: data.coveredBy ? await this.member(data.coveredBy, 'Quem cobre', members) : null,
        note: data.note ?? null,
        createdBy: personOf(context.actor),
        createdAt: new Date(context.assertCurrent()).toISOString(),
      }
      await repo.addAbsence(absence)
      context.assertCurrent()
      return absence
    })
  }

  async removeAbsence(actor: Actor, id: string): Promise<{ removed: true }> {
    const context = await this.context(actor, [])
    return this.repo.withAuthority(context, async (repo) => {
      const absence = await repo.getAbsence(id)
      if (!absence) throw new TeamAbsenceNotFoundError()
      if (!isAdmin(context.actor) && absence.person.userId !== context.actor.userId)
        throw new ForbiddenError(
          'Você retira a sua ausência; a de outra pessoa é com a administração.',
        )
      if (!(await repo.removeAbsence(id))) throw new TeamAbsenceNotFoundError()
      context.assertCurrent()
      return { removed: true }
    })
  }

  async lookupAssignments(
    actor: Actor,
    input: unknown,
  ): Promise<{ assignments: TeamAssignmentView[] }> {
    const { itemKeys } = parse(teamAssignmentLookupSchema, input)
    const context = await this.context(actor, [])
    return this.repo.withAuthority(context, async (repo) => {
      const entries = await repo.lookupAssignments(itemKeys),
        visible: TeamAssignmentView[] = []
      const ids = [
        ...new Set(
          entries.flatMap((entry) => {
            const id = this.ticketId(entry.itemKey)
            return id ? [id] : []
          }),
        ),
      ]
      const access = await repo.ticketAccess(ids, [context.actor.userId])
      for (const entry of entries) {
        const id = this.ticketId(entry.itemKey),
          ticket = id ? access.find((row) => row.ticketId === id) : null
        if (itemIsAdminOnly(entry.itemKey, entry.queue) || ticket?.protection === 'protected') {
          if (
            !isAdmin(context.actor) ||
            ticket?.protection !== 'protected' ||
            ticket.excludedUserIds.includes(context.actor.userId)
          )
            continue
        }
        visible.push(entry)
      }
      context.assertCurrent()
      return { assignments: visible }
    })
  }

  async assign(actor: Actor, input: unknown): Promise<TeamAssignmentView> {
    const data = parse(teamAssignmentInputSchema, input)
    const protectedCase = itemIsAdminOnly(data.itemKey, data.queue)
    const context = await this.context(actor, [data.assignee.userId])
    if (protectedCase) requireAdmin(context.actor, PROTECTED_MESSAGE)
    if (!context.eligible(data.assignee.userId, protectedCase))
      throw new ForbiddenError('Esta pessoa não pode receber este item.')
    return this.repo.withAuthority(context, async (repo) => {
      if (protectedCase) await this.assertCase(repo, context, data.itemKey, [data.assignee.userId])
      else {
        const id = this.ticketId(data.itemKey)
        if (id && (await repo.ticketAccess([id], []))[0]?.protection === 'protected')
          throw new TicketNotFoundError()
        const previous = await repo.getAssignment(data.itemKey)
        if (previous && itemIsAdminOnly(previous.itemKey, previous.queue))
          throw new TicketNotFoundError()
      }
      const assignment: TeamAssignmentView = {
        itemKey: data.itemKey,
        queue: data.queue,
        assignee: await this.member(data.assignee, 'Quem recebe o item', await repo.listMembers()),
        assignedBy: personOf(context.actor),
        assignedAt: new Date(context.assertCurrent()).toISOString(),
      }
      await repo.saveAssignment(assignment)
      context.assertCurrent()
      return assignment
    })
  }

  async clearAssignment(actor: Actor, input: unknown): Promise<{ cleared: boolean }> {
    const { itemKey } = parse(teamItemKeyBodySchema, input),
      context = await this.context(actor, [])
    if (itemIsAdminOnly(itemKey)) requireAdmin(context.actor, PROTECTED_MESSAGE)
    return this.repo.withAuthority(context, async (repo) => {
      if (itemIsAdminOnly(itemKey)) await this.assertCase(repo, context, itemKey)
      else {
        const id = this.ticketId(itemKey)
        if (id && (await repo.ticketAccess([id], []))[0]?.protection === 'protected')
          throw new TicketNotFoundError()
        const previous = await repo.getAssignment(itemKey)
        if (previous && itemIsAdminOnly(previous.itemKey, previous.queue))
          throw new TicketNotFoundError()
      }
      const cleared = await repo.clearAssignment(itemKey)
      context.assertCurrent()
      return { cleared }
    })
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

  /** A ACL é individual: nem o padrão da fila nem uma ausência emprestam acesso ao caso. */
  async resolveOwners(actor: Actor, input: unknown): Promise<TeamOwnerResolutions> {
    const { items } = parse(TeamOwnerResolutionRequestSchema, input),
      membersBefore = await this.repo.listMembers(),
      queueBefore = withDefaultQueues(await this.repo.listQueues()),
      absencesBefore = await this.repo.listAbsences(saoPauloDayKey(this.now())),
      assignmentsBefore = await this.repo.lookupAssignments(items.map((item) => item.itemKey)),
      ids = new Set(membersBefore.map((member) => member.userId))
    for (const queue of queueBefore) {
      if (queue.owner) ids.add(queue.owner.userId)
      if (queue.substitute) ids.add(queue.substitute.userId)
    }
    for (const absence of absencesBefore) {
      ids.add(absence.person.userId)
      if (absence.coveredBy) ids.add(absence.coveredBy.userId)
    }
    for (const assignment of assignmentsBefore) ids.add(assignment.assignee.userId)
    const context = await this.context(actor, [...ids]),
      checkedAt = new Date(context.assertCurrent()).toISOString()
    return this.repo.withAuthority(context, async (repo) => {
      const members = await repo.listMembers(),
        queues = withDefaultQueues(await repo.listQueues()),
        absences = await repo.listAbsences(saoPauloDayKey(new Date(context.assertCurrent()))),
        assignments = await repo.lookupAssignments(items.map((item) => item.itemKey)),
        ticketIds = items.flatMap((item) => {
          const id = this.ticketId(item.itemKey)
          return id ? [id] : []
        }),
        access = await repo.ticketAccess([...new Set(ticketIds)], [context.actor.userId, ...ids]),
        owners: TeamOwnerResolutions['owners'] = []
      if (absences.length >= 500) throw new TeamAuthorityUnavailableError()
      const active = new Set(
          members.filter((member) => member.active).map((member) => member.userId),
        ),
        day = saoPauloDayKey(new Date(context.assertCurrent()))
      for (const item of items) {
        const queueKey = queueOfItemKey(item.itemKey)
        if (!queueKey) throw new TeamInputInvalidError('Fila inválida.')
        const protectedCase = adminOnly(queueKey),
          ticketId = this.ticketId(item.itemKey),
          ticket = ticketId ? access.find((row) => row.ticketId === ticketId) : null
        if (
          (protectedCase &&
            (!isAdmin(context.actor) ||
              !ticket ||
              ticket.protection !== 'protected' ||
              ticket.excludedUserIds.includes(context.actor.userId))) ||
          (!protectedCase && ticket?.protection === 'protected')
        ) {
          owners.push({ state: 'hidden', itemKey: item.itemKey })
          continue
        }
        const queue = queues.find((entry) => entry.key === queueKey),
          assignment = assignments.find((entry) => entry.itemKey === item.itemKey),
          referenced = new Set([...ids, ...members.map((member) => member.userId)])
        if (queue?.owner) referenced.add(queue.owner.userId)
        if (queue?.substitute) referenced.add(queue.substitute.userId)
        if (assignment) referenced.add(assignment.assignee.userId)
        for (const absence of absences) {
          referenced.add(absence.person.userId)
          if (absence.coveredBy) referenced.add(absence.coveredBy.userId)
        }
        const inactive = new Set(
          [...referenced].filter(
            (id) =>
              !active.has(id) ||
              !context.eligible(id, protectedCase) ||
              !!ticket?.excludedUserIds.includes(id),
          ),
        )
        owners.push({
          state: 'resolved',
          itemKey: item.itemKey,
          owner: resolveTeamOwner({
            queue: { owner: queue?.owner ?? null, substitute: queue?.substitute ?? null },
            absences,
            day,
            assignment,
            openedAt: item.openedAt ? new Date(item.openedAt) : null,
            inactive,
          }),
        })
      }
      context.assertCurrent()
      return { owners, checkedAt, validUntil: new Date(context.validUntil).toISOString() }
    })
  }
}
