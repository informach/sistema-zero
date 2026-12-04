import { DomainError } from '@sistemazero/core/errors'
import {
  ADULT_NICKNAME_ISSUES,
  adultNicknameIssue,
  FAMILY_ADULT_CAPACITY,
  FAMILY_ADULT_INVITATION_TTL_DAYS,
  familyReplacementAvailableAt,
} from '@sistemazero/core/family-membership'

/**
 * Regras PURAS da pertença adulta à família (proposta Família, 03/12/2026). O repositório lê os
 * fatos atuais sob trava e pergunta aqui; nada disto cria guarda de criança.
 */

export type FamilyInvitationFacts = Readonly<{
  now: Date
  /** O ator é o responsável principal ativo da família, com `manage_family`. */
  actorIsPrincipal: boolean
  issuerEmail: string
  recipientEmail: string
  /** Adultos com pertença vigente (o principal incluído). */
  activeAdults: number
  /** O e-mail convidado já é de um adulto com pertença vigente nesta família. */
  recipientIsMember: boolean
  /** Convite pendente AINDA válido (o vencido é marcado `expired` antes desta pergunta). */
  pendingInvitation: boolean
  /** Última saída comum, sem análise da equipe. */
  lastOrdinaryExitAt: Date | null
}>

export type FamilyInvitationRefusal =
  | 'not_principal'
  | 'self'
  | 'already_member'
  | 'capacity'
  | 'pending_exists'
  | 'cooldown'

export function decideFamilyAdultInvitation(
  facts: FamilyInvitationFacts,
): { ok: true; expiresAt: Date } | { ok: false; reason: FamilyInvitationRefusal } {
  if (!facts.actorIsPrincipal) return { ok: false, reason: 'not_principal' }
  if (facts.issuerEmail === facts.recipientEmail) return { ok: false, reason: 'self' }
  if (facts.recipientIsMember) return { ok: false, reason: 'already_member' }
  if (facts.activeAdults >= FAMILY_ADULT_CAPACITY) return { ok: false, reason: 'capacity' }
  if (facts.pendingInvitation) return { ok: false, reason: 'pending_exists' }
  const availableAt = familyReplacementAvailableAt(facts.lastOrdinaryExitAt)
  if (availableAt && availableAt > facts.now) return { ok: false, reason: 'cooldown' }
  return {
    ok: true,
    expiresAt: new Date(facts.now.getTime() + FAMILY_ADULT_INVITATION_TTL_DAYS * 86_400_000),
  }
}

export type FamilyAcceptanceFacts = Readonly<{
  now: Date
  invitation: Readonly<{ state: string; expiresAt: Date; recipientEmail: string }>
  accepterEmail: string
  familyActive: boolean
  activeAdults: number
  accepterIsMember: boolean
}>

/**
 * O convite só vale na conta do e-mail convidado (conta existente é vinculada, não duplicada),
 * pendente, no prazo, com a família ativa e com lugar. Qualquer outra situação é "indisponível",
 * sem dizer qual: o convite não confirma a existência de uma família para quem não é o convidado.
 */
export function decideFamilyAdultAcceptance(
  facts: FamilyAcceptanceFacts,
): 'accept' | 'already_member' | 'unavailable' {
  if (facts.invitation.recipientEmail !== facts.accepterEmail) return 'unavailable'
  if (facts.invitation.state === 'accepted' && facts.accepterIsMember) return 'already_member'
  if (facts.invitation.state !== 'pending' || facts.invitation.expiresAt <= facts.now)
    return 'unavailable'
  if (!facts.familyActive) return 'unavailable'
  if (facts.accepterIsMember) return 'already_member'
  if (facts.activeAdults >= FAMILY_ADULT_CAPACITY) return 'unavailable'
  return 'accept'
}

/** Quem pode tirar quem: o principal tira o outro adulto; o outro adulto sai sozinho. */
export function decideFamilyExit(
  input: Readonly<{
    actorUserId: string
    targetUserId: string
    principalUserId: string | null
    targetIsMember: boolean
  }>,
): { ok: true; kind: 'left' | 'removed' } | { ok: false; reason: 'not_found' | 'principal' } {
  if (!input.targetIsMember) return { ok: false, reason: 'not_found' }
  // O principal não sai por aqui: a responsabilidade da família precisa de transferência.
  if (input.targetUserId === input.principalUserId) return { ok: false, reason: 'principal' }
  if (input.actorUserId === input.targetUserId) return { ok: true, kind: 'left' }
  if (input.actorUserId === input.principalUserId) return { ok: true, kind: 'removed' }
  return { ok: false, reason: 'not_found' }
}

export class FamilyInvitationRefusedError extends DomainError {
  readonly code = 'FAMILY_INVITATION_REFUSED'
  constructor(readonly reason: FamilyInvitationRefusal) {
    super(FAMILY_INVITATION_REFUSAL_MESSAGES[reason])
  }
}

export const FAMILY_INVITATION_REFUSAL_MESSAGES: Readonly<Record<FamilyInvitationRefusal, string>> =
  {
    not_principal: 'Só o responsável principal da família pode convidar outro adulto.',
    self: 'Use o e-mail da outra pessoa.',
    already_member: 'Esta pessoa já participa da família.',
    capacity: 'A família já tem os dois adultos do pacote.',
    pending_exists: 'Já existe um convite aguardando resposta. Cancele-o para enviar outro.',
    cooldown:
      'Depois que um adulto sai, um novo convite comum fica disponível em 30 dias. Em casos de falecimento, segurança ou mudança de responsabilidade, fale com a nossa equipe.',
  }

export class FamilyInvitationUnavailableError extends DomainError {
  readonly code = 'FAMILY_INVITATION_UNAVAILABLE'
  constructor() {
    super('Este convite não está disponível para esta conta.')
  }
}

export class FamilyMembershipNotFoundError extends DomainError {
  readonly code = 'FAMILY_MEMBERSHIP_NOT_FOUND'
  constructor() {
    super('Família não encontrada para esta conta.')
  }
}

export class FamilyPrincipalExitError extends DomainError {
  readonly code = 'FAMILY_PRINCIPAL_EXIT'
  constructor() {
    super('O responsável principal não sai da família por aqui. Fale com a nossa equipe.')
  }
}

export class AdultNicknameRefusedError extends DomainError {
  readonly code = 'ADULT_NICKNAME_REFUSED'
  constructor(message: string) {
    super(message)
  }
}

export class AdultPublicIdentityConflictError extends DomainError {
  readonly code = 'ADULT_PUBLIC_IDENTITY_CONFLICT'
  constructor() {
    super('O apelido foi alterado em outra tela. Atualize para continuar.')
  }
}

/** A régua do apelido com os dados privados do dono, que só o Auth conhece. */
export function assertAdultNickname(
  nickname: string,
  owner: Readonly<{ email: string; firstName: string; lastName: string }>,
): void {
  const issue = adultNicknameIssue(nickname, owner)
  if (issue) throw new AdultNicknameRefusedError(ADULT_NICKNAME_ISSUES[issue])
}
