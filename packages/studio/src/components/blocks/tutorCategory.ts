import { CATEGORY_DISPLAY_NAMES } from '../../blockly/categoryNames'

export interface TutorToolboxItem {
  getName?: () => string
  getContents?: () => unknown
  getChildToolboxItems?: () => TutorToolboxItem[]
  setExpanded?: (expanded: boolean) => void
  /** A categoria "Procurar um bloco" (o conteúdo dela é o resultado da última busca). */
  szSearch?: boolean
}

export interface TutorToolbox {
  getToolboxItems?: () => TutorToolboxItem[]
  getSelectedItem?: () => TutorToolboxItem | null
  setSelectedItem?: (item: TutorToolboxItem) => void
}

export interface TutorWorkspace {
  getToolbox?: () => unknown
}

function normalized(value: string): string {
  return value.trim().toLocaleLowerCase('pt-BR')
}

function contentsIncludeBlockType(contents: unknown, blockType: string): boolean {
  if (!Array.isArray(contents)) return false
  return contents.some((entry) => {
    if (!entry || typeof entry !== 'object') return false
    const item = entry as Record<string, unknown>
    if (item.type === blockType) return true
    return contentsIncludeBlockType(item.contents, blockType)
  })
}

function findBlockOwner(items: TutorToolboxItem[], blockType: string): TutorToolboxItem | null {
  for (const item of items) {
    // A busca guarda o resultado da última procura: abri-la mostraria "Escreva para achar".
    if (item.szSearch) continue
    // A parent's serialized contents include every child. Prefer the actual leaf.
    const found = findBlockOwner(item.getChildToolboxItems?.() ?? [], blockType)
    if (found) {
      item.setExpanded?.(true)
      return found
    }
    try {
      if (contentsIncludeBlockType(item.getContents?.(), blockType)) return item
    } catch {
      // Categorias dinâmicas podem lançar antes de o flyout existir; seguimos pelos filhos.
    }
  }
  return null
}

function matchingCategoryPaths(
  items: TutorToolboxItem[],
  category: string,
  ancestors: TutorToolboxItem[] = [],
): TutorToolboxItem[][] {
  const wanted = normalized(category)
  // O catálogo fala o nome-chave ("HTML"); a paleta mostra o de exibição ("Página · HTML").
  const shown = normalized(CATEGORY_DISPLAY_NAMES[category] ?? category)
  const matches: TutorToolboxItem[][] = []
  for (const item of items) {
    if (item.szSearch) continue
    const path = [...ancestors, item]
    const name = normalized(item.getName?.() ?? '')
    if (name === wanted || name === shown) matches.push(path)
    matches.push(...matchingCategoryPaths(item.getChildToolboxItems?.() ?? [], category, path))
  }
  return matches
}

function findCategoryFallback(
  items: TutorToolboxItem[],
  category: string,
  subcategory?: string,
): TutorToolboxItem | null {
  const parents = matchingCategoryPaths(items, category)
  if (parents.length !== 1) return null
  let path = parents[0]!
  if (subcategory) {
    const sections = matchingCategoryPaths(
      path.at(-1)!.getChildToolboxItems?.() ?? [],
      subcategory,
      path,
    )
    if (sections.length > 1) return null
    if (sections.length === 1) path = sections[0]!
  }
  for (const ancestor of path.slice(0, -1)) ancestor.setExpanded?.(true)
  return path.at(-1)!
}

/**
 * Seleciona a categoria que contém o tipo autoritativo; o rótulo é só fallback
 * exato e sem ambiguidade. A subcategoria é procurada apenas dentro da categoria,
 * que num toolbox colapsável só expande em vez de abrir o flyout do bloco.
 */
export function openTutorCategory(
  workspace: TutorWorkspace,
  blockType: string,
  category: string,
  subcategory?: string,
): boolean {
  const toolbox = workspace.getToolbox?.() as TutorToolbox | null | undefined
  if (!toolbox?.getToolboxItems || !toolbox.setSelectedItem) return false
  const items = toolbox.getToolboxItems()
  const item =
    findBlockOwner(items, blockType) ?? findCategoryFallback(items, category, subcategory)
  if (!item) return false
  // Blockly toggles the selected category closed when it is selected again.
  if (toolbox.getSelectedItem?.() !== item) toolbox.setSelectedItem(item)
  return true
}
