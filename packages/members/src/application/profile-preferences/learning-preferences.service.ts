import type { CreatorToolPreferencePatch } from '@sistemazero/core/creator-tools'
import type { KidsPlatformPreferencePatch } from '@sistemazero/core/kids-platform'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { PalettePreference } from '@sistemazero/core/palette'
import type {
  LearningPreferences,
  LearningPreferencesRepository,
} from '../../domain/ports/learning-preferences-repository.port'
import { adultLeagueVisibility } from '../../domain/ports/ranking-self-only.port'

/**
 * O adulto que nunca escolheu não aparece no ranking nem na liga (decisão de 16/12/2026). A vista da
 * conta adulta traz o valor efetivo em `platform.leagueSelfOnly` (o interruptor do Família lê dali)
 * e `leagueVisibility` (`chosen`: já escolheu). Nada é gravado; a criança segue como está guardado.
 */
export function withLeagueVisibility(
  context: LearningStorageContext,
  preferences: LearningPreferences,
): LearningPreferences {
  if (context.kind !== 'adult_account') return preferences
  const leagueVisibility = adultLeagueVisibility(preferences.platform?.leagueSelfOnly)
  return {
    ...preferences,
    platform: {
      ...(preferences.platform ?? { version: 1 }),
      leagueSelfOnly: leagueVisibility.selfOnly,
    },
    leagueVisibility,
  }
}

export class LearningPreferencesService {
  constructor(private readonly repository: LearningPreferencesRepository) {}
  async read(context: LearningStorageContext) {
    return withLeagueVisibility(context, await this.repository.getPreferences(context))
  }
  async save(context: LearningStorageContext, palette: PalettePreference) {
    return withLeagueVisibility(context, await this.repository.setPalette(context, palette))
  }
  async savePlatform(context: LearningStorageContext, patch: KidsPlatformPreferencePatch) {
    return withLeagueVisibility(
      context,
      await this.repository.setPlatformPreference(context, patch),
    )
  }
  async saveCreatorTool(context: LearningStorageContext, patch: CreatorToolPreferencePatch) {
    return withLeagueVisibility(
      context,
      await this.repository.setCreatorToolPreference(context, patch),
    )
  }
}
