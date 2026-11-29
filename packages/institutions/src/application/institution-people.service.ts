import { createHash, randomBytes } from 'node:crypto'
import {
  INSTITUTION_INVITATION_TTL_DAYS,
  INSTITUTION_STAFF_ROLE_LABELS,
  type InstitutionPersonView,
  type InstitutionView,
  type InvitationAcceptedView,
  type InvitationPublicView,
  institutionReceivesPeople,
  isInstitutionStaffRole,
  normalizeInvitationEmail,
  staffRolesFor,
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
  savedLinkFrom,
  UpstreamUnavailableError,
} from '../domain/invitation'

/** Template do Messaging (contrato de variáveis: `instituicao`, `papel`, `link`). */
export const STAFF_INVITE_TEMPLATE = 'institutions-staff-invite'
const DAY_MS = 86_400_000
/** O token do e-mail: 32 bytes aleatórios em base64url (43 caracteres, sem preenchimento). */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/
/** Quantas vezes o retirar relê o convite quando outro pedido o mudou no meio. */
const REVOKE_ATTEMPTS = 3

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
  /** O espaço de UMA instituição (`withInstitution`): o convite de outra é invisível. */
  tenant: (institutionId: string) => TenantInstitutionRepository
  /** Achar o convite pelo token, em qualquer instituição (`withStaff`). */
  lookup: InvitationLookupRepository
  gateway: InstitutionsGateway
  /** Base da comunidade adulta (link do e-mail). Sem ela, o convite é criado sem e-mail. */
  communityUrl: string | null
  logger: Logger
  clock?: () => Date
  newToken?: () => string
}

/**
 * Pessoas da instituição: convidar, reenviar, cancelar ou retirar (equipe do Sistema Zero) e a
 * consulta pública e o aceite (quem foi convidado). ⚠️ Nenhuma chamada HTTP acontece dentro de uma
 * transação do banco: cada passo do repositório é uma transação curta, e o auth e o Messaging são
 * chamados entre elas.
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
   * Encerra o vínculo no auth; 404 (já não existe, a conta foi apagada) também serve. Falha → 502
   * e nada é marcado (dá para repetir).
   */
  private async endLinkOrFail(linkId: string, log: Record<string, unknown>): Promise<void> {
    const ended = await this.deps.gateway.endLink(linkId)
    if (isSuccess(ended) || ended.status === 404) return
    this.deps.logger.warn('institutions.person.end_link_failed', { ...log, status: ended.status })
    throw new UpstreamUnavailableError(
      'Não foi possível retirar a pessoa agora. Tente de novo em instantes.',
    )
  }

  /** Encerra sem derrubar o pedido: a falha vira erro no log (vínculo órfão para conferir). */
  private async endLinkQuietly(linkId: string, log: Record<string, unknown>): Promise<void> {
    const ended = await this.deps.gateway.endLink(linkId)
    if (isSuccess(ended) || ended.status === 404) return
    this.deps.logger.error('institutions.invitation.orphan_link', {
      ...log,
      authLinkId: linkId,
      status: ended.status,
    })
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

  /** Manda o e-mail do convite. Falha nunca desfaz o convite: devolve `false`. */
  private async sendInvite(
    institution: InstitutionView,
    invitation: InvitationRecord,
    token: string,
    tokenHash: string,
  ): Promise<boolean> {
    const base = this.deps.communityUrl?.replace(/\/+$/, '')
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
    const now = this.clock()
    return (await repo.invitations()).map((invitation) => personView(invitation, now))
  }

  async invite(
    institutionId: string,
    input: { email: string; role: string },
    actor: StaffActor,
  ): Promise<{ person: InstitutionPersonView; emailSent: boolean }> {
    const email = normalizeInvitationEmail(input.email)
    if (!email) throw new InstitutionValidationError('E-mail inválido.')
    const repo = this.deps.tenant(institutionId)
    const institution = await this.institution(repo)
    this.assertReceiving(institution)
    const role = input.role
    if (!isInstitutionStaffRole(role) || !staffRolesFor(institution.kind).includes(role)) {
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
  ): Promise<{ person: InstitutionPersonView; emailSent: boolean }> {
    const repo = this.deps.tenant(institutionId)
    const institution = await this.institution(repo)
    this.assertReceiving(institution)
    const current = await this.invitation(repo, invitationId)
    const notPending = 'Só dá para reenviar um convite que ainda não foi aceito nem cancelado.'
    if (current.status !== 'pending') throw new InvitationUnavailableError(notPending)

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
    const emailSent = await this.sendInvite(institution, renewed, token, tokenHash)
    return { person: personView(renewed, now), emailSent }
  }

  /**
   * Cancela o convite pendente (ou vencido) ou retira a pessoa ativa, registrando quem fez. Retirar
   * encerra o vínculo no auth ANTES de marcar o convite (se o auth falhar, a pessoa continua ativa e
   * dá para repetir), MENOS quando outro convite aceito da mesma instituição usa o mesmo vínculo (a
   * mesma conta aceitou dois convites de e-mails diferentes com o mesmo papel): aí o vínculo fica e
   * só o convite vira retirado. Repetir é idempotente. Se outro pedido mudar o convite no meio (um
   * aceite enquanto se cancela), relê e trata o estado novo. Vale também com a instituição pausada
   * ou encerrada (tirar alguém nunca é bloqueado).
   */
  async revoke(
    institutionId: string,
    invitationId: string,
    actor: StaffActor,
  ): Promise<{ person: InstitutionPersonView }> {
    const repo = this.deps.tenant(institutionId)
    const log = { institutionId, invitationId, actorId: actor.id }
    for (let attempt = 0; attempt < REVOKE_ATTEMPTS; attempt++) {
      const current = await this.invitation(repo, invitationId)
      if (current.status === 'revoked' || current.status === 'ended') {
        return { person: personView(current, this.clock()) }
      }
      if (current.status === 'pending') {
        const revoked = await repo.revokeInvitation(invitationId)
        if (revoked) {
          this.deps.logger.info('institutions.invitation.revoked', log)
          return { person: personView(revoked, this.clock()) }
        }
        continue
      }
      // Aceito (o CHECK do banco garante o id do vínculo no aceito).
      const linkId = current.authLinkId
      if (!linkId) throw new Error('Convite aceito sem o vínculo do auth')
      const shared = await repo.otherAcceptedWithLink(linkId, invitationId)
      if (!shared) await this.endLinkOrFail(linkId, log)
      const marked = await repo.markEnded(invitationId, this.clock())
      if (!marked) continue
      // Os dois convites que dividem o vínculo retirados ao mesmo tempo: cada um viu o outro ainda
      // aceito e deixou o vínculo; quem marca por último confere de novo e encerra.
      if (shared && !(await repo.otherAcceptedWithLink(linkId, invitationId))) {
        await this.endLinkQuietly(linkId, log)
      }
      this.deps.logger.info('institutions.person.ended', { ...log, sharedLink: shared })
      return { person: personView(marked, this.clock()) }
    }
    return { person: personView(await this.invitation(repo, invitationId), this.clock()) }
  }

  /** A página pública do convite: nunca o e-mail inteiro nem ids. */
  async publicView(token: string): Promise<InvitationPublicView> {
    const found = TOKEN_PATTERN.test(token)
      ? await this.deps.lookup.findByTokenHash(hashInvitationToken(token))
      : null
    if (!found) throw new InvitationNotFoundError()
    return {
      institutionName: found.institution.name,
      institutionKind: found.institution.kind,
      role: found.invitation.role,
      emailHint: emailHint(found.invitation),
      state: publicState(found.invitation, found.institution.status, this.clock()),
    }
  }

  /**
   * Aceite: lê e valida o convite, grava o vínculo no auth (fora de qualquer transação) e só então
   * marca o convite como aceito, com o token ainda igual e o estado ainda pendente. Na corrida de
   * dois aceites, o segundo não grava de novo (o vínculo no auth é idempotente) e responde como o
   * primeiro se a conta for a mesma. Se o convite mudou no meio (cancelado ou reenviado), o vínculo
   * é encerrado só se ESTE aceite o criou (o auth responde `created`): o vínculo que já existia
   * pode ser de outro convite aceito da mesma conta.
   */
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
      return accepted
    }
    if (invitation.status !== 'pending') throw new InvitationUnavailableError()
    this.assertReceiving(institution)
    if (isInvitationExpired(invitation, this.clock())) throw new InvitationExpiredError()
    // O mesmo aparo, minúsculas e NFC do e-mail guardado no convite.
    if (normalizeInvitationEmail(account.email) !== invitation.email) {
      throw new InvitationEmailMismatchError(emailHint(invitation))
    }

    const saved = await this.deps.gateway.saveStaffLink({
      userId: account.userId,
      institutionId: institution.id,
      institutionKind: institution.kind,
      role: invitation.role,
    })
    const link = savedLinkFrom(saved)
    if (!link) {
      this.deps.logger.warn('institutions.invitation.link_failed', {
        institutionId: institution.id,
        invitationId: invitation.id,
        status: saved.status,
      })
      throw new UpstreamUnavailableError(
        'Não foi possível aceitar o convite agora. Tente de novo em instantes.',
      )
    }

    const repo = this.deps.tenant(institution.id)
    const log = { institutionId: institution.id, invitationId: invitation.id }
    const marked = await repo.markAccepted(invitation.id, tokenHash, {
      userId: account.userId,
      name: account.name,
      authLinkId: link.id,
      acceptedAt: this.clock(),
    })
    if (marked) {
      this.deps.logger.info('institutions.invitation.accepted', {
        ...log,
        userId: account.userId,
        role: invitation.role,
        linkCreated: link.created,
      })
      return accepted
    }
    const now = await repo.findInvitation(invitation.id)
    if (now?.status === 'accepted' && now.acceptedUserId === account.userId) return accepted
    // O convite mudou no meio: o vínculo criado agora não pode ficar valendo. O que já existia
    // (atualizado, `created: false`) é de outro convite aceito da mesma conta e fica.
    if (link.created) await this.endLinkQuietly(link.id, log)
    throw new InvitationUnavailableError()
  }
}
