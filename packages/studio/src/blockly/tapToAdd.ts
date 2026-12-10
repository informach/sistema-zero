import * as Blockly from 'blockly/core'

/**
 * "Tocar para encaixar" (faixa Faísca): o guia de perfis pede, para quem ainda tem pouca
 * coordenação, "alvos grandes, seleção por toque e ALTERNATIVA AO ARRASTAR". Tocar num bloco da
 * gaveta (sem arrastar) já faz o Blockly criá-lo na bancada; aqui ele vai para o lugar certo:
 * um chapéu ("Quando…") vai para um espaço livre embaixo dos programas, e um comando encaixa no
 * fim do programa em que a criança mexeu por último.
 */
export interface TapToAddOptions {
  /** O bloco é um começo de programa (chapéu)? */
  isRoot(type: string): boolean
  /** O bloco é um comando que este gancho encaixa? */
  isCommand(type: string): boolean
}

const TAP_SLOP_PX = 10
/** O toque e a criação do bloco chegam juntos; depois disso, foi outra coisa. */
const TAP_WINDOW_MS = 600
const GAP = 40

function rootOf(block: Blockly.Block | null): Blockly.Block | null {
  return block?.getRootBlock() ?? null
}

function lastOfChain(root: Blockly.Block): Blockly.Block {
  let last = root
  for (let next = root.getNextBlock(); next; next = next.getNextBlock()) last = next
  return last
}

/** Um lugar livre embaixo de tudo o que está na bancada. */
function freeSpot(
  workspace: Blockly.WorkspaceSvg,
  except: Blockly.Block,
): Blockly.utils.Coordinate {
  let bottom = 0
  let left = Number.POSITIVE_INFINITY
  for (const top of workspace.getTopBlocks(false)) {
    if (top === except) continue
    const box = (top as Blockly.BlockSvg).getBoundingRectangle()
    bottom = Math.max(bottom, box.bottom)
    left = Math.min(left, box.left)
  }
  return new Blockly.utils.Coordinate(Number.isFinite(left) ? left : GAP, bottom + GAP)
}

export function attachTapToAdd(
  workspace: Blockly.WorkspaceSvg,
  options: TapToAddOptions,
): () => void {
  const root = workspace.getInjectionDiv()
  let lastRoot: Blockly.Block | null = null
  let press: { x: number; y: number; type: string; id: number } | null = null
  let tap: { type: string; at: number } | null = null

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

  const place = (block: Blockly.BlockSvg) => {
    if (options.isRoot(block.type)) {
      block.moveTo(freeSpot(workspace, block))
      lastRoot = block
    } else if (options.isCommand(block.type)) {
      const target =
        lastRoot && !lastRoot.isDisposed()
          ? lastRoot
          : (workspace.getTopBlocks(true).find((top) => options.isRoot(top.type)) ?? null)
      const end = target ? lastOfChain(target) : null
      const connection = end?.nextConnection
      // Sem programa, ou com o Fim no final, o bloco fica onde o Blockly o pôs (a criança arrasta).
      if (!connection || !block.previousConnection) return
      if (!workspace.connectionChecker.canConnect(block.previousConnection, connection, false))
        return
      connection.connect(block.previousConnection)
    } else return
    workspace.centerOnBlock?.(block.id)
  }

  const listener = (event: Blockly.Events.Abstract) => {
    if (event.type === Blockly.Events.SELECTED) {
      const id = (event as Blockly.Events.Selected).newElementId
      const selected = id ? workspace.getBlockById(id) : null
      const candidate = rootOf(selected)
      if (candidate && options.isRoot(candidate.type)) lastRoot = candidate
      return
    }
    if (event.type !== Blockly.Events.BLOCK_CREATE || !tap) return
    const created = event as Blockly.Events.BlockCreate
    const block = created.blockId ? workspace.getBlockById(created.blockId) : null
    const fresh = Date.now() - tap.at <= TAP_WINDOW_MS
    if (!block || !fresh || block.type !== tap.type || workspace.isDragging()) return
    tap = null
    Blockly.Events.setGroup(created.group || true)
    try {
      place(block as Blockly.BlockSvg)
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
