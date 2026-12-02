import type * as Blockly from 'blockly/core'
import { PYTHON_PALETTE_GROUPS, pythonCategoryColour, pythonCategoryLabel } from './paletteGroups'
import type { PythonCatalogEntry } from './selection'

type Category = Blockly.utils.toolbox.StaticCategoryInfo
type Item = Blockly.utils.toolbox.ToolboxItemInfo

const category = (name: string, colour: string | undefined): Category => ({
  kind: 'category',
  name,
  contents: [],
  id: undefined,
  colour,
  categorystyle: undefined,
  cssconfig: undefined,
  hidden: undefined,
})

/**
 * As categorias da paleta Python: grupo › subcategoria e, quando a entrada tem seção, mais um
 * nível com a seção no mesmo tom da subcategoria (a forma das extensões JavaScript, ver
 * `buildExtensionPalette`). Sem seção, a subcategoria recebe os blocos direto. A ordem é a das
 * entradas (já ordenadas pela seleção); uma seção aparece onde surge a primeira entrada dela.
 */
export function pythonToolboxCategories(
  entries: readonly PythonCatalogEntry[],
  blockInfo: (entry: PythonCatalogEntry) => Blockly.utils.toolbox.BlockInfo,
): Category[] {
  const groups = new Map<string, Category>()
  const targets = new Map<string, Category>()
  for (const entry of entries) {
    const groupName = entry.path[0]!
    const subcategory = entry.path[1]!
    let group = groups.get(groupName)
    if (!group) {
      group = category(groupName, PYTHON_PALETTE_GROUPS[entry.owner].colour)
      groups.set(groupName, group)
    }
    const key = entry.path.join(' › ')
    let target = targets.get(key)
    if (!target) {
      target = category(
        pythonCategoryLabel(entry.owner, subcategory),
        pythonCategoryColour(entry.owner, subcategory),
      )
      targets.set(key, target)
      ;(group.contents as Item[]).push(target)
    }
    if (entry.section) {
      const sectionKey = `${key} › ${entry.section}`
      let section = targets.get(sectionKey)
      if (!section) {
        section = category(entry.section, target.colour)
        targets.set(sectionKey, section)
        ;(target.contents as Item[]).push(section)
      }
      target = section
    }
    ;(target.contents as Item[]).push(blockInfo(entry))
  }
  return [...groups.values()]
}

/** O caminho que a busca mostra acima de cada grupo de resultados, com a seção quando há. */
export function pythonPaletteEntryLabel(entry: PythonCatalogEntry): string {
  return [
    entry.path[0],
    pythonCategoryLabel(entry.owner, entry.path[1]!),
    ...(entry.section ? [entry.section] : []),
  ].join(' › ')
}
