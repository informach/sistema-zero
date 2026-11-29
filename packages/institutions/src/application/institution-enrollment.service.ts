import { createHash } from 'node:crypto'
import { isFamilyPlanProductSku } from '@sistemazero/core/family-tier'
import {
  CHILD_NAME_ISSUE,
  CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES,
  type CodePlanEligibilityView,
  type CodePlanEligibleEnrollmentStatus,
  type CourtesyOfferView,
  childBirthDateIssue,
  ENROLLMENT_AUTHORIZATION_VERSION,
  type EnrollmentMuralView,
  enrollmentAuthorization,
  type InstitutionCodePublicView,
  type InstitutionEnrollmentCheckReason,
  type InstitutionEnrollmentCheckView,
  type InstitutionEnrollmentConfirmView,
  type InstitutionEnrollmentOptionsView,
  type InstitutionEnrollmentStatus,
  type InstitutionEnrollmentView,
  type InstitutionGrade,
  institutionCodePublicState,
  institutionCodeStateMessage,
  institutionPhrase,
  institutionSellsCodePlan,
  isFunnelEnrollmentPlanSource,
  isInstitutionGrade,
  normalizeChildName,
  normalizeInstitutionCode,
  shortPersonName,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import {
  AuthorizationChangedError,
  ChildAlreadyEnrolledError,
  type CodeWithInstitution,
  EnrollmentConflictError,
  type EnrollmentInstitution,
  EnrollmentInvalidError,
  EnrollmentNotFoundError,
  type EnrollmentPlanInput,
  type EnrollmentRecord,
  type EnrollmentRepository,
  EnrollmentRequestError,
  type EnrollmentTenantRepository,
  EnrollmentUnavailableError,
  type EnrollmentWithContext,
  InstitutionCodeNotFoundError,
  InstitutionCodeUnavailableError,
  type PendingEnrollmentPatch,
} from '../domain/enrollment'
import {
  type GatewayResult,
  type InstitutionsGateway,
  isSuccess,
  savedLinkFrom,
  UpstreamUnavailableError,
} from '../domain/invitation'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** A lista da família (`GET /institutions/enrollments`): as mais novas, até 50. */
const LIST_LIMIT = 50
/**
 * Teto de inscrições lidas para o preço do código (lote 15). Uma conta tem poucas (uma aberta por
 * criança em cada instituição); o teto só impede uma leitura sem fim.
 */
const CODE_PLAN_CANDIDATES_LIMIT = 200
/** Quantas vezes uma ação relê a inscrição quando outro pedido a mudou no meio. */
const ATTEMPTS = 3
/** O retrato do nome da criança cabe no `varchar(80)`. */
const CHILD_NAME_COLUMN = 80
/** Lote 19: o 409 `ENROLLMENT_UNAVAILABLE` de tirar do espaço (e de escolher quem atende) uma encerrada. */
export const ENROLLMENT_ALREADY_ENDED_MESSAGE = 'Esta inscrição já foi encerrada.'

const MESSAGES = {
  responsible: 'Confirme que você é responsável pela criança.',
  grade: 'Escolha o ano escolar.',
  gradeOutsideSchool: 'O ano escolar só é pedido na escola.',
  professional: 'Escolha quem atende a criança na lista.',
  professionalAtSchool: 'A escola não pede quem atende a criança.',
  child: 'Escolha uma das crianças da sua conta.',
  upstream: 'Não foi possível concluir agora. Tente de novo em instantes.',
} as const

const CODE_PLAN_ELIGIBLE: ReadonlySet<string> = new Set<string>(
  CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES,
)

function isCodePlanEligibleStatus(
  status: InstitutionEnrollmentStatus,
): status is CodePlanEligibleEnrollmentStatus {
  return CODE_PLAN_ELIGIBLE.has(status)
}

/** A conta da família (responsável do Kids ou conta adulta), como a borda a injeta. */
export interface FamilyAccount {
  userId: string
  /**
   * Lote 16: o e-mail da conta (`x-auth-user-email`, normalizado), para achar a indicação do plano
   * de cortesia. Ausente ou `null` = sem cortesia.
   */
  email?: string | null
}

/** O corpo de `POST /institutions/enrollments` como chega (a regra confere o resto). */
export interface CreateEnrollmentRequest {
  code: string
  child: { profileId: string } | { name: string; birthDate: string }
  grade?: string | null
  professionalRef?: string | null
  authorizationVersion: string
  responsible: boolean
}

/** O corpo de `POST /institutions/internal/enrollments/confirm` como chega. */
export interface ConfirmEnrollmentRequest {
  enrollmentId: string
  accountId: string
  planSource: string
  planSku: string
  offerSlug: string | null
  leadId: string | null
}

export interface EnrollmentServiceDeps {
  /** Família e sistema (`withStaff`, as leituras da família sempre pela conta). */
  repo: EnrollmentRepository
  /** O espaço de UMA instituição (`withInstitution`). */
  tenant: (institutionId: string) => EnrollmentTenantRepository
  gateway: InstitutionsGateway
  logger: Logger
  clock?: () => Date
  /**
   * Lote 16: a indicação `indicada` desta instituição para o e-mail da conta (o `courtesy` das
   * opções). Sem ela, as opções não trazem cortesia.
   */
  courtesyOffer?: (
    institutionId: string,
    account: FamilyAccount,
  ) => Promise<CourtesyOfferView | null>
  /**
   * Lote 17: o empurrão da sincronização do mural ao hub DEPOIS do commit (melhor esforço; nunca
   * lança). Encerrar a inscrição autorizada de uma clínica tira a criança do mural.
   */
  syncMural?: (institutionId: string) => Promise<unknown>
}

/**
 * A inscrição como a família a lê, com o bloco do mural (lote 17): `GET /institutions/enrollments/:id`
 * e as outras respostas da família levam `mural`. É o campo `mural?` do `InstitutionEnrollmentView`
 * do core, aqui obrigatório: o serviço sempre o preenche (`null` fora da `confirmada` de clínica).
 */
export type InstitutionEnrollmentMuralView = InstitutionEnrollmentView &
  Required<Pick<InstitutionEnrollmentView, 'mural'>>

/**
 * O bloco "Mural da <clínica>" da página da inscrição (lote 17, a B10 adaptada): só na inscrição
 * confirmada de clínica, com o interruptor de agora e a autorização da família; senão `null`.
 */
export function enrollmentMural(ctx: EnrollmentWithContext): EnrollmentMuralView | null {
  const e = ctx.enrollment
  if (ctx.institution.kind !== 'clinica' || e.status !== 'confirmada') return null
  return {
    on: ctx.institution.muralOn,
    consent: e.muralConsentAt !== null,
    consentAt: e.muralConsentAt,
  }
}

/** `profile:<uuid>`: a criança da conta. */
export function childRefForProfile(profileId: string): string {
  return `profile:${profileId.toLowerCase()}`
}

/** `novo:<sha256 hex de lower(NFC(nome))|nascimento>`: a criança nova, ainda sem perfil. */
export function childRefForNewChild(name: string, birthDate: string): string {
  const key = `${name.normalize('NFC').toLowerCase()}|${birthDate}`
  return `novo:${createHash('sha256').update(key).digest('hex')}`
}

/** Por que a inscrição não é pagável (`null` = é): a ordem é a do contrato. */
export function checkReason(ctx: EnrollmentWithContext): InstitutionEnrollmentCheckReason {
  if (ctx.enrollment.status !== 'aguardando_pagamento') return 'nao-aguarda-pagamento'
  if (ctx.code.status !== 'active') return 'codigo-desativado'
  if (ctx.institution.status !== 'em_uso') return 'instituicao-indisponivel'
  if (!institutionSellsCodePlan(ctx.institution)) return 'sem-plano-pelo-codigo'
  return null
}

/**
 * A inscrição como a família a lê: nada do plano (de onde ele veio não sai daqui). Lote 17: com o
 * bloco do mural (`mural`, só na confirmada da clínica).
 */
export function enrollmentView(ctx: EnrollmentWithContext): InstitutionEnrollmentMuralView {
  const e = ctx.enrollment
  return {
    id: e.id,
    code: ctx.code.code,
    institutionName: ctx.institution.name,
    institutionKind: ctx.institution.kind,
    status: e.status,
    payable: checkReason(ctx) === null,
    institutionSellsCodePlan: institutionSellsCodePlan(ctx.institution),
    child: { profileId: e.profileId, name: e.childName },
    grade: e.grade,
    professionalName: e.professionalName,
    authorization: {
      version: e.authorizationVersion,
      text: e.authorizationText,
      at: e.authorizedAt,
    },
    confirmedAt: e.confirmedAt,
    endedAt: e.endedAt,
    // Lote 19: quem encerrou (`instituicao` = "Tirar do espaço"; a família lê a frase dela).
    endedBy: e.endedBy,
    createdAt: e.createdAt,
    mural: enrollmentMural(ctx),
  }
}

function codeView(found: CodeWithInstitution): InstitutionCodePublicView {
  return {
    kind: 'instituicao',
    code: found.code.code,
    institutionName: found.institution.name,
    institutionKind: found.institution.kind,
    state: institutionCodePublicState(found.institution),
  }
}

/**
 * Os códigos de erro do AUTH que não mudam repetindo (dado recusado, teto do plano, perfil
 * arquivado, conta inexistente ou inativa). Os nomes são os do `error-handler.ts` do auth.
 */
const DEFINITIVE_AUTH_CODES: ReadonlySet<string> = new Set([
  'PROFILE_LIMIT_REACHED',
  'PROFILE_CREATION_CONFLICT',
  'PROFILE_AGE_RESTRICTED',
  'PROFILE_NOT_FOUND',
  'USER_NOT_FOUND',
  'USER_NOT_ACTIVE',
  'VALIDATION_ERROR',
])

/**
 * A recusa é DEFINITIVA só quando é um 4xx com um código CONHECIDO do auth. Um 404 ou 403 sem um
 * desses códigos é da borda (a rota que ainda não existe num deploy fora de ordem, o consumidor
 * fora do `allowedRouteIds`): vai para o 502 e o funil repete, senão a inscrição paga pararia em
 * `aguardando_crianca` para sempre.
 */
function authErrorCode(result: GatewayResult): string | null {
  const code = (result.body as { error?: { code?: unknown } } | null)?.error?.code
  return typeof code === 'string' ? code : null
}

function isDefinitiveRefusal(result: GatewayResult): boolean {
  const code = authErrorCode(result)
  return (
    result.status >= 400 && result.status < 500 && code !== null && DEFINITIVE_AUTH_CODES.has(code)
  )
}

function createdProfileId(result: GatewayResult): string | null {
  if (!isSuccess(result)) return null
  const id = (result.body as { profile?: { id?: unknown } } | null)?.profile?.id
  return typeof id === 'string' && UUID.test(id) ? id.toLowerCase() : null
}

function childAlreadyEnrolled(childName: string, institution: EnrollmentInstitution) {
  return new ChildAlreadyEnrolledError(
    `A inscrição de ${childName} ${institutionPhrase(institution.name, 'em')} já está feita.`,
  )
}

/**
 * A inscrição da família pelo código da instituição (lote 14): a consulta do código, as opções da
 * página, criar, listar, ler, escolher a criança e encerrar (a família), e conferir e confirmar (o
 * funil, depois do plano). ⚠️ Nenhuma chamada HTTP acontece dentro de uma transação do banco: cada
 * passo do repositório é uma transação curta, e o auth é chamado entre elas.
 */
export class InstitutionEnrollmentService {
  private readonly clock: () => Date

  constructor(private readonly deps: EnrollmentServiceDeps) {
    this.clock = deps.clock ?? (() => new Date())
  }

  private async code(raw: string): Promise<CodeWithInstitution> {
    const code = normalizeInstitutionCode(raw)
    // Código de formato impossível nem consulta o banco.
    const found = code ? await this.deps.repo.findCode(code) : null
    if (found?.code.status !== 'active') throw new InstitutionCodeNotFoundError()
    return found
  }

  private async ownContext(enrollmentId: string, account: FamilyAccount) {
    const ctx = UUID.test(enrollmentId)
      ? await this.deps.repo.findForAccount(enrollmentId.toLowerCase(), account.userId)
      : null
    if (!ctx) throw new EnrollmentNotFoundError()
    return ctx
  }

  /** O nome do perfil da conta, pelo auth; a criança de outra conta (ou arquivada) é recusada. */
  private async ownedChildName(accountId: string, profileId: string): Promise<string> {
    const result = await this.deps.gateway.profileOwnership({ accountId, profileId })
    const body = result.body as { valid?: unknown; fullName?: unknown } | null
    if (result.status === 200 && body?.valid === false)
      throw new EnrollmentInvalidError(MESSAGES.child)
    const name = typeof body?.fullName === 'string' ? body.fullName.replace(/\s+/g, ' ').trim() : ''
    if (result.status !== 200 || body?.valid !== true || !name) {
      this.deps.logger.warn('institutions.enrollment.ownership_failed', { status: result.status })
      throw new UpstreamUnavailableError(MESSAGES.upstream)
    }
    return name.slice(0, CHILD_NAME_COLUMN)
  }

  /** Encerra o vínculo criado por este pedido sem derrubá-lo (a falha vira erro no log). */
  private async endLinkQuietly(linkId: string, log: Record<string, unknown>): Promise<void> {
    const ended = await this.deps.gateway.endLink(linkId)
    if (isSuccess(ended) || ended.status === 404) return
    this.deps.logger.error('institutions.enrollment.orphan_link', {
      ...log,
      authLinkId: linkId,
      status: ended.status,
    })
  }

  /** A consulta pública do código (funil e Kids sem login): nunca ids nem pessoas. */
  async lookupCode(raw: string): Promise<InstitutionCodePublicView> {
    return codeView(await this.code(raw))
  }

  /** O que a página da inscrição precisa, com o código em qualquer estado. */
  async options(
    rawCode: string,
    account: FamilyAccount,
  ): Promise<InstitutionEnrollmentOptionsView> {
    const found = await this.code(rawCode)
    const code = codeView(found)
    const { institution } = found
    const asksProfessional = institution.kind !== 'escola' && code.state === 'disponivel'
    const professionals = asksProfessional
      ? await this.deps.tenant(institution.id).professionals()
      : []
    const seen = new Set<string>()
    const listed = professionals
      .flatMap((p) => {
        const shortName = shortPersonName(p.name)
        return p.name && shortName
          ? [{ ref: p.invitationId, userId: p.userId, name: p.name, shortName }]
          : []
      })
      // Em ordem de nome (o nome inteiro do aceite; o curto é só o que a família vê).
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
      .filter((p) => {
        // A mesma conta aceita por dois convites aparece uma vez só.
        if (seen.has(p.userId)) return false
        seen.add(p.userId)
        return true
      })
      .map(({ ref, shortName }) => ({ ref, shortName }))
    const open = await this.deps.repo.listOpenForAccountAt(account.userId, institution.id)
    // Lote 16: a indicação do plano de cortesia, só com o código disponível (a família aceita
    // no lugar do pagamento).
    const courtesy =
      code.state === 'disponivel' && this.deps.courtesyOffer
        ? await this.deps.courtesyOffer(institution.id, account)
        : null
    return {
      code,
      professionals: listed,
      asksGrade: institution.kind === 'escola',
      authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
      enrollments: open.map(enrollmentView),
      courtesy,
    }
  }

  /**
   * Cria a inscrição (ou atualiza a pendente da mesma criança): código disponível, versão da
   * autorização, ano escolar só na escola, profissional só da lista, dono da criança conferido no
   * auth, texto da autorização montado AQUI com os nomes que o servidor conhece.
   */
  async create(
    input: CreateEnrollmentRequest,
    account: FamilyAccount,
  ): Promise<{ enrollment: InstitutionEnrollmentMuralView; created: boolean }> {
    const found = await this.code(input.code)
    const { institution } = found
    const state = institutionCodePublicState(institution)
    if (state !== 'disponivel') {
      throw new InstitutionCodeUnavailableError(
        institutionCodeStateMessage(state, institution.name),
      )
    }
    if (input.authorizationVersion !== ENROLLMENT_AUTHORIZATION_VERSION) {
      throw new AuthorizationChangedError()
    }
    if (input.responsible !== true) throw new EnrollmentInvalidError(MESSAGES.responsible)

    const school = institution.kind === 'escola'
    let grade: InstitutionGrade | null = null
    if (school) {
      if (!isInstitutionGrade(input.grade)) throw new EnrollmentInvalidError(MESSAGES.grade)
      grade = input.grade
    } else if (input.grade !== undefined && input.grade !== null) {
      throw new EnrollmentInvalidError(MESSAGES.gradeOutsideSchool)
    }

    const tenant = this.deps.tenant(institution.id)
    let professional: { userId: string; name: string } | null = null
    const ref = input.professionalRef ?? null
    if (school && ref !== null) throw new EnrollmentInvalidError(MESSAGES.professionalAtSchool)
    if (ref !== null) {
      const chosen = UUID.test(ref) ? await tenant.findProfessional(ref.toLowerCase()) : null
      const name = shortPersonName(chosen?.name ?? null)
      if (!chosen || !name) throw new EnrollmentInvalidError(MESSAGES.professional)
      professional = { userId: chosen.userId, name: name.slice(0, CHILD_NAME_COLUMN) }
    }

    let child: { profileId: string | null; name: string; birthDate: string | null; ref: string }
    if ('profileId' in input.child) {
      const profileId = input.child.profileId
      if (!UUID.test(profileId)) throw new EnrollmentInvalidError(MESSAGES.child)
      const name = await this.ownedChildName(account.userId, profileId.toLowerCase())
      child = {
        profileId: profileId.toLowerCase(),
        name,
        birthDate: null,
        ref: childRefForProfile(profileId),
      }
    } else {
      const name = normalizeChildName(input.child.name)
      if (!name) throw new EnrollmentInvalidError(CHILD_NAME_ISSUE)
      const issue = childBirthDateIssue(input.child.birthDate, this.clock())
      if (issue) throw new EnrollmentInvalidError(issue)
      child = {
        profileId: null,
        name,
        birthDate: input.child.birthDate,
        ref: childRefForNewChild(name, input.child.birthDate),
      }
    }

    const authorization = enrollmentAuthorization({
      institutionKind: institution.kind,
      institutionName: institution.name,
      childName: child.name,
      professionalName: professional?.name ?? null,
    })
    const patch: PendingEnrollmentPatch = {
      codeId: found.code.id,
      childName: child.name,
      grade,
      professionalUserId: professional?.userId ?? null,
      professionalName: professional?.name ?? null,
      authorizationVersion: ENROLLMENT_AUTHORIZATION_VERSION,
      authorizationText: authorization.text,
      authorizedAt: this.clock(),
    }
    // A view sai da linha RELIDA do banco (com o código e a instituição dela), nunca do pedido.
    const reread = async (
      enrollment: EnrollmentRecord,
    ): Promise<InstitutionEnrollmentMuralView> => {
      const ctx = await this.deps.repo.findForAccount(enrollment.id, account.userId)
      if (!ctx) throw new EnrollmentNotFoundError()
      return enrollmentView(ctx)
    }
    const log = { institutionId: institution.id }

    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const open = await this.deps.repo.findOpenByChild(institution.id, account.userId, child.ref)
      if (open) {
        if (open.status !== 'aguardando_pagamento')
          throw childAlreadyEnrolled(child.name, institution)
        const updated = await tenant.updatePending(open.id, account.userId, patch)
        if (!updated) continue
        this.deps.logger.info('institutions.enrollment.updated', {
          ...log,
          enrollmentId: open.id,
          codeChanged: open.codeId !== updated.codeId,
        })
        return { enrollment: await reread(updated), created: false }
      }
      try {
        const created = await tenant.createEnrollment({
          accountId: account.userId,
          profileId: child.profileId,
          childBirthDate: child.birthDate,
          childRef: child.ref,
          ...patch,
        })
        this.deps.logger.info('institutions.enrollment.created', {
          ...log,
          enrollmentId: created.id,
          newChild: child.profileId === null,
        })
        return { enrollment: await reread(created), created: true }
      } catch (error) {
        // Duas abas ao mesmo tempo: o banco segura (o único parcial); relê e segue o passo 6.
        if (!(error instanceof EnrollmentConflictError)) throw error
      }
    }
    throw new UpstreamUnavailableError(MESSAGES.upstream)
  }

  /** As inscrições da conta, mais novas primeiro (até 50). */
  async list(account: FamilyAccount): Promise<InstitutionEnrollmentMuralView[]> {
    return (await this.deps.repo.listForAccount(account.userId, LIST_LIMIT)).map(enrollmentView)
  }

  async get(enrollmentId: string, account: FamilyAccount): Promise<InstitutionEnrollmentMuralView> {
    return enrollmentView(await this.ownContext(enrollmentId, account))
  }

  /**
   * O plano foi confirmado, mas a criança não pôde ser cadastrada (`aguardando_crianca`): a
   * família escolhe uma criança da conta. Dono conferido no auth, vínculo gravado ANTES de marcar.
   */
  async chooseChild(
    enrollmentId: string,
    input: { profileId: string },
    account: FamilyAccount,
  ): Promise<InstitutionEnrollmentMuralView> {
    const ctx = await this.ownContext(enrollmentId, account)
    const e = ctx.enrollment
    const profileId = input.profileId.toLowerCase()
    if (!UUID.test(profileId)) throw new EnrollmentInvalidError(MESSAGES.child)
    // Repetir o mesmo pedido depois de dar certo responde igual.
    if (e.status === 'confirmada' && e.profileId === profileId) return enrollmentView(ctx)
    if (e.status !== 'aguardando_crianca') throw new EnrollmentUnavailableError()
    const name = await this.ownedChildName(account.userId, profileId)
    const other = await this.deps.repo.findOpenByChild(
      e.institutionId,
      account.userId,
      childRefForProfile(profileId),
    )
    if (other && other.id !== e.id) throw childAlreadyEnrolled(name, ctx.institution)

    const saved = await this.deps.gateway.saveStudentLink({
      profileId,
      institutionId: e.institutionId,
      institutionKind: ctx.institution.kind,
      grade: ctx.institution.kind === 'escola' ? e.grade : null,
    })
    const link = savedLinkFrom(saved)
    const log = { institutionId: e.institutionId, enrollmentId: e.id }
    if (!link) {
      if (isDefinitiveRefusal(saved)) throw new EnrollmentInvalidError(MESSAGES.child)
      this.deps.logger.warn('institutions.enrollment.link_failed', {
        ...log,
        status: saved.status,
        code: authErrorCode(saved),
      })
      throw new UpstreamUnavailableError(MESSAGES.upstream)
    }
    const tenant = this.deps.tenant(e.institutionId)
    let chosen: EnrollmentRecord | null
    try {
      chosen = await tenant.chooseChild(e.id, account.userId, {
        profileId,
        name,
        authLinkId: link.id,
      })
    } catch (error) {
      if (!(error instanceof EnrollmentConflictError)) throw error
      if (link.created) await this.endLinkQuietly(link.id, log)
      throw childAlreadyEnrolled(name, ctx.institution)
    }
    if (chosen) {
      this.deps.logger.info('institutions.enrollment.child_chosen', log)
      return enrollmentView({ ...ctx, enrollment: chosen })
    }
    const now = await this.deps.repo.findForAccount(e.id, account.userId)
    if (now?.enrollment.status === 'confirmada' && now.enrollment.profileId === profileId) {
      return enrollmentView(now)
    }
    if (link.created) await this.endLinkQuietly(link.id, log)
    throw new EnrollmentUnavailableError()
  }

  /**
   * A família cancela (pendente → `cancelada`) ou encerra (confirmada ou esperando a criança →
   * `encerrada`, com o vínculo do auth encerrado ANTES; auth fora → 502 e nada muda). O plano não
   * muda. Repetir é idempotente. Lote 17: encerrar zera a autorização do mural (no repositório, com
   * o pedido de sincronização na mesma transação) e, na clínica, empurra o mural depois do commit.
   */
  async end(enrollmentId: string, account: FamilyAccount): Promise<InstitutionEnrollmentMuralView> {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const ctx = await this.ownContext(enrollmentId, account)
      const e = ctx.enrollment
      if (e.status === 'cancelada' || e.status === 'encerrada') return enrollmentView(ctx)
      const tenant = this.deps.tenant(e.institutionId)
      const log = { institutionId: e.institutionId, enrollmentId: e.id }
      if (e.status === 'aguardando_pagamento') {
        const cancelled = await tenant.cancel(e.id, account.userId, this.clock())
        if (!cancelled) continue
        this.deps.logger.info('institutions.enrollment.cancelled', log)
        return enrollmentView({ ...ctx, enrollment: cancelled })
      }
      if (e.authLinkId) {
        const ended = await this.deps.gateway.endLink(e.authLinkId)
        if (!isSuccess(ended) && ended.status !== 404) {
          this.deps.logger.warn('institutions.enrollment.end_link_failed', {
            ...log,
            status: ended.status,
          })
          throw new UpstreamUnavailableError(
            'Não foi possível encerrar o acompanhamento agora. Tente de novo em instantes.',
          )
        }
      }
      const finished = await tenant.end(e.id, account.userId, this.clock())
      if (!finished) continue
      this.deps.logger.info('institutions.enrollment.ended', log)
      if (ctx.institution.kind === 'clinica') await this.deps.syncMural?.(e.institutionId)
      return enrollmentView({ ...ctx, enrollment: finished })
    }
    return enrollmentView(await this.ownContext(enrollmentId, account))
  }

  /**
   * Lote 19 ("Tirar do espaço", regra adotada 97), no molde do `end` da família: só a coordenação
   * (quem chama confere o vínculo na hora e o convite aceito), só a inscrição `confirmada`.
   * 1. lê pelo espaço: encerrada → devolve igual (idempotente); `cancelada` → 409 "Esta inscrição já
   *    foi encerrada."; a pendente e a que espera a criança nunca aparecem no espaço → 404;
   * 2. encerra o vínculo `aluno` no auth ANTES (404 segue; 5xx → 502 e nada muda);
   * 3. `encerrada` com `ended_by = 'instituicao'`, a autorização do mural zerada e o pedido de
   *    sincronização se havia autorização (`endByInstitution` do espaço);
   * 4. depois do commit, na clínica, empurra o mural.
   * O plano da família não muda; a cortesia daquela inscrição deixa de renovar pela régua do lote 16
   * (`courtesyRenewalDecision` lê a situação da inscrição). Nenhum id de perfil no log.
   */
  async endByInstitution(
    institutionId: string,
    enrollmentId: string,
    opts: { actorId: string; clinic: boolean },
  ): Promise<{ enrollmentId: string; endedAt: string }> {
    const tenant = this.deps.tenant(institutionId)
    const log = { institutionId, enrollmentId, actorId: opts.actorId }
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const e = await tenant.findInSpace(enrollmentId)
      if (!e || e.status === 'aguardando_pagamento' || e.status === 'aguardando_crianca')
        throw new EnrollmentNotFoundError()
      if (e.status === 'encerrada' && e.endedAt) return { enrollmentId: e.id, endedAt: e.endedAt }
      if (e.status !== 'confirmada')
        throw new EnrollmentUnavailableError(ENROLLMENT_ALREADY_ENDED_MESSAGE)
      if (e.authLinkId) {
        const ended = await this.deps.gateway.endLink(e.authLinkId)
        if (!isSuccess(ended) && ended.status !== 404) {
          this.deps.logger.warn('institutions.enrollment.end_link_failed', {
            ...log,
            status: ended.status,
          })
          throw new UpstreamUnavailableError(
            'Não foi possível tirar do espaço agora. Tente de novo em instantes.',
          )
        }
      }
      const finished = await tenant.endByInstitution(e.id, this.clock())
      if (!finished) continue
      this.deps.logger.info('institutions.enrollment.ended_by_institution', log)
      if (opts.clinic) await this.deps.syncMural?.(institutionId)
      return { enrollmentId: finished.id, endedAt: finished.endedAt ?? this.clock().toISOString() }
    }
    const last = await tenant.findInSpace(enrollmentId)
    if (last?.status === 'encerrada' && last.endedAt)
      return { enrollmentId: last.id, endedAt: last.endedAt }
    throw new EnrollmentUnavailableError(ENROLLMENT_ALREADY_ENDED_MESSAGE)
  }

  /** A conferência do funil antes de cobrar (da conta; de outra → 404). */
  async check(input: {
    enrollmentId: string
    accountId: string
  }): Promise<InstitutionEnrollmentCheckView> {
    const ctx = await this.deps.repo.findWithContext(input.enrollmentId.toLowerCase())
    if (!ctx || ctx.enrollment.accountId !== input.accountId.toLowerCase()) {
      throw new EnrollmentNotFoundError()
    }
    const reason = checkReason(ctx)
    return {
      enrollment: {
        id: ctx.enrollment.id,
        status: ctx.enrollment.status,
        institutionKind: ctx.institution.kind,
      },
      payable: reason === null,
      reason,
    }
  }

  /**
   * O preço do código na tela Planos (lote 15, regra adotada 30): a conta é elegível com ao menos
   * uma inscrição `confirmada` ou `aguardando_crianca` numa instituição que vende o plano pelo
   * código agora (`institutionSellsCodePlan`: em uso e com `codigo`). O código desativado depois
   * NÃO tira o preço (a situação do código não entra). Só a conta pedida: a leitura filtra por ela.
   */
  async codePlanEligibility(input: { accountId: string }): Promise<CodePlanEligibilityView> {
    if (!UUID.test(input.accountId)) throw new EnrollmentRequestError()
    const candidates = await this.deps.repo.listCodePlanCandidates(
      input.accountId.toLowerCase(),
      CODE_PLAN_CANDIDATES_LIMIT,
    )
    const institutions: CodePlanEligibilityView['institutions'] = []
    const enrollments: CodePlanEligibilityView['enrollments'] = []
    const seen = new Set<string>()
    for (const ctx of candidates) {
      const e = ctx.enrollment
      if (!isCodePlanEligibleStatus(e.status) || !institutionSellsCodePlan(ctx.institution))
        continue
      enrollments.push({
        id: e.id,
        institutionId: e.institutionId,
        status: e.status,
        profileId: e.profileId,
      })
      if (seen.has(ctx.institution.id)) continue
      seen.add(ctx.institution.id)
      institutions.push({
        id: ctx.institution.id,
        name: ctx.institution.name,
        kind: ctx.institution.kind,
      })
    }
    return { eligible: enrollments.length > 0, institutions, enrollments }
  }

  /** O plano que o funil manda (lote 16: a `cortesia` nunca vem dele, é 400). */
  private plan(input: ConfirmEnrollmentRequest): EnrollmentPlanInput {
    const { planSource, planSku, offerSlug, leadId } = input
    if (!isFunnelEnrollmentPlanSource(planSource) || !isFamilyPlanProductSku(planSku)) {
      throw new EnrollmentRequestError()
    }
    if (leadId !== null && !UUID.test(leadId)) throw new EnrollmentRequestError()
    if (offerSlug !== null && (offerSlug.length === 0 || offerSlug.length > 140)) {
      throw new EnrollmentRequestError()
    }
    // A linha `pagamento` sempre diz qual compra pagou (CHECK `enrollment_plans_lead_check`).
    if (planSource === 'pagamento' && leadId === null) throw new EnrollmentRequestError()
    return {
      source: planSource,
      sku: planSku,
      offerSlug,
      leadId: leadId?.toLowerCase() ?? null,
    }
  }

  /**
   * Confirma a inscrição depois do plano (o funil, idempotente; nenhuma chamada HTTP dentro de
   * transação): cria o perfil da criança nova (`requestId` = id da inscrição), grava o vínculo
   * `aluno` e marca `confirmada` com a linha do plano. Sem como cadastrar a criança (teto do
   * plano, dado recusado, perfil arquivado): `aguardando_crianca`. Auth fora: 502 (o funil repete).
   */
  async confirm(input: ConfirmEnrollmentRequest): Promise<InstitutionEnrollmentConfirmView> {
    if (!UUID.test(input.enrollmentId) || !UUID.test(input.accountId)) {
      throw new EnrollmentRequestError()
    }
    return this.confirmWithPlan(
      input.enrollmentId.toLowerCase(),
      input.accountId.toLowerCase(),
      this.plan(input),
    )
  }

  /**
   * O miolo da confirmação (lote 16), chamado pelo `confirm` do funil e pelo aceite da cortesia
   * (`{ source: 'cortesia' }`): os mesmos passos e as mesmas recusas. A régua "sem dinheiro, a
   * instituição precisa estar vendendo" vale só para o `plano-existente`: a cortesia já conferiu a
   * instituição no aceite, e o mês já foi liberado quando o ciclo termina um aceite pendente.
   */
  async confirmWithPlan(
    enrollmentId: string,
    accountId: string,
    plan: EnrollmentPlanInput,
  ): Promise<InstitutionEnrollmentConfirmView> {
    const log = { enrollmentId, planSource: plan.source }
    const ctx = await this.deps.repo.findWithContext(enrollmentId)
    if (!ctx || ctx.enrollment.accountId !== accountId) {
      this.deps.logger.info('institutions.enrollment.confirm_ignored', {
        ...log,
        reason: ctx ? 'other_account' : 'not_found',
      })
      return { outcome: 'ignorada', enrollment: null }
    }
    const e = ctx.enrollment
    if (e.status === 'cancelada' || e.status === 'encerrada') {
      this.deps.logger.info('institutions.enrollment.confirm_ignored', { ...log, reason: e.status })
      return { outcome: 'ignorada', enrollment: enrollmentView(ctx) }
    }
    if (e.status === 'confirmada' || e.status === 'aguardando_crianca') {
      await this.deps.repo.ensurePlan(e.id, plan)
      return {
        outcome: e.status === 'confirmada' ? 'ja_confirmada' : 'aguardando_crianca',
        enrollment: enrollmentView(ctx),
      }
    }
    // Sem dinheiro envolvido, a instituição precisa estar vendendo. Com o pagamento, não: o
    // dinheiro já entrou.
    if (plan.source === 'plano-existente' && checkReason(ctx) !== null) {
      throw new InstitutionCodeUnavailableError()
    }

    let profileId = e.profileId
    if (!profileId) {
      const created = await this.deps.gateway.createChildProfile({
        requestId: e.id,
        accountId,
        name: e.childName,
        birthDate: e.childBirthDate,
      })
      profileId = createdProfileId(created)
      if (!profileId) {
        if (isDefinitiveRefusal(created)) {
          return this.waitForChild(ctx, plan, {
            reason: 'profile_refused',
            status: created.status,
            code: authErrorCode(created),
          })
        }
        this.deps.logger.warn('institutions.enrollment.profile_failed', {
          ...log,
          status: created.status,
          code: authErrorCode(created),
        })
        throw new UpstreamUnavailableError(MESSAGES.upstream)
      }
    }

    const saved = await this.deps.gateway.saveStudentLink({
      profileId,
      institutionId: e.institutionId,
      institutionKind: ctx.institution.kind,
      grade: ctx.institution.kind === 'escola' ? e.grade : null,
    })
    const link = savedLinkFrom(saved)
    if (!link) {
      if (isDefinitiveRefusal(saved)) {
        return this.waitForChild(ctx, plan, {
          reason: 'link_refused',
          status: saved.status,
          code: authErrorCode(saved),
        })
      }
      this.deps.logger.warn('institutions.enrollment.link_failed', { ...log, status: saved.status })
      throw new UpstreamUnavailableError(MESSAGES.upstream)
    }

    let confirmed: EnrollmentRecord | null
    try {
      confirmed = await this.deps.repo.confirm({
        enrollmentId: e.id,
        profileId,
        authLinkId: link.id,
        plan,
      })
    } catch (error) {
      if (!(error instanceof EnrollmentConflictError)) throw error
      // A criança já tem outra inscrição aberta aqui: o vínculo criado agora não pode ficar.
      if (link.created) await this.endLinkQuietly(link.id, log)
      return this.waitForChild(ctx, plan, { reason: 'child_already_enrolled', status: 409 })
    }
    if (confirmed) {
      this.deps.logger.info('institutions.enrollment.confirmed', {
        ...log,
        institutionId: e.institutionId,
        linkCreated: link.created,
      })
      return {
        outcome: 'confirmada',
        enrollment: enrollmentView({ ...ctx, enrollment: confirmed }),
      }
    }
    const now = await this.deps.repo.findWithContext(e.id)
    if (now?.enrollment.status === 'confirmada') {
      await this.deps.repo.ensurePlan(e.id, plan)
      return { outcome: 'ja_confirmada', enrollment: enrollmentView(now) }
    }
    // Cancelada no meio: o vínculo criado por ESTE pedido é encerrado (o que já existia fica).
    if (link.created) await this.endLinkQuietly(link.id, log)
    this.deps.logger.info('institutions.enrollment.confirm_ignored', {
      ...log,
      reason: now?.enrollment.status ?? 'not_found',
    })
    return { outcome: 'ignorada', enrollment: now ? enrollmentView(now) : null }
  }

  /** Passo 5b: o plano vale, mas a criança fica para a família escolher. */
  private async waitForChild(
    ctx: EnrollmentWithContext,
    plan: EnrollmentPlanInput,
    why: { reason: string; status: number; code?: string | null },
  ): Promise<InstitutionEnrollmentConfirmView> {
    const id = ctx.enrollment.id
    const waiting = await this.deps.repo.waitForChild(id, plan)
    if (waiting) {
      this.deps.logger.warn('institutions.enrollment.waiting_child', {
        enrollmentId: id,
        institutionId: ctx.enrollment.institutionId,
        ...why,
      })
      return {
        outcome: 'aguardando_crianca',
        enrollment: enrollmentView({ ...ctx, enrollment: waiting }),
      }
    }
    const now = await this.deps.repo.findWithContext(id)
    const status = now?.enrollment.status
    if (now && (status === 'confirmada' || status === 'aguardando_crianca')) {
      await this.deps.repo.ensurePlan(id, plan)
      return {
        outcome: status === 'confirmada' ? 'ja_confirmada' : 'aguardando_crianca',
        enrollment: enrollmentView(now),
      }
    }
    return { outcome: 'ignorada', enrollment: now ? enrollmentView(now) : null }
  }
}
