import { ForbiddenError } from '@sistemazero/core/http'
import {
  ASSIGNMENT_CHILDREN_LIST_MAX,
  ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE,
  ASSIGNMENT_INPUT_ISSUES,
  ASSIGNMENT_STATE_ISSUES,
  type AssignmentAccess,
  type AssignmentDetailView,
  type AssignmentLessonProgress,
  type AssignmentListState,
  type AssignmentOptionsView,
  type AssignmentRecipientFacts,
  type AssignmentRecipientView,
  type AssignmentSummaryView,
  type AssignmentView,
  assignmentAccessFor,
  assignmentDone,
  assignmentGradingAllowed,
  assignmentKindFor,
  assignmentLateResult,
  assignmentLateWindowOpen,
  assignmentPassCheck,
  assignmentPhase,
  assignmentRecipientFacts,
  assignmentResultFromFacts,
  assignmentReviewDue,
  assignmentWeekStart,
  type InstitutionAssignmentsAdminView,
  lessonSetGradable,
  parseAssignmentInput,
  parseAssignmentPatch,
  restrictAssignmentSummary,
} from '@sistemazero/core/institutions'
import {
  LESSON_EVIDENCE_MAX_PROFILES,
  type LessonEvidenceResponse,
  parseLessonEvidenceResponse,
} from '@sistemazero/core/lesson-sets'
import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'
import {
  type ActiveChanges,
  ASSIGNMENT_FORBIDDEN_MESSAGES,
  ASSIGNMENT_NOT_GRADABLE_MESSAGE,
  type AssignmentActor,
  type AssignmentAggregate,
  type AssignmentCycleLock,
  AssignmentGradingNotAllowedError,
  type AssignmentInstitution,
  AssignmentInstitutionUnavailableError,
  AssignmentInvalidError,
  AssignmentNotFoundError,
  type AssignmentRecipientRecord,
  type AssignmentRecord,
  type AssignmentResultRecord,
  type AssignmentScopeFilter,
  type AssignmentSnapshot,
  AssignmentStateError,
  type AssignmentSystemRepository,
  type AssignmentTenantRepository,
  assignmentRetryDelayMs,
  type ChildReach,
  type DraftChanges,
  LessonSetUnavailableError,
  lessonSetFrom,
  lessonSetsFrom,
  PlanAlreadyOpenError,
  snapshotOf,
} from '../domain/assignment'
import { InstitutionNotFoundError } from '../domain/institution'
import { type InstitutionsGateway, isSuccess, UpstreamUnavailableError } from '../domain/invitation'

/** As 100 mais novas na lista do espaço (4.7). */
export const ASSIGNMENT_LIST_LIMIT = 100
/** As 50 mais novas no bloco do Admin (4.7). */
export const ASSIGNMENT_ADMIN_LIMIT = 50
/** Quantas tarefas de cada passo do ciclo por volta (o prazo e as encerradas: 5.3). */
export const ASSIGNMENT_CYCLE_BATCH = 50
/** Quantas janelas do atraso o ciclo relê por volta (a fila anda pela menos relida). */
export const ASSIGNMENT_LATE_BATCH = 100
/** Da 3ª falha em diante, gravar o resultado sai como erro no log (o Sentry pega). */
export const ASSIGNMENT_RESULT_ALERT_ATTEMPTS = 3

const MESSAGES = {
  lessonSetUpstream: 'Não foi possível ler o conjunto de aulas agora. Tente de novo em instantes.',
  lessonSetsUpstream:
    'Não foi possível ler os conjuntos de aulas agora. Tente de novo em instantes.',
  linkUpstream:
    'Não foi possível conferir o seu vínculo com a instituição agora. Tente de novo em instantes.',
  passedTask: 'Esta tarefa já foi passada.',
  passedPlan: 'Este plano já foi combinado.',
} as const

/** O resumo de uma volta do ciclo (sem ids de perfil: vai ao log). */
export interface AssignmentCycleRun {
  /** `false` quando outra réplica estava com a trava (nada rodou). */
  ran: boolean
  recorded: number
  failed: number
  late: number
  closed: number
}

export interface AssignmentServiceDeps {
  /** O espaço de UMA instituição (`withInstitution`): ler, criar, passar, mudar e encerrar. */
  tenant: (institutionId: string) => AssignmentTenantRepository
  /** O sistema (`withStaff`): o ciclo, a gravação do resultado e o Admin. */
  system: AssignmentSystemRepository
  gateway: InstitutionsGateway
  /** A trava do ciclo entre réplicas (lock de SESSÃO). */
  lock: AssignmentCycleLock
  logger: Logger
  clock?: () => Date
}

interface ActorContext {
  repo: AssignmentTenantRepository
  institution: AssignmentInstitution
  access: AssignmentAccess
}

function scopeFilter(access: AssignmentAccess, actor: AssignmentActor): AssignmentScopeFilter {
  if (access.scope === 'proprias') return { scope: 'proprias', userId: actor.userId }
  if (access.scope === 'atendidas') return { scope: 'atendidas', userId: actor.userId }
  return { scope: 'todas' }
}

function childReach(access: AssignmentAccess, actor: AssignmentActor): ChildReach {
  return { professionalUserId: access.scope === 'atendidas' ? actor.userId : null }
}

function dateOrNull(value: string | null): Date | null {
  return value === null ? null : new Date(value)
}

/** O corte do resultado de quem encerrou: o instante de encerrar, ou o prazo se veio antes. */
function endedCutoff(a: AssignmentRecord, fallback: Date): Date {
  const ended = dateOrNull(a.endedAt) ?? fallback
  const due = dateOrNull(a.dueAt)
  return due !== null && due.getTime() < ended.getTime() ? due : ended
}

/**
 * As crianças que a vista mostra (4.3): as ativas e, na escola, quem saiu com o resultado já
 * gravado ("saiu da escola"); na clínica e na parceira, quem saiu some da vista.
 */
function visibleRecipients(
  aggregate: AssignmentAggregate,
  institution: Pick<AssignmentInstitution, 'kind'>,
): AssignmentRecipientRecord[] {
  const withResult = new Set(aggregate.results.map((r) => r.profileId))
  return aggregate.recipients.filter(
    (r) => r.active || (institution.kind === 'escola' && withResult.has(r.profileId)),
  )
}

/** A vista comum da tarefa ou do plano (14.3). */
export function assignmentView(
  a: AssignmentRecord,
  recipientsCount: number,
  now: Date,
): AssignmentView {
  return {
    id: a.id,
    kind: a.kind,
    status: a.status,
    phase: assignmentPhase({ status: a.status, startsAt: a.startsAt, dueAt: a.dueAt }, now),
    lessonSet: { id: a.lessonSetId, title: a.lessonSetTitle },
    course: { id: a.courseId, title: a.courseTitle },
    lessons: a.lessons.map((lesson) => ({ ...lesson })),
    startsAt: a.startsAt,
    dueAt: a.dueAt,
    acceptLate: a.acceptLate,
    grading: a.grading,
    objective: a.objective,
    weeklyLessons: a.weeklyLessons,
    reviewOn: a.reviewOn,
    reviewDue: a.status !== 'encerrada' && assignmentReviewDue(a.reviewOn, now),
    focusSkills: [...a.focusSkills],
    createdBy: { name: a.createdByName, role: a.createdByRole },
    createdAt: a.createdAt,
    passedAt: a.passedAt,
    endedAt: a.endedAt,
    resultsRecordedAt: a.resultsRecordedAt,
    closedAt: a.closedAt,
    recipientsCount,
  }
}

/** O resultado gravado como a vista o mostra (sem o id do perfil). */
function resultView(result: AssignmentResultRecord): AssignmentRecipientView['result'] {
  const { profileId: _profileId, ...view } = result
  return view
}

/**
 * As aulas de UMA criança, objetivo por objetivo (só as do retrato; o resto da evidência some).
 * Lote 19: a ficha da criança na área da instituição usa a mesma.
 */
export function lessonProgress(
  a: AssignmentRecord,
  evidence: LessonEvidenceResponse,
  profileId: string,
): AssignmentLessonProgress[] {
  const mine = evidence.profiles.find((p) => p.profileId === profileId.toLowerCase())
  return a.lessons.map((ref) => {
    const id = ref.id.toLowerCase()
    const lesson = evidence.lessons.find((l) => l.lessonId === id)
    const progress = mine?.lessons.find((l) => l.lessonId === id)
    return {
      lesson: { ...ref },
      available: lesson?.available === true,
      completedAt: progress?.completedAt ?? null,
      verifications: progress?.verifications ?? 0,
      lastVerificationAt: progress?.lastVerificationAt ?? null,
      objectives: (lesson?.objectives ?? []).map((objective) => {
        const passed = progress?.objectives.find(
          (o) => o.sectionId === objective.sectionId && o.checkId === objective.checkId,
        )
        return { ...objective, passedAt: passed?.passedAt ?? null, tries: passed?.tries ?? 0 }
      }),
      quiz: {
        total: lesson?.quizzes ?? 0,
        passed: progress?.quiz.passed ?? 0,
        passedAt: progress?.quiz.passedAt ?? null,
      },
    }
  })
}

const LATE_FIELDS = [
  'lessonsTotal',
  'lessonsDone',
  'lessonsDoneAt',
  'objectivesTotal',
  'objectivesPassed',
  'objectivesMetAt',
  'quizzesTotal',
  'quizzesPassed',
  'quizBestScore',
  'verifications',
  'didLessons',
  'metObjectives',
] as const satisfies readonly (keyof AssignmentResultRecord)[]

/**
 * A tarefa e o plano combinado (lote 18): o motor no espaço da instituição (opções, lista, criar,
 * detalhe com o andamento lido das evidências, mudar, passar e encerrar), o resultado no fim do
 * prazo pelo ciclo, o atraso, o "sem prazo" e o bloco do Admin. ⚠️ Nenhuma chamada HTTP acontece
 * dentro de uma transação: cada passo do repositório é uma transação curta, e a borda (o auth e o
 * members) é chamada entre elas. Nenhum id de perfil vai ao log. Nada aqui escreve no members.
 */
export class InstitutionAssignmentService {
  private readonly clock: () => Date

  constructor(private readonly deps: AssignmentServiceDeps) {
    this.clock = deps.clock ?? (() => new Date())
  }

  // ── Identidade e régua comum ──────────────────────────────────────────────────────────────

  /**
   * A instituição pelo espaço dela e o acesso do papel (`assignmentAccessFor`, com o tipo do
   * banco). Papel sem acesso → 403.
   */
  private async context(institutionId: string, actor: AssignmentActor): Promise<ActorContext> {
    const repo = this.deps.tenant(institutionId)
    const institution = await repo.institution()
    if (!institution) throw new InstitutionNotFoundError()
    const access = assignmentAccessFor(institution.kind, actor.role)
    if (!access) throw new ForbiddenError(ASSIGNMENT_FORBIDDEN_MESSAGES.notAllowed)
    return { repo, institution, access }
  }

  /** Quem passa (criar, mudar, passar, encerrar e as opções). */
  private assertCreator(ctx: ActorContext): void {
    if (!ctx.access.create) throw new ForbiddenError(ASSIGNMENT_FORBIDDEN_MESSAGES.notAllowed)
  }

  /**
   * As escritas conferem o vínculo NA HORA, no auth (tirar o acesso vale na hora para escrever;
   * para ler, na renovação do token). Vínculo encerrado → 403; auth fora → 502.
   */
  private async assertLinkInForce(institutionId: string, actor: AssignmentActor): Promise<void> {
    const result = await this.deps.gateway.checkStaffLink({
      userId: actor.userId,
      institutionId,
      role: actor.role,
    })
    const active = (result.body as { active?: unknown } | null)?.active
    if (result.status === 200 && active === true) return
    if (result.status === 200 && active === false) {
      this.deps.logger.info('institutions.assignment.link_not_in_force', {
        institutionId,
        actorId: actor.userId,
      })
      throw new ForbiddenError(ASSIGNMENT_FORBIDDEN_MESSAGES.linkEnded)
    }
    this.deps.logger.warn('institutions.assignment.link_check_failed', {
      institutionId,
      status: result.status,
    })
    throw new UpstreamUnavailableError(MESSAGES.linkUpstream)
  }

  /** Criar, passar e mudar só com a instituição em uso (4.4); ler e encerrar, sempre. */
  private assertInUse(institution: AssignmentInstitution): void {
    if (institution.status !== 'em_uso') throw new AssignmentInstitutionUnavailableError()
  }

  /** A tarefa no alcance do papel; de outra instituição, fora do alcance ou inexistente → 404. */
  private async reachable(ctx: ActorContext, actor: AssignmentActor, assignmentId: string) {
    const aggregate = await ctx.repo.find(assignmentId)
    if (!aggregate) throw new AssignmentNotFoundError()
    if (!(await ctx.repo.reaches(aggregate.assignment, scopeFilter(ctx.access, actor))))
      throw new AssignmentNotFoundError()
    return aggregate
  }

  /** A frase da régua: a da nota sem a grade vira 409; o resto, 400. */
  private inputError(issue: string): Error {
    return issue === ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE
      ? new AssignmentGradingNotAllowedError(issue)
      : new AssignmentInvalidError(issue)
  }

  /** O conjunto no members, fora de transação, e o retrato. Não usável → 409; members fora → 502. */
  private async usableSnapshot(lessonSetId: string): Promise<AssignmentSnapshot> {
    const result = await this.deps.gateway.lessonSet(lessonSetId)
    const read = lessonSetFrom(result)
    if (read === 'missing') throw new LessonSetUnavailableError()
    if (read === null) {
      this.deps.logger.warn('institutions.assignment.lesson_set_failed', {
        lessonSetId,
        status: result.status,
      })
      throw new UpstreamUnavailableError(MESSAGES.lessonSetUpstream)
    }
    if (!read.usable) throw new LessonSetUnavailableError()
    return snapshotOf(read.set)
  }

  /**
   * As evidências das aulas do retrato para os perfis, até `until` (só leitura). `null` = members
   * fora ou resposta fora do formato (`parseLessonEvidenceResponse`).
   */
  private async readEvidence(
    institutionId: string,
    lessonIds: readonly string[],
    profileIds: readonly string[],
    until: Date,
  ): Promise<LessonEvidenceResponse | null> {
    if (profileIds.length === 0 || lessonIds.length === 0) return null
    const asked = profileIds.slice(0, LESSON_EVIDENCE_MAX_PROFILES)
    const result = await this.deps.gateway.lessonEvidence({
      institutionId,
      lessonIds,
      profileIds: asked,
      until: until.toISOString(),
    })
    if (!isSuccess(result)) {
      this.deps.logger.warn('institutions.assignment.evidence_failed', {
        institutionId,
        status: result.status,
      })
      return null
    }
    const parsed = parseLessonEvidenceResponse(result.body, { lessonIds, profileIds: asked })
    if (!parsed)
      this.deps.logger.warn('institutions.assignment.evidence_malformed', { institutionId })
    return parsed
  }

  /** A nota pedida: o conjunto precisa de objetivo obrigatório ou quiz (5.6). Members fora → 502. */
  private async assertGradable(
    institutionId: string,
    snapshot: AssignmentSnapshot,
    profileIds: readonly string[],
  ): Promise<void> {
    const lessonIds = snapshot.lessons.map((l) => l.id)
    const evidence = await this.readEvidence(institutionId, lessonIds, profileIds, this.clock())
    if (!evidence) throw new UpstreamUnavailableError(MESSAGES.lessonSetUpstream)
    if (!lessonSetGradable(evidence.lessons))
      throw new AssignmentGradingNotAllowedError(ASSIGNMENT_NOT_GRADABLE_MESSAGE)
  }

  private summary(
    aggregate: AssignmentAggregate,
    ctx: ActorContext,
    now: Date,
  ): AssignmentSummaryView {
    const visible = visibleRecipients(aggregate, ctx.institution)
    const shown = new Set(visible.map((r) => r.profileId))
    const a = aggregate.assignment
    const done =
      a.resultsRecordedAt === null
        ? null
        : aggregate.results.filter((r) => shown.has(r.profileId) && assignmentDone(r)).length
    const view: AssignmentSummaryView = {
      ...assignmentView(a, visible.length, now),
      restricted: false,
      recipients: visible.map((r) => ({
        profileId: r.profileId,
        childName: r.childName,
        active: r.active,
      })),
      done,
    }
    return ctx.access.facts ? view : restrictAssignmentSummary(view)
  }

  // ── O espaço da instituição (4.7) ─────────────────────────────────────────────────────────

  /** O tipo, os conjuntos usáveis, as crianças que o papel pode escolher e se a nota existe. */
  async options(institutionId: string, actor: AssignmentActor): Promise<AssignmentOptionsView> {
    const ctx = await this.context(institutionId, actor)
    this.assertCreator(ctx)
    const result = await this.deps.gateway.lessonSets()
    const lessonSets = lessonSetsFrom(result)
    if (!lessonSets) {
      this.deps.logger.warn('institutions.assignment.lesson_sets_failed', {
        institutionId,
        status: result.status,
      })
      throw new UpstreamUnavailableError(MESSAGES.lessonSetsUpstream)
    }
    const children = await ctx.repo.assignableChildren(
      childReach(ctx.access, actor),
      ASSIGNMENT_CHILDREN_LIST_MAX,
    )
    return {
      kind: assignmentKindFor(ctx.institution.kind),
      lessonSets,
      children,
      gradingAllowed: assignmentGradingAllowed(ctx.institution),
    }
  }

  /** As 100 mais novas do alcance (a coordenação da clínica e da parceira, na forma restrita). */
  async list(
    institutionId: string,
    actor: AssignmentActor,
    state: AssignmentListState = 'abertas',
  ): Promise<{ items: AssignmentSummaryView[] }> {
    const ctx = await this.context(institutionId, actor)
    const aggregates = await ctx.repo.list(
      scopeFilter(ctx.access, actor),
      state,
      ASSIGNMENT_LIST_LIMIT,
    )
    const now = this.clock()
    return { items: aggregates.map((aggregate) => this.summary(aggregate, ctx, now)) }
  }

  /**
   * Criar (4.6): o vínculo na hora, a régua do core, a instituição em uso, o conjunto no members
   * (fora da transação) e a transação pelo espaço (as crianças conferidas, a tarefa e, ao passar já,
   * os destinatários). O mesmo `requestId` devolve a mesma (`created: false` → 200).
   */
  async create(
    institutionId: string,
    body: unknown,
    actor: AssignmentActor,
  ): Promise<{ assignment: AssignmentView; created: boolean }> {
    const ctx = await this.context(institutionId, actor)
    this.assertCreator(ctx)
    await this.assertLinkInForce(institutionId, actor)
    this.assertInUse(ctx.institution)
    const now = this.clock()
    const kind = assignmentKindFor(ctx.institution.kind)
    const parsed = parseAssignmentInput(body, {
      kind,
      gradingAllowed: assignmentGradingAllowed(ctx.institution),
      now,
    })
    if (!parsed.ok) throw this.inputError(parsed.issue)
    const input = parsed.value
    const filter = scopeFilter(ctx.access, actor)

    const repeated = async (record: AssignmentRecord) => {
      if (!(await ctx.repo.reaches(record, filter))) throw new AssignmentNotFoundError()
      const aggregate = await ctx.repo.find(record.id)
      const count = aggregate ? visibleRecipients(aggregate, ctx.institution).length : 0
      return {
        assignment: assignmentView(aggregate?.assignment ?? record, count, now),
        created: false,
      }
    }
    if (input.requestId) {
      const existing = await ctx.repo.findByRequestId(input.requestId)
      if (existing) return repeated(existing)
    }

    const snapshot = await this.usableSnapshot(input.lessonSetId)
    if (input.grading && input.profileIds.length > 0)
      await this.assertGradable(institutionId, snapshot, input.profileIds)

    const outcome = await ctx.repo.create(
      {
        kind,
        requestId: input.requestId,
        createdBy: actor.userId,
        createdByName: actor.name,
        createdByRole: actor.role,
        snapshot,
        profileIds: input.profileIds,
        pass: input.pass,
        startsAt: input.startsAt,
        dueAt: input.dueAt,
        acceptLate: input.acceptLate,
        grading: input.grading,
        objective: input.objective,
        weeklyLessons: input.weeklyLessons,
        reviewOn: input.reviewOn,
        focusSkills: input.focusSkills,
        now,
      },
      childReach(ctx.access, actor),
    )
    switch (outcome.outcome) {
      case 'created':
        this.deps.logger.info('institutions.assignment.created', {
          institutionId,
          assignmentId: outcome.assignment.id,
          kind,
          passed: input.pass,
          recipients: input.profileIds.length,
        })
        return {
          assignment: assignmentView(outcome.assignment, input.profileIds.length, now),
          created: true,
        }
      case 'request-exists':
        return repeated(outcome.assignment)
      case 'plan-open':
        throw new PlanAlreadyOpenError()
      case 'child-out-of-reach':
        throw new AssignmentInvalidError(ASSIGNMENT_INPUT_ISSUES.childOutOfReach)
    }
  }

  /**
   * O detalhe (5.1): antes do resultado gravado, o andamento lido das evidências NA HORA (uma
   * chamada ao members, fora de transação, com as aulas do retrato e os perfis ativos); depois,
   * o resultado gravado (atualizado pelo ciclo no atraso), sem chamar o members. Sem o members,
   * `progressUnavailable` e os fatos nulos (regra adotada 88).
   */
  async get(
    institutionId: string,
    assignmentId: string,
    actor: AssignmentActor,
    profileId?: string,
  ): Promise<AssignmentDetailView> {
    const ctx = await this.context(institutionId, actor)
    if (!ctx.access.facts) throw new ForbiddenError(ASSIGNMENT_FORBIDDEN_MESSAGES.facts)
    const aggregate = await this.reachable(ctx, actor, assignmentId)
    const a = aggregate.assignment
    const now = this.clock()
    const visible = visibleRecipients(aggregate, ctx.institution)
    const active = visible.filter((r) => r.active)

    const startsAt = dateOrNull(a.startsAt) ?? now
    const dueAt = dateOrNull(a.dueAt)
    // O corte do andamento antes de o ciclo gravar: a encerrada lê até encerrar (ou até o prazo, se
    // veio antes); a ativa com o prazo vencido, até o prazo; o resto, até agora. É o mesmo corte
    // que o resultado vai usar.
    const until =
      a.status === 'encerrada'
        ? endedCutoff(a, now)
        : dueAt !== null && dueAt.getTime() < now.getTime()
          ? dueAt
          : now
    let evidence: LessonEvidenceResponse | null = null
    let progressUnavailable = false
    if (a.status !== 'rascunho' && a.resultsRecordedAt === null && active.length > 0) {
      evidence = await this.readEvidence(
        institutionId,
        a.lessonIds,
        active.map((r) => r.profileId),
        until,
      )
      progressUnavailable = evidence === null
    }

    const weekStart = assignmentWeekStart(now)
    const focus = profileId?.toLowerCase()
    const recipients: AssignmentRecipientView[] = visible.map((r) => {
      const result = aggregate.results.find((x) => x.profileId === r.profileId) ?? null
      let facts: AssignmentRecipientFacts | null = null
      const view: AssignmentRecipientView = {
        profileId: r.profileId,
        childName: r.childName,
        grade: r.grade,
        active: r.active,
        facts,
        result: result ? resultView(result) : null,
      }
      if (evidence && r.active) {
        facts = assignmentRecipientFacts({
          lessons: a.lessons,
          evidence,
          profileId: r.profileId,
          startsAt,
          dueAt,
          until,
          weekStart,
        })
        view.facts = facts
        // As aulas, objetivo por objetivo, só da criança pedida ou quando há uma só (o plano).
        if (focus === r.profileId.toLowerCase() || visible.length === 1)
          view.lessons = lessonProgress(a, evidence, r.profileId)
      }
      return view
    })

    const lessonsOffline = evidence
      ? a.lessons
          .filter(
            (ref) =>
              evidence?.lessons.find((l) => l.lessonId === ref.id.toLowerCase())?.available !==
              true,
          )
          .map((ref) => ref.id)
      : []
    return {
      ...assignmentView(a, visible.length, now),
      recipients,
      progressUnavailable,
      lessonsOffline,
    }
  }

  /**
   * Mudar (4.6, a tabela de `parseAssignmentPatch`): o rascunho muda tudo (o conjunto de novo pelo
   * members, as crianças conferidas de novo); a tarefa passada só estende o prazo (antes de o
   * resultado ser gravado) e liga ou desliga o atraso; o plano em andamento muda o objetivo, o
   * ritmo, "rever em" e as habilidades.
   */
  async patch(
    institutionId: string,
    assignmentId: string,
    body: unknown,
    actor: AssignmentActor,
  ): Promise<{ assignment: AssignmentView }> {
    const ctx = await this.context(institutionId, actor)
    this.assertCreator(ctx)
    const aggregate = await this.reachable(ctx, actor, assignmentId)
    await this.assertLinkInForce(institutionId, actor)
    this.assertInUse(ctx.institution)
    const a = aggregate.assignment
    const now = this.clock()
    const gradingAllowed = assignmentGradingAllowed(ctx.institution)
    const parsed = parseAssignmentPatch(body, {
      kind: a.kind,
      status: a.status,
      resultsRecorded: a.resultsRecordedAt !== null,
      currentDueAt: dateOrNull(a.dueAt),
      currentStartsAt: dateOrNull(a.startsAt),
      gradingAllowed,
      now,
    })
    if (!parsed.ok) {
      if (parsed.state) throw new AssignmentStateError(parsed.issue)
      throw this.inputError(parsed.issue)
    }
    const v = parsed.value

    if (a.status === 'rascunho') {
      const changes: DraftChanges = {}
      if (v.lessonSetId !== undefined) changes.snapshot = await this.usableSnapshot(v.lessonSetId)
      if (v.profileIds !== undefined) changes.profileIds = v.profileIds
      if (v.startsAt !== undefined) changes.startsAt = v.startsAt
      if (v.dueAt !== undefined) changes.dueAt = v.dueAt
      if (v.acceptLate !== undefined) changes.acceptLate = v.acceptLate
      if (v.grading !== undefined) changes.grading = v.grading
      if (v.objective !== undefined) changes.objective = v.objective
      if (v.weeklyLessons !== undefined) changes.weeklyLessons = v.weeklyLessons
      if (v.reviewOn !== undefined) changes.reviewOn = v.reviewOn
      if (v.focusSkills !== undefined) changes.focusSkills = v.focusSkills
      const grading = changes.grading ?? a.grading
      const profiles = changes.profileIds ?? a.draftProfileIds
      if (
        grading &&
        profiles.length > 0 &&
        (changes.grading === true || changes.snapshot || changes.profileIds)
      )
        await this.assertGradable(institutionId, changes.snapshot ?? a, profiles)
      const outcome = await ctx.repo.updateDraft(
        assignmentId,
        changes,
        childReach(ctx.access, actor),
      )
      if (outcome.outcome === 'plan-open') throw new PlanAlreadyOpenError()
      if (outcome.outcome === 'child-out-of-reach')
        throw new AssignmentInvalidError(ASSIGNMENT_INPUT_ISSUES.childOutOfReach)
      if (outcome.outcome === 'not-draft')
        throw new AssignmentStateError(
          a.kind === 'plano'
            ? ASSIGNMENT_STATE_ISSUES.planAfterAgree
            : ASSIGNMENT_STATE_ISSUES.afterPass,
        )
      return {
        assignment: assignmentView(
          outcome.assignment,
          outcome.assignment.draftProfileIds.length,
          now,
        ),
      }
    }

    // ativa (a encerrada já foi recusada pela régua)
    const changes: ActiveChanges = {}
    if (v.dueAt instanceof Date) changes.dueAt = v.dueAt
    if (v.acceptLate !== undefined) changes.acceptLate = v.acceptLate
    if (v.objective !== undefined) changes.objective = v.objective
    if (v.weeklyLessons !== undefined) changes.weeklyLessons = v.weeklyLessons
    if (v.reviewOn !== undefined) changes.reviewOn = v.reviewOn
    if (v.focusSkills !== undefined) changes.focusSkills = v.focusSkills
    const count = visibleRecipients(aggregate, ctx.institution).length
    if (Object.keys(changes).length === 0) return { assignment: assignmentView(a, count, now) }
    const updated = await ctx.repo.updateActive(assignmentId, changes)
    if (!updated) {
      // O ciclo gravou o resultado no meio, ou alguém encerrou.
      const fresh = await ctx.repo.find(assignmentId)
      if (fresh?.assignment.status === 'encerrada')
        throw new AssignmentStateError(
          a.kind === 'plano' ? ASSIGNMENT_STATE_ISSUES.planEnded : ASSIGNMENT_STATE_ISSUES.ended,
        )
      throw new AssignmentStateError(ASSIGNMENT_STATE_ISSUES.resultsRecorded)
    }
    return { assignment: assignmentView(updated, count, now) }
  }

  /**
   * Passar o rascunho (4.6): o conjunto lido de novo (o retrato de agora), as crianças conferidas
   * de novo, os destinatários gravados, `passed_at` e `starts_at` (nunca antes de agora).
   */
  async pass(
    institutionId: string,
    assignmentId: string,
    actor: AssignmentActor,
  ): Promise<{ assignment: AssignmentView }> {
    const ctx = await this.context(institutionId, actor)
    this.assertCreator(ctx)
    const aggregate = await this.reachable(ctx, actor, assignmentId)
    await this.assertLinkInForce(institutionId, actor)
    this.assertInUse(ctx.institution)
    const a = aggregate.assignment
    if (a.status !== 'rascunho') throw this.notDraftError(a)
    const now = this.clock()
    const check = assignmentPassCheck(
      {
        kind: a.kind,
        profileIds: a.draftProfileIds,
        startsAt: dateOrNull(a.startsAt),
        dueAt: dateOrNull(a.dueAt),
        objective: a.objective,
      },
      now,
    )
    if (!check.ok) throw new AssignmentInvalidError(check.issue)
    if (a.grading && !assignmentGradingAllowed(ctx.institution))
      throw new AssignmentGradingNotAllowedError(ASSIGNMENT_GRADING_NOT_ALLOWED_MESSAGE)
    const snapshot = await this.usableSnapshot(a.lessonSetId)
    if (a.grading) await this.assertGradable(institutionId, snapshot, a.draftProfileIds)
    const outcome = await ctx.repo.pass(
      assignmentId,
      { snapshot, startsAt: check.startsAt, now },
      childReach(ctx.access, actor),
    )
    if (outcome.outcome === 'child-out-of-reach')
      throw new AssignmentInvalidError(ASSIGNMENT_INPUT_ISSUES.childOutOfReach)
    if (outcome.outcome === 'not-draft') {
      const fresh = await ctx.repo.find(assignmentId)
      throw this.notDraftError(fresh?.assignment ?? a)
    }
    this.deps.logger.info('institutions.assignment.passed', {
      institutionId,
      assignmentId,
      recipients: a.draftProfileIds.length,
    })
    return { assignment: assignmentView(outcome.assignment, a.draftProfileIds.length, now) }
  }

  private notDraftError(a: AssignmentRecord): AssignmentStateError {
    if (a.status === 'encerrada')
      return new AssignmentStateError(
        a.kind === 'plano' ? ASSIGNMENT_STATE_ISSUES.planEnded : ASSIGNMENT_STATE_ISSUES.ended,
      )
    return new AssignmentStateError(a.kind === 'plano' ? MESSAGES.passedPlan : MESSAGES.passedTask)
  }

  /**
   * Encerrar (4.6): o rascunho vira `descartada`; a ativa, `encerrada`. Depois do commit, grava o
   * resultado do instante (5.5; se falhar, o ciclo termina). Encerrar a encerrada devolve igual.
   */
  async end(
    institutionId: string,
    assignmentId: string,
    actor: AssignmentActor,
  ): Promise<{ assignment: AssignmentView }> {
    const ctx = await this.context(institutionId, actor)
    this.assertCreator(ctx)
    const aggregate = await this.reachable(ctx, actor, assignmentId)
    const count = visibleRecipients(aggregate, ctx.institution).length
    if (aggregate.assignment.status === 'encerrada')
      return { assignment: assignmentView(aggregate.assignment, count, this.clock()) }
    await this.assertLinkInForce(institutionId, actor)
    const now = this.clock()
    const ended = await ctx.repo.end(assignmentId, actor.userId, now)
    let final = ended
    if (!ended) {
      // Outro pedido encerrou no meio: devolve como está.
      final = (await ctx.repo.find(assignmentId))?.assignment ?? aggregate.assignment
    } else {
      this.deps.logger.info('institutions.assignment.ended', {
        institutionId,
        assignmentId,
        reason: ended.endedReason,
      })
      if (ended.endedReason === 'encerrada' && ended.resultsRecordedAt === null) {
        await this.recordNow(assignmentId)
        final = (await this.deps.system.findById(assignmentId)) ?? ended
      }
    }
    return { assignment: assignmentView(final ?? aggregate.assignment, count, this.clock()) }
  }

  // ── O resultado (5.3 a 5.5) ───────────────────────────────────────────────────────────────

  /**
   * Grava o resultado de uma tarefa encerrada agora (melhor esforço, depois do `end`; nunca lança).
   * Se o members falhar, o ciclo termina (passo 2).
   */
  async recordNow(assignmentId: string): Promise<void> {
    try {
      const a = await this.deps.system.findById(assignmentId)
      if (!a || a.resultsRecordedAt !== null) return
      if (a.status !== 'encerrada' || a.endedReason !== 'encerrada') return
      await this.recordFor(a, 'ended')
    } catch (error) {
      this.deps.logger.warn('institutions.assignment.record_now_failed', {
        assignmentId,
        error: serializeError(error),
      })
    }
  }

  /**
   * Grava o resultado de uma tarefa: as crianças ativas NO CORTE, o members com `until` = o corte
   * (as evidências só ganham linhas: o mesmo resultado em qualquer réplica e em qualquer atraso),
   * `INSERT ... ON CONFLICT DO NOTHING` e a marca só se ainda nula. No prazo, o corte é o prazo e a
   * janela do atraso fica aberta (com o atraso ligado e dentro dos 30 dias); ao encerrar, o corte é
   * o instante de encerrar (ou o prazo, se veio antes) e o resultado já fecha.
   */
  private async recordFor(
    a: AssignmentRecord,
    source: 'due' | 'ended',
  ): Promise<'recorded' | 'failed' | 'skipped'> {
    const now = this.clock()
    const dueAt = dateOrNull(a.dueAt)
    const cutoff = source === 'due' && dueAt ? dueAt : endedCutoff(a, now)
    const close =
      source === 'ended' ||
      !assignmentLateWindowOpen({ acceptLate: a.acceptLate, dueAt: a.dueAt }, now)
    const profileIds = await this.deps.system.recipientsAt(a.id, cutoff)
    const results: AssignmentResultRecord[] = []
    if (profileIds.length > 0) {
      const evidence = await this.readEvidence(a.institutionId, a.lessonIds, profileIds, cutoff)
      if (!evidence) {
        await this.recordFailed(a)
        return 'failed'
      }
      const startsAt = dateOrNull(a.startsAt) ?? dateOrNull(a.passedAt) ?? cutoff
      const weekStart = assignmentWeekStart(cutoff)
      for (const profileId of profileIds) {
        const facts = assignmentRecipientFacts({
          lessons: a.lessons,
          evidence,
          profileId,
          startsAt,
          dueAt,
          until: cutoff,
          weekStart,
        })
        results.push({
          profileId,
          ...assignmentResultFromFacts(facts, {
            cutoffAt: cutoff,
            recordedAt: now,
            grading: a.grading,
          }),
        })
      }
    }
    // Uma transação com a linha travada: só grava se o prazo ainda é o da leitura (um PATCH pode
    // ter prorrogado enquanto o members respondia) e o resultado ainda não foi gravado.
    const outcome = await this.deps.system.recordResultsOnce(a, results, {
      close,
      at: now,
      expectedDueAt: a.dueAt,
    })
    if (outcome !== 'recorded') {
      this.deps.logger.info('institutions.assignment.record_skipped', {
        institutionId: a.institutionId,
        assignmentId: a.id,
        reason: outcome,
      })
      return 'skipped'
    }
    this.deps.logger.info('institutions.assignment.results_recorded', {
      institutionId: a.institutionId,
      assignmentId: a.id,
      source,
      recipients: results.length,
      closed: close,
    })
    return 'recorded'
  }

  /**
   * A falha ao gravar: soma a tentativa e marca a próxima depois de uma espera que cresce (5 min,
   * 10, 20, ... até 24 h): a tarefa que falha sempre (um 400 do members, por exemplo) sai da frente
   * e não segura as outras do lote. Da 3ª em diante, o alerta (erro no log; o Sentry pega).
   */
  private async recordFailed(a: AssignmentRecord): Promise<void> {
    const next = a.resultAttempts + 1
    const retryAt = new Date(this.clock().getTime() + assignmentRetryDelayMs(next))
    const attempts = await this.deps.system.addResultAttempt(a.id, retryAt)
    const fields = {
      institutionId: a.institutionId,
      assignmentId: a.id,
      attempts,
      retryAt: retryAt.toISOString(),
    }
    if (attempts >= ASSIGNMENT_RESULT_ALERT_ATTEMPTS)
      this.deps.logger.error('institutions.assignment.result_failing', fields)
    else this.deps.logger.warn('institutions.assignment.result_pending', fields)
  }

  /**
   * O atraso (5.4): dentro da janela, relê (com `until` = agora) quem ainda não fez as aulas ou não
   * cumpriu os objetivos e atualiza as contagens, os dois fatos e as datas; "no prazo" e a nota não
   * mudam. Fora da janela (ou na encerrada), fecha.
   */
  private async rereadLate(a: AssignmentRecord): Promise<'updated' | 'closed' | 'failed'> {
    const now = this.clock()
    if (
      a.status !== 'ativa' ||
      !assignmentLateWindowOpen({ acceptLate: a.acceptLate, dueAt: a.dueAt }, now)
    ) {
      await this.deps.system.close(a.id, now)
      return 'closed'
    }
    const targets = await this.deps.system.lateTargets(a.id)
    if (targets.length > 0) {
      const evidence = await this.readEvidence(
        a.institutionId,
        a.lessonIds,
        targets.map((t) => t.profileId),
        now,
      )
      if (!evidence) {
        await this.deps.system.touch(a.id, now)
        return 'failed'
      }
      const startsAt = dateOrNull(a.startsAt) ?? dateOrNull(a.passedAt) ?? now
      const weekStart = assignmentWeekStart(now)
      for (const stored of targets) {
        const fresh = assignmentRecipientFacts({
          lessons: a.lessons,
          evidence,
          profileId: stored.profileId,
          startsAt,
          dueAt: dateOrNull(a.dueAt),
          until: now,
          weekStart,
        })
        const next: AssignmentResultRecord = {
          ...assignmentLateResult(stored, fresh, now),
          profileId: stored.profileId,
        }
        if (LATE_FIELDS.some((field) => next[field] !== stored[field]))
          await this.deps.system.updateLate(a.id, next)
      }
    }
    await this.deps.system.touch(a.id, now)
    return 'updated'
  }

  /**
   * Uma volta do ciclo (5.3), sob a trava de SESSÃO entre réplicas, cada passo no próprio `try`:
   * (1) os prazos vencidos (até 50, o mais antigo primeiro); (2) as encerradas sem resultado; (3)
   * o atraso. Uma falha numa tarefa não para as outras.
   */
  async runCycle(): Promise<AssignmentCycleRun> {
    const run: AssignmentCycleRun = { ran: false, recorded: 0, failed: 0, late: 0, closed: 0 }
    const record = async (items: AssignmentRecord[], source: 'due' | 'ended') => {
      for (const a of items) {
        try {
          const outcome = await this.recordFor(a, source)
          if (outcome === 'recorded') run.recorded += 1
          else if (outcome === 'failed') run.failed += 1
        } catch (error) {
          run.failed += 1
          this.deps.logger.error('institutions.assignment.record_failed', {
            assignmentId: a.id,
            error: serializeError(error),
          })
        }
      }
    }
    run.ran = await this.deps.lock(async () => {
      try {
        await record(await this.deps.system.pendingDue(this.clock(), ASSIGNMENT_CYCLE_BATCH), 'due')
      } catch (error) {
        this.deps.logger.error('institutions.assignment.cycle_due_failed', {
          error: serializeError(error),
        })
      }
      try {
        await record(
          await this.deps.system.pendingEnded(this.clock(), ASSIGNMENT_CYCLE_BATCH),
          'ended',
        )
      } catch (error) {
        this.deps.logger.error('institutions.assignment.cycle_ended_failed', {
          error: serializeError(error),
        })
      }
      try {
        for (const a of await this.deps.system.lateOpen(ASSIGNMENT_LATE_BATCH)) {
          try {
            const outcome = await this.rereadLate(a)
            if (outcome === 'closed') run.closed += 1
            else if (outcome === 'updated') run.late += 1
          } catch (error) {
            this.deps.logger.error('institutions.assignment.late_failed', {
              assignmentId: a.id,
              error: serializeError(error),
            })
          }
        }
      } catch (error) {
        this.deps.logger.error('institutions.assignment.cycle_late_failed', {
          error: serializeError(error),
        })
      }
    })
    if (run.ran) this.deps.logger.info('institutions.assignment.cycle', { ...run })
    return run
  }

  // ── A equipe (4.7) ────────────────────────────────────────────────────────────────────────

  /** O bloco do Admin: a contagem por fase e as 50 mais novas, sem nomes, objetivo nem fatos. */
  async adminView(institutionId: string): Promise<InstitutionAssignmentsAdminView> {
    const view = await this.deps.system.adminList(
      institutionId,
      this.clock(),
      ASSIGNMENT_ADMIN_LIMIT,
    )
    if (!view) throw new InstitutionNotFoundError()
    return view
  }
}
