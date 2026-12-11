import * as Blockly from 'blockly/core'
import { attachHoldToHear } from '../../blockly/holdToHear'
import { attachTapToAdd } from '../../blockly/tapToAdd'
import {
  cenaBlockFieldNames,
  cenaBlockSpeech,
  cenaDrawerSpeech,
  ensureCenaDrawerStyle,
  isCenaCommandType,
  isCenaHatType,
} from '../../official-extensions/cena-viva/faisca'

/**
 * O editor de blocos no jeito da faixa Faísca (C4), ligado na injeção do workspace:
 *
 * - encaixe mais fácil: raio 48 (o padrão do Blockly é 28), para o bloco grudar com um gesto
 *   menos preciso. ⚠️ O raio é GLOBAL no Blockly: o primeiro editor Faísca aberto o aplica e o
 *   último a fechar devolve o anterior (dois editores na página fecham em qualquer ordem);
 * - segurar para ouvir (blocos e gavetas) e tocar para encaixar (a alternativa ao arrastar);
 * - as gavetas com ícone (CSS das gavetas, uma vez na página).
 */
const FAISCA_SNAP_RADIUS = 48

let openEditors = 0
let savedSnap: { snap: number; connecting: number } | null = null

function holdSnapRadius(): () => void {
  if (openEditors === 0) {
    savedSnap = { snap: Blockly.config.snapRadius, connecting: Blockly.config.connectingSnapRadius }
    Blockly.config.snapRadius = FAISCA_SNAP_RADIUS
    Blockly.config.connectingSnapRadius = FAISCA_SNAP_RADIUS
  }
  openEditors += 1
  let released = false
  return () => {
    if (released) return
    released = true
    openEditors -= 1
    if (openEditors === 0 && savedSnap) {
      Blockly.config.snapRadius = savedSnap.snap
      Blockly.config.connectingSnapRadius = savedSnap.connecting
      savedSnap = null
    }
  }
}

export function attachFaiscaEditor(workspace: Blockly.WorkspaceSvg): () => void {
  ensureCenaDrawerStyle()
  const releaseSnap = holdSnapRadius()
  const detachHold = attachHoldToHear(workspace, {
    blockText: (block) => {
      const values = Object.fromEntries(
        cenaBlockFieldNames(block.type).map((name) => [name, String(block.getFieldValue(name))]),
      )
      const tooltip = typeof block.tooltip === 'string' ? block.tooltip : null
      return cenaBlockSpeech(block.type, values) ?? tooltip
    },
    categoryText: cenaDrawerSpeech,
  })
  const detachTap = attachTapToAdd(workspace, {
    isRoot: isCenaHatType,
    isCommand: isCenaCommandType,
  })
  return () => {
    detachHold()
    detachTap()
    releaseSnap()
  }
}

/** A classe do bloco que a Cena Viva roda agora (jeito do Explorador; o CSS é o das gavetas). */
export const CENA_LIT_CLASS = 'sz-cv-aceso'

/**
 * Acende os blocos de `next` e apaga os de `previous` que saíram (o bloco aceso do Explorador,
 * L8). Bloco que não existe mais (apagado no meio da partida) é ignorado. Devolve os acesos.
 */
export function setCenaLitBlocks(
  workspace: Blockly.WorkspaceSvg,
  previous: readonly string[],
  next: readonly string[],
): string[] {
  for (const id of previous) {
    if (next.includes(id)) continue
    const block = workspace.getBlockById(id) as Blockly.BlockSvg | null
    block?.removeClass(CENA_LIT_CLASS)
  }
  const lit: string[] = []
  for (const id of next) {
    const block = workspace.getBlockById(id) as Blockly.BlockSvg | null
    if (!block || typeof block.addClass !== 'function') continue
    block.addClass(CENA_LIT_CLASS)
    lit.push(id)
  }
  return lit
}
