import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import { GuardianService } from '../../src/application/guardians/guardian.service'
import { GuardianVersionConflictError } from '../../src/domain/family/family.errors'
import type {
  FamilyRepository,
  GuardianPermissionsUpdateCommand,
  GuardianPermissionsUpdateResult,
} from '../../src/domain/ports/family-repository.port'
import { ParentReauthenticationRequiredError } from '../../src/domain/study-access/errors'

/** F11 (redesenho do Família pelo perfil Realizador, 12/12/2026): mudar o que quem acompanha pode. */
const actor: VerifiedActor = {
  actorId: randomUUID(),
  sessionId: randomUUID(),
  familyId: null,
  kind: 'adult',
  effectiveProfileId: null,
  supportCaseId: null,
  authorizationVersion: 1,
}
const command = {
  profileId: randomUUID(),
  guardianUserId: randomUUID(),
  permissions: ['read_progress'],
  expectedVersion: 3,
  requestId: randomUUID(),
}

function service(result: GuardianPermissionsUpdateResult) {
  const calls: GuardianPermissionsUpdateCommand[] = []
  const families = {
    updateCompanionPermissions: async (input: GuardianPermissionsUpdateCommand) => {
      calls.push(input)
      return result
    },
  } as unknown as FamilyRepository
  return { service: new GuardianService(families, () => new Date()), calls }
}

describe('mudar as permissões de quem acompanha', () => {
  test('repassa a lista nova e devolve a versão', async () => {
    const { service: guardians, calls } = service({ outcome: 'updated', authorizationVersion: 4 })
    expect(await guardians.updateCompanionPermissions(actor, command, true)).toEqual({
      authorizationVersion: 4,
    })
    expect(calls[0]).toMatchObject({
      actorUserId: actor.actorId,
      permissions: ['read_progress'],
      expectedVersion: 3,
    })
  })

  test('pede login recente, recusa lista inválida e traduz os desfechos', async () => {
    const ok = service({ outcome: 'updated', authorizationVersion: 4 }).service
    await expect(ok.updateCompanionPermissions(actor, command, false)).rejects.toBeInstanceOf(
      ParentReauthenticationRequiredError,
    )
    await expect(
      ok.updateCompanionPermissions(
        actor,
        { ...command, permissions: ['read_progress', 'read_progress'] },
        true,
      ),
    ).rejects.toBeInstanceOf(ValidationError)
    await expect(
      service({ outcome: 'version_conflict' }).service.updateCompanionPermissions(
        actor,
        command,
        true,
      ),
    ).rejects.toBeInstanceOf(GuardianVersionConflictError)
    await expect(
      service({ outcome: 'not_held' }).service.updateCompanionPermissions(actor, command, true),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })
})
