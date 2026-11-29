import type { FamilyPlanProductSku } from '@sistemazero/core/family-tier'
import type {
  EnrollmentPlanSource,
  InstitutionContractMode,
  InstitutionEnrollmentEndedBy,
  InstitutionEnrollmentStatus,
  InstitutionGrade,
  InstitutionKind,
  InstitutionStatus,
} from '@sistemazero/core/institutions'

// A inscrição da família pelo código da instituição (Famílias e Escolas, lote 14). Contrato das
// rotas, dos tipos e dos erros em `docs/familias-e-escolas/contratos/lote-14-codigo.md`; os tipos
// que viajam (views e corpos) moram em `@sistemazero/core/institutions`.

/** Código desconhecido, desativado ou de formato impossível. */
export class InstitutionCodeNotFoundError extends Error {
  constructor() {
    super('Não encontramos este código.')
    this.name = 'InstitutionCodeNotFoundError'
  }
}

/** O código existe, mas a instituição não está inscrevendo pelo código (a frase do estado). */
export class InstitutionCodeUnavailableError extends Error {
  constructor(message = 'As inscrições por este código não estão abertas agora.') {
    super(message)
    this.name = 'InstitutionCodeUnavailableError'
  }
}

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

/** Corpo fora do contrato (as rotas internas): 400 `VALIDATION_ERROR`, sem ecoar o pedido. */
export class EnrollmentRequestError extends Error {
  constructor() {
    super('Requisição inválida')
    this.name = 'EnrollmentRequestError'
  }
}

/** Uma inscrição ABERTA da mesma criança já existe na instituição (o único parcial do banco). */
export class EnrollmentConflictError extends Error {
  constructor() {
    super('Já existe uma inscrição aberta desta criança nesta instituição')
    this.name = 'EnrollmentConflictError'
  }
}

/** A instituição do código, como a inscrição precisa dela. */
export interface EnrollmentInstitution {
  id: string
  name: string
  kind: InstitutionKind
  status: InstitutionStatus
  contractModes: InstitutionContractMode[]
  /** Lote 17: o interruptor do mural (a página da inscrição confirmada da clínica mostra). */
  muralOn: boolean
}

/** O código que a família usou, com a instituição dele. */
export interface CodeWithInstitution {
  code: { id: string; code: string; status: 'active' | 'disabled' }
  institution: EnrollmentInstitution
}

/** A inscrição no banco. */
export interface EnrollmentRecord {
  id: string
  institutionId: string
  codeId: string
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

/** A inscrição com o código e a instituição (para a view e para as regras). */
export interface EnrollmentWithContext {
  enrollment: EnrollmentRecord
  code: { code: string; status: 'active' | 'disabled' }
  institution: EnrollmentInstitution
}

/** Uma pessoa da equipe com papel `profissional`, do convite aceito. */
export interface ProfessionalRecord {
  /** O id do convite aceito (o `ref` que a família manda). */
  invitationId: string
  userId: string
  /** O nome da conta no aceite (`accepted_name`). */
  name: string | null
}

export interface NewEnrollment {
  codeId: string
  accountId: string
  profileId: string | null
  childName: string
  childBirthDate: string | null
  childRef: string
  grade: InstitutionGrade | null
  professionalUserId: string | null
  professionalName: string | null
  authorizationVersion: string
  authorizationText: string
  authorizedAt: Date
}

/**
 * O que a família pode mudar numa inscrição que ainda espera o pagamento. O código vem junto: a
 * instituição pode ter mais de um, e o da inscrição passa a ser o do pedido novo (senão, com o
 * antigo desativado, a família nunca mais pagaria). O nome também: o do auth, se o perfil foi
 * renomeado, ou o digitado agora, que é o mesmo que entra no texto da autorização.
 */
export interface PendingEnrollmentPatch {
  codeId: string
  childName: string
  grade: InstitutionGrade | null
  professionalUserId: string | null
  professionalName: string | null
  authorizationVersion: string
  authorizationText: string
  authorizedAt: Date
}

/** A linha do plano gravada na confirmação (a instituição não lê). */
export interface EnrollmentPlanInput {
  source: EnrollmentPlanSource
  sku: FamilyPlanProductSku
  offerSlug: string | null
  leadId: string | null
}

/**
 * A porta da FAMÍLIA e do SISTEMA (papel da equipe no banco, `withStaff`). ⚠️ As leituras da
 * família sempre filtram por `account_id`: é filtro de AUTORIZAÇÃO (a família só vê as próprias
 * inscrições), não de isolamento. Sem ele, vaza.
 */
export interface EnrollmentRepository {
  /** O código pelo texto normalizado (ativo ou desativado), com a instituição. */
  findCode(code: string): Promise<CodeWithInstitution | null>
  /** A inscrição da conta (de outra conta → `null`). */
  findForAccount(enrollmentId: string, accountId: string): Promise<EnrollmentWithContext | null>
  /** As inscrições da conta, mais novas primeiro. */
  listForAccount(accountId: string, limit: number): Promise<EnrollmentWithContext[]>
  /** As ABERTAS da conta numa instituição, mais novas primeiro. */
  listOpenForAccountAt(accountId: string, institutionId: string): Promise<EnrollmentWithContext[]>
  /** A aberta da mesma criança nesta instituição (o único parcial), se houver. */
  findOpenByChild(
    institutionId: string,
    accountId: string,
    childRef: string,
  ): Promise<EnrollmentRecord | null>
  /** Por id, sem filtro de conta (o S2S do funil confere a conta depois). */
  findWithContext(enrollmentId: string): Promise<EnrollmentWithContext | null>
  /**
   * O preço do código (lote 15): as inscrições `confirmada` ou `aguardando_crianca` DESTA conta
   * (filtro de autorização), com a instituição, em ordem de confirmação (a mais antiga primeiro).
   * Quem chama confere se a instituição vende o plano pelo código.
   */
  listCodePlanCandidates(accountId: string, limit: number): Promise<EnrollmentWithContext[]>
  /**
   * Confirma (passo 5a): `aguardando_pagamento` ou `aguardando_crianca` → `confirmada`, com o
   * perfil, o vínculo, `child_ref = profile:<id>` e o nascimento apagado, mais a linha do plano, na
   * mesma transação. `null` quando a inscrição não estava num desses estados (quem chama relê).
   * Lança `EnrollmentConflictError` se outra inscrição aberta já usa a mesma criança.
   */
  confirm(input: {
    enrollmentId: string
    profileId: string
    authLinkId: string
    plan: EnrollmentPlanInput
  }): Promise<EnrollmentRecord | null>
  /**
   * Passo 5b: `aguardando_pagamento` → `aguardando_crianca` (o plano foi confirmado, mas a criança
   * não pôde ser cadastrada), com o nascimento apagado e a linha do plano. `null` quando não estava
   * esperando o pagamento.
   */
  waitForChild(enrollmentId: string, plan: EnrollmentPlanInput): Promise<EnrollmentRecord | null>
  /** Garante a linha do plano (idempotente; `pagamento` vence `plano-existente`). */
  ensurePlan(enrollmentId: string, plan: EnrollmentPlanInput): Promise<void>
}

/**
 * A porta do ESPAÇO da instituição (`withInstitution`): a política do banco garante que a
 * inscrição cai na instituição certa. As escritas da família conferem também a conta.
 */
export interface EnrollmentTenantRepository {
  readonly institutionId: string
  /** Os convites aceitos com papel `profissional`. */
  professionals(): Promise<ProfessionalRecord[]>
  /** O convite aceito com papel `profissional` (de outra instituição → `null`). */
  findProfessional(invitationId: string): Promise<ProfessionalRecord | null>
  /** Lança `EnrollmentConflictError` quando a criança já tem uma aberta aqui. */
  createEnrollment(input: NewEnrollment): Promise<EnrollmentRecord>
  /** Atualiza a pendente da conta. `null` quando não estava mais pendente. */
  updatePending(
    enrollmentId: string,
    accountId: string,
    patch: PendingEnrollmentPatch,
  ): Promise<EnrollmentRecord | null>
  /**
   * `aguardando_crianca` → `confirmada` com a criança escolhida. `null` quando não estava mais
   * esperando; lança `EnrollmentConflictError` se a criança já tem outra aberta aqui.
   */
  chooseChild(
    enrollmentId: string,
    accountId: string,
    child: { profileId: string; name: string; authLinkId: string },
  ): Promise<EnrollmentRecord | null>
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
