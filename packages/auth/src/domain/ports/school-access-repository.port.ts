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
  /**
   * A autorização do adulto sobre o perfil escolhido ainda vale? Conferida no fim do SQL (falsa:
   * nada fica gravado). Só em `link_existing`; `null` em `take_provisional`, que não escolhe perfil.
   */
  authorizationCurrent: (() => boolean) | null
  /**
   * Revisão final: o provisório já tem trabalho da escola? Perguntado dentro da transação, com o
   * aluno e o bilhete travados, só em `link_existing` (verdadeiro: nada muda e o resgate recusa).
   * `null` em `take_provisional`, que leva o trabalho junto. Ausente no ligar: recusa.
   */
  provisionalHasWork: ((profileId: string) => Promise<boolean>) | null
  now: Date
}

/** Uma tentativa reservada: a chave e a janela em que ela foi contada (para devolver nela). */
export interface SchoolAttemptSlot {
  keyHash: string
  resetsAt: Date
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
  | {
      outcome: 'invalid' | 'locked' | 'used' | 'link_conflict' | 'link_unavailable'
    }
  | {
      outcome: 'provisional_has_work'
      /**
       * Lote M: o bilhete aberto (o código e o nascimento já conferidos), para a junção com a
       * prévia começar fora da transação do resgate. Sem ele, o resgate só recusa.
       */
      ticketId?: string
    }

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
  /**
   * Multiplayer na escola (23/12/2026): a sessão do crachá pelo id, a escola e o perfil (o serviço
   * de salas guarda só esses). Aberta com as MESMAS regras da borda (`validateSession`): no prazo,
   * sem ficar parada, o tablet e o crachá em uso, o aluno ainda matriculado. `endsAt` é o teto da
   * sessão (o tempo do tablet); `null` quando não está aberta.
   */
  schoolPlaySession(
    input: { institutionId: string; profileId: string; sessionId: string },
    now: Date,
  ): Promise<{ endsAt: Date } | null>
  checkTicket(input: {
    codeHash: string
    birthDate: string
    actorId: string
    now: Date
  }): Promise<SchoolTicketCheckOutcome>
  redeemTicket(input: SchoolTicketRedeemInput): Promise<SchoolTicketRedeemOutcome>
  /**
   * Conta uma tentativa e lê o total numa instrução só (atômico entre pedidos ao mesmo tempo).
   * `null` = acima do limite da janela: nada é conferido.
   */
  reserveAttempt(keyHash: string, now: Date): Promise<SchoolAttemptSlot | null>
  /** Devolve a tentativa reservada (a conferência não foi um código errado), na mesma janela. */
  releaseAttempt(slot: SchoolAttemptSlot): Promise<void>
  /**
   * Os códigos de tablet vencidos, as sessões que acabaram antes de `before` e a purga dos alunos
   * cuja matrícula acabou antes de `learnersEndedBefore` (o provisório sem conta perde o nome e o
   * nascimento; os bilhetes, os crachás e as sessões dele saem).
   */
  deleteExpired(
    before: Date,
    learnersEndedBefore: Date,
    now: Date,
  ): Promise<{ codes: number; sessions: number; learners: number }>
}
