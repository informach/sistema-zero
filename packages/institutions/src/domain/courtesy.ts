import type {
  CodePlanPayerCandidate,
  CourtesyEndReason,
  CourtesyGrantStatus,
  CourtesyIndicatedVia,
  CourtesyStaffRole,
  CourtesyStatus,
  InstitutionContractMode,
  InstitutionEnrollmentStatus,
  InstitutionKind,
  InstitutionStatus,
} from '@sistemazero/core/institutions'

// O plano de cortesia e a contagem das famílias pagantes (Famílias e Escolas, lote 16). Contrato
// das rotas, dos tipos e dos erros em `docs/familias-e-escolas/contratos/lote-16-cortesia.md`; os
// tipos que viajam (views e corpos) e as réguas moram em `@sistemazero/core/institutions`.

// ── Erros (seção 6.10) ──────────────────────────────────────────────────────────────────────

/** Uma régua da indicação recusou o pedido (a frase diz o que fazer). */
export class CourtesyInvalidError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CourtesyInvalidError'
  }
}

/** Todas as vagas da instituição estão ocupadas (ou ela ainda não tem nenhuma). */
export class CourtesyNoSlotError extends Error {
  constructor() {
    super(
      'Ainda não há plano de cortesia livre. Um plano chega a cada 20 famílias pagantes pelo código.',
    )
    this.name = 'CourtesyNoSlotError'
  }
}

/** Já existe uma cortesia ABERTA (indicada ou ativa) para o mesmo e-mail na instituição. */
export class CourtesyExistsError extends Error {
  constructor() {
    super('Já existe uma indicação aberta para este e-mail.')
    this.name = 'CourtesyExistsError'
  }
}

/** A instituição não está vendendo pelo código, ou não tem código ativo (a frase diz qual). */
export class CourtesyUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CourtesyUnavailableError'
  }
}

/** A cortesia não existe para quem pediu (a frase da família é outra que a da equipe). */
export class CourtesyNotFoundError extends Error {
  constructor(message = 'Não encontramos esta cortesia.') {
    super(message)
    this.name = 'CourtesyNotFoundError'
  }
}

/** A cortesia já está presa à inscrição de outra criança da mesma família. */
export class CourtesyTakenError extends Error {
  constructor() {
    super('Esta cortesia já está na inscrição de outra criança da sua família.')
    this.name = 'CourtesyTakenError'
  }
}

/** A cortesia não está no estado que a ação pede (cancelar só a indicada; parar só a ativa). */
export class CourtesyStateError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CourtesyStateError'
  }
}

/** "Contar de novo agora" com a contagem já rodando (o lock está com outra volta). */
export class CourtesyCountBusyError extends Error {
  constructor() {
    super('A contagem está rodando agora. Tente de novo em instantes.')
    this.name = 'CourtesyCountBusyError'
  }
}

/** Qual único parcial das abertas o banco segurou. */
export type CourtesyConflictKind = 'slot' | 'email' | 'account' | 'enrollment'

/** Um único parcial das cortesias ABERTAS recusou a gravação (a transação já caiu). */
export class CourtesyConflictError extends Error {
  constructor(readonly kind: CourtesyConflictKind) {
    super(`Conflito no único parcial das cortesias abertas (${kind})`)
    this.name = 'CourtesyConflictError'
  }
}

// ── Registros ───────────────────────────────────────────────────────────────────────────────

/** Uma cortesia no banco. */
export interface CourtesyRecord {
  id: string
  institutionId: string
  slot: number
  status: CourtesyStatus
  email: string
  childName: string
  indicatedVia: CourtesyIndicatedVia
  indicatedBy: string
  indicatedByName: string | null
  indicatedAt: string
  inviteExpiresAt: string
  accountId: string | null
  enrollmentId: string | null
  acceptedAt: string | null
  grantedMonth: string | null
  accessUntil: string | null
  renewalStoppedAt: string | null
  renewalStoppedBy: string | null
  endingNotifiedAt: string | null
  endedAt: string | null
  endedReason: CourtesyEndReason | null
  createdAt: string
  updatedAt: string
}

/** Um mês liberado (ou a liberar) no members. Só a equipe lê. */
export interface CourtesyGrantRecord {
  courtesyId: string
  institutionId: string
  month: string
  sourceId: string
  deliveryId: string
  expiresAt: string
  status: CourtesyGrantStatus
  attempts: number
  lastStatus: number | null
  grantedAt: string | null
  createdAt: string
  updatedAt: string
}

/** A contagem do dia de uma instituição (só o número). */
export interface CourtesyCountRecord {
  institutionId: string
  payingFamilies: number
  countedOn: string
  countedAt: string
}

/** A instituição como a cortesia precisa dela. */
export interface CourtesyInstitution {
  id: string
  name: string
  kind: InstitutionKind
  status: InstitutionStatus
  contractModes: InstitutionContractMode[]
}

/** A inscrição presa à cortesia, como as views e o ciclo a leem (nada do plano). */
export interface CourtesyEnrollmentFacts {
  id: string
  accountId: string
  childName: string
  status: InstitutionEnrollmentStatus
}

/**
 * Uma cortesia da lista, com a inscrição presa e a posição entre as `ativa` da instituição pela vaga
 * (`dense_rank`; `null` fora da `ativa`).
 */
export interface CourtesyListItem {
  courtesy: CourtesyRecord
  enrollment: CourtesyEnrollmentFacts | null
  rank: number | null
}

/** O que a tela do plano de cortesia lê de uma instituição (uma transação). */
export interface CourtesyBoard {
  institution: CourtesyInstitution
  count: CourtesyCountRecord | null
  /** O código ativo mais antigo (o link do e-mail da indicação), ou `null`. */
  oldestActiveCode: string | null
  /** As abertas (pela vaga) e as 10 últimas fechadas (as mais recentes primeiro). */
  items: CourtesyListItem[]
}

/** O mesmo quadro, para a equipe: com os meses liberados de cada cortesia. */
export interface CourtesyAdminBoard extends CourtesyBoard {
  grants: CourtesyGrantRecord[]
}

/** Uma cortesia que o ciclo diário examina (a aberta com inscrição presa ou a ativa). */
export interface CourtesyCycleItem extends CourtesyListItem {
  institution: CourtesyInstitution
  /** A contagem do dia da instituição (0 sem contagem). */
  payingFamilies: number
}

/** Quem trabalha na instituição, pelo vínculo de gestão ou coordenação do cabeçalho. */
export interface InstitutionManager {
  userId: string
  name: string | null
  role: CourtesyStaffRole
}

/** Quem indicou, cancelou ou parou: alguém da instituição (pelo vínculo) ou da equipe. */
export type CourtesyActor =
  | { via: 'instituicao'; userId: string; name: string | null; role: CourtesyStaffRole }
  | { via: 'equipe'; userId: string; name: string | null }

/** A indicação a gravar. A vaga é escolhida pelo repositório, na transação. */
export interface NewCourtesy {
  email: string
  childName: string
  indicatedVia: CourtesyIndicatedVia
  indicatedBy: string
  indicatedByName: string | null
  inviteExpiresAt: Date
}

/** O resultado da gravação da indicação. */
export type InsertIndicatedResult =
  | { outcome: 'inserted'; courtesy: CourtesyRecord }
  | { outcome: 'no-slot' }
  | { outcome: 'exists' }

/** O mês a liberar no members (a linha de `courtesy_grants`). */
export interface CourtesyGrantInput {
  courtesyId: string
  institutionId: string
  month: string
  sourceId: string
  deliveryId: string
  expiresAt: Date
}

/** O resultado de uma tentativa no `grant-manual`. */
export type CourtesyGrantOutcome = 'liberada' | 'recusada' | 'pendente'

// ── Portas ──────────────────────────────────────────────────────────────────────────────────

/**
 * A porta do ESPAÇO de UMA instituição (`withInstitution`). ⚠️ As consultas não filtram por
 * `institution_id` de propósito: quem filtra é a política de linha do banco (um filtro aqui
 * esconderia uma política furada). O espaço não lê `courtesy_grants` nem `enrollment_plans`.
 */
export interface CourtesyTenantRepository {
  readonly institutionId: string
  /** O quadro da instituição; `null` quando ela não existe (ou não é visível). */
  board(): Promise<CourtesyBoard | null>
  /** A cortesia DESTA instituição (a de outra é invisível → `null`). */
  find(courtesyId: string): Promise<CourtesyRecord | null>
  /**
   * Grava a indicação no menor número de vaga livre (≤ vagas da contagem do dia), numa transação:
   * `no-slot` quando as abertas já ocupam as vagas; `exists` quando já há uma aberta para o e-mail.
   * Lança `CourtesyConflictError` quando um único parcial segura (duas indicações ao mesmo tempo).
   */
  insertIndicated(input: NewCourtesy): Promise<InsertIndicatedResult>
  /** `indicada` → `cancelada` (motivo `cancelada`). `null` quando não estava indicada. */
  cancel(courtesyId: string, at: Date): Promise<CourtesyRecord | null>
  /** Marca a renovação parada, só na `ativa` ainda não parada. `null` senão. */
  stopRenewal(courtesyId: string, actorId: string, at: Date): Promise<CourtesyRecord | null>
}

/**
 * A porta da EQUIPE e do SISTEMA (`withStaff`): a contagem, o ciclo, o Admin e a família. ⚠️ As
 * leituras da família filtram SEMPRE por `institution_id` e pelo e-mail ou pela conta da sessão: é
 * filtro de AUTORIZAÇÃO, não de isolamento. Sem ele, uma família leria a cortesia de outra.
 */
export interface CourtesyRepository {
  /**
   * As inscrições ELEGÍVEIS (`confirmada` ou `aguardando_crianca`) de até `accountLimit` contas com
   * id maior que `afterAccountId`, em ordem de conta, com `paidHere` = a linha do plano é
   * `pagamento`. Todas as inscrições de cada conta vêm na mesma página.
   */
  listPayerCandidates(
    afterAccountId: string | null,
    accountLimit: number,
  ): Promise<CodePlanPayerCandidate[]>
  /**
   * Grava a contagem do dia de TODAS as instituições: as com o modo `codigo` com o número do mapa
   * (zero quando não está nele), as outras com zero (quem perde o modo não guarda o número antigo, e
   * o dia da contagem avança mesmo sem nenhuma instituição com `codigo`). Devolve quantas.
   */
  writeCounts(counts: ReadonlyMap<string, number>, countedOn: string): Promise<number>
  /** O `counted_on` mais recente (`AAAA-MM-DD`), ou `null` quando nunca houve contagem. */
  latestCountedOn(): Promise<string | null>
  /** A cortesia ABERTA (indicada ou ativa) desta instituição para o e-mail (filtro de autorização). */
  findOpenFor(institutionId: string, email: string): Promise<CourtesyRecord | null>
  /**
   * Prende a cortesia à conta e à inscrição: só a `indicada` com conta e inscrição ainda vazias ou
   * as mesmas. `null` quando não prendeu. Lança `CourtesyConflictError` num único parcial.
   */
  bind(courtesyId: string, accountId: string, enrollmentId: string): Promise<CourtesyRecord | null>
  /** A linha do mês (`pendente`), criada se faltar (`on conflict do nothing`), relida. */
  ensureGrantRow(input: CourtesyGrantInput): Promise<CourtesyGrantRecord>
  /**
   * Anota uma tentativa no `grant-manual` (guarda o status HTTP e, com `countAttempt`, o padrão,
   * soma uma tentativa: o 429 da borda não conta), só na linha ainda `pendente`. `null` quando a
   * linha já não estava pendente.
   */
  markGrant(
    courtesyId: string,
    month: string,
    result: { outcome: CourtesyGrantOutcome; httpStatus: number; countAttempt?: boolean },
  ): Promise<CourtesyGrantRecord | null>
  /**
   * Descarta a linha `pendente` do mês (a régua da renovação deixou de valer, ou o mês passou):
   * nada é liberado. `true` quando apagou.
   */
  discardPendingGrant(courtesyId: string, month: string): Promise<boolean>
  /**
   * O members recusou o mês (409): a `ativa` passa a ter a renovação parada pelo SISTEMA
   * (`renewal_stopped_at` sem `renewal_stopped_by`) e segue o caminho do fim (`parada`). `null`
   * quando não estava ativa ou já estava parada.
   */
  stopRenewalBySystem(courtesyId: string, at: Date): Promise<CourtesyRecord | null>
  /**
   * Grava o mês liberado na cortesia (só para a frente: quando ainda não tinha mês ou o gravado é
   * anterior) e zera o aviso de fim. `null` quando nada mudou.
   */
  recordGrantedMonth(
    courtesyId: string,
    month: string,
    accessUntil: Date,
  ): Promise<CourtesyRecord | null>
  /** `indicada` presa e com o mês → `ativa`, com a data do aceite. `null` senão. */
  activate(courtesyId: string, at: Date): Promise<CourtesyRecord | null>
  /** A cortesia por id (o ciclo e o aceite relêem). */
  findById(courtesyId: string): Promise<CourtesyRecord | null>
  /** As abertas com inscrição presa e as ativas, de todas as instituições, com a posição. */
  listCycleWork(): Promise<CourtesyCycleItem[]>
  /** As linhas `pendente` de cortesias abertas. */
  listPendingGrants(): Promise<CourtesyGrantRecord[]>
  /** Marca o aviso de fim mandado (uma vez). `null` quando já estava marcado. */
  markEndingNotified(courtesyId: string, at: Date): Promise<CourtesyRecord | null>
  /**
   * Fecha a cortesia: `ativa` → `encerrada` ou `indicada` → `cancelada`, com o motivo. Só se ela
   * ainda estiver em `from`. `null` senão.
   */
  end(
    courtesyId: string,
    from: 'indicada' | 'ativa',
    reason: CourtesyEndReason,
    at: Date,
  ): Promise<CourtesyRecord | null>
  /**
   * As indicações vencidas (`invite_expires_at` no passado) sem nenhum mês liberado → `cancelada`
   * (motivo `prazo`), também a presa a uma conta cujo aceite nunca liberou um mês (o seed da oferta
   * ausente, o members fora). A presa com um mês liberado espera o ciclo terminar o aceite.
   */
  expireInvites(now: Date): Promise<number>
  /** O quadro do Admin (com os meses liberados); `null` quando a instituição não existe. */
  adminBoard(institutionId: string): Promise<CourtesyAdminBoard | null>
}

/**
 * A trava do ciclo entre réplicas (lock de SESSÃO numa conexão reservada). `false` = outra volta
 * está com a trava, e `work` não rodou.
 */
export type CourtesyCycleLock = (work: () => Promise<void>) => Promise<boolean>
