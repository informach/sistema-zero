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
  institutionIdentitySourceRef,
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
  UpstreamUnavailableError,
} from '../domain/invitation'
import type { InstitutionIdentityService } from './institution-identity.service'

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
  identity: InstitutionIdentityService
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
    const entries = await this.deps.repo.listForAccount(account.userId, LIST_LIMIT)
    for (const entry of entries)
      await this.deps.identity.synchronizeEntity('enrollment', entry.enrollment.id)
    return (await this.deps.repo.listForAccount(account.userId, LIST_LIMIT)).map(enrollmentView)
  }

  async get(enrollmentId: string, account: FamilyAccount): Promise<InstitutionEnrollmentMuralView> {
    await this.deps.identity.synchronizeEntity(
      'enrollment',
      (await this.ownContext(enrollmentId, account)).enrollment.id,
    )
    return enrollmentView(await this.ownContext(enrollmentId, account))
  }

  /**
   * O plano foi confirmado, mas a criança não pôde ser cadastrada (`aguardando_crianca`): a
   * família escolhe uma criança da conta, confere a prévia e aceita a autorização nominal.
   * O Auth prepara sem autoridade; a confirmação local antecede a ativação versionada.
   */
  async childAuthorization(enrollmentId: string, profileId: string, account: FamilyAccount) {
    const ctx = await this.ownContext(enrollmentId, account)
    if (ctx.enrollment.status !== 'aguardando_crianca') throw new EnrollmentUnavailableError()
    const name = await this.ownedChildName(account.userId, profileId)
    const authorization = enrollmentAuthorization({
      institutionKind: ctx.institution.kind,
      institutionName: ctx.institution.name,
      childName: name,
      professionalName: ctx.enrollment.professionalName,
    })
    return {
      profileId,
      authorization: {
        version: ENROLLMENT_AUTHORIZATION_VERSION,
        text: authorization.text,
        context: this.childAuthorizationContext(ctx, profileId, authorization.text),
      },
    }
  }

  private childAuthorizationContext(
    ctx: EnrollmentWithContext,
    profileId: string,
    text: string,
  ): string {
    const e = ctx.enrollment
    return createHash('sha256')
      .update(
        JSON.stringify([
          e.id,
          e.accountId,
          profileId,
          e.authorizationText,
          e.grade,
          e.professionalUserId,
          ENROLLMENT_AUTHORIZATION_VERSION,
          text,
        ]),
      )
      .digest('hex')
  }

  async chooseChild(
    enrollmentId: string,
    input: {
      profileId: string
      authorizationVersion: string
      authorizationContext: string
      responsible: boolean
    },
    account: FamilyAccount,
  ): Promise<InstitutionEnrollmentMuralView> {
    const ctx = await this.ownContext(enrollmentId, account)
    const e = ctx.enrollment
    const profileId = input.profileId.toLowerCase()
    if (!UUID.test(profileId)) throw new EnrollmentInvalidError(MESSAGES.child)
    if (e.status === 'confirmada' && e.profileId === profileId) {
      await this.deps.identity.synchronizeEntity('enrollment', e.id)
      return enrollmentView(await this.ownContext(enrollmentId, account))
    }
    if (e.status !== 'aguardando_crianca') throw new EnrollmentUnavailableError()
    const preview = await this.childAuthorization(enrollmentId, profileId, account)
    if (!input.responsible)
      throw new EnrollmentInvalidError('Confirme que você é responsável pela criança.')
    if (
      input.authorizationVersion !== preview.authorization.version ||
      input.authorizationContext !== preview.authorization.context
    )
      throw new AuthorizationChangedError()
    const name = await this.ownedChildName(account.userId, profileId)
    const other = await this.deps.repo.findOpenByChild(
      e.institutionId,
      account.userId,
      childRefForProfile(profileId),
    )
    if (other && other.id !== e.id) throw childAlreadyEnrolled(name, ctx.institution)
    const intent = await this.deps.identity.begin({
      sourceRef: institutionIdentitySourceRef('enrollment', e.id, profileId),
      entityKind: 'enrollment',
      entityId: e.id,
      scope: {
        subjectId: profileId,
        subjectKind: 'profile',
        institutionId: e.institutionId,
        institutionKind: ctx.institution.kind,
        role: 'aluno',
        grade: ctx.institution.kind === 'escola' ? e.grade : null,
      },
      payload: {
        kind: 'enrollment',
        accountId: account.userId,
        profileId,
        childName: name,
        expectedAuthorizationText: e.authorizationText,
        plan: null,
        authorization: {
          version: preview.authorization.version,
          text: preview.authorization.text,
          at: this.clock().toISOString(),
          actorId: account.userId,
        },
      },
    })
    if (!intent) throw new EnrollmentUnavailableError()
    const settled = await this.deps.identity.synchronize(intent.sourceRef)
    const current = await this.ownContext(enrollmentId, account)
    if (
      settled?.state === 'active' &&
      current.enrollment.status === 'confirmada' &&
      current.enrollment.profileId === profileId
    )
      return enrollmentView(current)
    if (settled?.state === 'ended' && current.enrollment.status === 'aguardando_crianca')
      throw new EnrollmentInvalidError(MESSAGES.child)
    throw new EnrollmentUnavailableError()
  }

  /**
   * A retirada canônica e o tombstone são gravados juntos antes da RPC. Sem recibo Auth,
   * responde pendência; repetir e o reconciliador retomam a mesma geração, sem desfazer a retirada.
   * O plano não muda. O mural perde a autorização na transação e sincroniza depois do commit.
   */
  async end(enrollmentId: string, account: FamilyAccount): Promise<InstitutionEnrollmentMuralView> {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const ctx = await this.ownContext(enrollmentId, account)
      const e = ctx.enrollment
      if (e.status === 'cancelada' || e.status === 'encerrada') {
        await this.deps.identity.synchronizeEntity('enrollment', e.id)
        return enrollmentView(ctx)
      }
      const tenant = this.deps.tenant(e.institutionId)
      const log = { institutionId: e.institutionId, enrollmentId: e.id }
      if (e.status === 'aguardando_pagamento') {
        const cancelled = await tenant.cancel(e.id, account.userId, this.clock())
        if (!cancelled) continue
        await this.deps.identity.synchronizeEntity('enrollment', e.id)
        this.deps.logger.info('institutions.enrollment.cancelled', log)
        return enrollmentView({ ...ctx, enrollment: cancelled })
      }

      const finished = await tenant.end(e.id, account.userId, this.clock())
      if (!finished) continue
      await this.deps.identity.synchronizeEntity('enrollment', e.id)
      this.deps.logger.info('institutions.enrollment.ended', log)
      if (ctx.institution.kind === 'clinica') await this.deps.syncMural?.(e.institutionId)
      return enrollmentView({ ...ctx, enrollment: finished })
    }
    return enrollmentView(await this.ownContext(enrollmentId, account))
  }

  /** A coordenação encerra a matrícula e persiste o tombstone; falha externa permanece retomável. */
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
      if (e.status === 'encerrada' && e.endedAt) {
        const resumed = await this.deps.identity.synchronizeEntity('enrollment', e.id)
        if (resumed && opts.clinic) await this.deps.syncMural?.(institutionId)
        return { enrollmentId: e.id, endedAt: e.endedAt }
      }
      if (e.status !== 'confirmada')
        throw new EnrollmentUnavailableError(ENROLLMENT_ALREADY_ENDED_MESSAGE)

      const finished = await tenant.endByInstitution(e.id, this.clock())
      if (!finished) continue
      // A retirada canônica já ocorreu; a trilha conserva quem pediu mesmo se a RPC falhar.
      this.deps.logger.info('institutions.enrollment.ended_by_institution', {
        ...log,
        identitySync: 'pending',
      })
      await this.deps.identity.synchronizeEntity('enrollment', e.id)
      if (opts.clinic) await this.deps.syncMural?.(institutionId)
      return { enrollmentId: finished.id, endedAt: finished.endedAt ?? this.clock().toISOString() }
    }
    const last = await tenant.findInSpace(enrollmentId)
    if (last?.status === 'encerrada' && last.endedAt) {
      const resumed = await this.deps.identity.synchronizeEntity('enrollment', last.id)
      if (resumed && opts.clinic) await this.deps.syncMural?.(institutionId)
      return { enrollmentId: last.id, endedAt: last.endedAt }
    }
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
      await this.deps.identity.synchronizeEntity('enrollment', e.id)
      const current = await this.deps.repo.findWithContext(e.id)
      if (!current) return { outcome: 'ignorada', enrollment: null }
      await this.deps.repo.ensurePlan(e.id, plan)
      const status = current.enrollment.status
      return {
        outcome:
          status === 'confirmada'
            ? 'ja_confirmada'
            : status === 'aguardando_crianca'
              ? 'aguardando_crianca'
              : 'ignorada',
        enrollment: enrollmentView(current),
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

    const intent = await this.deps.identity.begin({
      sourceRef: institutionIdentitySourceRef('enrollment', e.id, profileId),
      entityKind: 'enrollment',
      entityId: e.id,
      scope: {
        subjectId: profileId,
        subjectKind: 'profile',
        institutionId: e.institutionId,
        institutionKind: ctx.institution.kind,
        role: 'aluno',
        grade: ctx.institution.kind === 'escola' ? e.grade : null,
      },
      payload: {
        kind: 'enrollment',
        accountId,
        profileId,
        childName: e.childName,
        expectedAuthorizationText: e.authorizationText,
        plan,
        authorization: null,
      },
    })
    if (!intent) return this.waitForChild(ctx, plan, { reason: 'source_changed', status: 409 })
    const settled = await this.deps.identity.synchronize(intent.sourceRef)
    const current = await this.deps.repo.findWithContext(e.id)
    if (settled?.state === 'active' && current?.enrollment.status === 'confirmada')
      return { outcome: 'confirmada', enrollment: enrollmentView(current) }
    if (current?.enrollment.status === 'aguardando_crianca')
      return { outcome: 'aguardando_crianca', enrollment: enrollmentView(current) }
    if (current?.enrollment.status === 'aguardando_pagamento')
      return this.waitForChild(current, plan, { reason: 'child_already_enrolled', status: 409 })
    return { outcome: 'ignorada', enrollment: current ? enrollmentView(current) : null }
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
