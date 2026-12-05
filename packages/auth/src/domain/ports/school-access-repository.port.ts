import type { SchoolProfileLink, SchoolTicketRedemptionMode } from '@sistemazero/core/institutions'
import type { SchoolSessionClaim } from '@sistemazero/core/security'

// E5 (Sistema Zero Escola): a persistência do acesso da escola. Toda decisão de segurança (código,
// prazo, uso único, escola do tablet, crachá em uso, perfil de agora) é refeita no banco, dentro da
// transação que grava. O repositório nunca recebe nem devolve um código em claro: só o hash.

export type SchoolLearnerProfileOutcome = {
  outcome: 'created' | 'existing'
  link: SchoolProfileLink
}

/** O nome e o nascimento de agora no cadastro da escola (o perfil provisório acompanha). */
export interface SchoolLearnerData {
  fullName: string
  birthDate: string
  requestHash: string
}

export interface SchoolTicketIssueItem extends SchoolLearnerData {
  registrationId: string
  className: string
  codeHash: string
}

export type SchoolTicketIssueOutcome =
  | { registrationId: string; outcome: 'issued'; expiresAt: Date }
  | { registrationId: string; outcome: 'redeemed' | 'no_profile' }

export interface SchoolBadgeIssueItem {
  registrationId: string
  className: string
  nickname: string
  badgeId: string
  codeHash: string
  qrHash: string
}

export type SchoolBadgeIssueOutcome =
  | { registrationId: string; outcome: 'issued'; badgeId: string }
  | { registrationId: string; outcome: 'no_profile' }

export interface SchoolDeviceRecord {
  id: string
  institutionId: string
  institutionName: string
  label: string
  location: string | null
  createdAt: Date
  expiresAt: Date
  lastEntryAt: Date | null
  lastClassName: string | null
  revokedAt: Date | null
}

/** O que o tablet mostra no "É você?": o apelido (nunca o nome completo), a turma e a escola. */
export interface SchoolBadgePreview {
  badgeId: string
  profileId: string
  nickname: string
  className: string
  institutionName: string
}

export type SchoolBadgeSecret = { kind: 'code' | 'qr'; hash: string }

export interface SchoolSessionOpened {
  sessionId: string
  badge: SchoolBadgePreview
  device: SchoolDeviceRecord
  idleExpiresAt: Date
  expiresAt: Date
}

export interface SchoolTicketFound {
  ticketId: string
  institutionId: string
  registrationId: string
  fullName: string
  className: string
  institutionName: string
  expiresAt: Date
}

export type SchoolTicketCheckOutcome =
  | ({ outcome: 'ok' } & SchoolTicketFound)
  | {
      outcome: 'redeemed'
      mode: SchoolTicketRedemptionMode
      profileId: string
      institutionName: string
      className: string
    }
  | { outcome: 'invalid' | 'locked' | 'used' }

export interface SchoolTicketRedeemInput {
  codeHash: string
  birthDate: string
  actorId: string
  mode: SchoolTicketRedemptionMode
  /** O perfil da família que segue (só em `link_existing`). */
  targetProfileId: string | null
  /** Até quando vale a autorização do adulto sobre o perfil escolhido (lida antes, até 2 s). */
  validUntil: Date
  now: Date
}

export type SchoolTicketRedeemOutcome =
  | {
      outcome: 'redeemed'
      mode: SchoolTicketRedemptionMode
      profileId: string
      institutionId: string
      registrationId: string
      replay: boolean
    }
  | { outcome: 'invalid' | 'locked' | 'used' | 'link_conflict' | 'link_unavailable' }

export interface SchoolAccessRepository {
  ensureLearnerProfile(input: {
    institutionId: string
    registrationId: string
    fullName: string
    birthDate: string
    requestHash: string
    now: Date
  }): Promise<SchoolLearnerProfileOutcome>
  resolveByRegistrations(
    institutionId: string,
    registrationIds: readonly string[],
  ): Promise<SchoolProfileLink[]>
  resolveByProfile(profileId: string, institutionId?: string): Promise<SchoolProfileLink[]>
  issueTickets(input: {
    institutionId: string
    institutionName: string
    issuedBy: string
    items: readonly SchoolTicketIssueItem[]
    expiresAt: Date
    now: Date
  }): Promise<SchoolTicketIssueOutcome[]>
  issueBadges(input: {
    institutionId: string
    institutionName: string
    issuedBy: string
    validUntil: Date
    items: readonly SchoolBadgeIssueItem[]
    now: Date
  }): Promise<SchoolBadgeIssueOutcome[]>
  revokeLearner(input: { institutionId: string; registrationId: string; now: Date }): Promise<void>
  createDeviceCode(input: {
    id: string
    institutionId: string
    institutionName: string
    codeHash: string
    label: string
    location: string | null
    createdBy: string
    expiresAt: Date
    now: Date
  }): Promise<void>
  listDevices(institutionId: string): Promise<SchoolDeviceRecord[]>
  revokeDevice(input: {
    institutionId: string
    deviceId: string
    revokedBy: string
    now: Date
  }): Promise<boolean>
  registerDevice(input: {
    codeHash: string
    deviceId: string
    tokenHash: string
    expiresAt: Date
    now: Date
  }): Promise<SchoolDeviceRecord | null>
  findDevice(tokenHash: string, now: Date): Promise<SchoolDeviceRecord | null>
  disconnectDevice(tokenHash: string, now: Date): Promise<void>
  findBadge(input: {
    institutionId: string
    secret: SchoolBadgeSecret
    now: Date
  }): Promise<SchoolBadgePreview | null>
  openSession(input: {
    deviceTokenHash: string
    secret: SchoolBadgeSecret
    sessionId: string
    idleExpiresAt: Date
    expiresAt: Date
    now: Date
  }): Promise<SchoolSessionOpened | null>
  renewSession(input: {
    claim: SchoolSessionClaim
    profileId: string
    deviceTokenHash: string
    idleMs: number
    now: Date
  }): Promise<{ idleExpiresAt: Date; expiresAt: Date; nickname: string } | null>
  endSessionOfDevice(deviceTokenHash: string, now: Date): Promise<void>
  validateSession(claim: SchoolSessionClaim, profileId: string, now: Date): Promise<boolean>
  checkTicket(input: {
    codeHash: string
    birthDate: string
    actorId: string
    now: Date
  }): Promise<SchoolTicketCheckOutcome>
  redeemTicket(input: SchoolTicketRedeemInput): Promise<SchoolTicketRedeemOutcome>
  takeAttempt(keyHash: string, now: Date): Promise<boolean>
  attemptsExhausted(keyHash: string, now: Date): Promise<boolean>
  deleteExpired(before: Date): Promise<{ codes: number; sessions: number }>
}
