import { isTeamRole, type UserRole } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalTeamOperationAuthority,
  TeamOperationAuthoritySchema,
} from '@sistemazero/core/team-operations/authority'
import type { TeamAuthorityPort } from '../../src/domain/ports/team-authority.port'

/** Catálogo explícito de protocolo para HTTP sem Auth real; não qualifica integração entre serviços. */
export class FakeTeamAuthority implements TeamAuthorityPort {
  readonly roles = new Map<string, UserRole>([
    ['99999999-9999-4999-8999-999999999999', 'admin'],
    ['88888888-8888-4888-8888-888888888888', 'admin'],
    ['66666666-6666-4666-8666-666666666666', 'admin'],
    ['11111111-1111-4111-8111-111111111111', 'staff'],
    ['22222222-2222-4222-8222-222222222222', 'staff'],
    ['77777777-7777-4777-8777-777777777777', 'staff'],
  ])
  readonly inactive = new Set<string>()
  async read(
    request: Parameters<TeamAuthorityPort['read']>[0],
    window: Parameters<TeamAuthorityPort['read']>[1],
  ) {
    window.clock()
    const role = this.roles.get(request.actor.userId),
      allowed = role && isTeamRole(role) && !this.inactive.has(request.actor.userId),
      payload = {
        source: 'auth-team-operation-authority-v1',
        request,
        operator: allowed
          ? { state: 'resolved', userId: request.actor.userId, role, userVersion: 1 }
          : { state: 'denied' },
        candidates: allowed
          ? request.candidateIds.map((userId) => {
              const candidateRole = this.roles.get(userId)
              return candidateRole
                ? {
                    state: 'observed',
                    userId,
                    role: candidateRole,
                    userVersion: 1,
                    active: !this.inactive.has(userId),
                  }
                : { state: 'absent', userId }
            })
          : [],
        checkedAt: request.window.checkedAt,
        validUntil: request.window.validUntil,
      }
    window.clock()
    return TeamOperationAuthoritySchema.parse({
      ...payload,
      snapshotHash: sha256Hex(canonicalTeamOperationAuthority(payload)),
    })
  }
}
