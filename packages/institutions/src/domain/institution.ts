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

export interface InvitationRecord {
  id: string
  institutionId: string
  email: string
  role: InstitutionStaffRole
  status: 'pending' | 'accepted' | 'revoked'
  createdAt: string
  expiresAt: string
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
  invitations(): Promise<InvitationRecord[]>
  staffEntries(): Promise<InstitutionStaffEntryView[]>
  createInvitation(input: NewInvitation): Promise<InvitationRecord>
  revokeInvitation(invitationId: string): Promise<boolean>
}
