import {
  CODE_PLAN_DEFAULT_OFFER_SLUG,
  CODE_PLAN_PRODUCT_SKU,
  institutionCourtesySourceId,
} from '@sistemazero/core/family-tier'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  attributeCodePlanPayers,
  CHILD_NAME_ISSUE,
  COURTESY_INVITE_TTL_DAYS,
  type CodePlanPayerCandidate,
  type CourtesyOfferView,
  courtesyAccessUntil,
  courtesyDayLabel,
  courtesyLastDay,
  courtesyMonthOf,
  courtesyNoRenewalReason,
  courtesyRenewalDecision,
  courtesySlots,
  type IndicateCourtesyResult,
  type InstitutionCourtesyAdminView,
  type InstitutionCourtesyItemView,
  type InstitutionCourtesyView,
  type InstitutionEnrollmentView,
  institutionPhrase,
  institutionSellsCodePlan,
  normalizeChildName,
  normalizeInvitationEmail,
  normalizeStaffEntryReason,
  shortPersonName,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'
import { saoPauloDayKey } from '@sistemazero/core/time'
import {
  type CourtesyActor,
  type CourtesyAdminBoard,
  type CourtesyBoard,
  CourtesyConflictError,
  CourtesyCountBusyError,
  type CourtesyCycleItem,
  type CourtesyCycleLock,
  type CourtesyEnrollmentFacts,
  CourtesyExistsError,
  type CourtesyGrantOutcome,
  type CourtesyInstitution,
  CourtesyInvalidError,
  type CourtesyListItem,
  CourtesyNoSlotError,
  CourtesyNotFoundError,
  type CourtesyRecord,
  type CourtesyRepository,
  CourtesyStateError,
  CourtesyTakenError,
  type CourtesyTenantRepository,
  CourtesyUnavailableError,
  type InstitutionManager,
} from '../domain/courtesy'
import {
  EnrollmentNotFoundError,
  type EnrollmentPlanInput,
  type EnrollmentRepository,
  EnrollmentUnavailableError,
  type EnrollmentWithContext,
} from '../domain/enrollment'
import {
  InstitutionNotFoundError,
  type StaffActor,
  type StaffInstitutionRepository,
} from '../domain/institution'
import {
  type GatewayResult,
  type InstitutionsGateway,
  isSuccess,
  UpstreamUnavailableError,
} from '../domain/invitation'
import { enrollmentView, type InstitutionEnrollmentService } from './institution-enrollment.service'

/** Templates do Messaging (contrato das variáveis na seção 10.4 do contrato do lote 16). */
export const COURTESY_INVITE_TEMPLATE = 'institutions-courtesy-invite'
export const COURTESY_ENDING_TEMPLATE = 'institutions-courtesy-ending'
/** A contagem pergunta ao members em páginas de até 500 contas (o teto da rota interna). */
export const PAYERS_PAGE_SIZE = 500
/** Teto de páginas de uma contagem (só impede uma leitura sem fim). */
const MAX_PAYER_PAGES = 2_000
/** Quantas vezes a indicação tenta de novo quando duas pegam a mesma vaga ao mesmo tempo. */
const INSERT_ATTEMPTS = 3
/**
 * Da 3ª tentativa falha de liberar um mês em diante, o log é erro (o Sentry pega). O 429 da borda
 * (o limite da rota do `grant-manual`, 120/min) não conta como tentativa.
 */
const GRANT_ALERT_ATTEMPTS = 3
/**
 * Quantos meses uma volta do ciclo pede ao `grant-manual` (as renovações da janela saem juntas e a
 * rota tem 120/min por principal na borda); o resto fica para a volta seguinte. Um 429 encerra as
 * liberações da volta.
 */
export const COURTESY_GRANTS_PER_CYCLE = 100
const DAY_MS = 86_400_000
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** O plano da inscrição confirmada pela cortesia (a linha `enrollment_plans`). */
const COURTESY_PLAN: EnrollmentPlanInput = {
  source: 'cortesia',
  sku: CODE_PLAN_PRODUCT_SKU,
  offerSlug: CODE_PLAN_DEFAULT_OFFER_SLUG,
  leadId: null,
}

const MESSAGES = {
  email: 'Confira o e-mail do responsável.',
  reason: 'Escreva o motivo, de 10 a 500 caracteres.',
  cancelState: 'Esta indicação já foi aceita ou encerrada.',
  stopState: 'Este plano de cortesia não está em uso.',
  grantUpstream: 'Não foi possível liberar a cortesia agora. Tente de novo em instantes.',
  linkUpstream:
    'Não foi possível conferir o seu vínculo com a instituição agora. Tente de novo em instantes.',
  linkEnded: 'Esta parte é da gestão ou da coordenação da instituição.',
  countUpstream: 'Não foi possível contar as famílias agora. Tente de novo em instantes.',
  enrollmentGone: 'Esta inscrição foi cancelada ou encerrada.',
  // O members recusou o mês de vez (409): a cortesia é fechada e a família fala com a instituição.
  grantRefused: 'Não foi possível liberar a cortesia. Fale com a instituição.',
} as const

/** A indicação venceu sem o aceite liberar nenhum mês (a família pede uma nova). */
function inviteExpiredMessage(name: string): string {
  return `Esta indicação do plano de cortesia venceu. Fale com ${institutionMidSentence(name)} para receber uma nova.`
}

/** A indicação passou do prazo sem nenhum mês liberado (a régua do `expireInvites`)? */
function inviteExpired(courtesy: CourtesyRecord, now: Date): boolean {
  return (
    courtesy.status === 'indicada' &&
    courtesy.grantedMonth === null &&
    Date.parse(courtesy.inviteExpiresAt) <= now.getTime()
  )
}

/**
 * O que uma volta do ciclo carrega: os meses já tentados nela (uma chamada por mês por volta) e o
 * teto de liberações (`COURTESY_GRANTS_PER_CYCLE`; zerado por um 429).
 */
export interface CourtesyCycleRun {
  attempted: Set<string>
  grantsLeft: number
  deferred: number
}

/** A liberação deixada para a próxima volta (o teto da volta acabou). */
type GrantResult = CourtesyGrantOutcome | 'adiada'

/** A instituição no meio da frase: "a Clínica Girassol", "o Instituto Sol", "Girassol". */
function institutionMidSentence(name: string): string {
  const subject = institutionPhrase(name, 'sujeito')
  return subject.startsWith('A ') || subject.startsWith('O ')
    ? `${subject.charAt(0).toLowerCase()}${subject.slice(1)}`
    : subject
}

function notSellingMessage(name: string): string {
  return `${institutionPhrase(name, 'sujeito')} não está oferecendo o plano pelo código agora.`
}

function noCodeMessage(name: string): string {
  return `${institutionPhrase(name, 'sujeito')} ainda não tem um código ativo para as famílias.`
}

/** A frase da família quando a cortesia não aparece para o e-mail da sessão. */
function familyNotFound(name: string): CourtesyNotFoundError {
  return new CourtesyNotFoundError(
    `Não encontramos um plano de cortesia para o seu e-mail ${institutionPhrase(name, 'em')}. Confira se você entrou com o e-mail que ${institutionMidSentence(name)} usou na indicação.`,
  )
}

function grantKey(courtesyId: string, month: string): string {
  return `${courtesyId}:${month}`
}

/**
 * Uma cortesia como a instituição e a equipe a leem (nunca a conta, o plano ou o pagamento). Na
 * `ativa`, o nome curto da criança inscrita, a posição pela vaga e se renova HOJE.
 */
export function courtesyItemView(
  item: CourtesyListItem,
  ctx: { institution: CourtesyInstitution; payingFamilies: number },
): InstitutionCourtesyItemView {
  const c = item.courtesy
  const active = c.status === 'ativa'
  const rank = active ? item.rank : null
  const renews =
    active &&
    rank !== null &&
    item.enrollment !== null &&
    courtesyNoRenewalReason({
      renewalStopped: c.renewalStoppedAt !== null,
      rank,
      payingFamilies: ctx.payingFamilies,
      institution: ctx.institution,
      enrollmentStatus: item.enrollment.status,
    }) === null
  return {
    id: c.id,
    status: c.status,
    childName:
      active && item.enrollment
        ? (shortPersonName(item.enrollment.childName) ?? c.childName)
        : c.childName,
    email: c.email,
    indicatedVia: c.indicatedVia,
    indicatedAt: c.indicatedAt,
    acceptedAt: c.acceptedAt,
    lastDay: c.grantedMonth ? courtesyLastDay(c.grantedMonth) : null,
    renews,
    renewalStopped: c.renewalStoppedAt !== null,
    endedAt: c.endedAt,
    endedReason: c.endedReason,
    rank,
  }
}

/** Por que a instituição não pode indicar agora (`null` = pode), na ordem da tela. */
function indicateBlocked(
  board: CourtesyBoard,
  open: number,
  slots: number,
): InstitutionCourtesyView['indicateBlocked'] {
  if (!institutionSellsCodePlan(board.institution)) return 'instituicao-indisponivel'
  if (!board.oldestActiveCode) return 'sem-codigo'
  if (open >= slots) return 'sem-vaga'
  return null
}

/** O plano de cortesia da instituição (`GET /institutions/space/:id/courtesy`): nunca quem paga. */
export function courtesyBoardView(board: CourtesyBoard): InstitutionCourtesyView {
  const payingFamilies = board.count?.payingFamilies ?? 0
  const slots = courtesySlots(payingFamilies)
  const open = board.items.filter(
    (item) => item.courtesy.status === 'indicada' || item.courtesy.status === 'ativa',
  ).length
  const blocked = indicateBlocked(board, open, slots)
  const ctx = { institution: board.institution, payingFamilies }
  return {
    institution: {
      id: board.institution.id,
      name: board.institution.name,
      kind: board.institution.kind,
    },
    payingFamilies,
    countedOn: board.count?.countedOn ?? null,
    slots,
    open,
    canIndicate: blocked === null,
    indicateBlocked: blocked,
    courtesies: board.items.map((item) => courtesyItemView(item, ctx)),
  }
}

/** O bloco do Admin: a mesma vista, com quem indicou e os meses liberados de cada cortesia. */
export function courtesyAdminView(board: CourtesyAdminBoard): InstitutionCourtesyAdminView {
  const base = courtesyBoardView(board)
  return {
    ...base,
    courtesies: base.courtesies.map((view, index) => {
      const record = board.items[index]?.courtesy
      return {
        ...view,
        indicatedByName: record?.indicatedByName ?? null,
        grants: board.grants
          .filter((grant) => grant.courtesyId === view.id)
          .map((grant) => ({
            month: grant.month,
            status: grant.status,
            grantedAt: grant.grantedAt,
            attempts: grant.attempts,
          })),
      }
    }),
  }
}

/**
 * A indicação que a família vê nas opções da inscrição: a `indicada` desta instituição para o
 * e-mail da sessão, ainda sem conta presa ou presa a esta conta. ⚠️ A leitura filtra pela
 * instituição e pelo e-mail (autorização).
 */
export async function familyCourtesyOffer(
  repo: Pick<CourtesyRepository, 'findOpenFor'>,
  institutionId: string,
  account: { userId: string; email?: string | null },
  now: Date = new Date(),
): Promise<CourtesyOfferView | null> {
  if (!account.email) return null
  const courtesy = await repo.findOpenFor(institutionId, account.email)
  if (courtesy?.status !== 'indicada') return null
  if (courtesy.accountId !== null && courtesy.accountId !== account.userId) return null
  // A indicação vencida sem nenhum mês liberado não aparece mais (o ciclo a cancela).
  if (inviteExpired(courtesy, now)) return null
  return { id: courtesy.id, childName: courtesy.childName }
}

/** As contas pagantes da resposta do members, só as pedidas; `null` = resposta inválida. */
function payersFrom(result: GatewayResult, asked: readonly string[]): string[] | null {
  if (!isSuccess(result)) return null
  const payers = (result.body as { payers?: unknown } | null)?.payers
  if (!Array.isArray(payers)) return null
  const wanted = new Set(asked.map((id) => id.toLowerCase()))
  return payers.flatMap((id) =>
    typeof id === 'string' && wanted.has(id.toLowerCase()) ? [id.toLowerCase()] : [],
  )
}

/** A conta da família no aceite (a borda injeta; o e-mail acha a indicação). */
export interface CourtesyFamilyAccount {
  userId: string
  email: string | null
}

export interface CourtesyServiceDeps {
  /** Equipe e sistema (`withStaff`): a contagem, o ciclo, o Admin e a família filtrada. */
  repo: CourtesyRepository
  /** O espaço de UMA instituição (`withInstitution`): ler, indicar, cancelar e parar. */
  tenant: (institutionId: string) => CourtesyTenantRepository
  /** A entrada da equipe com o motivo (a indicação pela equipe). */
  staff: Pick<StaffInstitutionRepository, 'recordStaffEntry'>
  /** A inscrição da família (o aceite lê pela conta). */
  enrollmentRepo: Pick<EnrollmentRepository, 'findForAccount'>
  /** A confirmação da inscrição nova pelo caminho do lote 14. */
  enrollments: Pick<InstitutionEnrollmentService, 'confirmWithPlan'>
  gateway: InstitutionsGateway
  /** Base do app Kids (os links dos e-mails). Sem ela, os e-mails não saem. */
  kidsCommunityUrl: string | null
  /** A trava do ciclo entre réplicas (o ciclo e o "Contar de novo agora"). */
  lock: CourtesyCycleLock
  logger: Logger
  clock?: () => Date
  /** O teto de liberações por volta (padrão `COURTESY_GRANTS_PER_CYCLE`; os testes o baixam). */
  grantsPerCycle?: number
}

type CountOutcome = 'counted' | 'skipped' | 'failed'

/**
 * O plano de cortesia (lote 16): a contagem do dia, a indicação (pelo espaço da instituição ou pela
 * equipe), cancelar e parar, o aceite da família e o ciclo diário (indicações vencidas, aceites e
 * liberações pendentes, renovação, aviso e fim). ⚠️ Nenhuma chamada HTTP acontece dentro de uma
 * transação do banco: cada passo do repositório é uma transação curta, e a borda é chamada entre
 * elas. A resposta do members na contagem (quem paga) vive só na memória e nunca vai ao log.
 */
export class InstitutionCourtesyService {
  private readonly clock: () => Date

  constructor(private readonly deps: CourtesyServiceDeps) {
    this.clock = deps.clock ?? (() => new Date())
  }

  private kidsBase(): string | null {
    return this.deps.kidsCommunityUrl?.replace(/\/+$/, '') || null
  }

  private async board(repo: CourtesyTenantRepository): Promise<CourtesyBoard> {
    const board = await repo.board()
    if (!board) throw new InstitutionNotFoundError()
    return board
  }

  /**
   * As escritas do espaço conferem o vínculo NA HORA, no auth (tirar o acesso vale na hora para
   * escrever; para ler, na renovação do token). Vínculo encerrado → 403; auth fora → 502.
   */
  private async assertLinkInForce(institutionId: string, actor: CourtesyActor): Promise<void> {
    if (actor.via !== 'instituicao') return
    const result = await this.deps.gateway.checkStaffLink({
      userId: actor.userId,
      institutionId,
      role: actor.role,
    })
    const active = (result.body as { active?: unknown } | null)?.active
    if (result.status === 200 && active === true) return
    if (result.status === 200 && active === false) {
      this.deps.logger.info('institutions.courtesy.link_not_in_force', {
        institutionId,
        actorId: actor.userId,
      })
      throw new ForbiddenError(MESSAGES.linkEnded)
    }
    this.deps.logger.warn('institutions.courtesy.link_check_failed', {
      institutionId,
      status: result.status,
    })
    throw new UpstreamUnavailableError(MESSAGES.linkUpstream)
  }

  // ── Leituras ──────────────────────────────────────────────────────────────────────────────

  /** O plano de cortesia da instituição, pelo espaço dela (a política de linha filtra). */
  async spaceView(institutionId: string): Promise<InstitutionCourtesyView> {
    return courtesyBoardView(await this.board(this.deps.tenant(institutionId)))
  }

  /** O bloco do Admin (papel da equipe), com quem indicou e os meses liberados. */
  async adminView(institutionId: string): Promise<InstitutionCourtesyAdminView> {
    const board = await this.deps.repo.adminBoard(institutionId)
    if (!board) throw new InstitutionNotFoundError()
    return courtesyAdminView(board)
  }

  /** O `courtesy` das opções da inscrição (a família). */
  familyOffer(
    institutionId: string,
    account: { userId: string; email?: string | null },
  ): Promise<CourtesyOfferView | null> {
    return familyCourtesyOffer(this.deps.repo, institutionId, account, this.clock())
  }

  /** Uma volta nova do ciclo (os meses tentados e o teto de liberações). */
  newCycleRun(): CourtesyCycleRun {
    return {
      attempted: new Set(),
      grantsLeft: this.deps.grantsPerCycle ?? COURTESY_GRANTS_PER_CYCLE,
      deferred: 0,
    }
  }

  // ── Indicar, cancelar e parar ─────────────────────────────────────────────────────────────

  private normalizeInput(input: { email: string; childName: string }) {
    const email = normalizeInvitationEmail(input.email)
    if (!email) throw new CourtesyInvalidError(MESSAGES.email)
    const childName = normalizeChildName(input.childName)
    if (!childName) throw new CourtesyInvalidError(CHILD_NAME_ISSUE)
    return { email, childName }
  }

  /** As réguas que valem antes de gravar: vendendo pelo código, com código ativo, vaga e e-mail. */
  private preflight(board: CourtesyBoard, email: string): string {
    const { institution } = board
    if (!institutionSellsCodePlan(institution))
      throw new CourtesyUnavailableError(notSellingMessage(institution.name))
    if (!board.oldestActiveCode) throw new CourtesyUnavailableError(noCodeMessage(institution.name))
    const open = board.items.filter(
      (item) => item.courtesy.status === 'indicada' || item.courtesy.status === 'ativa',
    )
    if (open.some((item) => item.courtesy.email === email)) throw new CourtesyExistsError()
    if (open.length >= courtesySlots(board.count?.payingFamilies ?? 0))
      throw new CourtesyNoSlotError()
    return board.oldestActiveCode
  }

  /** Grava a indicação (o menor número de vaga livre), tentando de novo na corrida de duas. */
  private async insert(
    repo: CourtesyTenantRepository,
    input: { email: string; childName: string },
    actor: CourtesyActor,
  ): Promise<CourtesyRecord> {
    const now = this.clock()
    for (let attempt = 0; attempt < INSERT_ATTEMPTS; attempt++) {
      try {
        const result = await repo.insertIndicated({
          email: input.email,
          childName: input.childName,
          indicatedVia: actor.via,
          indicatedBy: actor.userId,
          indicatedByName: actor.name?.slice(0, 160) ?? null,
          inviteExpiresAt: new Date(now.getTime() + COURTESY_INVITE_TTL_DAYS * DAY_MS),
        })
        if (result.outcome === 'inserted') return result.courtesy
        if (result.outcome === 'exists') throw new CourtesyExistsError()
        throw new CourtesyNoSlotError()
      } catch (error) {
        if (!(error instanceof CourtesyConflictError)) throw error
        // O e-mail já tem uma aberta (a outra indicação ganhou); a vaga: relê e tenta a próxima.
        if (error.kind === 'email') throw new CourtesyExistsError()
      }
    }
    throw new CourtesyNoSlotError()
  }

  /** Manda o e-mail da indicação. Falha nunca desfaz a indicação: devolve `false`. */
  private async sendInvite(
    institution: CourtesyInstitution,
    code: string,
    courtesy: CourtesyRecord,
  ): Promise<boolean> {
    const base = this.kidsBase()
    const log = { institutionId: institution.id, courtesyId: courtesy.id }
    if (!base) {
      this.deps.logger.warn('institutions.courtesy.invite_email_skipped', {
        ...log,
        reason: 'kids_community_url_missing',
      })
      return false
    }
    try {
      const result = await this.deps.gateway.sendEmail(
        {
          templateKey: COURTESY_INVITE_TEMPLATE,
          // O Messaging pede um nome (até 200); o da pessoa não é conhecido.
          recipient: { name: courtesy.email.slice(0, 200), email: courtesy.email },
          variables: {
            instituicao: institutionPhrase(institution.name, 'sujeito'),
            crianca: courtesy.childName,
            email: courtesy.email,
            link: `${base}/codigo/${encodeURIComponent(code)}`,
          },
        },
        `${COURTESY_INVITE_TEMPLATE}:${courtesy.id}`,
      )
      if (isSuccess(result)) return true
      this.deps.logger.warn('institutions.courtesy.invite_email_failed', {
        ...log,
        status: result.status,
      })
      return false
    } catch (error) {
      this.deps.logger.warn('institutions.courtesy.invite_email_failed', {
        ...log,
        error: serializeError(error),
      })
      return false
    }
  }

  private async indicateAs(
    institutionId: string,
    input: { email: string; childName: string },
    actor: CourtesyActor,
    afterInsert: (courtesy: CourtesyRecord) => Promise<void>,
  ): Promise<IndicateCourtesyResult> {
    const repo = this.deps.tenant(institutionId)
    const board = await this.board(repo)
    const code = this.preflight(board, input.email)
    const courtesy = await this.insert(repo, input, actor)
    await afterInsert(courtesy)
    this.deps.logger.info('institutions.courtesy.indicated', {
      institutionId,
      courtesyId: courtesy.id,
      via: actor.via,
      actorId: actor.userId,
    })
    const emailSent = await this.sendInvite(board.institution, code, courtesy)
    return {
      courtesy: courtesyItemView(
        { courtesy, enrollment: null, rank: null },
        { institution: board.institution, payingFamilies: board.count?.payingFamilies ?? 0 },
      ),
      emailSent,
    }
  }

  /** Indicar pelo espaço da instituição (a gestão ou a coordenação, pelo vínculo). */
  async indicate(
    institutionId: string,
    input: { email: string; childName: string },
    manager: InstitutionManager,
  ): Promise<IndicateCourtesyResult> {
    const normalized = this.normalizeInput(input)
    const actor: CourtesyActor = { via: 'instituicao', ...manager }
    await this.assertLinkInForce(institutionId, actor)
    return this.indicateAs(institutionId, normalized, actor, async () => {})
  }

  /**
   * Indicar pela equipe, a pedido da instituição: a entrada da equipe é gravada com o motivo DEPOIS
   * da inserção (a indicação recusada, sem vaga ou repetida, não deixa entrada). Se a entrada
   * falhar, a indicação fica (já existe) e o erro vai ao log.
   */
  async staffIndicate(
    institutionId: string,
    input: { email: string; childName: string; reason: string },
    staffActor: StaffActor,
  ): Promise<IndicateCourtesyResult> {
    const normalized = this.normalizeInput(input)
    const reason = normalizeStaffEntryReason(input.reason)
    if (!reason) throw new CourtesyInvalidError(MESSAGES.reason)
    const actor: CourtesyActor = { via: 'equipe', userId: staffActor.id, name: staffActor.name }
    return this.indicateAs(institutionId, normalized, actor, async (courtesy) => {
      try {
        const entry = await this.deps.staff.recordStaffEntry(institutionId, staffActor, reason)
        if (entry) return
        this.deps.logger.error('institutions.courtesy.staff_entry_failed', {
          institutionId,
          courtesyId: courtesy.id,
          reason: 'institution_missing',
        })
      } catch (error) {
        this.deps.logger.error('institutions.courtesy.staff_entry_failed', {
          institutionId,
          courtesyId: courtesy.id,
          error: serializeError(error),
        })
      }
    })
  }

  /** A cortesia como a tela a lê depois de mudar (relida no quadro, com a posição de agora). */
  private async itemAfter(
    repo: CourtesyTenantRepository,
    courtesy: CourtesyRecord,
  ): Promise<InstitutionCourtesyItemView> {
    const board = await this.board(repo)
    const ctx = { institution: board.institution, payingFamilies: board.count?.payingFamilies ?? 0 }
    const item = board.items.find((i) => i.courtesy.id === courtesy.id) ?? {
      courtesy,
      enrollment: null,
      rank: null,
    }
    return courtesyItemView(item, ctx)
  }

  private async findOwn(repo: CourtesyTenantRepository, courtesyId: string) {
    const found = UUID.test(courtesyId) ? await repo.find(courtesyId.toLowerCase()) : null
    if (found) return found
    await this.board(repo)
    throw new CourtesyNotFoundError()
  }

  /** Cancelar a indicação ainda não aceita. Repetir é idempotente. */
  async cancel(
    institutionId: string,
    courtesyId: string,
    actor: CourtesyActor,
  ): Promise<{ courtesy: InstitutionCourtesyItemView }> {
    await this.assertLinkInForce(institutionId, actor)
    const repo = this.deps.tenant(institutionId)
    let current = await this.findOwn(repo, courtesyId)
    if (current.status === 'indicada') {
      const cancelled = await repo.cancel(current.id, this.clock())
      if (cancelled) {
        this.deps.logger.info('institutions.courtesy.cancelled', {
          institutionId,
          courtesyId: current.id,
          via: actor.via,
          actorId: actor.userId,
        })
        return { courtesy: await this.itemAfter(repo, cancelled) }
      }
      current = await this.findOwn(repo, courtesyId)
    }
    if (current.status === 'cancelada' && current.endedReason === 'cancelada')
      return { courtesy: await this.itemAfter(repo, current) }
    throw new CourtesyStateError(MESSAGES.cancelState)
  }

  /** Parar a renovação da ativa: vale até o fim do mês, e a vaga só volta depois. Idempotente. */
  async stop(
    institutionId: string,
    courtesyId: string,
    actor: CourtesyActor,
  ): Promise<{ courtesy: InstitutionCourtesyItemView }> {
    await this.assertLinkInForce(institutionId, actor)
    const repo = this.deps.tenant(institutionId)
    let current = await this.findOwn(repo, courtesyId)
    if (current.status === 'ativa' && current.renewalStoppedAt === null) {
      const stopped = await repo.stopRenewal(current.id, actor.userId, this.clock())
      if (stopped) {
        this.deps.logger.info('institutions.courtesy.renewal_stopped', {
          institutionId,
          courtesyId: current.id,
          via: actor.via,
          actorId: actor.userId,
        })
        return { courtesy: await this.itemAfter(repo, stopped) }
      }
      current = await this.findOwn(repo, courtesyId)
    }
    if (current.status === 'ativa' && current.renewalStoppedAt !== null)
      return { courtesy: await this.itemAfter(repo, current) }
    throw new CourtesyStateError(MESSAGES.stopState)
  }

  // ── O aceite da família (6.6) ─────────────────────────────────────────────────────────────

  /**
   * Libera um mês no members (idempotente: a linha do mês, a chave do members e o
   * `x-delivery-id`). Liberado, grava o mês na cortesia. 409 = recusa definitiva do mês: o erro sai
   * UMA vez (quando a linha vira `recusada`) e a `ativa` tem a renovação parada pelo sistema (segue
   * o caminho do fim, `parada`). 429 = a borda segurou: não conta tentativa e encerra as liberações
   * da volta. O resto fica `pendente` e o ciclo tenta de novo. Na volta do ciclo (`run`), o teto
   * de liberações acabado deixa o mês para a próxima (`adiada`, nada gravado).
   */
  private async grantMonth(
    courtesy: Pick<CourtesyRecord, 'id' | 'institutionId'>,
    accountId: string,
    month: string,
    run: CourtesyCycleRun | null,
  ): Promise<GrantResult> {
    if (run && run.grantsLeft <= 0) {
      run.deferred += 1
      return 'adiada'
    }
    const expiresAt = courtesyAccessUntil(month)
    const sourceId = institutionCourtesySourceId({
      institutionId: courtesy.institutionId,
      courtesyId: courtesy.id,
      month,
    })
    const deliveryId = `institution-courtesy:${courtesy.id}:${month}`
    const row = await this.deps.repo.ensureGrantRow({
      courtesyId: courtesy.id,
      institutionId: courtesy.institutionId,
      month,
      sourceId,
      deliveryId,
      expiresAt,
    })
    run?.attempted.add(grantKey(courtesy.id, month))
    const log = { institutionId: courtesy.institutionId, courtesyId: courtesy.id, month }
    if (row.status === 'liberada') {
      await this.deps.repo.recordGrantedMonth(courtesy.id, month, expiresAt)
      return 'liberada'
    }
    if (row.status === 'recusada') {
      // Já recusado (o erro saiu quando a linha virou recusada): só garante a renovação parada.
      await this.deps.repo.stopRenewalBySystem(courtesy.id, this.clock())
      return 'recusada'
    }
    if (run) run.grantsLeft -= 1
    const result = await this.deps.gateway.grantCourtesy({
      accountId,
      sourceId,
      expiresAt: expiresAt.toISOString(),
      deliveryId,
    })
    if (isSuccess(result)) {
      await this.deps.repo.markGrant(courtesy.id, month, {
        outcome: 'liberada',
        httpStatus: result.status,
      })
      await this.deps.repo.recordGrantedMonth(courtesy.id, month, expiresAt)
      this.deps.logger.info('institutions.courtesy.granted', log)
      return 'liberada'
    }
    if (result.status === 409) {
      const marked = await this.deps.repo.markGrant(courtesy.id, month, {
        outcome: 'recusada',
        httpStatus: 409,
      })
      if (marked)
        this.deps.logger.error('institutions.courtesy.grant_refused', { ...log, status: 409 })
      // A `ativa` segue o caminho do fim (aviso no último dia e `encerrada` com `parada`).
      await this.deps.repo.stopRenewalBySystem(courtesy.id, this.clock())
      return 'recusada'
    }
    if (result.status === 429) {
      // A borda segurou (120/min na rota): não é falha do members e não conta tentativa.
      await this.deps.repo.markGrant(courtesy.id, month, {
        outcome: 'pendente',
        httpStatus: 429,
        countAttempt: false,
      })
      if (run) run.grantsLeft = 0
      this.deps.logger.warn('institutions.courtesy.grant_rate_limited', log)
      return 'pendente'
    }
    const updated = await this.deps.repo.markGrant(courtesy.id, month, {
      outcome: 'pendente',
      httpStatus: result.status,
    })
    const attempts = updated?.attempts ?? row.attempts + 1
    const failure = { ...log, status: result.status, attempts }
    if (attempts >= GRANT_ALERT_ATTEMPTS)
      this.deps.logger.error('institutions.courtesy.grant_failing', failure)
    else this.deps.logger.warn('institutions.courtesy.grant_failed', failure)
    return 'pendente'
  }

  /**
   * Do passo 5 do aceite em diante (a família e o ciclo): libera o mês corrente, confirma a
   * inscrição nova pelo caminho do lote 14 (perfil e vínculo `aluno`) e marca `ativa`. A inscrição
   * presa cancelada no meio fecha a cortesia (`inscricao`); o mês já liberado vale até o fim.
   */
  private async finishAcceptance(
    courtesy: CourtesyRecord,
    enrollment: Pick<CourtesyEnrollmentFacts, 'id' | 'status'>,
    accountId: string,
    now: Date,
    run: CourtesyCycleRun | null,
  ): Promise<CourtesyRecord> {
    if (enrollment.status === 'cancelada' || enrollment.status === 'encerrada') {
      await this.closeForEnrollment(courtesy, now)
      throw new EnrollmentUnavailableError(MESSAGES.enrollmentGone)
    }
    const month = courtesyMonthOf(now)
    if (!(courtesy.grantedMonth !== null && courtesy.grantedMonth >= month)) {
      const outcome = await this.grantMonth(courtesy, accountId, month, run)
      if (outcome === 'recusada') {
        // Recusa definitiva do members: nada de "tente de novo" para sempre. A cortesia fecha
        // (`cancelada`, motivo `cancelada`) e a instituição pode indicar de novo.
        const closed = await this.deps.repo.end(courtesy.id, 'indicada', 'cancelada', now)
        if (closed)
          this.deps.logger.info('institutions.courtesy.closed_grant_refused', {
            institutionId: courtesy.institutionId,
            courtesyId: courtesy.id,
          })
        throw new CourtesyUnavailableError(MESSAGES.grantRefused)
      }
      if (outcome !== 'liberada') throw new UpstreamUnavailableError(MESSAGES.grantUpstream)
    }
    if (enrollment.status === 'aguardando_pagamento') {
      const confirmed = await this.deps.enrollments.confirmWithPlan(
        enrollment.id,
        accountId,
        COURTESY_PLAN,
      )
      if (confirmed.outcome === 'ignorada') {
        await this.closeForEnrollment(courtesy, now)
        throw new EnrollmentUnavailableError(MESSAGES.enrollmentGone)
      }
    }
    const active = await this.deps.repo.activate(courtesy.id, now)
    if (active) {
      this.deps.logger.info('institutions.courtesy.accepted', {
        institutionId: courtesy.institutionId,
        courtesyId: courtesy.id,
        enrollmentId: enrollment.id,
      })
      return active
    }
    const reread = await this.deps.repo.findById(courtesy.id)
    if (reread?.status === 'ativa' && reread.enrollmentId === enrollment.id) return reread
    throw new CourtesyStateError(MESSAGES.cancelState)
  }

  private async closeForEnrollment(courtesy: CourtesyRecord, now: Date): Promise<void> {
    const closed = await this.deps.repo.end(courtesy.id, 'indicada', 'inscricao', now)
    if (closed) {
      this.deps.logger.info('institutions.courtesy.closed_enrollment_gone', {
        institutionId: courtesy.institutionId,
        courtesyId: courtesy.id,
      })
    }
  }

  private async enrollmentFor(enrollmentId: string, account: CourtesyFamilyAccount) {
    const ctx = UUID.test(enrollmentId)
      ? await this.deps.enrollmentRepo.findForAccount(enrollmentId.toLowerCase(), account.userId)
      : null
    if (!ctx) throw new EnrollmentNotFoundError()
    return ctx
  }

  private async viewOf(
    enrollmentId: string,
    account: CourtesyFamilyAccount,
  ): Promise<{ enrollment: InstitutionEnrollmentView }> {
    return { enrollment: enrollmentView(await this.enrollmentFor(enrollmentId, account)) }
  }

  /**
   * O aceite (`POST /institutions/enrollments/:id/courtesy`), idempotente e sem chamada HTTP dentro
   * de transação: a inscrição da conta, a cortesia desta instituição para o e-mail da sessão, a
   * instituição vendendo, prender, liberar o mês, confirmar a inscrição nova e marcar `ativa`. Uma
   * falha da borda (502) deixa a cortesia `indicada` e presa: o ciclo termina sozinho.
   */
  async accept(
    enrollmentId: string,
    account: CourtesyFamilyAccount,
  ): Promise<{ enrollment: InstitutionEnrollmentView }> {
    const ctx: EnrollmentWithContext = await this.enrollmentFor(enrollmentId, account)
    const e = ctx.enrollment
    if (e.status === 'cancelada' || e.status === 'encerrada')
      throw new EnrollmentUnavailableError(MESSAGES.enrollmentGone)
    const { institution } = ctx
    const found = account.email
      ? await this.deps.repo.findOpenFor(institution.id, account.email)
      : null
    if (!found || (found.accountId !== null && found.accountId !== account.userId))
      throw familyNotFound(institution.name)
    if (found.status === 'ativa') {
      if (found.enrollmentId === e.id) return this.viewOf(e.id, account)
      throw new CourtesyTakenError()
    }
    if (found.enrollmentId !== null && found.enrollmentId !== e.id) throw new CourtesyTakenError()
    // A indicação vencida sem nenhum mês liberado não é aceita (o ciclo a cancela).
    if (inviteExpired(found, this.clock()))
      throw new CourtesyUnavailableError(inviteExpiredMessage(institution.name))
    if (!institutionSellsCodePlan(institution))
      throw new CourtesyUnavailableError(notSellingMessage(institution.name))

    let bound: CourtesyRecord | null
    try {
      bound = await this.deps.repo.bind(found.id, account.userId, e.id)
    } catch (error) {
      if (error instanceof CourtesyConflictError) throw new CourtesyTakenError()
      throw error
    }
    if (!bound) {
      // Outro pedido mudou a cortesia no meio (o aceite de outra aba, um cancelamento).
      const now = await this.deps.repo.findById(found.id)
      if (now?.status === 'ativa' && now.enrollmentId === e.id) return this.viewOf(e.id, account)
      if (now?.status === 'indicada' || now?.status === 'ativa') throw new CourtesyTakenError()
      throw familyNotFound(institution.name)
    }
    await this.finishAcceptance(bound, e, account.userId, this.clock(), null)
    return this.viewOf(e.id, account)
  }

  // ── O ciclo (6.7) ─────────────────────────────────────────────────────────────────────────

  /**
   * Passo 1, a contagem do dia (uma vez por dia; `force` = "Contar de novo agora"): as inscrições
   * elegíveis em páginas de 500 contas, o members para cada página (uma falha aborta e fica a de
   * ontem), `attributeCodePlanPayers` e o número de cada instituição. ⚠️ Os ids das contas que
   * pagam nunca são gravados nem vão ao log.
   */
  async countPayingFamilies(now: Date, opts: { force?: boolean } = {}): Promise<CountOutcome> {
    const today = saoPauloDayKey(now)
    if (!opts.force) {
      const latest = await this.deps.repo.latestCountedOn()
      if (latest !== null && latest >= today) return 'skipped'
    }
    const candidates: CodePlanPayerCandidate[] = []
    const payers = new Set<string>()
    let after: string | null = null
    for (let page = 0; page < MAX_PAYER_PAGES; page++) {
      const rows = await this.deps.repo.listPayerCandidates(after, PAYERS_PAGE_SIZE)
      if (rows.length === 0) break
      const accountIds = [...new Set(rows.map((row) => row.accountId))]
      const result = await this.deps.gateway.codePlanPayers(accountIds)
      const paying = payersFrom(result, accountIds)
      if (paying === null) {
        this.deps.logger.error('institutions.courtesy.count_failed', { status: result.status })
        return 'failed'
      }
      for (const id of paying) payers.add(id)
      candidates.push(...rows)
      after = accountIds[accountIds.length - 1] ?? null
      if (accountIds.length < PAYERS_PAGE_SIZE) break
    }
    const counts = attributeCodePlanPayers(candidates, payers)
    const written = await this.deps.repo.writeCounts(counts, today)
    let payingFamilies = 0
    for (const n of counts.values()) payingFamilies += n
    this.deps.logger.info('institutions.courtesy.counted', {
      institutions: written,
      payingFamilies,
    })
    return 'counted'
  }

  /**
   * Passo 2: as indicações vencidas sem nenhum mês liberado (também a presa cujo aceite nunca
   * liberou) → `cancelada` (motivo `prazo`).
   */
  async expireInvites(now: Date): Promise<number> {
    const expired = await this.deps.repo.expireInvites(now)
    if (expired > 0) this.deps.logger.info('institutions.courtesy.invites_expired', { expired })
    return expired
  }

  /** Passo 3: os aceites pendentes (indicada com inscrição presa) a partir da liberação do mês. */
  async finishPendingAccepts(now: Date, run: CourtesyCycleRun): Promise<void> {
    const work = await this.deps.repo.listCycleWork()
    for (const item of work) {
      const c = item.courtesy
      if (c.status !== 'indicada' || !item.enrollment) continue
      try {
        await this.finishAcceptance(
          c,
          item.enrollment,
          c.accountId ?? item.enrollment.accountId,
          now,
          run,
        )
      } catch (error) {
        this.deps.logger.warn('institutions.courtesy.pending_accept_failed', {
          institutionId: c.institutionId,
          courtesyId: c.id,
          error: error instanceof Error ? error.name : 'erro',
        })
      }
    }
  }

  /**
   * Passo 4: as liberações pendentes da renovação (o mês que falhou na borda), tentadas de novo
   * SÓ se a régua ainda deixa renovar HOJE (`courtesyNoRenewalReason`: a renovação parada, a
   * instituição, a inscrição, a contagem). Com motivo, ou com o mês já superado (outro mês liberado
   * depois, ou o mês que passou), a linha é descartada e nada é liberado. As da `indicada` são do
   * passo 3 (o aceite pendente).
   */
  async retryPendingGrants(now: Date, run: CourtesyCycleRun): Promise<void> {
    const pending = await this.deps.repo.listPendingGrants()
    if (pending.length === 0) return
    const work = new Map(
      (await this.deps.repo.listCycleWork()).map((item) => [item.courtesy.id, item]),
    )
    const currentMonth = courtesyMonthOf(now)
    for (const grant of pending) {
      if (run.attempted.has(grantKey(grant.courtesyId, grant.month))) continue
      const item = work.get(grant.courtesyId)
      if (item?.courtesy.status !== 'ativa' || !item.enrollment || item.rank === null) continue
      const c = item.courtesy
      const superseded =
        (c.grantedMonth !== null && grant.month <= c.grantedMonth) || grant.month < currentMonth
      const reason = superseded
        ? 'superado'
        : courtesyNoRenewalReason({
            renewalStopped: c.renewalStoppedAt !== null,
            rank: item.rank,
            payingFamilies: item.payingFamilies,
            institution: item.institution,
            enrollmentStatus: item.enrollment.status,
          })
      if (reason !== null) {
        if (await this.deps.repo.discardPendingGrant(c.id, grant.month))
          this.deps.logger.info('institutions.courtesy.pending_grant_discarded', {
            institutionId: c.institutionId,
            courtesyId: c.id,
            month: grant.month,
            reason,
          })
        continue
      }
      await this.grantMonth(c, c.accountId ?? item.enrollment.accountId, grant.month, run)
    }
  }

  /** Manda o aviso de fim (uma vez por mês liberado). Sem a base do Kids, espera a próxima volta. */
  private async sendEnding(item: CourtesyCycleItem, now: Date): Promise<void> {
    const c = item.courtesy
    const month = c.grantedMonth
    const base = this.kidsBase()
    const log = { institutionId: c.institutionId, courtesyId: c.id }
    if (!month) return
    if (!base) {
      this.deps.logger.warn('institutions.courtesy.ending_email_skipped', {
        ...log,
        reason: 'kids_community_url_missing',
      })
      return
    }
    const lastDay = courtesyLastDay(month)
    let result: GatewayResult
    try {
      result = await this.deps.gateway.sendEmail(
        {
          templateKey: COURTESY_ENDING_TEMPLATE,
          recipient: { name: c.email.slice(0, 200), email: c.email },
          variables: {
            de_instituicao: institutionPhrase(item.institution.name, 'de'),
            crianca: item.enrollment?.childName ?? c.childName,
            data: courtesyDayLabel(lastDay) ?? lastDay,
            link: `${base}/login/responsavel?next=%2Fpais%2Fconta%2Fplanos`,
          },
        },
        `${COURTESY_ENDING_TEMPLATE}:${c.id}:${month}`,
      )
    } catch (error) {
      this.deps.logger.warn('institutions.courtesy.ending_email_failed', {
        ...log,
        error: serializeError(error),
      })
      return
    }
    if (!isSuccess(result)) {
      this.deps.logger.warn('institutions.courtesy.ending_email_failed', {
        ...log,
        status: result.status,
      })
      return
    }
    await this.deps.repo.markEndingNotified(c.id, now)
    this.deps.logger.info('institutions.courtesy.ending_notified', log)
  }

  /**
   * Passo 5: a renovação, o aviso e o fim das `ativa` (`courtesyRenewalDecision`, com a contagem de
   * HOJE). Nada é revogado nem cortado no meio do mês: a matrícula vence sozinha pela validade.
   */
  async renewActive(now: Date, run: CourtesyCycleRun): Promise<void> {
    const work = await this.deps.repo.listCycleWork()
    for (const item of work) {
      const c = item.courtesy
      if (c.status !== 'ativa') continue
      const log = { institutionId: c.institutionId, courtesyId: c.id }
      try {
        if (!c.grantedMonth || !c.accessUntil || !item.enrollment || item.rank === null) {
          this.deps.logger.error('institutions.courtesy.cycle_inconsistent', log)
          continue
        }
        const decision = courtesyRenewalDecision({
          now,
          grantedMonth: c.grantedMonth,
          accessUntil: c.accessUntil,
          renewalStopped: c.renewalStoppedAt !== null,
          rank: item.rank,
          payingFamilies: item.payingFamilies,
          institution: item.institution,
          enrollmentStatus: item.enrollment.status,
        })
        if (decision.action === 'renovar') {
          if (run.attempted.has(grantKey(c.id, decision.month))) continue
          // A recusa do members (409) para a renovação pelo sistema: a próxima volta já segue o
          // caminho do fim (`parada`), e o erro saiu uma vez no `grantMonth`.
          await this.grantMonth(c, c.accountId ?? item.enrollment.accountId, decision.month, run)
        } else if (decision.action === 'avisar-fim') {
          if (c.endingNotifiedAt === null) await this.sendEnding(item, now)
        } else if (decision.action === 'encerrar') {
          const ended = await this.deps.repo.end(c.id, 'ativa', decision.reason, now)
          if (ended)
            this.deps.logger.info('institutions.courtesy.ended', {
              ...log,
              reason: decision.reason,
            })
        }
      } catch (error) {
        this.deps.logger.error('institutions.courtesy.renewal_failed', {
          ...log,
          error: serializeError(error),
        })
      }
    }
  }

  private async step(name: string, fn: () => Promise<unknown>): Promise<void> {
    try {
      await fn()
    } catch (error) {
      this.deps.logger.error('institutions.courtesy.cycle_step_failed', {
        step: name,
        error: serializeError(error),
      })
    }
  }

  /**
   * Uma volta do ciclo sob a trava entre réplicas (`busy` = outra volta está rodando). Cada passo
   * no próprio `try`: a falha de um não impede os outros. Os passos são idempotentes sozinhos.
   */
  async runCycle(now: Date = this.clock()): Promise<'ran' | 'busy'> {
    const ran = await this.deps.lock(async () => {
      const run = this.newCycleRun()
      await this.step('count', () => this.countPayingFamilies(now))
      await this.step('expire_invites', () => this.expireInvites(now))
      await this.step('pending_accepts', () => this.finishPendingAccepts(now, run))
      await this.step('pending_grants', () => this.retryPendingGrants(now, run))
      await this.step('renewals', () => this.renewActive(now, run))
      if (run.deferred > 0)
        this.deps.logger.info('institutions.courtesy.grants_deferred', { deferred: run.deferred })
    })
    return ran ? 'ran' : 'busy'
  }

  /**
   * "Contar de novo agora" (Admin): a contagem na hora, sob a MESMA trava do ciclo (ocupada → 409
   * `COURTESY_COUNT_BUSY`; members fora → 502). Devolve o bloco do Admin.
   */
  async recount(institutionId: string): Promise<InstitutionCourtesyAdminView> {
    if (!(await this.deps.repo.adminBoard(institutionId))) throw new InstitutionNotFoundError()
    const result: { outcome: CountOutcome } = { outcome: 'failed' }
    const ran = await this.deps.lock(async () => {
      result.outcome = await this.countPayingFamilies(this.clock(), { force: true })
    })
    if (!ran) throw new CourtesyCountBusyError()
    if (result.outcome === 'failed') throw new UpstreamUnavailableError(MESSAGES.countUpstream)
    return this.adminView(institutionId)
  }
}
