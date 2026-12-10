import type { JourneyLevelSlug } from './catalog'

export const AI_APPS_MIN_LEVEL: JourneyLevelSlug = 'hacker'
export const FREE_CREATION_MIN_LEVEL: JourneyLevelSlug = 'coder'
export const THREE_D_CREATION_MIN_LEVEL: JourneyLevelSlug = 'explorer'

/** Structural family vocabulary; the Kids policy capabilities decide acquired bands. */
export type MoldaToolBand = 'basic' | 'intermediate' | 'professional'

/** Os limiares antigos dos postos por ferramenta (o vocabulário `CreativeToolId` das telas). */
export const CREATIVE_TOOL_LEVELS = {
  'estudio-completo': FREE_CREATION_MIN_LEVEL,
  pinta: FREE_CREATION_MIN_LEVEL,
  pensa: AI_APPS_MIN_LEVEL,
  molda: THREE_D_CREATION_MIN_LEVEL,
} as const
export type CreativeToolId = keyof typeof CREATIVE_TOOL_LEVELS
