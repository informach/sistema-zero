import type {
  CreatorToolPreferencePatch,
  CreatorToolPreferences,
} from '@sistemazero/core/creator-tools'
import type {
  KidsPlatformPreferencePatch,
  KidsPlatformPreferences,
  LeagueVisibility,
} from '@sistemazero/core/kids-platform'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { PalettePreference } from '@sistemazero/core/palette'

export interface LearningPreferences {
  palette: PalettePreference
  creatorTools: CreatorToolPreferences
  platform?: KidsPlatformPreferences
  /** Só da conta adulta: aparecer ou não no ranking e na liga, com o padrão aplicado (16/12/2026). */
  leagueVisibility?: LeagueVisibility
}

export interface LearningPreferencesRepository {
  getPreferences(context: LearningStorageContext): Promise<LearningPreferences>
  getPalette(context: LearningStorageContext): Promise<PalettePreference>
  setPalette(
    context: LearningStorageContext,
    palette: PalettePreference,
  ): Promise<LearningPreferences>
  setPlatformPreference(
    context: LearningStorageContext,
    patch: KidsPlatformPreferencePatch,
  ): Promise<LearningPreferences>
  setCreatorToolPreference(
    context: LearningStorageContext,
    patch: CreatorToolPreferencePatch,
  ): Promise<LearningPreferences>
}
