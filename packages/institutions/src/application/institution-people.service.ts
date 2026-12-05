import { createHash, randomBytes } from 'node:crypto'
import {
  INSTITUTION_INVITATION_TTL_DAYS,
  INSTITUTION_STAFF_ROLE_LABELS,
  type InstitutionPersonView,
  type InstitutionView,
  type InvitationAcceptedView,
  type InvitationPublicView,
  institutionIdentitySourceRef,
  institutionReceivesPeople,
  isCreatableInstitutionKind,
  isSchoolStaffRole,
  normalizeInvitationEmail,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'
import {
  InstitutionNotFoundError,
  InstitutionValidationError,
  InvitationConflictError,
  type InvitationLookupRepository,
  type InvitationRecord,
  type StaffActor,
  type TenantActingMember,
  type TenantInstitutionRepository,
} from '../domain/institution'
import {
  emailHint,
  type InstitutionsGateway,
  InstitutionUnavailableError,
  InvitationEmailMismatchError,
  InvitationExistsError,
  InvitationExpiredError,
  InvitationNotFoundError,
  InvitationUnavailableError,
  isInvitationExpired,
  isSuccess,
  PersonAlreadyActiveError,
  personView,
  publicState,
} from '../domain/invitation'
import type { InstitutionIdentityService } from './institution-identity.service'
import type { SchoolLicenseSyncService } from './school-license-sync.service'

/** Template do Messaging (contrato de variáveis: `instituicao`, `papel`, `link`). */
export const STAFF_INVITE_TEMPLATE = 'institutions-staff-invite'
const DAY_MS = 86_400_000
/** O token do e-mail: 32 bytes aleatórios em base64url (43 caracteres, sem preenchimento). */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/
/** Quantas vezes o retirar relê o convite quando outro pedido o mudou no meio. */
const REVOKE_ATTEMPTS = 3
/** E1: o convite antigo de clínica, parceira ou profissional (reenviar e aceitar). */
const OLD_INVITATION = 'Este convite não vale mais. Peça um convite novo à escola.'

export function newInvitationToken(): string {
  return randomBytes(32).toString('base64url')
}

export function hashInvitationToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/** A conta que está aceitando, como a borda a injeta (`x-auth-user-*`). */
export interface InviteeAccount {
  userId: string
  email: string
  name: string | null
}

export interface PeopleServiceDeps {
  /**
   * O espaço de UMA instituição (`withInstitution`): o convite de outra é invisível. Com `actingAs`
   * (a gestão da escola pelo app Escola), cada transação confere antes o convite aceito de quem age.
   */
  tenant: (institutionId: string, actingAs?: TenantActingMember) => TenantInstitutionRepository
  /** Achar o convite pelo token, em qualquer instituição (`withStaff`). */
  lookup: InvitationLookupRepository
  identity: InstitutionIdentityService
  gateway: InstitutionsGateway
  /** Base da comunidade adulta (link do e-mail). Sem ela, o convite é criado sem e-mail. */
  communityUrl: string | null
  /**
   * A2 do Sistema Zero Escola: a base do app Escola. O convite da equipe de uma escola leva ao aceite
   * de lá (G1). Sem ela, o link segue na `communityUrl`, como antes.
   */
  escolaUrl?: string | null
  logger: Logger
  clock?: () => Date
  newToken?: () => string
  /**
   * E6: a Jornada do professor no Members (a fonte `institution_link`), aberta no aceite e fechada
   * quando a pessoa sai da escola (sem outro convite aceito nela). Só nas escolas.
   */
  licenses?: Pick<SchoolLicenseSyncService, 'staffChanged'>
}

/**
 * Pessoas da instituição: convidar, reenviar, cancelar ou retirar (equipe do Sistema Zero) e a
 * consulta pública e o aceite (quem foi convidado). ⚠️ Nenhuma chamada HTTP acontece dentro de uma
 * transação do banco: cada passo do repositório é uma transação curta, e o auth e o Messaging são
 * chamados entre elas.
 *
 * Revisão da A2: convidar, reenviar e retirar recebem `actingAs` quando a gestão da escola age pelo
 * app Escola. Cada transação curta confere então, antes do trabalho e na mesma transação, o convite
 * aceito de gestão de quem age (`StaffActorLeftError`): quem sai da gestão no meio não grava nada.
 */
export class InstitutionPeopleService {
  private readonly clock: () => Date
  private readonly newToken: () => string

  constructor(private readonly deps: PeopleServiceDeps) {
    this.clock = deps.clock ?? (() => new Date())
    this.newToken = deps.newToken ?? newInvitationToken
  }

  private async institution(repo: TenantInstitutionRepository): Promise<InstitutionView> {
    const institution = await repo.institution()
    if (!institution) throw new InstitutionNotFoundError()
    return institution
  }

  private async invitation(
    repo: TenantInstitutionRepository,
    invitationId: string,
  ): Promise<InvitationRecord> {
    const invitation = await repo.findInvitation(invitationId)
    if (invitation) return invitation
    await this.institution(repo)
    throw new InvitationNotFoundError()
  }

  private expiry(now: Date): Date {
    return new Date(now.getTime() + INSTITUTION_INVITATION_TTL_DAYS * DAY_MS)
  }

  /** Pausada ou encerrada não recebe pessoas (convidar, reenviar, aceitar); quem é ativo continua. */
  private assertReceiving(institution: Pick<InstitutionView, 'status'>): void {
    if (!institutionReceivesPeople(institution.status)) throw new InstitutionUnavailableError()
  }

  /**
   * E1: só a escola recebe pessoas, e só com os papéis da escola (gestão, coordenação e professor).
   * O convite antigo de clínica, de parceira ou de profissional não é reenviado nem aceito: o
   * vínculo de profissional não é mais criado. Quem já está ativo continua.
   */
  private assertSchoolInvitation(
    institution: Pick<InstitutionView, 'kind'>,
    invitation: Pick<InvitationRecord, 'role'>,
  ): void {
    if (!isCreatableInstitutionKind(institution.kind) || !isSchoolStaffRole(invitation.role))
      throw new InvitationUnavailableError(OLD_INVITATION)
  }

  /** O convite aberto do e-mail decide o 409: pendente (no prazo ou vencido) ou já ativa. */
  private async assertNoOpenInvitation(
    repo: TenantInstitutionRepository,
    email: string,
  ): Promise<void> {
    const open = await repo.openInvitationFor(email)
    if (!open) return
    if (open.status === 'accepted') throw new PersonAlreadyActiveError()
    throw new InvitationExistsError(isInvitationExpired(open, this.clock()))
  }

  /**
   * A base do link do e-mail. A2: o convite da equipe de uma escola (o único que se manda desde o E1)
   * leva ao aceite do app Escola; sem a `escolaUrl`, segue na `communityUrl`, como antes.
   */
  private inviteBase(
    institution: Pick<InstitutionView, 'kind'>,
    invitation: Pick<InvitationRecord, 'role'>,
  ): string | null {
    const school =
      isCreatableInstitutionKind(institution.kind) && isSchoolStaffRole(invitation.role)
    const base = (school && this.deps.escolaUrl) || this.deps.communityUrl
    return base ? base.replace(/\/+$/, '') : null
  }

  /** Manda o e-mail do convite. Falha nunca desfaz o convite: devolve `false`. */
  private async sendInvite(
    institution: InstitutionView,
    invitation: InvitationRecord,
    token: string,
    tokenHash: string,
  ): Promise<boolean> {
    const base = this.inviteBase(institution, invitation)
    if (!base) {
      this.deps.logger.warn('institutions.invitation.email_skipped', {
        invitationId: invitation.id,
        reason: 'community_url_missing',
      })
      return false
    }
    try {
      const result = await this.deps.gateway.sendEmail(
        {
          templateKey: STAFF_INVITE_TEMPLATE,
          // O Messaging pede um nome (até 200); o da pessoa ainda não é conhecido.
          recipient: { name: invitation.email.slice(0, 200), email: invitation.email },
          variables: {
            instituicao: institution.name,
            papel: INSTITUTION_STAFF_ROLE_LABELS[invitation.role],
            link: `${base}/convite/instituicao?token=${encodeURIComponent(token)}`,
          },
        },
        // Um envio por token: o retry do mesmo envio cai no dedupe, o reenvio (token novo) não.
        `${STAFF_INVITE_TEMPLATE}:${invitation.id}:${tokenHash.slice(0, 16)}`,
      )
      if (isSuccess(result)) return true
      this.deps.logger.warn('institutions.invitation.email_failed', {
        invitationId: invitation.id,
        status: result.status,
      })
      return false
    } catch (error) {
      this.deps.logger.warn('institutions.invitation.email_failed', {
        invitationId: invitation.id,
        error: serializeError(error),
      })
      return false
    }
  }

  async people(institutionId: string): Promise<InstitutionPersonView[]> {
    const repo = this.deps.tenant(institutionId)
    await this.institution(repo)
    for (const invitation of await repo.invitations())
      await this.deps.identity.synchronizeEntity('invitation', invitation.id)
    const now = this.clock()
    return (await repo.invitations()).map((invitation) => personView(invitation, now))
  }

  async invite(
    institutionId: string,
    input: { email: string; role: string },
    actor: StaffActor,
    actingAs?: TenantActingMember,
  ): Promise<{ person: InstitutionPersonView; emailSent: boolean }> {
    const email = normalizeInvitationEmail(input.email)
    if (!email) throw new InstitutionValidationError('E-mail inválido.')
    const repo = this.deps.tenant(institutionId, actingAs)
    const institution = await this.institution(repo)
    this.assertReceiving(institution)
    if (!isCreatableInstitutionKind(institution.kind))
      throw new InstitutionValidationError('O Sistema Zero atende só escolas.')
    const role = input.role
    if (!isSchoolStaffRole(role)) {
      throw new InstitutionValidationError('Este papel não existe neste tipo de instituição.')
    }
    await this.assertNoOpenInvitation(repo, email)

    const token = this.newToken()
    const tokenHash = hashInvitationToken(token)
    const now = this.clock()
    let created: InvitationRecord
    try {
      created = await repo.createInvitation({
        email,
        role,
        tokenHash,
        invitedBy: actor.id,
        expiresAt: this.expiry(now),
      })
    } catch (error) {
      // Dois convites ao mesmo tempo: o banco segura (único parcial dos abertos).
      if (!(error instanceof InvitationConflictError)) throw error
      await this.assertNoOpenInvitation(repo, email)
      throw new InvitationExistsError()
    }
    this.deps.logger.info('institutions.invitation.created', {
      institutionId,
      invitationId: created.id,
      role,
      actorId: actor.id,
    })
    const emailSent = await this.sendInvite(institution, created, token, tokenHash)
    return { person: personView(created, now), emailSent }
  }

  async resend(
    institutionId: string,
    invitationId: string,
    actor: StaffActor,
    actingAs?: TenantActingMember,
  ): Promise<{ person: InstitutionPersonView; emailSent: boolean }> {
    const repo = this.deps.tenant(institutionId, actingAs)
    const institution = await this.institution(repo)
    this.assertReceiving(institution)
    const current = await this.invitation(repo, invitationId)
    const notPending = 'Só dá para reenviar um convite que ainda não foi aceito nem cancelado.'
    if (current.status !== 'pending') throw new InvitationUnavailableError(notPending)
    this.assertSchoolInvitation(institution, current)

    const token = this.newToken()
    const tokenHash = hashInvitationToken(token)
    const now = this.clock()
    const renewed = await repo.renewInvitation(invitationId, tokenHash, this.expiry(now))
    if (!renewed) throw new InvitationUnavailableError(notPending)
    this.deps.logger.info('institutions.invitation.resent', {
      institutionId,
      invitationId,
      actorId: actor.id,
    })
    await this.deps.identity.synchronizeEntity('invitation', invitationId)
    const emailSent = await this.sendInvite(institution, renewed, token, tokenHash)
    return { person: personView(renewed, now), emailSent }
  }

  /**
   * A fonte é retirada e sua versão final persiste na mesma transação. A RPC aplica somente
   * essa fonte: outras aceitas/preparações legítimas do agregado continuam. Uma falha responde
   * pendência e a fila/repetição entrega o tombstone, inclusive sem conhecer o ID remoto.
   */
  async revoke(
    institutionId: string,
    invitationId: string,
    actor: StaffActor,
    actingAs?: TenantActingMember,
  ): Promise<{ person: InstitutionPersonView }> {
    const repo = this.deps.tenant(institutionId, actingAs)
    const log = { institutionId, invitationId, actorId: actor.id }
    for (let attempt = 0; attempt < REVOKE_ATTEMPTS; attempt++) {
      const current = await this.invitation(repo, invitationId)
      if (current.status === 'revoked' || current.status === 'ended') {
        // Revisão da E6: a repetição de uma retirada que falhou depois de gravar fecha a licença
        // de novo (repetir não muda nada no Members).
        if (current.status === 'ended')
          await this.staffLeft(repo, institutionId, current.acceptedUserId)
        await this.deps.identity.synchronizeEntity('invitation', invitationId)
        return { person: personView(current, this.clock()) }
      }
      const marked =
        current.status === 'pending'
          ? await repo.revokeInvitation(invitationId)
          : await repo.markEnded(invitationId, this.clock())
      if (!marked) continue
      // E6: a licença segue a retirada gravada, antes da sincronização com o Auth (que pode falhar;
      // a repetição cai no ramo de cima).
      if (current.status !== 'pending')
        await this.staffLeft(repo, institutionId, marked.acceptedUserId)
      await this.deps.identity.synchronizeEntity('invitation', invitationId)
      this.deps.logger.info(
        current.status === 'pending'
          ? 'institutions.invitation.revoked'
          : 'institutions.person.ended',
        log,
      )
      return { person: personView(marked, this.clock()) }
    }
    throw new InvitationUnavailableError('O convite mudou durante a retirada. Tente novamente.')
  }

  /** A página pública do convite: nunca o e-mail inteiro nem ids. */
  async publicView(token: string): Promise<InvitationPublicView> {
    const found = TOKEN_PATTERN.test(token)
      ? await this.deps.lookup.findByTokenHash(hashInvitationToken(token))
      : null
    if (!found) throw new InvitationNotFoundError()
    const state = publicState(found.invitation, found.institution.status, this.clock())
    // E1: o convite pendente de clínica, parceira ou profissional não vale mais.
    const school =
      isCreatableInstitutionKind(found.institution.kind) && isSchoolStaffRole(found.invitation.role)
    return {
      institutionName: found.institution.name,
      institutionKind: found.institution.kind,
      role: found.invitation.role,
      emailHint: emailHint(found.invitation),
      // `unavailable` diz que a instituição está pausada; aqui o convite simplesmente não vale mais.
      state: !school && (state === 'valid' || state === 'expired') ? 'ended' : state,
      // E2 (G1): "Escola Ipê Amarelo · Unidade Centro".
      unitName: found.institution.unitName,
      // A2 (G1): "Vale até 18 de dezembro de 2026".
      expiresAt: found.invitation.expiresAt,
    }
  }

  /** Prepara sem autoridade, confirma a fonte sob lock e só retorna sucesso após recibo ativo. */
  async accept(token: string, account: InviteeAccount): Promise<InvitationAcceptedView> {
    const tokenHash = TOKEN_PATTERN.test(token) ? hashInvitationToken(token) : null
    const found = tokenHash ? await this.deps.lookup.findByTokenHash(tokenHash) : null
    if (!found || !tokenHash) throw new InvitationNotFoundError()
    const { invitation, institution } = found
    const accepted: InvitationAcceptedView = {
      institutionId: institution.id,
      institutionName: institution.name,
      // A tela do aceite decide por ele se mostra "Abrir a área da instituição" (revisão do lote 19).
      institutionKind: institution.kind,
      role: invitation.role,
    }
    if (invitation.status === 'accepted' && invitation.acceptedUserId === account.userId) {
      await this.deps.identity.synchronizeEntity('invitation', invitation.id)
      const current = await this.deps.tenant(institution.id).findInvitation(invitation.id)
      if (current?.status !== 'accepted' || current.acceptedUserId !== account.userId)
        throw new InvitationUnavailableError()
      await this.staffJoined(institution, account.userId)
      return accepted
    }
    if (invitation.status !== 'pending') throw new InvitationUnavailableError()
    this.assertReceiving(institution)
    this.assertSchoolInvitation(institution, invitation)
    if (isInvitationExpired(invitation, this.clock())) throw new InvitationExpiredError()
    // O mesmo aparo, minúsculas e NFC do e-mail guardado no convite.
    if (normalizeInvitationEmail(account.email) !== invitation.email) {
      throw new InvitationEmailMismatchError(emailHint(invitation))
    }

    const intent = await this.deps.identity.begin({
      sourceRef: institutionIdentitySourceRef('invitation', invitation.id, account.userId),
      entityKind: 'invitation',
      entityId: invitation.id,
      scope: {
        subjectId: account.userId,
        subjectKind: 'account',
        institutionId: institution.id,
        institutionKind: institution.kind,
        role: invitation.role,
        grade: null,
      },
      payload: {
        kind: 'invitation',
        tokenHash,
        userId: account.userId,
        name: account.name,
        expiresAt: invitation.expiresAt,
      },
    })
    if (!intent) throw new InvitationUnavailableError()
    const settled = await this.deps.identity.synchronize(intent.sourceRef)
    const current = await this.deps.tenant(institution.id).findInvitation(invitation.id)
    if (
      settled?.state === 'active' &&
      current?.status === 'accepted' &&
      current.acceptedUserId === account.userId
    ) {
      await this.staffJoined(institution, account.userId)
      return accepted
    }
    throw new InvitationUnavailableError()
  }

  /**
   * E6: a Jornada do professor no Members, depois do aceite (repetir não muda nada). A licença só
   * abre com um contrato em vigor (o `SchoolLicenseSyncService` confere).
   */
  private async staffJoined(institution: { id: string; kind: string }, userId: string) {
    if (institution.kind === 'escola')
      await this.deps.licenses?.staffChanged(institution.id, userId, true)
  }

  /**
   * E6: quem sai da escola perde a Jornada do professor, se não tem outro convite aceito nela.
   * Revisão: lê os convites direto no repositório, sem sincronizar cada um com o Auth (uma falha lá
   * lançava depois de a retirada ficar gravada, e a licença não fechava).
   */
  private async staffLeft(
    repo: TenantInstitutionRepository,
    institutionId: string,
    userId: string | null,
  ) {
    if (!userId || !this.deps.licenses) return
    if ((await repo.institution())?.kind !== 'escola') return
    const still = (await repo.invitations()).some(
      (invitation) => invitation.status === 'accepted' && invitation.acceptedUserId === userId,
    )
    if (!still) await this.deps.licenses.staffChanged(institutionId, userId, false)
  }
}
