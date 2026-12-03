import { PROFILE_GUARDIAN_PERMISSIONS } from '@sistemazero/core/family-identity'
import {
  DEFAULT_PARENT_CONTROLS,
  type ParentControls,
  type ParentControlsPatch,
} from '@sistemazero/core/parent-controls'
import type { GuardianAuthorizationAuthority } from '../../src/domain/ports/guardian-authorization.port'
import type { ParentControlsRepository } from '../../src/domain/ports/parent-controls-repository.port'

/** Estado por perfil, sem propriedade financeira. A autoridade de teste é injetada separadamente. */
export class InMemoryParentControlsRepository implements ParentControlsRepository {
  readonly rows = new Map<string, ParentControls & { updatedBy: string; updatedAt: Date }>()
  readonly kidsProfiles = new Map<string, string>()
  failReads = false
  admitKidsProfile(profileId: string, userId: string) {
    this.kidsProfiles.set(profileId, userId)
  }
  authority(clock: () => Date): GuardianAuthorizationAuthority {
    return {
      authorize: async (request) => {
        const allowed =
          this.kidsProfiles.get(request.profileId) === request.actor.userId &&
          PROFILE_GUARDIAN_PERMISSIONS.includes(request.permission)
        return {
          ...request,
          allowed,
          authorizationVersion: allowed ? 1 : null,
          validUntil: new Date(clock().getTime() + 2_000).toISOString(),
        }
      },
    }
  }
  async get(userId: string) {
    if (this.failReads) throw new Error('banco fora do ar')
    const row = this.rows.get(userId)
    if (!row) return null
    const { updatedBy: _b, updatedAt: _c, ...controls } = row
    return controls
  }
  async save(profileId: string, patch: ParentControlsPatch, updatedBy: string, now: Date) {
    const next = {
      ...(this.rows.get(profileId) ?? DEFAULT_PARENT_CONTROLS),
      ...patch,
      updatedBy,
      updatedAt: now,
    }
    this.rows.set(profileId, next)
    const { updatedBy: _b, updatedAt: _c, ...controls } = next
    return controls
  }
}
