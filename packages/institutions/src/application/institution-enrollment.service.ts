import { createHash } from 'node:crypto'
import {
  ENROLLMENT_AUTHORIZATION_VERSION,
  type EnrollmentMuralView,
  enrollmentAuthorization,
  type InstitutionEnrollmentView,
  institutionIdentitySourceRef,
  institutionPhrase,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import {
  AuthorizationChangedError,
  ChildAlreadyEnrolledError,
  type EnrollmentInstitution,
  EnrollmentInvalidError,
  EnrollmentNotFoundError,
  type EnrollmentRepository,
  type EnrollmentTenantRepository,
  EnrollmentUnavailableError,
  type EnrollmentWithContext,
} from '../domain/enrollment'
import { type InstitutionsGateway, UpstreamUnavailableError } from '../domain/invitation'
import type { InstitutionIdentityService } from './institution-identity.service'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** A lista da família (`GET /institutions/enrollments`): as mais novas, até 50. */
const LIST_LIMIT = 50
/** Quantas vezes uma ação relê a inscrição quando outro pedido a mudou no meio. */
const ATTEMPTS = 3
/** O retrato do nome da criança cabe no `varchar(80)`. */
const CHILD_NAME_COLUMN = 80
/** Lote 19: o 409 `ENROLLMENT_UNAVAILABLE` de tirar do espaço (e de escolher quem atende) uma encerrada. */
export const ENROLLMENT_ALREADY_ENDED_MESSAGE = 'Esta inscrição já foi encerrada.'

const MESSAGES = {
  responsible: 'Confirme que você é responsável pela criança.',
  child: 'Escolha uma das crianças da sua conta.',
  upstream: 'Não foi possível concluir agora. Tente de novo em instantes.',
} as const

/** A conta da família (responsável do Kids ou conta adulta), como a borda a injeta. */
export interface FamilyAccount {
  userId: string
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

/**
 * A inscrição como a família a lê: nada do plano (de onde ele veio não sai daqui). Lote 17: com o
 * bloco do mural (`mural`, só na confirmada da clínica). E1: sem o código, o "pagável" e o
 * "vende pelo código" (o código saiu).
 */
export function enrollmentView(ctx: EnrollmentWithContext): InstitutionEnrollmentMuralView {
  const e = ctx.enrollment
  return {
    id: e.id,
    institutionName: ctx.institution.name,
    institutionKind: ctx.institution.kind,
    status: e.status,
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

function childAlreadyEnrolled(childName: string, institution: EnrollmentInstitution) {
  return new ChildAlreadyEnrolledError(
    `A inscrição de ${childName} ${institutionPhrase(institution.name, 'em')} já está feita.`,
  )
}

/**
 * As inscrições que existem (lote 14): listar, ler, escolher a criança e encerrar (a família) e
 * tirar do espaço (a instituição). E1: a consulta do código, as opções, criar pelo código e as
 * rotas do funil (conferir, confirmar e o preço do código) saíram. ⚠️ Nenhuma chamada HTTP acontece
 * dentro de uma transação do banco: cada passo do repositório é uma transação curta, e o auth é
 * chamado entre elas.
 */
export class InstitutionEnrollmentService {
  private readonly clock: () => Date

  constructor(private readonly deps: EnrollmentServiceDeps) {
    this.clock = deps.clock ?? (() => new Date())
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
}
