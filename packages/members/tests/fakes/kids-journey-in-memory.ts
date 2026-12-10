import type { KidsJourneyRepository } from '../../src/domain/ports/kids-journey-repository.port'
import type { InMemoryGamificationRepository } from './in-memory'

/**
 * O registro dos perfis Kids do buildApp (a linha da admissão em `kids_journey_earned`), igual ao
 * real (`readKidsRegistryOwners`): só quem está em `owners` foi admitido; `unavailableProfiles`
 * simula o perfil não admitido. Lote FC2: o perfil de gamificação não registra mais ninguém por
 * conta própria (o real nunca lê o perfil de gamificação para dizer quem foi admitido).
 */
export class InMemoryKidsJourneySnapshots implements Pick<KidsJourneyRepository, 'listOwners'> {
  readonly owners = new Map<string, string>()
  readonly unavailableProfiles = new Set<string>()
  constructor(private readonly gamification: Pick<InMemoryGamificationRepository, 'accountIds'>) {}

  /**
   * A admissão que o Auth faz ao criar o perfil, para o perfil de uma sessão de estudo dos testes
   * HTTP. Como a admissão real, ela grava a conta dona do perfil: a do perfil de gamificação Kids
   * que já existe (o teste que fixa outra conta prevalece e a sessão de outra conta é recusada) ou,
   * sem ele, a da sessão. O perfil de gamificação sem conta (escola) não é admitido pela conta.
   */
  admitSession(profileId: string, accountId: string) {
    if (this.owners.has(profileId)) return
    const key = `${profileId}:kids`
    if (this.gamification.accountIds.has(key) && this.gamification.accountIds.get(key) === null)
      return
    this.owners.set(profileId, this.gamification.accountIds.get(key) ?? accountId)
  }

  async listOwners(profileIds: readonly string[]) {
    return profileIds.flatMap((userId) => {
      const accountId = this.owners.get(userId)
      return accountId && !this.unavailableProfiles.has(userId) ? [{ userId, accountId }] : []
    })
  }
}
