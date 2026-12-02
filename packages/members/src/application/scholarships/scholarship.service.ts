import {
  FamilyAuthorityDecisionSchema,
  type ParentProfileActor,
  ParentProfileActorSchema,
} from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import {
  AddScholarshipBudgetCommandSchema,
  AdjustScholarshipBudgetCommandSchema,
  ApproveScholarshipCommandSchema,
  CreateScholarshipProgramCommandSchema,
  DecideScholarshipCommandSchema,
  FamilyScholarshipsResponseSchema,
  NominateScholarshipCommandSchema,
  ScholarshipAwardListQuerySchema,
  ScholarshipLibraryQuerySchema,
  TransitionScholarshipProgramCommandSchema,
  UpdateScholarshipProgramCommandSchema,
} from '@sistemazero/core/scholarships'
import type { StaffAccessRightsRequest } from '@sistemazero/core/staff'
import {
  type AccessRightsAdminWindow,
  authorizeAccessRightsAdmin,
} from '../../domain/access-rights/admin-authorization'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { FamilyAuthority } from '../../domain/ports/family-authority.port'
import type { ScholarshipFamilyDirectory } from '../../domain/ports/scholarship-family-directory.port'
import type { ScholarshipRepository } from '../../domain/ports/scholarship-repository.port'
import type { StaffAccessRightsAuthority } from '../../domain/ports/staff-access-rights-authority.port'
import {
  assertDistinctApprover,
  beneficiaryFamily,
  scholarshipErrors,
} from '../../domain/scholarships/scholarship-program'

type StaffActor = StaffAccessRightsRequest['actor']
type StaffAction = StaffAccessRightsRequest['action']

/**
 * Bolsas próprias (P1-09). A equipe é atestada pelo Auth com a finalidade dos direitos
 * (`access_rights_admin`): ler e indicar com `read`; programa, orçamento, aprovar e renovar com
 * `grant_manual`; recusar e revogar com `revoke_manual` (estas duas só a administração).
 * A família do perfil vem sempre do Auth; queda de dependência recusa sem efeito.
 * Logs só com ids e estados: justificativa e motivos nunca saem da tabela restrita.
 */
export class ScholarshipService {
  constructor(
    private readonly deps: {
      repository: ScholarshipRepository
      families: ScholarshipFamilyDirectory | undefined
      staff: StaffAccessRightsAuthority | undefined
      familyAuthority: FamilyAuthority | undefined
      clock: () => Date
      logger: Logger
    },
  ) {}

  private authorize(actor: StaffActor, action: StaffAction) {
    return authorizeAccessRightsAdmin(
      this.deps.staff,
      { purpose: 'access_rights_admin', actor, action },
      this.deps.clock,
    )
  }

  /** O efeito usa o instante dentro da janela original da equipe; nunca renova o prazo. */
  private at(window: AccessRightsAdminWindow) {
    return new Date(window.assertCurrent())
  }

  private async read<T>(actor: StaffActor, work: (now: Date) => Promise<T>) {
    const window = await this.authorize(actor, 'read')
    const result = await work(this.at(window))
    window.assertCurrent()
    return result
  }

  private async family(profileIds: readonly string[]) {
    if (!this.deps.families) throw scholarshipErrors.dependency()
    let records: Awaited<ReturnType<ScholarshipFamilyDirectory['resolve']>>
    try {
      records = await this.deps.families.resolve(profileIds)
    } catch {
      throw scholarshipErrors.dependency()
    }
    return beneficiaryFamily(profileIds, records)
  }

  private async check(awardId: string) {
    const check = await this.deps.repository.awardCheck(IdentityUuidSchema.parse(awardId))
    if (!check) throw scholarshipErrors.notFound()
    return check
  }

  private log(event: string, fields: Record<string, string | number>) {
    this.deps.logger.info(event, fields)
  }

  async createProgram(actor: StaffActor, input: unknown) {
    const command = CreateScholarshipProgramCommandSchema.parse(input)
    const window = await this.authorize(actor, 'grant_manual')
    if (command.owner.kind !== 'platform') throw scholarshipErrors.owner()
    const view = await this.deps.repository.createProgram(
      { ...command, actorUserId: actor.userId },
      window.authorization,
    )
    this.log('scholarship.program.created', { programId: view.id, version: view.version })
    return view
  }

  async updateProgram(actor: StaffActor, programId: string, input: unknown) {
    const command = UpdateScholarshipProgramCommandSchema.parse(input)
    const window = await this.authorize(actor, 'grant_manual')
    const view = await this.deps.repository.updateProgram(
      IdentityUuidSchema.parse(programId),
      { ...command, actorUserId: actor.userId },
      window.authorization,
    )
    this.log('scholarship.program.updated', { programId: view.id, version: view.version })
    return view
  }

  async transitionProgram(actor: StaffActor, programId: string, input: unknown) {
    const command = TransitionScholarshipProgramCommandSchema.parse(input)
    const window = await this.authorize(actor, 'grant_manual')
    const view = await this.deps.repository.transitionProgram(
      IdentityUuidSchema.parse(programId),
      { ...command, actorUserId: actor.userId },
      window.authorization,
    )
    this.log('scholarship.program.state', { programId: view.id, state: view.state })
    return view
  }

  async addBudget(actor: StaffActor, programId: string, input: unknown) {
    const command = AddScholarshipBudgetCommandSchema.parse(input)
    const window = await this.authorize(actor, 'grant_manual')
    const view = await this.deps.repository.addBudget(
      IdentityUuidSchema.parse(programId),
      { ...command, actorUserId: actor.userId },
      window.authorization,
    )
    this.log('scholarship.budget.added', { programId: view.id, version: view.version })
    return view
  }

  async adjustBudget(actor: StaffActor, budgetId: string, input: unknown) {
    const command = AdjustScholarshipBudgetCommandSchema.parse(input)
    const window = await this.authorize(actor, 'grant_manual')
    const view = await this.deps.repository.adjustBudget(
      IdentityUuidSchema.parse(budgetId),
      { ...command, actorUserId: actor.userId },
      window.authorization,
    )
    this.log('scholarship.budget.adjusted', { programId: view.id, budgetId })
    return view
  }

  /**
   * Qualquer pessoa da equipe indica. Ordem: autoriza a equipe, devolve o recibo de um pedido
   * repetido sem consultar a família, e só então confere a família no Auth e grava.
   */
  async nominate(actor: StaffActor, input: unknown) {
    const command = NominateScholarshipCommandSchema.parse(input)
    const window = await this.authorize(actor, 'read')
    const prior = await this.deps.repository.replayed({
      kind: 'award_nominate',
      input: { ...command, actorUserId: actor.userId },
    })
    window.assertCurrent()
    if (prior) return prior
    const familyId = await this.family(command.profileIds)
    const view = await this.deps.repository.nominate(
      { ...command, familyId, actorUserId: actor.userId },
      window.authorization,
    )
    this.log('scholarship.award.nominated', { awardId: view.id, programId: view.programId })
    return view
  }

  async approve(actor: StaffActor, awardId: string, input: unknown) {
    const command = ApproveScholarshipCommandSchema.parse(input)
    const window = await this.authorize(actor, 'grant_manual')
    const id = IdentityUuidSchema.parse(awardId)
    const prior = await this.deps.repository.replayed({
      kind: 'award_approve',
      awardId: id,
      input: { ...command, actorUserId: actor.userId },
    })
    window.assertCurrent()
    if (prior) return prior
    const check = await this.check(id)
    assertDistinctApprover(check.requestedBy, actor.userId)
    const familyId = await this.family(check.profileIds)
    const view = await this.deps.repository.approve(
      IdentityUuidSchema.parse(awardId),
      { ...command, familyId, actorUserId: actor.userId },
      window.authorization,
    )
    this.log('scholarship.award.approved', { awardId: view.id, state: view.state })
    return view
  }

  async reject(actor: StaffActor, awardId: string, input: unknown) {
    const command = DecideScholarshipCommandSchema.parse(input)
    const window = await this.authorize(actor, 'revoke_manual')
    const view = await this.deps.repository.reject(
      IdentityUuidSchema.parse(awardId),
      { ...command, actorUserId: actor.userId },
      window.authorization,
    )
    this.log('scholarship.award.rejected', { awardId: view.id, state: view.state })
    return view
  }

  /** Quem indicou retira a própria indicação; a administração retira qualquer uma. */
  async cancel(actor: StaffActor, awardId: string, input: unknown) {
    const command = DecideScholarshipCommandSchema.parse(input)
    const window = await this.authorize(actor, 'read')
    const admin = (TEAM_ADMIN_ROLES as readonly string[]).includes(window.authorization.role)
    const view = await this.deps.repository.cancel(
      IdentityUuidSchema.parse(awardId),
      { ...command, actorUserId: actor.userId, admin },
      window.authorization,
    )
    this.log('scholarship.award.canceled', { awardId: view.id, state: view.state })
    return view
  }

  async revoke(actor: StaffActor, awardId: string, input: unknown) {
    const command = DecideScholarshipCommandSchema.parse(input)
    const window = await this.authorize(actor, 'revoke_manual')
    const view = await this.deps.repository.revoke(
      IdentityUuidSchema.parse(awardId),
      { ...command, actorUserId: actor.userId },
      window.authorization,
    )
    this.log('scholarship.award.revoked', { awardId: view.id, state: view.state })
    return view
  }

  async renew(actor: StaffActor, awardId: string, input: unknown) {
    const command = DecideScholarshipCommandSchema.parse(input)
    const window = await this.authorize(actor, 'grant_manual')
    const id = IdentityUuidSchema.parse(awardId)
    const prior = await this.deps.repository.replayed({
      kind: 'award_renew',
      awardId: id,
      input: { ...command, actorUserId: actor.userId },
    })
    window.assertCurrent()
    if (prior) return prior
    const check = await this.check(id)
    if ((await this.family(check.profileIds)) !== check.familyId)
      throw scholarshipErrors.beneficiary('A família do perfil mudou; faça uma nova indicação.')
    const view = await this.deps.repository.renew(
      IdentityUuidSchema.parse(awardId),
      { ...command, actorUserId: actor.userId },
      window.authorization,
    )
    this.log('scholarship.award.renewed', { awardId: view.id, renewals: view.renewalsUsed })
    return view
  }

  programs(actor: StaffActor) {
    return this.read(actor, () => this.deps.repository.programs())
  }

  async libraries(actor: StaffActor, query: unknown) {
    const parsed = ScholarshipLibraryQuerySchema.parse(query)
    const window = await this.authorize(actor, 'grant_manual')
    const result = await this.deps.repository.libraries(parsed)
    window.assertCurrent()
    return result
  }

  awards(actor: StaffActor, query: unknown) {
    const parsed = ScholarshipAwardListQuerySchema.parse(query)
    return this.read(actor, (now) => this.deps.repository.awards(parsed, now))
  }

  history(actor: StaffActor, awardId: string) {
    const id = IdentityUuidSchema.parse(awardId)
    return this.read(actor, () => this.deps.repository.history(id))
  }

  /** Resumo financeiro: só agregados; nunca família, perfil, justificativa ou motivo. */
  financeSummary(actor: StaffActor) {
    return this.read(actor, (now) => this.deps.repository.financeSummary(now))
  }

  /** Justificativa e motivos: só a administração, em rota própria e sem log do conteúdo. */
  async restricted(actor: StaffActor, awardId: string) {
    const id = IdentityUuidSchema.parse(awardId)
    const window = await this.authorize(actor, 'read')
    if (!(TEAM_ADMIN_ROLES as readonly string[]).includes(window.authorization.role))
      throw new ForbiddenError('Só a administração lê a justificativa da bolsa.')
    const view = await this.deps.repository.restricted(id, this.at(window))
    window.assertCurrent()
    if (!view) throw scholarshipErrors.notFound()
    this.log('scholarship.award.restricted_read', { awardId: id, actorUserId: actor.userId })
    return view
  }

  /** Área dos responsáveis: só com a gestão familiar atual atestada pelo Auth (D2). */
  async familyScholarships(actorInput: ParentProfileActor, familyInput: string) {
    const actor = ParentProfileActorSchema.parse(actorInput),
      familyId = IdentityUuidSchema.parse(familyInput)
    if (!this.deps.familyAuthority) throw new ParentAuthorityUnavailableError()
    const startedAt = this.deps.clock().getTime()
    if (!Number.isFinite(startedAt)) throw new ParentAuthorityUnavailableError()
    let decision: ReturnType<typeof FamilyAuthorityDecisionSchema.parse>
    try {
      decision = FamilyAuthorityDecisionSchema.parse(
        await this.deps.familyAuthority.authorize({ actor, familyId, permission: 'manage_family' }),
      )
    } catch (cause) {
      throw new ParentAuthorityUnavailableError(cause)
    }
    if (
      decision.actor.userId !== actor.userId ||
      decision.actor.sessionId !== actor.sessionId ||
      decision.familyId !== familyId ||
      decision.permission !== 'manage_family'
    )
      throw new ParentAuthorityUnavailableError()
    const checkedAt = Date.parse(decision.checkedAt),
      validUntil = Date.parse(decision.validUntil)
    let lastAt = startedAt
    const assertWindow = () => {
      const at = this.deps.clock().getTime()
      if (!Number.isFinite(at) || at < lastAt || checkedAt > at || at >= validUntil)
        throw new ParentAuthorityUnavailableError()
      lastAt = at
    }
    assertWindow()
    if (!decision.allowed) throw new AccessDeniedError('Esta conta não gerencia esta família.')
    const items = await this.deps.repository.familyScholarships(familyId, new Date(lastAt))
    assertWindow()
    return FamilyScholarshipsResponseSchema.parse({ items })
  }
}
