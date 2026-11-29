import type {
  InstitutionCodeView,
  InstitutionDetailView,
  InstitutionKind,
  InstitutionStaffEntryView,
  InstitutionView,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import {
  InstitutionCodeTakenError,
  type InstitutionPatch,
  type NewInstitution,
  type StaffActor,
  type StaffInstitutionRepository,
} from '../../src/domain/institution'

export const silentLogger: Logger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
}

/** Repositório da equipe em memória (as regras do banco que importam aqui: slug e código únicos). */
export class InMemoryStaffRepository implements StaffInstitutionRepository {
  readonly institutions = new Map<string, InstitutionView>()
  readonly codes = new Map<string, InstitutionCodeView & { institutionId: string }>()
  readonly entries: (InstitutionStaffEntryView & { institutionId: string })[] = []
  /** Slugs que fingem já existir (para provar a nova tentativa). */
  readonly takenSlugs = new Set<string>()
  /** Códigos que fingem já existir. */
  readonly takenCodes = new Set<string>()
  private seq = 0

  private id(): string {
    this.seq += 1
    return `00000000-0000-4000-8000-${String(this.seq).padStart(12, '0')}`
  }

  async createInstitution(input: NewInstitution): Promise<InstitutionView | null> {
    if (this.takenSlugs.has(input.slug)) return null
    if ([...this.institutions.values()].some((i) => i.slug === input.slug)) return null
    const now = new Date().toISOString()
    const view: InstitutionView = {
      id: this.id(),
      kind: input.kind,
      name: input.name,
      slug: input.slug,
      contractModes: [...input.contractModes],
      status: 'preparando',
      document: input.document,
      createdAt: now,
      updatedAt: now,
    }
    this.institutions.set(view.id, view)
    return view
  }

  async listInstitutions(filter: { kind?: InstitutionKind }): Promise<InstitutionView[]> {
    return [...this.institutions.values()]
      .filter((i) => !filter.kind || i.kind === filter.kind)
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  async findInstitution(id: string): Promise<InstitutionDetailView | null> {
    const found = this.institutions.get(id)
    if (!found) return null
    return {
      ...found,
      codes: [...this.codes.values()]
        .filter((c) => c.institutionId === id)
        .map(({ institutionId: _, ...c }) => c),
      pendingInvitations: 0,
      staffEntries: this.entries
        .filter((e) => e.institutionId === id)
        .map(({ institutionId: _, ...e }) => e),
    }
  }

  async updateInstitution(id: string, patch: InstitutionPatch): Promise<InstitutionView | null> {
    const found = this.institutions.get(id)
    if (!found) return null
    const updated = { ...found, ...patch, updatedAt: new Date().toISOString() }
    this.institutions.set(id, updated)
    return updated
  }

  async createCode(
    institutionId: string,
    code: string,
    _createdBy: string,
  ): Promise<InstitutionCodeView | null> {
    if (!this.institutions.has(institutionId)) return null
    if (this.takenCodes.has(code) || this.codes.has(code)) throw new InstitutionCodeTakenError()
    const view = {
      id: this.id(),
      code,
      status: 'active' as const,
      createdAt: new Date().toISOString(),
    }
    this.codes.set(code, { ...view, institutionId })
    return view
  }

  async recordStaffEntry(
    institutionId: string,
    actor: StaffActor,
    reason: string,
  ): Promise<InstitutionStaffEntryView | null> {
    if (!this.institutions.has(institutionId)) return null
    const entry = {
      id: this.id(),
      actorId: actor.id,
      actorName: actor.name,
      reason,
      createdAt: new Date().toISOString(),
    }
    this.entries.push({ ...entry, institutionId })
    return entry
  }

  async countByStatus(): Promise<Record<string, number>> {
    const out: Record<string, number> = {}
    for (const i of this.institutions.values()) out[i.status] = (out[i.status] ?? 0) + 1
    return out
  }
}
