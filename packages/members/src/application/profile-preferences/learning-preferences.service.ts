import type { CreatorToolPreferencePatch } from '@sistemazero/core/creator-tools'
import type { KidsPlatformPreferencePatch } from '@sistemazero/core/kids-platform'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { PalettePreference } from '@sistemazero/core/palette'
import type { LearningPreferencesRepository } from '../../domain/ports/learning-preferences-repository.port'

export class LearningPreferencesService {
  constructor(private readonly repository: LearningPreferencesRepository) {}
  async read(context: LearningStorageContext) {
    return this.repository.getPreferences(context)
  }
  async save(context: LearningStorageContext, palette: PalettePreference) {
    return this.repository.setPalette(context, palette)
  }
  async savePlatform(context: LearningStorageContext, patch: KidsPlatformPreferencePatch) {
    return this.repository.setPlatformPreference(context, patch)
  }
  async saveCreatorTool(context: LearningStorageContext, patch: CreatorToolPreferencePatch) {
    return this.repository.setCreatorToolPreference(context, patch)
  }
}
