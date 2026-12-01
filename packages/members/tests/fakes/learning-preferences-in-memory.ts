import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { PalettePreference } from '@sistemazero/core/palette'
import type { LearningPreferencesRepository } from '../../src/domain/ports/learning-preferences-repository.port'

export class InMemoryLearningPreferencesRepository implements LearningPreferencesRepository {
  private readonly palettes = new Map<string, PalettePreference>()
  private key(context: LearningStorageContext) {
    return context.kind === 'adult_account'
      ? `adult_account:${context.accountId}`
      : `learner_profile:${context.scope.identity.profileId}`
  }
  async getPalette(context: LearningStorageContext) {
    return this.palettes.get(this.key(context)) ?? null
  }
  async setPalette(context: LearningStorageContext, palette: PalettePreference) {
    this.palettes.set(this.key(context), palette)
  }
}
