import { SERVER_BLOCK_CATALOG } from '../blockly/blockCatalog'
import { opensPythonCreation } from '../python/course-unlocks'

// A Multiplayer block earned in a lesson or a library opens no free creation on its own (MP-30):
// the companion only plays next to an engine.
const javaScriptBlocks = new Set(
  SERVER_BLOCK_CATALOG.filter(({ extension }) => extension !== 'multiplayer').map(
    ({ type }) => type,
  ),
)

/**
 * Server-side curriculum identity, never inferred from a prefix or the chosen project language.
 */
export function hasStudioLanguageAchievement(
  language: 'javascript' | 'python',
  blocks: readonly string[],
): boolean {
  return blocks.some((id) =>
    language === 'python' ? opensPythonCreation(id) : javaScriptBlocks.has(id),
  )
}
