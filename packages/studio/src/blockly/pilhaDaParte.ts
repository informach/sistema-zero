import * as Blockly from 'blockly/core'
import { isCenaHatType } from '../official-extensions/cena-viva/faisca'
import { PROJECT_AREA_FRAME_TYPES } from './projectAreas'

/**
 * As pilhas das partes do Inventor ("Testar só esta parte", prancha F1). Só as pilhas que podem
 * ficar de fora num teste: os filhos diretos das áreas Eventos e Laços e os chapéus da Cena Viva.
 */
const AREAS_DE_PILHA = new Set(['sz_frame_events', 'sz_frame_loops'])

/** A raiz da pilha de um bloco: o filho direto da área, ou o chapéu da Cena Viva. */
export function raizDaPilha(bloco: Blockly.Block | null): Blockly.Block | null {
  let atual = bloco
  while (atual) {
    const pai: Blockly.Block | null = atual.getParent()
    if (!pai) return isCenaHatType(atual.type) ? atual : null
    if (PROJECT_AREA_FRAME_TYPES.has(pai.type)) return AREAS_DE_PILHA.has(pai.type) ? atual : null
    atual = pai
  }
  return null
}

/** A pilha do bloco escolhido na bancada (ou nada, se o bloco não está numa pilha que sai). */
export function pilhaEscolhida(): { id: string; titulo: string } | null {
  let escolhido: unknown = null
  try {
    escolhido = Blockly.getSelected()
  } catch {
    return null
  }
  if (!(escolhido instanceof Blockly.BlockSvg)) return null
  const raiz = raizDaPilha(escolhido)
  return raiz ? { id: raiz.id, titulo: raiz.toString(30) } : null
}

const CLASSE = 'sz-inventor-na-parte'
const ESTILO = 'sz-inventor-na-parte-estilo'

/** Acende (com contorno roxo) as pilhas da parte em teste; tira das outras. Só aparência. */
export function acenderPilhas(ids: readonly string[]): void {
  let bancada: Blockly.WorkspaceSvg | null = null
  try {
    bancada = Blockly.getMainWorkspace() as Blockly.WorkspaceSvg | null
  } catch {
    return
  }
  if (!bancada || typeof bancada.getAllBlocks !== 'function' || typeof document === 'undefined')
    return
  if (!document.getElementById(ESTILO)) {
    const style = document.createElement('style')
    style.id = ESTILO
    style.textContent = `.${CLASSE}>.blocklyPath{stroke:#6b3fd1!important;stroke-width:3px!important}`
    document.head.appendChild(style)
  }
  const acesas = new Set(ids)
  for (const bloco of bancada.getAllBlocks(false)) {
    if (!(bloco instanceof Blockly.BlockSvg)) continue
    if (acesas.has(bloco.id)) bloco.addClass(CLASSE)
    else bloco.removeClass(CLASSE)
  }
}
