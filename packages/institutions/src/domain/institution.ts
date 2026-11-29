import type {
  InstitutionCodeView,
  InstitutionContractMode,
  InstitutionDetailView,
  InstitutionKind,
  InstitutionStaffEntryView,
  InstitutionStaffRole,
  InstitutionStatus,
  InstitutionView,
} from '@sistemazero/core/institutions'

export class InstitutionValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'InstitutionValidationError'
  }
}

export class InstitutionNotFoundError extends Error {
  constructor() {
    super('Instituição não encontrada')
    this.name = 'InstitutionNotFoundError'
  }
}

export class InstitutionCodeTakenError extends Error {
  constructor() {
    super('Este código já está em uso. Escolha outro.')
    this.name = 'InstitutionCodeTakenError'
  }
}

/** Quem da equipe do Sistema Zero fez a ação (dos cabeçalhos do gateway). */
export interface StaffActor {
  id: string
  name: string | null
}

export interface NewInstitution {
  kind: InstitutionKind
  name: string
  slug: string
  contractModes: InstitutionContractMode[]
  document: string | null
  createdBy: string
  /**
   * Lote 17: o interruptor do mural na criação (`institutionMuralDefaultOn(kind)`, que o serviço
   * passa). Ausente, o repositório usa a mesma régua.
   */
  muralOn?: boolean
}

export interface InstitutionPatch {
  name?: string
  status?: InstitutionStatus
  contractModes?: InstitutionContractMode[]
}

export interface NewInvitation {
  email: string
  role: InstitutionStaffRole
  tokenHash: string
  invitedBy: string
  expiresAt: Date
}

/** Estado do convite no banco (o vencido é `pending` com o prazo no passado). */
export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'ended'

export interface InvitationRecord {
  id: string
  institutionId: string
  email: string
  role: InstitutionStaffRole
  status: InvitationStatus
  createdAt: string
  expiresAt: string
  acceptedAt: string | null
  acceptedUserId: string | null
  /** O nome da conta no aceite. */
  acceptedName: string | null
  /** O vínculo gravado no auth no aceite (encerrado ao retirar a pessoa). */
  authLinkId: string | null
  endedAt: string | null
}

/** O que o aceite grava no convite, depois de o vínculo existir no auth. */
export interface InvitationAcceptance {
  userId: string
  name: string | null
  authLinkId: string
  acceptedAt: Date
}

/** O convite achado pelo token, com a instituição dele (consulta pública e aceite). */
export interface InvitationWithInstitution {
  invitation: InvitationRecord
  institution: { id: string; name: string; kind: InstitutionKind; status: InstitutionStatus }
}

/** Um convite ABERTO (pendente ou aceito) para o mesmo e-mail já existe na instituição. */
export class InvitationConflictError extends Error {
  constructor() {
    super('Já existe um convite aberto para este e-mail nesta instituição')
    this.name = 'InvitationConflictError'
  }
}

/** A porta da equipe (Admin): vê todas as instituições. */
export interface StaffInstitutionRepository {
  /** Grava; `null` quando o slug já existe (quem chama tenta outro). */
  createInstitution(input: NewInstitution): Promise<InstitutionView | null>
  listInstitutions(filter: { kind?: InstitutionKind }): Promise<InstitutionView[]>
  findInstitution(id: string): Promise<InstitutionDetailView | null>
  updateInstitution(id: string, patch: InstitutionPatch): Promise<InstitutionView | null>
  /** `null` quando a instituição não existe; lança `InstitutionCodeTakenError` no código repetido. */
  createCode(
    institutionId: string,
    code: string,
    createdBy: string,
  ): Promise<InstitutionCodeView | null>
  /** `null` quando a instituição não existe. */
  recordStaffEntry(
    institutionId: string,
    actor: StaffActor,
    reason: string,
  ): Promise<InstitutionStaffEntryView | null>
  countByStatus(): Promise<Record<string, number>>
}

/**
 * A porta do espaço de UMA instituição. Toda chamada roda no papel do banco que só enxerga as
 * linhas dela (`withInstitution`): não existe parâmetro de outra instituição para esquecer.
 */
export interface TenantInstitutionRepository {
  readonly institutionId: string
  institution(): Promise<InstitutionView | null>
  codes(): Promise<InstitutionCodeView[]>
  /** Os convites da instituição, mais novos primeiro. */
  invitations(): Promise<InvitationRecord[]>
  staffEntries(): Promise<InstitutionStaffEntryView[]>
  /** `null` quando o convite não existe NESTA instituição (o de outra é invisível). */
  findInvitation(invitationId: string): Promise<InvitationRecord | null>
  /** O convite aberto (pendente, mesmo vencido, ou aceito) deste e-mail, se houver. */
  openInvitationFor(email: string): Promise<InvitationRecord | null>
  /** Lança `InvitationConflictError` quando já há um convite aberto para o e-mail. */
  createInvitation(input: NewInvitation): Promise<InvitationRecord>
  /** Token e prazo novos, só no pendente (o token antigo para de valer). */
  renewInvitation(
    invitationId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<InvitationRecord | null>
  /** Pendente → cancelado. `null` quando não estava pendente (ou não é desta instituição). */
  revokeInvitation(invitationId: string): Promise<InvitationRecord | null>
  /**
   * Pendente → aceito, só se o token ainda for o mesmo. `null` quando outro pedido mudou o convite
   * antes (outro aceite, cancelamento ou reenvio): quem chama não grava de novo.
   */
  markAccepted(
    invitationId: string,
    tokenHash: string,
    acceptance: InvitationAcceptance,
  ): Promise<InvitationRecord | null>
  /** Aceito → retirado. `null` quando não estava aceito. */
  markEnded(invitationId: string, endedAt: Date): Promise<InvitationRecord | null>
  /**
   * Outro convite ACEITO desta instituição usa o mesmo vínculo do auth? (A mesma conta pode ter
   * aceitado dois convites de e-mails diferentes com o mesmo papel: o auth guarda um vínculo só.)
   */
  otherAcceptedWithLink(authLinkId: string, exceptInvitationId: string): Promise<boolean>
}

/**
 * A porta do próprio serviço para achar um convite pelo token, em qualquer instituição (papel da
 * equipe no banco): é o que a página pública e o aceite usam antes de saber de que instituição ele é.
 */
export interface InvitationLookupRepository {
  findByTokenHash(tokenHash: string): Promise<InvitationWithInstitution | null>
}
