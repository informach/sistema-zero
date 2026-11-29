import { MAX_WALL_PARTICIPANTS } from '@sistemazero/core/institutions'
import type {
  InstitutionMuralRecord,
  MuralRepository,
  MuralSyncSnapshot,
  MuralTenantRepository,
  MuralToggleResult,
} from '../../src/domain/mural'
import type { InMemoryEnrollmentStore, InMemoryStaffRepository } from './in-memory'

/**
 * O mural em memória (lote 17), sobre as instituições e as inscrições das outras lojas: as mesmas
 * regras do repositório Drizzle (só a clínica liga e desliga; o mesmo valor não grava nada; o
 * pedido de sincronização sobe pelo menos 1 ms; marcar sincronizado com `greatest`; os pendentes
 * fora de `preparando`; os participantes = perfis das confirmadas com a autorização, só na
 * clínica). O `requestedAt` do retrato é o instante em ms como texto (opaco, como o do banco).
 */
export class InMemoryMuralStore implements MuralRepository {
  constructor(
    readonly staff: InMemoryStaffRepository,
    readonly enrollments: InMemoryEnrollmentStore,
  ) {}

  record(institutionId: string): InstitutionMuralRecord | null {
    const institution = this.staff.institutions.get(institutionId)
    const state = this.staff.mural.get(institutionId)
    if (!institution || !state) return null
    const families = new Set(
      this.enrollments.rows
        .filter(
          (r) =>
            r.institutionId === institutionId &&
            r.status === 'confirmada' &&
            r.muralConsentAt !== null,
        )
        .map((r) => r.accountId),
    )
    return {
      institutionId,
      kind: institution.kind,
      name: institution.name,
      status: institution.status,
      muralOn: state.on,
      consents: families.size,
      syncedAt: state.syncedAt === null ? null : new Date(state.syncedAt).toISOString(),
      pendingSync: state.syncedAt === null || state.syncedAt < state.requestedAt,
    }
  }

  async muralState(institutionId: string): Promise<InstitutionMuralRecord | null> {
    return this.record(institutionId)
  }

  async setMuralOn(institutionId: string, on: boolean): Promise<MuralToggleResult | null> {
    const institution = this.staff.institutions.get(institutionId)
    const state = this.staff.mural.get(institutionId)
    if (!institution || !state) return null
    const changed = institution.kind === 'clinica' && state.on !== on
    if (changed) {
      state.on = on
      this.staff.markMuralSync(institutionId)
    }
    const record = this.record(institutionId)
    return record ? { record, changed } : null
  }

  async muralSnapshot(institutionId: string): Promise<MuralSyncSnapshot | null> {
    const record = this.record(institutionId)
    const state = this.staff.mural.get(institutionId)
    if (!record || !state) return null
    const participants =
      record.kind === 'clinica'
        ? [
            ...new Set(
              this.enrollments.rows
                .filter(
                  (r) =>
                    r.institutionId === institutionId &&
                    r.status === 'confirmada' &&
                    r.muralConsentAt !== null &&
                    r.profileId !== null,
                )
                .map((r) => r.profileId ?? ''),
            ),
          ].sort()
        : []
    return {
      institutionId,
      kind: record.kind,
      name: record.name,
      status: record.status,
      muralOn: record.muralOn,
      participants: participants.slice(0, MAX_WALL_PARTICIPANTS),
      participantsOverflow: participants.length > MAX_WALL_PARTICIPANTS,
      requestedAt: String(state.requestedAt),
      version: state.requestedAt,
      pending: record.pendingSync,
    }
  }

  async listPendingMuralSync(limit: number): Promise<string[]> {
    return [...this.staff.institutions.values()]
      .filter((i) => i.status !== 'preparando' && this.record(i.id)?.pendingSync === true)
      .sort(
        (a, b) =>
          (this.staff.mural.get(a.id)?.requestedAt ?? 0) -
          (this.staff.mural.get(b.id)?.requestedAt ?? 0),
      )
      .slice(0, limit)
      .map((i) => i.id)
  }

  async markMuralSynced(institutionId: string, requestedAt: string): Promise<void> {
    const state = this.staff.mural.get(institutionId)
    if (!state) return
    const at = Number(requestedAt)
    state.syncedAt = Math.max(state.syncedAt ?? at, at)
  }

  /** O espaço de UMA instituição: as mesmas regras, sem ver outra (a política de linha). */
  tenant(institutionId: string): MuralTenantRepository {
    return {
      institutionId,
      muralState: async () => this.record(institutionId),
      setMuralOn: (on: boolean) => this.setMuralOn(institutionId, on),
    }
  }
}
