import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { PalettePreference } from '@sistemazero/core/palette'

export interface LearningPreferencesRepository {
  getPalette(context: LearningStorageContext): Promise<PalettePreference>
  setPalette(context: LearningStorageContext, palette: PalettePreference): Promise<void>
}
