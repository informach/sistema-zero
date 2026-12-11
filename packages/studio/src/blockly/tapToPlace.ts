import * as Blockly from 'blockly/core'

/**
 * "Tocar no bloco e depois no lugar" (o Inventor no tablet deitado, proposta visual de 11/12/2026,
 * prancha T2): o guia pede alternativa ao arrastar no toque. Tocar num bloco da gaveta já faz o
 * Blockly criá-lo na bancada (como no "tocar para encaixar" da Faísca); aqui ele fica ESPERANDO o
 * lugar: o próximo bloco que a criança tocar recebe o novo embaixo dele (um comando) ou na primeira
 * entrada vazia que aceita (um valor). Um chapéu fica onde o Blockly o pôs.
 */

const TAP_SLOP_PX = 10
/** O toque na gaveta e a criação do bloco chegam juntos. */
const TAP_WINDOW_MS = 600
/** Quanto tempo o bloco novo espera o lugar. */
const ESPERA_MS = 20_000

/**
 * Encaixa `novo` no lugar `alvo`: embaixo dele, se os dois são comandos; senão, na primeira
 * entrada vazia do alvo que aceita o valor. Devolve se encaixou.
 */
export function encaixarNoLugar(novo: Blockly.Block, alvo: Blockly.Block): boolean {
  if (novo === alvo || novo.getDescendants(false).includes(alvo)) return false
  const checker = novo.workspace.connectionChecker
  if (novo.previousConnection && alvo.nextConnection) {
    if (!checker.canConnect(novo.previousConnection, alvo.nextConnection, false)) return false
    alvo.nextConnection.connect(novo.previousConnection)
    return true
  }
  if (novo.outputConnection) {
    for (const input of alvo.inputList) {
      const conexao = input.connection
      if (
        !conexao ||
        conexao.type !== Blockly.INPUT_VALUE ||
        conexao.targetBlock()?.isShadow() === false
      )
        continue
      if (!checker.canConnect(novo.outputConnection, conexao, false)) continue
      conexao.connect(novo.outputConnection)
      return true
    }
  }
  return false
}

export function attachTapToPlace(workspace: Blockly.WorkspaceSvg): () => void {
  const root = workspace.getInjectionDiv()
  let press: { x: number; y: number; type: string; id: number } | null = null
  let tap: { type: string; at: number } | null = null
  let esperando: { id: string; ate: number } | null = null

  const flyoutBlockType = (target: EventTarget | null): string | null => {
    if (!(target instanceof Element) || !target.closest('.blocklyFlyout')) return null
    const id = target.closest('[data-id]')?.getAttribute('data-id')
    const block = id ? workspace.getFlyout()?.getWorkspace().getBlockById(id) : null
    return block?.type ?? null
  }
  const onDown = (event: PointerEvent) => {
    const type = flyoutBlockType(event.target)
    press = type ? { x: event.clientX, y: event.clientY, type, id: event.pointerId } : null
  }
  const onUp = (event: PointerEvent) => {
    if (!press || event.pointerId !== press.id) return
    const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y)
    if (moved <= TAP_SLOP_PX) tap = { type: press.type, at: Date.now() }
    press = null
  }

  const listener = (event: Blockly.Events.Abstract) => {
    if (event.type === Blockly.Events.BLOCK_CREATE && tap) {
      const created = event as Blockly.Events.BlockCreate
      const block = created.blockId ? workspace.getBlockById(created.blockId) : null
      const fresh = Date.now() - tap.at <= TAP_WINDOW_MS
      if (block && fresh && block.type === tap.type && !workspace.isDragging()) {
        tap = null
        // Chapéu não tem lugar para encaixar: fica onde está.
        esperando =
          block.previousConnection || block.outputConnection
            ? { id: block.id, ate: Date.now() + ESPERA_MS }
            : null
      }
      return
    }
    if (event.type !== Blockly.Events.SELECTED || !esperando) return
    const id = (event as Blockly.Events.Selected).newElementId
    if (!id || id === esperando.id) return
    const pendente = esperando
    esperando = null
    if (Date.now() > pendente.ate || workspace.isDragging()) return
    const novo = workspace.getBlockById(pendente.id)
    const alvo = workspace.getBlockById(id)
    if (!novo || !alvo || novo.getParent()) return
    Blockly.Events.setGroup(true)
    try {
      if (encaixarNoLugar(novo, alvo)) workspace.centerOnBlock?.(novo.id)
    } finally {
      Blockly.Events.setGroup(false)
    }
  }

  root.addEventListener('pointerdown', onDown, true)
  window.addEventListener('pointerup', onUp, true)
  workspace.addChangeListener(listener)
  return () => {
    root.removeEventListener('pointerdown', onDown, true)
    window.removeEventListener('pointerup', onUp, true)
    workspace.removeChangeListener(listener)
  }
}
