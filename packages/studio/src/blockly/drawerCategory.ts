import * as Blockly from 'blockly/core'
import { PROJECT_AREAS_CATEGORY, PROJECT_BLOCKS_CATEGORY } from './toolboxNames'

/**
 * A gaveta dos blocos com os ganchos do desenho do Kids (`styles/gavetas.css`): a cor da categoria
 * em `--sz-gaveta-cor`, o desenho em `data-sz-gaveta` e o emoji do nome numa folha própria, que o
 * Kids esconde. O TEXTO do rótulo não muda: é por ele que o robô das aulas gravadas, o "segurar
 * para ouvir" e os e2e acham a gaveta.
 */

const SEARCH_LABEL = /^🔎/u
/** O emoji do começo do nome: tudo o que vem antes da primeira letra ou número. */
export const LEADING_EMOJI = /^[^\p{L}\p{N}\s]+\s+/u

/** O desenho da gaveta: o que a paleta já marcou (`sz-cat-icon--*`) ou o das três que têm emoji no nome. */
function drawerIcon(name: string, label: Element): string {
  const marked = /(?:^|\s)sz-cat-icon--(\S+)/.exec(label.className)?.[1]
  if (marked) return marked
  if (name === PROJECT_AREAS_CATEGORY) return 'areas'
  if (name === PROJECT_BLOCKS_CATEGORY) return 'mine'
  return SEARCH_LABEL.test(name) ? 'search' : 'blocks'
}

export function decorateDrawerRow(
  row: HTMLElement | null,
  label: Element | null,
  colour: string,
): void {
  if (!row || !label) return
  const name = label.textContent ?? ''
  row.dataset.szGaveta = drawerIcon(name, label)
  row.style.setProperty('--sz-gaveta-cor', colour)
  const emoji = LEADING_EMOJI.exec(name)?.[0]
  if (!emoji) return
  const mark = document.createElement('span')
  mark.className = 'sz-gaveta-emoji'
  mark.textContent = emoji
  label.replaceChildren(mark, name.slice(emoji.length))
}

class DrawerCategory extends Blockly.ToolboxCategory {
  protected override createDom_(): HTMLDivElement {
    const dom = super.createDom_()
    decorateDrawerRow(this.rowDiv_, this.labelDom_, this.colour_)
    return dom
  }
}

class CollapsibleDrawerCategory extends Blockly.CollapsibleToolboxCategory {
  override createDom_(): HTMLDivElement {
    const dom = super.createDom_()
    decorateDrawerRow(this.rowDiv_, this.labelDom_, this.colour_)
    return dom
  }
}

export function registerDrawerCategory(): void {
  const { TOOLBOX_ITEM } = Blockly.registry.Type
  Blockly.registry.register(
    TOOLBOX_ITEM,
    Blockly.ToolboxCategory.registrationName,
    DrawerCategory,
    true,
  )
  Blockly.registry.register(
    TOOLBOX_ITEM,
    Blockly.CollapsibleToolboxCategory.registrationName,
    CollapsibleDrawerCategory,
    true,
  )
}
