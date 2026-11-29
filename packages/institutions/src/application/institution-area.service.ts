import { ForbiddenError } from '@sistemazero/core/http'
import {
  AREA_CHILDREN_MAX,
  AREA_PREVIEW_ROWS,
  AREA_PROGRESS_MAX_GROUPS,
  type AreaAttentionKind,
  type AreaJourneyLevel,
  type AssignmentRecipientFacts,
  assignmentPhase,
  assignmentRecipientFacts,
  assignmentReviewDue,
  assignmentWeekStart,
  CHILD_PLAN_CACHE_MS,
  type ChildPlanCardView,
  childPlanLessonStates,
  courtesySlots,
  type EnrollmentFollowUpView,
  type FamilyPlanView,
  type InstitutionAreaKind,
  type InstitutionAreaLink,
  type InstitutionAttendedChildView,
  type InstitutionChildFileView,
  type InstitutionChildRowView,
  type InstitutionChildrenView,
  type InstitutionOverviewView,
  type InstitutionPersonView,
  type InstitutionProfessionalOption,
  type InstitutionProfessionalRowView,
  type InstitutionProfessionalsView,
  type InstitutionSpaceSummaryView,
  institutionReceivesPeople,
  institutionSellsCodePlan,
  isInstitutionAreaKind,
  JOURNEY_LEVELS_MAX,
  PROFILE_AGES_MAX,
  parseAssignProfessionalInput,
  parseJourneyLevelsResponse,
  parseProfileAgesResponse,
  parseSpaceInviteInput,
  STAFF_VISIT_WINDOW_MINUTES,
  shortPersonName,
} from '@sistemazero/core/institutions'
import {
  LESSON_EVIDENCE_MAX_PROFILES,
  type LessonEvidenceResponse,
  parseLessonEvidenceResponse,
} from '@sistemazero/core/lesson-sets'
import type { Logger } from '@sistemazero/core/logging'
import { saoPauloDayKey, saoPauloMidnight } from '@sistemazero/core/time'
import {
  AREA_FORBIDDEN_MESSAGES,
  type AreaActor,
  type AreaChildRecord,
  type AreaInstitutionRecord,
  type AreaMemberRef,
  type AreaProfessionalRecord,
  type AreaSystemRepository,
  type AreaTenantReads,
  type AreaTenantRepository,
  type AreaViewer,
  ChildNotFoundError,
  type ChildProfileActor,
  FOLLOW_UP_UNAVAILABLE_MESSAGE,
  ProfessionalInvalidError,
} from '../domain/area'
import type { AssignmentRecord } from '../domain/assignment'
import { EnrollmentNotFoundError, EnrollmentUnavailableError } from '../domain/enrollment'
import { InstitutionNotFoundError, InstitutionValidationError } from '../domain/institution'
import {
  type InstitutionsGateway,
  InvitationNotFoundError,
  isSuccess,
  type LessonEvidenceCall,
  UpstreamUnavailableError,
} from '../domain/invitation'
import { assignmentView, lessonProgress } from './institution-assignment.service'
import {
  ENROLLMENT_ALREADY_ENDED_MESSAGE,
  type InstitutionEnrollmentService,
} from './institution-enrollment.service'
import type { InstitutionPeopleService } from './institution-people.service'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** As áreas da lista (`GET /institutions/space`): o teto da claim de vínculos. */
const SPACES_MAX = 10
/** Os nomes da coordenação no acompanhamento que a família vê. */
const COORDINATION_NAMES_MAX = 5
/** O cache do cartão da criança: entradas guardadas no máximo (as velhas saem antes). */
const CHILD_PLAN_CACHE_ENTRIES = 1000
const MINUTE_MS = 60_000

const LINK_UPSTREAM =
  'Não foi possível conferir o seu vínculo com a instituição agora. Tente de novo em instantes.'

export interface AreaServiceDeps {
  /** O espaço de UMA instituição (`withInstitution`): leituras e a escolha de quem atende. */
  tenant: (institutionId: string) => AreaTenantRepository
  /** A equipe (`withStaff`): a visita, o acompanhamento da família e os nomes da coordenação. */
  system: AreaSystemRepository
  /** Os convites pelo espaço delegam ao serviço das pessoas (lote 11), com o papel fixo. */
  people: Pick<InstitutionPeopleService, 'invite' | 'resend' | 'revoke'>
  /** "Tirar do espaço" delega ao serviço da inscrição (o molde do `end` da família). */
  enrollments: Pick<InstitutionEnrollmentService, 'endByInstitution'>
  gateway: InstitutionsGateway
  logger: Logger
  clock?: () => Date
}

/** O contexto de uma leitura da área: o espaço, o membro conferido ou a visita. */
interface ViewerContext {
  repo: AreaTenantRepository
  member: AreaMemberRef | null
  role: AreaActor['role'] | null
  visit: { at: string; until: string } | null
  viewerName: string | null
}

/** O nome curto da equipe e da criança na área (`Camila L.`, `Theo M.`). */
function shortName(name: string | null): string {
  return shortPersonName(name) ?? name?.replace(/\s+/g, ' ').trim() ?? ''
}

function assertArea(
  institution: AreaInstitutionRecord | null,
): asserts institution is AreaInstitutionRecord & { kind: InstitutionAreaKind } {
  if (!institution) throw new InstitutionNotFoundError()
  if (!isInstitutionAreaKind(institution.kind))
    throw new ForbiddenError(AREA_FORBIDDEN_MESSAGES.coordinationOnly)
}

function professionalRow(row: AreaProfessionalRecord, now: Date): InstitutionProfessionalRowView {
  const active = row.status === 'accepted'
  return {
    invitationId: row.invitationId,
    status: active ? 'active' : Date.parse(row.expiresAt) <= now.getTime() ? 'expired' : 'pending',
    name: active ? shortName(row.acceptedName) || null : null,
    // O e-mail convidado só no convite pendente ou vencido (o ativo aparece pelo nome).
    email: active ? null : row.email,
    invitedAt: row.createdAt,
    expiresAt: row.expiresAt,
    acceptedAt: row.acceptedAt,
    children: row.children,
    plansActive: row.plansActive,
  }
}

/** As opções de "Escolher quem atende": os ativos com nome, uma vez por conta, por nome. */
function professionalOptions(
  rows: readonly AreaProfessionalRecord[],
): InstitutionProfessionalOption[] {
  const seen = new Set<string>()
  return rows
    .filter(
      (row) => row.status === 'accepted' && row.acceptedUserId && shortPersonName(row.acceptedName),
    )
    .sort((a, b) => (a.acceptedName ?? '').localeCompare(b.acceptedName ?? '', 'pt-BR'))
    .filter((row) => {
      const userId = row.acceptedUserId ?? ''
      if (seen.has(userId)) return false
      seen.add(userId)
      return true
    })
    .map((row) => ({ ref: row.invitationId, shortName: shortName(row.acceptedName) }))
}

/** A linha da criança na forma da coordenação (nunca objetivo, conjunto, posto nem fatos). */
function childRow(
  child: AreaChildRecord,
  age: number | null,
  plan: AssignmentRecord | undefined,
  now: Date,
): InstitutionChildRowView {
  return {
    enrollmentId: child.enrollmentId,
    profileId: child.profileId,
    name: shortName(child.childName),
    age,
    confirmedAt: child.confirmedAt,
    professional:
      child.professionalUserId === null
        ? null
        : child.professional
          ? {
              ref: child.professional.invitationId,
              shortName: shortName(child.professional.name ?? child.professionalName),
              active: true,
            }
          : { ref: null, shortName: shortName(child.professionalName), active: false },
    planPhase: plan ? assignmentPhase(plan, now) : null,
  }
}

/** O plano por perfil (um aberto por criança: o único parcial do lote 18). */
function plansByProfile(plans: readonly AssignmentRecord[]): Map<string, AssignmentRecord> {
  const out = new Map<string, AssignmentRecord>()
  for (const plan of plans) if (plan.planProfileId) out.set(plan.planProfileId, plan)
  return out
}

function dateOrNow(value: string | null, now: Date): Date {
  return value === null ? now : new Date(value)
}

/**
 * A área das instituições (lote 19): a lista das áreas, o espaço, o Início da coordenação, as
 * crianças (nas duas formas), a ficha do profissional, os profissionais, os convites pelo espaço,
 * quem atende, tirar do espaço, o cartão do plano da criança e o acompanhamento que a família vê.
 * ⚠️ Nenhuma chamada HTTP dentro de uma transação: cada `run` do espaço é uma transação curta, e a
 * borda (o auth e o members) é chamada fora delas. Nenhum id de perfil nem e-mail vai ao log.
 */
export class InstitutionAreaService {
  private readonly clock: () => Date
  /** O cache do cartão da criança (`CHILD_PLAN_CACHE_MS` por perfil e plano). */
  private readonly childPlanCache = new Map<
    string,
    { at: number; evidence: LessonEvidenceResponse }
  >()

  constructor(private readonly deps: AreaServiceDeps) {
    this.clock = deps.clock ?? (() => new Date())
  }

  // ── Régua comum ───────────────────────────────────────────────────────────────────────────

  /**
   * Quem lê: o membro (o convite aceito é conferido na transação de cada leitura) ou a visita da
   * equipe (a entrada mais recente desta instituição com a pessoa, nas últimas 2 horas, pelo papel
   * da equipe: o filtro por instituição e pessoa é de AUTORIZAÇÃO).
   */
  private async viewerContext(
    institutionId: string,
    viewer: AreaViewer,
    opts: { coordinationOnly?: boolean } = {},
  ): Promise<ViewerContext> {
    const repo = this.deps.tenant(institutionId)
    if (viewer.kind === 'visitor') {
      const now = this.clock()
      const since = new Date(now.getTime() - STAFF_VISIT_WINDOW_MINUTES * MINUTE_MS)
      const entry = await this.deps.system.recentStaffEntry(
        institutionId,
        viewer.visitor.userId,
        since,
      )
      if (!entry) throw new ForbiddenError(AREA_FORBIDDEN_MESSAGES.visitMissing)
      const until = new Date(Date.parse(entry.at) + STAFF_VISIT_WINDOW_MINUTES * MINUTE_MS)
      return {
        repo,
        member: null,
        role: null,
        visit: { at: entry.at, until: until.toISOString() },
        viewerName: viewer.visitor.name,
      }
    }
    const { actor } = viewer
    if (opts.coordinationOnly && actor.role !== 'coordenacao')
      throw new ForbiddenError(AREA_FORBIDDEN_MESSAGES.coordinationOnly)
    return {
      repo,
      member: { userId: actor.userId, role: actor.role },
      role: actor.role,
      visit: null,
      viewerName: actor.name,
    }
  }

  /** Uma transação do espaço; o membro que não tem mais o convite aceito → 403 na hora. */
  private async read<T>(
    ctx: ViewerContext,
    work: (reads: AreaTenantReads) => Promise<T>,
  ): Promise<T> {
    const result = await ctx.repo.run(ctx.member, work)
    if (!result.ok) throw new ForbiddenError(AREA_FORBIDDEN_MESSAGES.notMember)
    return result.value
  }

  /** As escritas da coordenação: o papel, o convite aceito no banco e a instituição de área. */
  private async coordination(
    institutionId: string,
    actor: AreaActor,
  ): Promise<{ ctx: ViewerContext; institution: AreaInstitutionRecord }> {
    const ctx = await this.viewerContext(
      institutionId,
      { kind: 'member', actor },
      { coordinationOnly: true },
    )
    const institution = await this.read(ctx, (reads) => reads.institution())
    assertArea(institution)
    return { ctx, institution }
  }

  /**
   * As escritas conferem o vínculo NA HORA no auth (como nos lotes 16 a 18): `active: false` →
   * 403; auth fora → 502.
   */
  private async assertLinkInForce(institutionId: string, actor: AreaActor): Promise<void> {
    const result = await this.deps.gateway.checkStaffLink({
      userId: actor.userId,
      institutionId,
      role: actor.role,
    })
    const active = (result.body as { active?: unknown } | null)?.active
    if (result.status === 200 && active === true) return
    if (result.status === 200 && active === false) {
      this.deps.logger.info('institutions.area.link_not_in_force', {
        institutionId,
        actorId: actor.userId,
      })
      throw new ForbiddenError(AREA_FORBIDDEN_MESSAGES.notMember)
    }
    this.deps.logger.warn('institutions.area.link_check_failed', {
      institutionId,
      status: result.status,
    })
    throw new UpstreamUnavailableError(LINK_UPSTREAM)
  }

  /** As idades pelo auth, em grupos de 60; falha = `null` para todos, sem erro. */
  private async ages(profileIds: readonly string[]): Promise<Map<string, number | null>> {
    const ids = [...new Set(profileIds.map((id) => id.toLowerCase()))]
    const chunks: string[][] = []
    for (let i = 0; i < ids.length; i += PROFILE_AGES_MAX)
      chunks.push(ids.slice(i, i + PROFILE_AGES_MAX))
    const out = new Map<string, number | null>()
    await Promise.all(
      chunks.map(async (chunk) => {
        const result = await this.deps.gateway.profileAges(chunk)
        const parsed = result.status === 200 ? parseProfileAgesResponse(result.body, chunk) : null
        if (!parsed) {
          this.deps.logger.warn('institutions.area.ages_failed', { status: result.status })
          return
        }
        for (const row of parsed.ages) out.set(row.profileId, row.age)
      }),
    )
    return out
  }

  /** O posto guardado pelo members, em grupos de 60; falha = `null`, sem erro. */
  private async levels(
    profileIds: readonly string[],
  ): Promise<Map<string, AreaJourneyLevel | null>> {
    const ids = [...new Set(profileIds.map((id) => id.toLowerCase()))]
    const out = new Map<string, AreaJourneyLevel | null>()
    for (let i = 0; i < ids.length; i += JOURNEY_LEVELS_MAX) {
      const chunk = ids.slice(i, i + JOURNEY_LEVELS_MAX)
      const result = await this.deps.gateway.journeyLevels(chunk)
      const parsed = result.status === 200 ? parseJourneyLevelsResponse(result.body, chunk) : null
      if (!parsed) {
        this.deps.logger.warn('institutions.area.levels_failed', { status: result.status })
        continue
      }
      for (const row of parsed.levels) out.set(row.profileId, row.level)
    }
    return out
  }

  /**
   * As evidências pelo members (só leitura). `opts` lê a linha do tempo e as habilidades quando
   * vierem (o members antigo não manda: a vista sai sem elas). `null` = members fora ou torto.
   */
  private async evidence(
    call: LessonEvidenceCall,
    opts?: { timeline?: boolean; skills?: boolean },
  ): Promise<LessonEvidenceResponse | null> {
    if (call.lessonIds.length === 0 || call.profileIds.length === 0) return null
    const result = await this.deps.gateway.lessonEvidence(call)
    if (!isSuccess(result)) {
      this.deps.logger.warn('institutions.area.evidence_failed', {
        institutionId: call.institutionId,
        status: result.status,
      })
      return null
    }
    const parsed = parseLessonEvidenceResponse(
      result.body,
      { lessonIds: [...call.lessonIds], profileIds: [...call.profileIds] },
      opts,
    )
    if (!parsed)
      this.deps.logger.warn('institutions.area.evidence_malformed', {
        institutionId: call.institutionId,
      })
    return parsed
  }

  private facts(
    plan: AssignmentRecord,
    evidence: LessonEvidenceResponse,
    profileId: string,
    now: Date,
  ): AssignmentRecipientFacts {
    return assignmentRecipientFacts({
      lessons: plan.lessons,
      evidence,
      profileId,
      startsAt: dateOrNow(plan.startsAt, now),
      dueAt: plan.dueAt === null ? null : new Date(plan.dueAt),
      until: now,
      weekStart: assignmentWeekStart(now),
    })
  }

  private summary(
    institution: AreaInstitutionRecord & { kind: InstitutionAreaKind },
    ctx: Pick<ViewerContext, 'role' | 'visit' | 'viewerName'>,
  ): InstitutionSpaceSummaryView {
    return {
      id: institution.id,
      name: institution.name,
      kind: institution.kind,
      status: institution.status,
      role: ctx.role,
      visit: ctx.visit,
      viewerName: ctx.viewerName,
    }
  }

  // ── As leituras (5.3) ─────────────────────────────────────────────────────────────────────

  /** As áreas do cabeçalho com o convite aceito, na ordem do cabeçalho (até 10). */
  async spaces(account: {
    userId: string
    name: string | null
    links: readonly InstitutionAreaLink[]
  }): Promise<{ spaces: InstitutionSpaceSummaryView[] }> {
    const spaces: InstitutionSpaceSummaryView[] = []
    for (const link of account.links.slice(0, SPACES_MAX)) {
      const ctx: ViewerContext = {
        repo: this.deps.tenant(link.institutionId),
        member: { userId: account.userId, role: link.role },
        role: link.role,
        visit: null,
        viewerName: account.name,
      }
      const result = await ctx.repo.run(ctx.member, (reads) => reads.institution())
      if (!result.ok || !result.value || !isInstitutionAreaKind(result.value.kind)) continue
      spaces.push(this.summary({ ...result.value, kind: result.value.kind }, ctx))
    }
    return { spaces }
  }

  /** O espaço (a moldura): o membro ou a visita. */
  async space(institutionId: string, viewer: AreaViewer): Promise<InstitutionSpaceSummaryView> {
    const ctx = await this.viewerContext(institutionId, viewer)
    const institution = await this.read(ctx, (reads) => reads.institution())
    assertArea(institution)
    return this.summary(institution, ctx)
  }

  /** O Início da coordenação (E2): os números, as prévias, "Precisa de você", o código e as vagas. */
  async overview(institutionId: string, viewer: AreaViewer): Promise<InstitutionOverviewView> {
    const ctx = await this.viewerContext(institutionId, viewer, { coordinationOnly: true })
    const now = this.clock()
    const data = await this.read(ctx, async (reads) => {
      const institution = await reads.institution()
      assertArea(institution)
      const children = await reads.children({ professionalUserId: null }, AREA_PREVIEW_ROWS)
      return {
        institution,
        counts: await reads.counts(now),
        professionals: await reads.professionals(),
        children,
        plans: await reads.openPlansFor(children.map((child) => child.profileId)),
        code: await reads.oldestActiveCode(),
        latest: await reads.latestCount(),
      }
    })
    const { institution, counts, latest } = data
    const ages = await this.ages(data.children.map((child) => child.profileId))
    const plans = plansByProfile(data.plans)
    const attention: { kind: AreaAttentionKind; count: number }[] = []
    if (institution.kind === 'clinica' && !institution.muralOn)
      attention.push({ kind: 'mural-desligado', count: 1 })
    if (counts.withoutProfessional > 0)
      attention.push({ kind: 'sem-profissional', count: counts.withoutProfessional })
    if (counts.professionalLeft > 0)
      attention.push({ kind: 'profissional-saiu', count: counts.professionalLeft })
    if (counts.expiredInvitations > 0)
      attention.push({ kind: 'convite-vencido', count: counts.expiredInvitations })
    // A régua do lote 16 (indicar): em uso com o código, um código ativo e vaga livre. A visita não
    // vê (a equipe indica pelo Admin).
    if (!ctx.visit && institutionSellsCodePlan(institution) && data.code && latest) {
      const free = courtesySlots(latest.count) - counts.openCourtesies
      if (free > 0) attention.push({ kind: 'cortesia-livre', count: free })
    }
    return {
      institution: {
        id: institution.id,
        name: institution.name,
        kind: institution.kind,
        status: institution.status,
        since: saoPauloDayKey(new Date(institution.createdAt)).slice(0, 7),
      },
      counts: {
        children: counts.children,
        plansActive: counts.plansActive,
        waitingPlan: counts.waitingPlan,
        professionals: counts.professionals,
      },
      professionals: data.professionals
        .slice(0, AREA_PREVIEW_ROWS)
        .map((row) => professionalRow(row, now)),
      children: data.children.map((child) =>
        childRow(child, ages.get(child.profileId) ?? null, plans.get(child.profileId), now),
      ),
      attention,
      code: data.code,
      // Só o número, só com o modo `codigo` e nunca na visita (a equipe vê no Admin).
      payingFamilies:
        ctx.visit || !institution.contractModes.includes('codigo')
          ? null
          : latest
            ? { count: latest.count, countedOn: latest.countedOn }
            : { count: 0, countedOn: null },
    }
  }

  /**
   * As crianças: na forma da coordenação (e da visita), todas as confirmadas com quem atende e a
   * fase do plano; na do profissional, só as que ele atende (filtro de AUTORIZAÇÃO na consulta),
   * com o plano e o andamento lido em grupos de aulas iguais.
   */
  async children(institutionId: string, viewer: AreaViewer): Promise<InstitutionChildrenView> {
    const ctx = await this.viewerContext(institutionId, viewer)
    const now = this.clock()
    if (ctx.role === 'profissional' && ctx.member) return this.attendedChildren(ctx, now)
    const data = await this.read(ctx, async (reads) => {
      const institution = await reads.institution()
      assertArea(institution)
      const children = await reads.children({ professionalUserId: null }, AREA_CHILDREN_MAX + 1)
      const shown = children.slice(0, AREA_CHILDREN_MAX)
      return {
        children,
        plans: await reads.openPlansFor(shown.map((child) => child.profileId)),
        professionals: ctx.visit ? [] : await reads.professionals(),
      }
    })
    const shown = data.children.slice(0, AREA_CHILDREN_MAX)
    const ages = await this.ages(shown.map((child) => child.profileId))
    const plans = plansByProfile(data.plans)
    return {
      role: 'coordenacao',
      visit: ctx.visit !== null,
      children: shown.map((child) =>
        childRow(child, ages.get(child.profileId) ?? null, plans.get(child.profileId), now),
      ),
      professionals: ctx.visit ? [] : professionalOptions(data.professionals),
      truncated: data.children.length > AREA_CHILDREN_MAX,
    }
  }

  private async attendedChildren(ctx: ViewerContext, now: Date): Promise<InstitutionChildrenView> {
    const userId = ctx.member?.userId ?? ''
    const data = await this.read(ctx, async (reads) => {
      const institution = await reads.institution()
      assertArea(institution)
      const children = await reads.children({ professionalUserId: userId }, AREA_CHILDREN_MAX + 1)
      const shown = children.slice(0, AREA_CHILDREN_MAX)
      return {
        institution,
        children,
        plans: await reads.openPlansFor(shown.map((child) => child.profileId)),
      }
    })
    const shown = data.children.slice(0, AREA_CHILDREN_MAX)
    const plans = plansByProfile(data.plans)
    // Os planos `ativa` em grupos do mesmo retrato: uma chamada por grupo (até 60 perfis).
    const groups = new Map<string, { plan: AssignmentRecord; profileIds: string[] }>()
    for (const child of shown) {
      const plan = plans.get(child.profileId)
      if (plan?.status !== 'ativa') continue
      const key = plan.lessonIds.join(',')
      const group = groups.get(key) ?? { plan, profileIds: [] }
      group.profileIds.push(child.profileId)
      groups.set(key, group)
    }
    let progressUnavailable = false
    const factsByProfile = new Map<string, AssignmentRecipientFacts>()
    const read = [...groups.values()].slice(0, AREA_PROGRESS_MAX_GROUPS)
    if (groups.size > AREA_PROGRESS_MAX_GROUPS) progressUnavailable = true
    const [ages] = await Promise.all([
      this.ages(shown.map((child) => child.profileId)),
      Promise.all(
        read.flatMap((group) => {
          const calls: Promise<void>[] = []
          for (let i = 0; i < group.profileIds.length; i += LESSON_EVIDENCE_MAX_PROFILES) {
            const profileIds = group.profileIds.slice(i, i + LESSON_EVIDENCE_MAX_PROFILES)
            calls.push(
              this.evidence({
                institutionId: data.institution.id,
                lessonIds: group.plan.lessonIds,
                profileIds,
                until: now.toISOString(),
              }).then((evidence) => {
                if (!evidence) {
                  progressUnavailable = true
                  return
                }
                for (const profileId of profileIds) {
                  const plan = plans.get(profileId)
                  if (plan)
                    factsByProfile.set(profileId, this.facts(plan, evidence, profileId, now))
                }
              }),
            )
          }
          return calls
        }),
      ),
    ])
    const children: InstitutionAttendedChildView[] = shown.map((child) => {
      const plan = plans.get(child.profileId)
      const facts = factsByProfile.get(child.profileId) ?? null
      return {
        profileId: child.profileId,
        name: shortName(child.childName),
        age: ages.get(child.profileId) ?? null,
        confirmedAt: child.confirmedAt,
        plan:
          plan && (plan.status === 'rascunho' || plan.status === 'ativa')
            ? {
                id: plan.id,
                status: plan.status,
                objective: plan.objective,
                weeklyLessons: plan.weeklyLessons,
                createdAt: plan.createdAt,
                passedAt: plan.passedAt,
                reviewOn: plan.reviewOn,
                reviewDue: assignmentReviewDue(plan.reviewOn, now),
                lessonsTotal: facts?.lessonsTotal ?? null,
                lessonsDone: facts?.lessonsDone ?? null,
                lessonsThisWeek: facts?.lessonsThisWeek ?? null,
              }
            : null,
      }
    })
    return {
      role: 'profissional',
      children,
      truncated: data.children.length > AREA_CHILDREN_MAX,
      progressUnavailable,
    }
  }

  /**
   * A ficha (E4): só o profissional da criança (de outra, ou que saiu → 404 sem revelar nada; a
   * coordenação → 403 com a frase de `Modelo.txt:214`; a visita → 403). Depois do commit, em
   * paralelo: a idade, o posto e, com o plano em andamento, as evidências das aulas do retrato
   * com a linha do tempo da semana e as habilidades do mês.
   */
  async childFile(
    institutionId: string,
    profileId: string,
    viewer: AreaViewer,
  ): Promise<InstitutionChildFileView> {
    if (viewer.kind === 'visitor')
      throw new ForbiddenError(AREA_FORBIDDEN_MESSAGES.professionalOnly)
    const { actor } = viewer
    if (actor.role !== 'profissional') throw new ForbiddenError(AREA_FORBIDDEN_MESSAGES.facts)
    const ctx = await this.viewerContext(institutionId, viewer)
    const now = this.clock()
    const target = profileId.toLowerCase()
    const data = await this.read(ctx, async (reads) => {
      const institution = await reads.institution()
      assertArea(institution)
      // O filtro por quem atende é de AUTORIZAÇÃO: a criança de outra profissional não aparece.
      const child = await reads.child(target, actor.userId)
      if (!child) throw new ChildNotFoundError()
      const [plan] = await reads.openPlansFor([target])
      return { institution, child, plan: plan ?? null }
    })
    const { institution, child, plan } = data
    const weekStart = assignmentWeekStart(now)
    const month = saoPauloDayKey(now).slice(0, 7)
    const active = plan?.status === 'ativa' ? plan : null
    const [ages, levels, evidence] = await Promise.all([
      this.ages([target]),
      this.levels([target]),
      active
        ? this.evidence(
            {
              institutionId: institution.id,
              lessonIds: active.lessonIds,
              profileIds: [target],
              until: now.toISOString(),
              timelineSince: weekStart.toISOString(),
              skillsSince: saoPauloMidnight(`${month}-01`).toISOString(),
            },
            { timeline: true, skills: true },
          )
        : Promise.resolve(null),
    ])
    const profile = evidence?.profiles.find((p) => p.profileId === target)
    return {
      institution: { id: institution.id, name: institution.name, kind: institution.kind },
      child: {
        profileId: child.profileId,
        enrollmentId: child.enrollmentId,
        name: shortName(child.childName),
        age: ages.get(target) ?? null,
        level: levels.get(target) ?? null,
        authorizedAt: child.authorizedAt,
        confirmedAt: child.confirmedAt,
      },
      plan: plan
        ? {
            assignment: assignmentView(plan, 1, now),
            facts: active && evidence ? this.facts(active, evidence, target, now) : null,
            lessons: active && evidence ? lessonProgress(active, evidence, target) : [],
          }
        : null,
      week:
        profile?.timeline !== undefined
          ? {
              since: weekStart.toISOString(),
              events: profile.timeline,
              truncated: profile.timelineTruncated === true,
            }
          : null,
      skills: profile?.skills !== undefined ? { month, counts: profile.skills } : null,
      progressUnavailable: active !== null && evidence === null,
    }
  }

  /** Os profissionais e os convites (só a coordenação e a visita, que só lê). */
  async professionals(
    institutionId: string,
    viewer: AreaViewer,
  ): Promise<InstitutionProfessionalsView> {
    const ctx = await this.viewerContext(institutionId, viewer, { coordinationOnly: true })
    const now = this.clock()
    const data = await this.read(ctx, async (reads) => {
      const institution = await reads.institution()
      assertArea(institution)
      return { institution, rows: await reads.professionals() }
    })
    return {
      professionals: data.rows.map((row) => professionalRow(row, now)),
      canInvite: ctx.visit === null && institutionReceivesPeople(data.institution.status),
    }
  }

  // ── As escritas da coordenação (regras adotadas 95 a 97) ──────────────────────────────────

  /** Convidar pelo espaço: o papel é sempre `profissional` (outra coordenação, só pelo Admin). */
  async invite(
    institutionId: string,
    body: unknown,
    actor: AreaActor,
  ): Promise<{ person: InstitutionPersonView; emailSent: boolean }> {
    await this.coordination(institutionId, actor)
    await this.assertLinkInForce(institutionId, actor)
    const input = parseSpaceInviteInput(body)
    if (!input) throw new InstitutionValidationError('E-mail inválido.')
    return this.deps.people.invite(
      institutionId,
      { email: input.email, role: 'profissional' },
      { id: actor.userId, name: actor.name },
    )
  }

  /** O convite pelo id, só se for de profissional (outro papel → 404, como de outra instituição). */
  private async professionalInvitation(
    institutionId: string,
    invitationId: string,
    actor: AreaActor,
  ): Promise<void> {
    const { ctx } = await this.coordination(institutionId, actor)
    const invitation = await this.read(ctx, (reads) => reads.invitation(invitationId))
    if (invitation?.role !== 'profissional') throw new InvitationNotFoundError()
    await this.assertLinkInForce(institutionId, actor)
  }

  async resend(
    institutionId: string,
    invitationId: string,
    actor: AreaActor,
  ): Promise<{ person: InstitutionPersonView; emailSent: boolean }> {
    await this.professionalInvitation(institutionId, invitationId, actor)
    return this.deps.people.resend(institutionId, invitationId, {
      id: actor.userId,
      name: actor.name,
    })
  }

  /** Cancela o convite pendente ou tira da equipe quem aceitou (o `revoke` do lote 11). */
  async revoke(
    institutionId: string,
    invitationId: string,
    actor: AreaActor,
  ): Promise<{ person: InstitutionPersonView }> {
    await this.professionalInvitation(institutionId, invitationId, actor)
    return this.deps.people.revoke(institutionId, invitationId, {
      id: actor.userId,
      name: actor.name,
    })
  }

  /**
   * Escolher ou trocar quem atende (regra adotada 96): `null` ("Ainda não sei") ou um convite
   * `accepted` de profissional DESTA instituição (senão 400); só a inscrição `confirmada` (de outra
   * instituição → 404; encerrada → 409). O plano aberto não muda.
   */
  async assignProfessional(
    institutionId: string,
    enrollmentId: string,
    body: unknown,
    actor: AreaActor,
  ): Promise<{ child: InstitutionChildRowView }> {
    const input = parseAssignProfessionalInput(body)
    if (!input) throw new ProfessionalInvalidError()
    const { ctx } = await this.coordination(institutionId, actor)
    await this.assertLinkInForce(institutionId, actor)
    const now = this.clock()
    const target = enrollmentId.toLowerCase()
    const saved = await this.read(ctx, async (reads) => {
      let professional: { userId: string; name: string } | null = null
      if (input.professionalRef !== null) {
        const found = await reads.acceptedProfessional(input.professionalRef)
        const name = shortPersonName(found?.name ?? null)
        if (!found || !name) throw new ProfessionalInvalidError()
        professional = { userId: found.userId, name }
      }
      const enrollment = await reads.enrollment(target)
      if (!enrollment || (enrollment.status !== 'confirmada' && enrollment.status !== 'encerrada'))
        throw new EnrollmentNotFoundError()
      if (enrollment.status !== 'confirmada')
        throw new EnrollmentUnavailableError(ENROLLMENT_ALREADY_ENDED_MESSAGE)
      const child = await reads.setProfessional(target, professional)
      if (!child) throw new EnrollmentUnavailableError(ENROLLMENT_ALREADY_ENDED_MESSAGE)
      const [plan] = await reads.openPlansFor([child.profileId])
      return { child, plan }
    })
    this.deps.logger.info('institutions.enrollment.professional_set', {
      institutionId,
      enrollmentId: target,
      actorId: actor.userId,
      cleared: input.professionalRef === null,
    })
    const ages = await this.ages([saved.child.profileId])
    return {
      child: childRow(saved.child, ages.get(saved.child.profileId) ?? null, saved.plan, now),
    }
  }

  /** "Tirar do espaço" (regra adotada 97): o vínculo na hora e o `endByInstitution` da inscrição. */
  async endEnrollment(
    institutionId: string,
    enrollmentId: string,
    actor: AreaActor,
  ): Promise<{ enrollmentId: string; endedAt: string }> {
    const { institution } = await this.coordination(institutionId, actor)
    await this.assertLinkInForce(institutionId, actor)
    return this.deps.enrollments.endByInstitution(institutionId, enrollmentId.toLowerCase(), {
      actorId: actor.userId,
      clinic: institution.kind === 'clinica',
    })
  }

  // ── A criança e a família (regras adotadas 106 e 107) ─────────────────────────────────────

  /** As evidências do cartão, com o cache de `CHILD_PLAN_CACHE_MS` por perfil e plano. */
  private async childPlanEvidence(
    institutionId: string,
    plan: AssignmentRecord,
    profileId: string,
    now: Date,
  ): Promise<LessonEvidenceResponse | null> {
    const key = `${profileId}:${plan.id}`
    const cached = this.childPlanCache.get(key)
    if (cached && now.getTime() - cached.at < CHILD_PLAN_CACHE_MS) return cached.evidence
    const evidence = await this.evidence({
      institutionId,
      lessonIds: plan.lessonIds,
      profileIds: [profileId],
      until: now.toISOString(),
    })
    // Só a leitura que deu certo fica guardada (a falha tenta de novo na próxima abertura).
    if (evidence) {
      for (const [old, entry] of this.childPlanCache)
        if (now.getTime() - entry.at >= CHILD_PLAN_CACHE_MS) this.childPlanCache.delete(old)
      this.childPlanCache.delete(key)
      this.childPlanCache.set(key, { at: now.getTime(), evidence })
      // As mais antigas saem primeiro (o `Map` guarda a ordem de entrada).
      while (this.childPlanCache.size > CHILD_PLAN_CACHE_ENTRIES) {
        const oldest = this.childPlanCache.keys().next().value
        if (oldest === undefined) break
        this.childPlanCache.delete(oldest)
      }
    }
    return evidence
  }

  /**
   * O cartão do plano no Início da criança (sessão de perfil): para cada vínculo `aluno` numa
   * clínica ou projeto (até 10), a inscrição confirmada do PRÓPRIO perfil e o plano `ativa` dele,
   * pelo espaço daquela instituição; o andamento com o cache de 60 s.
   */
  async childPlans(child: ChildProfileActor): Promise<{ plans: ChildPlanCardView[] }> {
    const now = this.clock()
    // Um por instituição de área (clínica e parceira), na ordem do cabeçalho, até 10.
    const institutionIds: string[] = []
    for (const link of child.links)
      if (isInstitutionAreaKind(link.k) && !institutionIds.includes(link.i))
        institutionIds.push(link.i)
    const plans: ChildPlanCardView[] = []
    for (const institutionId of institutionIds.slice(0, SPACES_MAX)) {
      const result = await this.deps
        .tenant(institutionId)
        .run(null, (reads) => reads.childPlan(child.profileId))
      const record = result.ok ? result.value : null
      if (!record?.plan || !isInstitutionAreaKind(record.institution.kind)) continue
      const plan = record.plan
      const evidence = await this.childPlanEvidence(institutionId, plan, child.profileId, now)
      const facts = evidence ? this.facts(plan, evidence, child.profileId, now) : null
      const lessons = childPlanLessonStates({
        lessons: plan.lessons,
        facts,
        evidence,
        profileId: child.profileId,
        weekStart: assignmentWeekStart(now),
      })
      plans.push({
        planId: plan.id,
        institution: { name: record.institution.name, kind: record.institution.kind },
        professionalShortName: record.professionalName,
        objective: plan.objective ?? '',
        lessonSetTitle: plan.lessonSetTitle,
        course: { id: plan.courseId, title: plan.courseTitle },
        weeklyLessons: plan.weeklyLessons,
        lessons,
        nextLessonId: lessons.find((lesson) => lesson.state === 'sua_vez')?.id ?? null,
        lessonsThisWeek: facts?.lessonsThisWeek ?? null,
        progressUnavailable: evidence === null,
      })
    }
    return { plans }
  }

  /**
   * O acompanhamento que a família vê (B10, a aba Progresso): pelo papel da equipe, a inscrição com
   * `account_id` = a conta da sessão (filtro de AUTORIZAÇÃO; de outra → 404); só a `confirmada` de
   * clínica ou projeto (senão 409); a coordenação e quem atende pelo nome curto; o plano `ativa` e
   * o andamento (uma chamada às evidências).
   */
  async followUp(
    enrollmentId: string,
    family: { userId: string },
  ): Promise<EnrollmentFollowUpView> {
    if (!UUID.test(enrollmentId)) throw new EnrollmentNotFoundError()
    const record = await this.deps.system.followUpFor(enrollmentId.toLowerCase(), family.userId)
    if (!record) throw new EnrollmentNotFoundError()
    const kind = record.institution.kind
    if (record.status !== 'confirmada' || !record.profileId || !isInstitutionAreaKind(kind))
      throw new EnrollmentUnavailableError(FOLLOW_UP_UNAVAILABLE_MESSAGE)
    const profileId = record.profileId
    const now = this.clock()
    const [names, plan] = await Promise.all([
      this.deps.system.coordinationNames(record.institutionId, COORDINATION_NAMES_MAX),
      this.deps.system.activePlanFor(record.institutionId, profileId),
    ])
    let familyPlan: FamilyPlanView | null = null
    if (plan) {
      const evidence = await this.evidence({
        institutionId: record.institutionId,
        lessonIds: plan.lessonIds,
        profileIds: [profileId],
        until: now.toISOString(),
      })
      const facts = evidence ? this.facts(plan, evidence, profileId, now) : null
      familyPlan = {
        id: plan.id,
        objective: plan.objective ?? '',
        lessonSetTitle: plan.lessonSetTitle,
        weeklyLessons: plan.weeklyLessons,
        passedAt: plan.passedAt ?? plan.createdAt,
        reviewOn: plan.reviewOn,
        lessonsTotal: facts?.lessonsTotal ?? null,
        lessonsDone: facts?.lessonsDone ?? null,
        lessonsThisWeek: facts?.lessonsThisWeek ?? null,
        progressUnavailable: evidence === null,
      }
    }
    return {
      enrollmentId: record.enrollmentId,
      institution: { name: record.institution.name, kind },
      child: { profileId, name: record.childName },
      professional: record.professionalName
        ? { shortName: shortName(record.professionalName) }
        : null,
      coordination: names.map((name) => ({ shortName: shortName(name) })),
      authorizedAt: record.authorizedAt,
      plan: familyPlan,
    }
  }
}
