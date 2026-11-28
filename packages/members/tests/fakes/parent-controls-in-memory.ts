import {
  DEFAULT_PARENT_CONTROLS,
  type ParentControls,
  type ParentControlsPatch,
} from '@sistemazero/core/parent-controls'
import type {
  ParentControlsOwner,
  ParentControlsRepository,
} from '../../src/domain/ports/parent-controls-repository.port'

/** Espelha o SQL: linha por perfil, só a conta dona grava, posse pela admissão do perfil Kids. */
export class InMemoryParentControlsRepository implements ParentControlsRepository {
  readonly rows = new Map<
    string,
    ParentControls & { accountId: string; updatedBy: string; updatedAt: Date }
  >()
  /** perfil → conta, como `kids_journey_earned`. */
  readonly kidsProfiles = new Map<string, string>()
  failReads = false

  admitKidsProfile(userId: string, accountId: string) {
    this.kidsProfiles.set(userId, accountId)
  }

  async get(userId: string) {
    if (this.failReads) throw new Error('banco fora do ar')
    const row = this.rows.get(userId)
    if (!row) return null
    const { accountId: _a, updatedBy: _b, updatedAt: _c, ...controls } = row
    return controls
  }

  async isKidsProfileOf(userId: string, accountId: string) {
    return this.kidsProfiles.get(userId) === accountId
  }

  async save(owner: ParentControlsOwner, patch: ParentControlsPatch, updatedBy: string, now: Date) {
    const current = this.rows.get(owner.userId)
    if (current && current.accountId !== owner.accountId) return null
    const base = current ?? { ...DEFAULT_PARENT_CONTROLS, accountId: owner.accountId }
    const next = { ...base, ...patch, updatedBy, updatedAt: now }
    this.rows.set(owner.userId, next)
    const { accountId: _a, updatedBy: _b, updatedAt: _c, ...controls } = next
    return controls
  }
}
