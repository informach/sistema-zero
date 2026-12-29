import type { SerializedBlocklyBlock } from '../codecs/types'
import type { JSStatement } from '../ir/schema'
import type { ExtensionHat, HatExtensionAreaSet } from './extensionAreaSet'

/**
 * Os chapéus de uma extensão de volta para o canvas (IR → blocos): cada chapéu é uma pilha solta
 * com os campos dele e os comandos encaixados embaixo (`next`). Módulo puro, sem Blockly.
 */
export function hatToBlock(
  hat: ExtensionHat,
  set: HatExtensionAreaSet,
  statementsToBlocks: (statements: JSStatement[], top: boolean) => SerializedBlocklyBlock[],
): SerializedBlocklyBlock {
  const children = set.inHat(hat, () => statementsToBlocks(hat.body, false))
  for (let i = 0; i < children.length - 1; i++) {
    const current = children[i]
    const following = children[i + 1]
    if (current && following) current.next = { block: following }
  }
  const first = children[0]
  return {
    type: hat.frame,
    ...(hat.id ? { id: hat.id } : {}),
    fields: { ...hat.fields },
    ...(first ? { next: { block: first } } : {}),
  }
}

/** Altura estimada de um bloco de comando com figura (cerca de 73 a 82 px na escala 1). */
const ROW_HEIGHT = 84
const STACK_GAP = 56
const COLUMN_WIDTH = 360
const COLUMNS = 2

/** Quantas fileiras de bloco uma pilha ocupa, contando os encaixes de dentro (o Repetir). */
function stackRows(block: SerializedBlocklyBlock | undefined): number {
  let rows = 0
  for (let current = block; current; current = current.next?.block) {
    rows += 1
    // Um encaixe de comandos (o Repetir) ocupa as fileiras dos filhos mais a borda de baixo.
    for (const input of Object.values(current.inputs ?? {}))
      if (input.block && !input.shadow) rows += stackRows(input.block) + 0.5
  }
  return rows
}

/**
 * Posições das pilhas: em fileiras de duas, lado a lado na mesma altura, e a fileira seguinte
 * abaixo da pilha mais alta da anterior. ⚠️ É o que mantém a ordem dos chapéus no round-trip: o
 * `buildIR` lê o canvas por `getTopBlocks(true)` (de cima para baixo, e da esquerda para a
 * direita na mesma altura), então nenhuma pilha de uma fileira pode começar acima de outra.
 */
export function layoutHatStacks(
  stacks: readonly SerializedBlocklyBlock[],
  left: number,
  top: number,
): SerializedBlocklyBlock[] {
  let rowTop = top
  let rowBottom = top
  return stacks.map((stack, index) => {
    const column = index % COLUMNS
    if (column === 0 && index > 0) rowTop = rowBottom
    rowBottom = Math.max(rowBottom, rowTop + stackRows(stack) * ROW_HEIGHT + STACK_GAP)
    return { ...stack, x: left + column * COLUMN_WIDTH, y: rowTop }
  })
}
