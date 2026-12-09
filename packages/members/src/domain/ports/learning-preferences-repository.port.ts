import type {
  CreatorToolPreferencePatch,
  CreatorToolPreferences,
} from '@sistemazero/core/creator-tools'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { PalettePreference } from '@sistemazero/core/palette'

export interface LearningPreferences {
  palette: PalettePreference
  creatorTools: CreatorToolPreferences
}

export interface LearningPreferencesRepository {
  getPreferences(context: LearningStorageContext): Promise<LearningPreferences>
  getPalette(context: LearningStorageContext): Promise<PalettePreference>
  setPalette(
    context: LearningStorageContext,
    palette: PalettePreference,
  ): Promise<LearningPreferences>
  setCreatorToolPreference(
    context: LearningStorageContext,
    patch: CreatorToolPreferencePatch,
  ): Promise<LearningPreferences>
}
