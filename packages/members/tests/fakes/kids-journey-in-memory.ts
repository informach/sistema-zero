import type { KidsJourneyRepository } from '../../src/domain/ports/kids-journey-repository.port'
import type { InMemoryGamificationRepository } from './in-memory'

/**
 * O registro dos perfis Kids do buildApp (a linha da admissão): uma coorte já admitida. O dono vem
 * de `owners` ou da conta gravada no perfil de gamificação; `unavailableProfiles` simula o perfil
 * não admitido. Lote FC1: sem a Jornada (o `courseCurriculum` e o snapshot saíram), só o registro.
 */
export class InMemoryKidsJourneySnapshots implements Pick<KidsJourneyRepository, 'listOwners'> {
  readonly owners = new Map<string, string>()
  readonly unavailableProfiles = new Set<string>()
  constructor(private readonly gamification: Pick<InMemoryGamificationRepository, 'accountIds'>) {}

  /**
   * A admissão que o Auth faz ao criar o perfil, para o perfil de uma sessão de estudo dos testes
   * HTTP: só registra quem ainda não tem dono conhecido (o teste que fixa outra conta prevalece).
   */
  admitSession(profileId: string, accountId: string) {
    if (this.owners.has(profileId) || this.gamification.accountIds.has(`${profileId}:kids`)) return
    this.owners.set(profileId, accountId)
  }

  async listOwners(profileIds: readonly string[]) {
    return profileIds.flatMap((userId) => {
      const accountId =
        this.owners.get(userId) ?? this.gamification.accountIds.get(`${userId}:kids`)
      return accountId && !this.unavailableProfiles.has(userId) ? [{ userId, accountId }] : []
    })
  }
}
