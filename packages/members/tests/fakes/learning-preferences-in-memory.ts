import {
  type CreatorToolPreferencePatch,
  type CreatorToolPreferences,
  withCreatorToolPreference,
} from '@sistemazero/core/creator-tools'
import {
  type KidsPlatformPreferencePatch,
  KidsPlatformPreferencePatchSchema,
  type KidsPlatformPreferences,
} from '@sistemazero/core/kids-platform'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { PalettePreference } from '@sistemazero/core/palette'
import type {
  LearningPreferences,
  LearningPreferencesRepository,
} from '../../src/domain/ports/learning-preferences-repository.port'

export class InMemoryLearningPreferencesRepository implements LearningPreferencesRepository {
  private readonly platform = new Map<string, KidsPlatformPreferences>()
  private readonly palettes = new Map<string, PalettePreference>()
  private readonly creatorTools = new Map<string, CreatorToolPreferences>()
  private key(context: LearningStorageContext) {
    return context.kind === 'adult_account'
      ? `adult_account:${context.accountId}`
      : `learner_profile:${context.scope.identity.profileId}`
  }
  async getPalette(context: LearningStorageContext) {
    return this.palettes.get(this.key(context)) ?? null
  }
  async getPreferences(context: LearningStorageContext): Promise<LearningPreferences> {
    return structuredClone({
      ...(this.platform.has(this.key(context))
        ? { platform: this.platform.get(this.key(context)) }
        : {}),
      palette: await this.getPalette(context),
      creatorTools: this.creatorTools.get(this.key(context)) ?? { version: 1, tools: {} },
    })
  }
  async setPalette(context: LearningStorageContext, palette: PalettePreference) {
    this.palettes.set(this.key(context), palette)
    return this.getPreferences(context)
  }
  async setPlatformPreference(context: LearningStorageContext, input: KidsPlatformPreferencePatch) {
    const { platform } = KidsPlatformPreferencePatchSchema.parse(input)
    if (platform === null) this.platform.delete(this.key(context))
    else
      this.platform.set(this.key(context), { ...this.platform.get(this.key(context)), ...platform })
    return this.getPreferences(context)
  }
  async setCreatorToolPreference(
    context: LearningStorageContext,
    patch: CreatorToolPreferencePatch,
  ) {
    const key = this.key(context)
    this.creatorTools.set(
      key,
      withCreatorToolPreference(
        this.creatorTools.get(key) ?? { version: 1, tools: {} },
        patch.tool,
        patch.preference,
      ),
    )
    return this.getPreferences(context)
  }
}
