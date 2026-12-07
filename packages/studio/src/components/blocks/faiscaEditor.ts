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
 *   menos preciso. ⚠️ O raio é GLOBAL no Blockly: vale enquanto este editor existir e volta ao
 *   anterior no descarte;
 * - segurar para ouvir (blocos e gavetas) e tocar para encaixar (a alternativa ao arrastar);
 * - as gavetas com ícone (CSS das gavetas, uma vez na página).
 */
const FAISCA_SNAP_RADIUS = 48

export function attachFaiscaEditor(workspace: Blockly.WorkspaceSvg): () => void {
  ensureCenaDrawerStyle()
  const previous = {
    snap: Blockly.config.snapRadius,
    connecting: Blockly.config.connectingSnapRadius,
  }
  Blockly.config.snapRadius = FAISCA_SNAP_RADIUS
  Blockly.config.connectingSnapRadius = FAISCA_SNAP_RADIUS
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
    Blockly.config.snapRadius = previous.snap
    Blockly.config.connectingSnapRadius = previous.connecting
  }
}
