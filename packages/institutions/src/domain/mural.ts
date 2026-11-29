import type {
  InstitutionKind,
  InstitutionMuralView,
  InstitutionStaffRole,
  InstitutionStatus,
} from '@sistemazero/core/institutions'
import { institutionMuralToggleable } from '@sistemazero/core/institutions'

// O mural de cada instituição (Famílias e Escolas, lote 17). Contrato em
// `docs/familias-e-escolas/contratos/lote-17-mural.md` (seções 2.4, 9.2 e 10.3). O `institutions`
// é a fonte da verdade do interruptor (`institutions.mural_on`) e das autorizações das famílias
// (`enrollments.mural_consent_at`); o hub guarda uma projeção, que este serviço empurra pela borda
// (`PUT /hub/internal/institution-walls/:institutionId`). Os tipos que viajam moram em
// `@sistemazero/core/institutions` (`walls.ts`).

// ── Erros ───────────────────────────────────────────────────────────────────────────────────

/** Escola e parceira têm o mural sempre ligado: só a clínica liga e desliga (409). */
export class MuralNotClinicError extends Error {
  constructor() {
    super('Só o mural da clínica liga e desliga.')
    this.name = 'MuralNotClinicError'
  }
}

/** A inscrição não é uma inscrição confirmada de clínica (409). */
export class MuralConsentNotAllowedError extends Error {
  constructor() {
    super('Esta inscrição ainda não pode autorizar o mural.')
    this.name = 'MuralConsentNotAllowedError'
  }
}

// ── Registros ───────────────────────────────────────────────────────────────────────────────

/** O interruptor e a sincronização de uma instituição (o bloco "Mural" do Admin e do espaço). */
export interface InstitutionMuralRecord {
  institutionId: string
  kind: InstitutionKind
  name: string
  status: InstitutionStatus
  muralOn: boolean
  /** As famílias (contas distintas) com uma inscrição confirmada que autorizou o mural. */
  consents: number
  syncedAt: string | null
  /** O hub ainda não recebeu o pedido mais novo (`mural_synced_at` nulo ou anterior). */
  pendingSync: boolean
}

/** Ligar ou desligar: o estado depois e se algo mudou (o mesmo valor não marca sincronização). */
export interface MuralToggleResult {
  record: InstitutionMuralRecord
  changed: boolean
}

/**
 * O estado inteiro que vai ao hub numa sincronização (uma leitura). `requestedAt` é o
 * `mural_sync_requested_at` como o banco o escreve (texto com microssegundos): volta igual ao
 * `markMuralSynced`, sem arredondar. `version` é o mesmo instante em ms (inteiro, só sobe).
 */
export interface MuralSyncSnapshot {
  institutionId: string
  kind: InstitutionKind
  name: string
  status: InstitutionStatus
  muralOn: boolean
  /** Perfis distintos das inscrições confirmadas com a autorização (só na clínica; até o teto). */
  participants: string[]
  /** Havia mais autorizações que `MAX_WALL_PARTICIPANTS` (a lista foi cortada; vai ao log). */
  participantsOverflow: boolean
  requestedAt: string
  version: number
  pending: boolean
}

/** Quem cuida do mural pelo espaço da instituição: a coordenação da clínica, pelo vínculo. */
export interface MuralManager {
  userId: string
  name: string | null
  role: InstitutionStaffRole
}

// ── Portas ──────────────────────────────────────────────────────────────────────────────────

/**
 * A porta da EQUIPE e do SISTEMA (`withStaff`): o bloco do Admin, o interruptor pela equipe e a
 * sincronização (o ciclo e o empurrão depois de cada mudança).
 */
export interface MuralRepository {
  /** `null` quando a instituição não existe. */
  muralState(institutionId: string): Promise<InstitutionMuralRecord | null>
  /**
   * Liga ou desliga (só a clínica), marcando a sincronização na MESMA transação quando muda.
   * `null` quando a instituição não existe.
   */
  setMuralOn(institutionId: string, on: boolean): Promise<MuralToggleResult | null>
  /** `null` quando a instituição não existe. */
  muralSnapshot(institutionId: string): Promise<MuralSyncSnapshot | null>
  /**
   * As instituições fora de `preparando` com o pedido de sincronização ainda não recebido pelo hub,
   * o pedido mais antigo primeiro.
   */
  listPendingMuralSync(limit: number): Promise<string[]>
  /**
   * O hub recebeu o pedido `requestedAt`: `mural_synced_at = greatest(...)`. Um pedido mais novo
   * gravado no meio continua pendente (nunca se perde).
   */
  markMuralSynced(institutionId: string, requestedAt: string): Promise<void>
}

/**
 * A porta do ESPAÇO de UMA instituição (`withInstitution`). ⚠️ Sem filtro por `institution_id`
 * nas consultas: quem filtra é a política de linha. O espaço só escreve o interruptor, o pedido de
 * sincronização e o `updated_at` da instituição (permissão por coluna, migration `0008`).
 */
export interface MuralTenantRepository {
  readonly institutionId: string
  /** `null` quando a instituição não é visível (outra, ou inexistente). */
  muralState(): Promise<InstitutionMuralRecord | null>
  /** Liga ou desliga (só a clínica), marcando a sincronização. `null` quando não é visível. */
  setMuralOn(on: boolean): Promise<MuralToggleResult | null>
}

/** O bloco "Mural" como o Admin e o espaço o leem (`InstitutionMuralView` do core). */
export function institutionMuralView(record: InstitutionMuralRecord): InstitutionMuralView {
  return {
    kind: record.kind,
    toggleable: institutionMuralToggleable(record.kind),
    on: record.muralOn,
    consents: record.kind === 'clinica' ? record.consents : null,
    syncedAt: record.syncedAt,
    pendingSync: record.pendingSync,
  }
}
