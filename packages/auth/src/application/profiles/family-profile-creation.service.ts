import type { VerifiedActor } from '@sistemazero/core/family-identity'
import type { Logger } from '@sistemazero/core/logging'
import type {
  FamilyAdmissionChangeCommand,
  FamilyAdmissionView,
  FamilyProfilePreparation,
  PrepareFamilyProfileCommand,
} from '@sistemazero/core/profile-admission'
import { FamilyProfileCreationDirectoryQuerySchema } from '@sistemazero/core/profile-admission/families'
import type { FamilyAdmissionRepository } from '../../domain/ports/family-admission-repository.port'
import type { FamilyProfileCreationRepository } from '../../domain/ports/family-profile-creation-repository.port'
import type { FamilyProfileDirectory } from '../../domain/ports/family-profile-directory.port'
import type { FamilyAdmissionService } from './family-admission.service'

const KICK_LEASE_MS = 30_000

/**
 * Parent-facing creation by source. Preparation is one local transaction; the remote reservation
 * and materialization run in the existing admission worker, here only nudged for this profile
 * after the commit (no HTTP under locks, failure keeps the durable pending job).
 */
export class FamilyProfileCreationService {
  constructor(
    private readonly creation: FamilyProfileCreationRepository,
    private readonly admissions: Pick<FamilyAdmissionRepository, 'change' | 'view'>,
    private readonly clock: () => Date,
    private readonly logger: Logger,
    private readonly directory: FamilyProfileDirectory,
    private readonly worker?: Pick<FamilyAdmissionService, 'processNext'>,
  ) {}

  families(actor: VerifiedActor, query: unknown) {
    return this.directory.list(actor, FamilyProfileCreationDirectoryQuerySchema.parse(query))
  }

  async prepare(
    actor: VerifiedActor,
    command: PrepareFamilyProfileCommand,
  ): Promise<FamilyProfilePreparation> {
    const preparation = await this.creation.prepare(actor, command)
    if (preparation.admission === 'pending') await this.nudge(preparation.profileId)
    return preparation
  }

  view(actor: VerifiedActor, profileId: string): Promise<FamilyAdmissionView> {
    return this.admissions.view(actor, profileId)
  }

  async change(
    actor: VerifiedActor,
    command: FamilyAdmissionChangeCommand,
  ): Promise<FamilyAdmissionView> {
    const result = await this.admissions.change(actor, command)
    await this.nudge(command.profileId)
    return result
  }

  /** Best effort: the background worker repeats the same durable job if this attempt fails. */
  private async nudge(profileId: string) {
    if (!this.worker) return
    const at = this.clock()
    if (!Number.isFinite(at.getTime())) return
    try {
      await this.worker.processNext(at, new Date(at.getTime() + KICK_LEASE_MS), profileId)
    } catch {
      this.logger.warn('profile.family_admission.nudge_failed', { profileId })
    }
  }
}
