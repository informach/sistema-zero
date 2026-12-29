import type {
  InstitutionContractMode,
  InstitutionEnrollmentEndedBy,
  InstitutionEnrollmentStatus,
  InstitutionGrade,
  InstitutionKind,
  InstitutionStatus,
} from '@sistemazero/core/institutions'

// A inscrição da família na instituição (Famílias e Escolas, lote 14). Contrato das rotas, dos
// tipos e dos erros em `docs/familias-e-escolas/contratos/lote-14-codigo.md`; os tipos que viajam
// (views e corpos) moram em `@sistemazero/core/institutions`. E1 (04/12/2026): o código, a
// inscrição pelo código e o plano gravado na confirmação saíram (o serviço é só das escolas).

/** Uma regra da inscrição recusou o pedido (a frase diz o que fazer). */
export class EnrollmentInvalidError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'EnrollmentInvalidError'
  }
}

/** A versão da autorização que a pessoa leu não é a de agora. */
export class AuthorizationChangedError extends Error {
  constructor() {
    super('O texto da autorização mudou. Leia de novo e confirme.')
    this.name = 'AuthorizationChangedError'
  }
}

/** Inscrição inexistente ou de outra conta. */
export class EnrollmentNotFoundError extends Error {
  constructor() {
    super('Inscrição não encontrada.')
    this.name = 'EnrollmentNotFoundError'
  }
}

/** A criança já tem uma inscrição confirmada (ou esperando a escolha da criança) aqui. */
export class ChildAlreadyEnrolledError extends Error {
  constructor(message = 'A inscrição desta criança já está feita.') {
    super(message)
    this.name = 'ChildAlreadyEnrolledError'
  }
}

/** A inscrição não está no estado que a ação pede. */
export class EnrollmentUnavailableError extends Error {
  constructor(message = 'Esta inscrição não está esperando a escolha da criança.') {
    super(message)
    this.name = 'EnrollmentUnavailableError'
  }
}

/** A instituição da inscrição, como a inscrição precisa dela. */
export interface EnrollmentInstitution {
  id: string
  name: string
  kind: InstitutionKind
  status: InstitutionStatus
  contractModes: InstitutionContractMode[]
  /** Lote 17: o interruptor do mural (a página da inscrição confirmada da clínica mostra). */
  muralOn: boolean
}

/** A inscrição no banco. */
export interface EnrollmentRecord {
  id: string
  institutionId: string
  accountId: string
  profileId: string | null
  childName: string
  childBirthDate: string | null
  childRef: string
  grade: InstitutionGrade | null
  professionalUserId: string | null
  professionalName: string | null
  status: InstitutionEnrollmentStatus
  authorizationVersion: string
  authorizationText: string
  authorizedAt: string
  authLinkId: string | null
  confirmedAt: string | null
  endedAt: string | null
  endedBy: InstitutionEnrollmentEndedBy | null
  createdAt: string
  updatedAt: string
  /** Lote 17: quando a família autorizou o mural da clínica (só na confirmada). */
  muralConsentAt: string | null
}

/** A inscrição com a instituição (para a view e para as regras). */
export interface EnrollmentWithContext {
  enrollment: EnrollmentRecord
  institution: EnrollmentInstitution
}

/**
 * A porta da FAMÍLIA e do SISTEMA (papel da equipe no banco, `withStaff`). ⚠️ As leituras da
 * família sempre filtram por `account_id`: é filtro de AUTORIZAÇÃO (a família só vê as próprias
 * inscrições), não de isolamento. Sem ele, vaza.
 */
export interface EnrollmentRepository {
  /** A inscrição da conta (de outra conta → `null`). */
  findForAccount(enrollmentId: string, accountId: string): Promise<EnrollmentWithContext | null>
  /** As inscrições da conta, mais novas primeiro. */
  listForAccount(accountId: string, limit: number): Promise<EnrollmentWithContext[]>
  /** A aberta da mesma criança nesta instituição (o único parcial), se houver. */
  findOpenByChild(
    institutionId: string,
    accountId: string,
    childRef: string,
  ): Promise<EnrollmentRecord | null>
}

/**
 * A porta do ESPAÇO da instituição (`withInstitution`): a política do banco garante que a
 * inscrição cai na instituição certa. As escritas da família conferem também a conta.
 */
export interface EnrollmentTenantRepository {
  readonly institutionId: string
  /** Pendente → `cancelada` (pela família). `null` quando não estava pendente. */
  cancel(enrollmentId: string, accountId: string, at: Date): Promise<EnrollmentRecord | null>
  /**
   * Confirmada ou esperando a criança → `encerrada` (pela família). Lote 17: zera a autorização
   * do mural no MESMO UPDATE (o CHECK `enrollments_mural_consent_check` recusaria) e, quando
   * havia autorização, marca a sincronização do mural na mesma transação.
   */
  end(enrollmentId: string, accountId: string, at: Date): Promise<EnrollmentRecord | null>
  /**
   * Lote 17: autoriza (`consent: true`, guarda a data da primeira vez) ou tira a autorização do
   * mural, só na inscrição `confirmada` da conta. Quando muda, marca a sincronização do mural na
   * mesma transação. `null` quando a inscrição não é da conta, não está confirmada ou não é visível
   * (de outra instituição).
   */
  setMuralConsent(
    enrollmentId: string,
    accountId: string,
    consent: boolean,
  ): Promise<{ record: EnrollmentRecord; changed: boolean } | null>
  /**
   * Lote 19: a inscrição pelo id, no espaço desta instituição (sem o filtro da conta: quem pede é a
   * coordenação). De outra instituição → `null` (a política de linha).
   */
  findInSpace(enrollmentId: string): Promise<EnrollmentRecord | null>
  /**
   * Lote 19 ("Tirar do espaço", regra adotada 97): `confirmada` → `encerrada` com
   * `ended_by = 'instituicao'`, no molde do `end` da família sem o filtro da conta. Zera a
   * autorização do mural no MESMO UPDATE e, quando havia, marca a sincronização do mural na mesma
   * transação. `null` quando a inscrição não estava mais confirmada (quem chama relê).
   */
  endByInstitution(enrollmentId: string, at: Date): Promise<EnrollmentRecord | null>
}
