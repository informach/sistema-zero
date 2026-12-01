import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { PalettePreference } from '@sistemazero/core/palette'
import type { LearningPreferencesRepository } from '../../domain/ports/learning-preferences-repository.port'

export class LearningPreferencesService {
  constructor(private readonly repository: LearningPreferencesRepository) {}
  async read(context: LearningStorageContext) {
    return { palette: await this.repository.getPalette(context) }
  }
  async save(context: LearningStorageContext, palette: PalettePreference) {
    await this.repository.setPalette(context, palette)
    return { palette }
  }
}
