import data from './catalog-data.json'
import { casoDoInventor, PESSOAS_DA_FILA } from './client/inventor'
import { casoDoVisionario } from './client/visionario'
import type { ToolFamilyId, ToolLaunch } from './types'

export const ACTIVITY_LAB_ENGINE_VERSION = 'missao-saber-labs-e26917c-v1'
export const ACTIVITY_LAB_SOURCE_COMMIT = 'e26917c48774e10cd3587b060056de831790f597'

export type ActivityLabCatalogEntry = Readonly<{
  family: ToolFamilyId
  label: string
  modes: readonly Readonly<{ id: string; title: string; grades: readonly number[] }>[]
}>

/** Metadados públicos, sem soluções. Anos aqui são limites técnicos, não indicação pedagógica. */
export const ACTIVITY_LAB_CATALOG = data.families as readonly ActivityLabCatalogEntry[]

export function findActivityLabMode(launch: Pick<ToolLaunch, 'family' | 'mode'>) {
  return ACTIVITY_LAB_CATALOG.find((entry) => entry.family === launch.family)?.modes.find(
    (entry) => entry.id === launch.mode,
  )
}

export function activityLabChoices(launch: ToolLaunch): readonly string[] | undefined {
  if (casoDoInventor(launch)?.kind === 'order') return PESSOAS_DA_FILA
  const doVisionario = casoDoVisionario(launch)
  if (doVisionario) return doVisionario.choices
  const key = `${launch.family}.${launch.mode}.${launch.grade}.${launch.variant}`
  const contexts = data.choiceContexts as Record<string, number>
  const index = contexts[key]
  return index === undefined ? undefined : data.choiceSets[index]
}
