import { ForbiddenError } from '@sistemazero/core/http'
import {
  type InstitutionMuralView,
  type InstitutionWallSyncInput,
  institutionMuralToggleable,
  normalizeStaffEntryReason,
  type SetInstitutionMuralInput,
  type StaffSetInstitutionMuralInput,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'
import {
  EnrollmentNotFoundError,
  type EnrollmentRepository,
  type EnrollmentTenantRepository,
} from '../domain/enrollment'
import {
  InstitutionNotFoundError,
  InstitutionValidationError,
  type StaffActor,
  type StaffInstitutionRepository,
} from '../domain/institution'
import {
  type GatewayResult,
  type InstitutionsGateway,
  isSuccess,
  UpstreamUnavailableError,
} from '../domain/invitation'
import {
  type InstitutionMuralRecord,
  institutionMuralView,
  MuralConsentNotAllowedError,
  type MuralManager,
  MuralNotClinicError,
  type MuralRepository,
  type MuralTenantRepository,
} from '../domain/mural'
import {
  enrollmentView,
  type FamilyAccount,
  type InstitutionEnrollmentMuralView,
} from './institution-enrollment.service'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Quantas instituições uma volta do ciclo empurra (o resto fica para a volta seguinte). */
export const MURAL_SYNC_BATCH = 200

const MESSAGES = {
  reason: 'Escreva o motivo da entrada, com 10 a 500 caracteres.',
  linkUpstream:
    'Não foi possível conferir o seu vínculo com a instituição agora. Tente de novo em instantes.',
  linkEnded: 'Esta parte é da coordenação da clínica.',
} as const

/** O desfecho de um empurrão ao hub. */
export type MuralSyncOutcome = 'synced' | 'skipped' | 'failed'

/**
 * A trava do ciclo entre réplicas (lock de SESSÃO numa conexão reservada). `false` = outra volta
 * está com a trava, e `work` não rodou.
 */
export type MuralSyncLock = (work: () => Promise<void>) => Promise<boolean>

export interface MuralServiceDeps {
  /** Equipe e sistema (`withStaff`): o Admin e a sincronização. */
  repo: MuralRepository
  /** O espaço de UMA instituição (`withInstitution`): a coordenação da clínica. */
  tenant: (institutionId: string) => MuralTenantRepository
  /** A inscrição da família (a autorização lê pela conta). */
  enrollmentRepo: Pick<EnrollmentRepository, 'findForAccount'>
  /** A autorização grava pelo espaço da instituição da inscrição, filtrando pela conta. */
  enrollmentTenant: (institutionId: string) => Pick<EnrollmentTenantRepository, 'setMuralConsent'>
  /** A entrada da equipe com o motivo (ligar ou desligar pela equipe). */
  staff: Pick<StaffInstitutionRepository, 'recordStaffEntry'>
  gateway: InstitutionsGateway
  /** A trava do ciclo entre réplicas. */
  lock: MuralSyncLock
  logger: Logger
  /** Quantas instituições por volta (padrão `MURAL_SYNC_BATCH`; os testes baixam). */
  batch?: number
}

/** A resposta do hub à sincronização (`InstitutionWallSyncResult`), ou `null` fora do formato. */
function syncResultFrom(result: GatewayResult): { applied: boolean } | null {
  if (!isSuccess(result)) return null
  const applied = (result.body as { applied?: unknown } | null)?.applied
  return typeof applied === 'boolean' ? { applied } : null
}

function errorCodeOf(result: GatewayResult): string | null {
  const code = (result.body as { error?: { code?: unknown } } | null)?.error?.code
  return typeof code === 'string' ? code : null
}

/**
 * O mural de cada instituição pelo lado do `institutions` (lote 17, seções 2.4 e 10.3 do contrato):
 * o interruptor (só a clínica liga e desliga; a equipe com motivo, a coordenação pelo espaço), a
 * autorização da família na inscrição confirmada da clínica e a sincronização com o hub (o empurrão
 * depois de cada mudança e o ciclo). ⚠️ Nenhuma chamada HTTP dentro de transação: cada passo do
 * repositório é uma transação curta (que já marca o pedido de sincronização), e o hub é chamado
 * depois do commit. O empurrão é melhor esforço: falhou, o pedido fica pendente e o ciclo repete.
 */
export class InstitutionMuralService {
  constructor(private readonly deps: MuralServiceDeps) {}

  // ── A sincronização ───────────────────────────────────────────────────────────────────────

  /**
   * Empurra o estado inteiro do mural da instituição ao hub, se houver pedido pendente e ela
   * estiver fora de `preparando` (o mural não existe antes). Nunca lança: a falha vai ao log e o
   * pedido fica pendente. Com o hub respondendo (aplicado ou não: `applied: false` é o hub com uma
   * versão igual ou mais nova), marca sincronizado com o pedido LIDO (`greatest`): um pedido mais
   * novo gravado no meio continua pendente.
   */
  async syncNow(institutionId: string): Promise<MuralSyncOutcome> {
    try {
      const snapshot = await this.deps.repo.muralSnapshot(institutionId)
      if (!snapshot?.pending || snapshot.status === 'preparando') return 'skipped'
      if (snapshot.participantsOverflow) {
        this.deps.logger.warn('institutions.mural.participants_overflow', {
          institutionId,
          sent: snapshot.participants.length,
        })
      }
      const input: InstitutionWallSyncInput = {
        kind: snapshot.kind,
        name: snapshot.name,
        status: snapshot.status,
        muralOn: snapshot.muralOn,
        participants: snapshot.participants,
        version: snapshot.version,
      }
      const result = await this.deps.gateway.syncInstitutionWall(institutionId, input)
      const synced = syncResultFrom(result)
      if (!synced) {
        this.deps.logger.warn('institutions.mural.sync_failed', {
          institutionId,
          status: result.status,
          code: errorCodeOf(result),
        })
        return 'failed'
      }
      await this.deps.repo.markMuralSynced(institutionId, snapshot.requestedAt)
      this.deps.logger.info('institutions.mural.synced', {
        institutionId,
        applied: synced.applied,
        version: snapshot.version,
      })
      return 'synced'
    } catch (error) {
      this.deps.logger.error('institutions.mural.sync_failed', {
        institutionId,
        error: serializeError(error),
      })
      return 'failed'
    }
  }

  /**
   * Uma volta do ciclo sob a trava entre réplicas (`busy` = outra volta está rodando): empurra as
   * instituições fora de `preparando` com o pedido pendente, o mais antigo primeiro, uma por vez.
   * Cada uma que falha fica pendente e vai ao log UMA vez nesta volta (o `syncNow`).
   */
  async runCycle(): Promise<'ran' | 'busy'> {
    const ran = await this.deps.lock(async () => {
      let ids: string[]
      try {
        ids = await this.deps.repo.listPendingMuralSync(this.deps.batch ?? MURAL_SYNC_BATCH)
      } catch (error) {
        this.deps.logger.error('institutions.mural.cycle_list_failed', {
          error: serializeError(error),
        })
        return
      }
      let synced = 0
      let failed = 0
      for (const id of ids) {
        const outcome = await this.syncNow(id)
        if (outcome === 'synced') synced += 1
        if (outcome === 'failed') failed += 1
      }
      if (ids.length > 0)
        this.deps.logger.info('institutions.mural.cycle', { pending: ids.length, synced, failed })
    })
    return ran ? 'ran' : 'busy'
  }

  // ── O interruptor ─────────────────────────────────────────────────────────────────────────

  /** O bloco "Mural" do Admin (papel da equipe). */
  async adminView(institutionId: string): Promise<InstitutionMuralView> {
    const record = await this.deps.repo.muralState(institutionId)
    if (!record) throw new InstitutionNotFoundError()
    return institutionMuralView(record)
  }

  /**
   * A equipe liga ou desliga o mural da clínica a pedido dela (regra adotada 42), sempre com o
   * motivo (de 10 a 500, a régua da entrada no espaço), gravado como entrada da equipe DEPOIS da
   * mudança (o pedido recusado, ou o mesmo valor, não deixa entrada; a falha da entrada vai ao log e
   * a mudança fica). Escola e parceira: 409 `MURAL_NOT_CLINIC`.
   */
  async staffSet(
    institutionId: string,
    input: StaffSetInstitutionMuralInput,
    actor: StaffActor,
  ): Promise<InstitutionMuralView> {
    const reason = normalizeStaffEntryReason(input.reason)
    if (!reason) throw new InstitutionValidationError(MESSAGES.reason)
    const current = await this.deps.repo.muralState(institutionId)
    if (!current) throw new InstitutionNotFoundError()
    if (!institutionMuralToggleable(current.kind)) throw new MuralNotClinicError()
    const toggled = await this.deps.repo.setMuralOn(institutionId, input.on)
    if (!toggled) throw new InstitutionNotFoundError()
    if (!toggled.changed) return institutionMuralView(toggled.record)
    this.deps.logger.info('institutions.mural.toggled', {
      institutionId,
      on: input.on,
      via: 'equipe',
      actorId: actor.id,
    })
    try {
      const entry = await this.deps.staff.recordStaffEntry(institutionId, actor, reason)
      if (!entry)
        this.deps.logger.error('institutions.mural.staff_entry_failed', {
          institutionId,
          reason: 'institution_missing',
        })
    } catch (error) {
      this.deps.logger.error('institutions.mural.staff_entry_failed', {
        institutionId,
        error: serializeError(error),
      })
    }
    return this.afterChange(
      institutionId,
      () => this.deps.repo.muralState(institutionId),
      toggled.record,
    )
  }

  /** O bloco "Mural" pelo espaço da clínica (a política de linha filtra). */
  async spaceView(institutionId: string): Promise<InstitutionMuralView> {
    const record = await this.deps.tenant(institutionId).muralState()
    if (!record) throw new InstitutionNotFoundError()
    return institutionMuralView(record)
  }

  /**
   * A coordenação liga ou desliga o mural pelo espaço da clínica. O vínculo é conferido NA HORA
   * no auth (tirar o acesso vale na hora para escrever): `active: false` → 403; auth fora → 502.
   * Escola e parceira: 409 `MURAL_NOT_CLINIC` (a identidade do espaço já recusa quem não é da
   * coordenação de uma clínica).
   */
  async spaceSet(
    institutionId: string,
    input: SetInstitutionMuralInput,
    manager: MuralManager,
  ): Promise<InstitutionMuralView> {
    await this.assertLinkInForce(institutionId, manager)
    const tenant = this.deps.tenant(institutionId)
    const current = await tenant.muralState()
    if (!current) throw new InstitutionNotFoundError()
    if (!institutionMuralToggleable(current.kind)) throw new MuralNotClinicError()
    const toggled = await tenant.setMuralOn(input.on)
    if (!toggled) throw new InstitutionNotFoundError()
    if (!toggled.changed) return institutionMuralView(toggled.record)
    this.deps.logger.info('institutions.mural.toggled', {
      institutionId,
      on: input.on,
      via: 'instituicao',
      actorId: manager.userId,
    })
    return this.afterChange(institutionId, () => tenant.muralState(), toggled.record)
  }

  /**
   * O empurrão depois do commit; a vista sai relida pela mesma porta (o `pendingSync` de depois do
   * empurrão). A releitura que falha devolve o estado gravado.
   */
  private async afterChange(
    institutionId: string,
    reread: () => Promise<InstitutionMuralRecord | null>,
    fallback: InstitutionMuralRecord,
  ): Promise<InstitutionMuralView> {
    await this.syncNow(institutionId)
    const after = await reread().catch(() => null)
    return institutionMuralView(after ?? fallback)
  }

  private async assertLinkInForce(institutionId: string, manager: MuralManager): Promise<void> {
    const result = await this.deps.gateway.checkStaffLink({
      userId: manager.userId,
      institutionId,
      role: manager.role,
    })
    const active = (result.body as { active?: unknown } | null)?.active
    if (result.status === 200 && active === true) return
    if (result.status === 200 && active === false) {
      this.deps.logger.info('institutions.mural.link_not_in_force', {
        institutionId,
        actorId: manager.userId,
      })
      throw new ForbiddenError(MESSAGES.linkEnded)
    }
    this.deps.logger.warn('institutions.mural.link_check_failed', {
      institutionId,
      status: result.status,
    })
    throw new UpstreamUnavailableError(MESSAGES.linkUpstream)
  }

  // ── A autorização da família ──────────────────────────────────────────────────────────────

  /**
   * A família autoriza (ou tira a autorização) a criança a participar do mural da clínica, na
   * página da inscrição (regra 10; a B10 adaptada). Só na inscrição `confirmada` de clínica (senão
   * 409 `MURAL_CONSENT_NOT_ALLOWED`); inscrição de outra conta → 404. Vale com o mural desligado (a
   * autorização espera ele ligar). Idempotente: o mesmo pedido não grava nem empurra nada. Quando
   * muda, empurra o mural ao hub depois do commit.
   */
  async familySetConsent(
    enrollmentId: string,
    input: { consent: boolean },
    account: FamilyAccount,
  ): Promise<InstitutionEnrollmentMuralView> {
    const ctx = UUID.test(enrollmentId)
      ? await this.deps.enrollmentRepo.findForAccount(enrollmentId.toLowerCase(), account.userId)
      : null
    if (!ctx) throw new EnrollmentNotFoundError()
    const e = ctx.enrollment
    if (ctx.institution.kind !== 'clinica' || e.status !== 'confirmada') {
      throw new MuralConsentNotAllowedError()
    }
    const saved = await this.deps
      .enrollmentTenant(e.institutionId)
      .setMuralConsent(e.id, account.userId, input.consent)
    // A inscrição saiu de `confirmada` entre a leitura e a gravação (encerrada em outra aba).
    if (!saved) throw new MuralConsentNotAllowedError()
    if (saved.changed) {
      this.deps.logger.info('institutions.mural.consent', {
        institutionId: e.institutionId,
        enrollmentId: e.id,
        consent: input.consent,
      })
      await this.syncNow(e.institutionId)
    }
    return enrollmentView({ ...ctx, enrollment: saved.record })
  }
}
