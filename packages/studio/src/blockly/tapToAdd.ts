import * as Blockly from 'blockly/core'

/**
 * "Tocar para encaixar" (faixa Faísca): o guia de perfis pede, para quem ainda tem pouca
 * coordenação, "alvos grandes, seleção por toque e ALTERNATIVA AO ARRASTAR". Tocar num bloco da
 * gaveta (sem arrastar) já faz o Blockly criá-lo na bancada; aqui ele vai para o lugar certo:
 * um chapéu ("Quando…") vai para a primeira coluna livre (`freeColumnSpot`), e um comando encaixa no
 * fim do programa em que a criança mexeu por último. Depois, a bancada rola só o necessário para a
 * pilha inteira ficar à vista e fora do canto do zoom e da lixeira (`revealBox`; antes centralizava
 * o bloco novo e a pilha ia para baixo do zoom ou para fora da tela).
 */
export interface TapToAddOptions {
  /** O bloco é um começo de programa (chapéu)? */
  isRoot(type: string): boolean
  /** O bloco é um comando que este gancho encaixa? */
  isCommand(type: string): boolean
  /** Se o primeiro toque foi num comando, pode materializar o início sugerido. */
  startEmptyProgram?(): Blockly.BlockSvg | null
}

const TAP_SLOP_PX = 10
// O Blockly entrega a criação depois de um quadro e uma tarefa. Em uma aba que
// voltou ao primeiro plano o quadro pode demorar segundos. O gesto seguinte
// cancela o toque pendente imediatamente, mesmo antes desse limite de segurança.
const TAP_WINDOW_MS = 4000
const GAP = 40

/**
 * A peça tocada na gaveta nasce onde estava na gaveta, por cima do que já está na bancada, e o Blockly
 * afasta os vizinhos dela antes de o toque levá-la ao lugar certo. Com o ímã largo da Faísca, o grupo
 * pronto escorregava a cada toque e acabava embaixo de outro. Entre o toque e o encaixe, ninguém é
 * afastado: a bancada só se mexe quando a criança mexe nela.
 */
const awaitingPlace = new WeakMap<Blockly.Workspace, number>()
let bumpHookInstalled = false

function installBumpHook(): void {
  if (bumpHookInstalled) return
  bumpHookInstalled = true
  const proto = Blockly.BlockSvg.prototype
  const { bumpNeighbours } = proto
  proto.bumpNeighbours = function (this: Blockly.BlockSvg) {
    // Um toque cancelado pelo Blockly pode nunca produzir BLOCK_CREATE.
    const at = awaitingPlace.get(this.workspace)
    if (at === undefined || Date.now() - at > TAP_WINDOW_MS) bumpNeighbours.call(this)
  }
}

function rootOf(block: Blockly.Block | null): Blockly.Block | null {
  return block?.getRootBlock() ?? null
}

function lastOfChain(root: Blockly.Block): Blockly.Block {
  let last = root
  for (let next = root.getNextBlock(); next; next = next.getNextBlock()) last = next
  return last
}

// O primeiro comando depois de Repetir ou Se preenche o espaço vazio.
// Se ele já tem uma ação, o próximo toque continua fora, na pilha principal.
// Também aceita controles aninhados, sem alterar a semântica do arrasto.
function nextSlot(root: Blockly.Block) {
  const end = lastOfChain(root)
  let current = end
  while (true) {
    const body = current.inputList.find(
      (input) => input.type === Blockly.inputs.inputTypes.STATEMENT,
    )?.connection
    if (!body) return end.nextConnection
    const first = body.targetBlock()
    if (!first) return body
    current = lastOfChain(first)
  }
}

export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

/**
 * F5 da proposta do canvas da Faísca (15/12/2026): o chapéu novo vai para a primeira coluna livre,
 * à esquerda, de cima para baixo. Uma coluna é o trecho na largura do bloco novo; ele entra embaixo
 * do que já está nela enquanto couber na altura da tela, senão passa para a coluna da direita.
 * Antes ia sempre para baixo de tudo, fora da tela depois do segundo programa.
 */
export function freeColumnSpot(
  others: readonly Box[],
  size: { width: number; height: number },
  viewHeight: number,
  gap = GAP,
): { x: number; y: number } {
  if (others.length === 0) return { x: gap, y: gap }
  const top = Math.min(...others.map((box) => box.top))
  let x = Math.min(...others.map((box) => box.left))
  for (let column = 0; column < 24; column++) {
    const inColumn = others.filter((box) => box.left < x + size.width && box.right > x)
    if (inColumn.length === 0) return { x, y: top }
    const y = Math.max(...inColumn.map((box) => box.bottom)) + gap
    if (y + size.height <= top + viewHeight) return { x, y }
    x = Math.max(...inColumn.map((box) => box.right)) + gap
  }
  return {
    x: Math.min(...others.map((box) => box.left)),
    y: Math.max(...others.map((b) => b.bottom)) + gap,
  }
}

/**
 * F5: o canto do zoom e da lixeira (em pixels da tela). A pilha que chega nele sobe até ficar
 * inteira acima do cartão.
 */
export const DOCK_RESERVE_PX = { width: 120, height: 240 }

/**
 * A caixa que precisa ficar à vista: a pilha inteira e, se ela passa pela faixa do canto do zoom
 * e da lixeira, também o espaço do cartão embaixo dela. O `scrollBoundsIntoView` do Blockly rola
 * só o necessário e, se não couber, prefere o topo da pilha.
 */
export function revealBox(stack: Box, view: Box, scale: number, dock = DOCK_RESERVE_PX): Box {
  const dockLeft = view.right - dock.width / scale
  const box =
    stack.right <= dockLeft ? stack : { ...stack, bottom: stack.bottom + dock.height / scale }
  // Pilha mais alta que a tela: o que importa é o FIM dela, onde o bloco tocado acabou de entrar
  // (o Blockly, com a caixa maior que a tela, mostraria o topo).
  const height = view.bottom - view.top - 32 / scale
  if (box.bottom - box.top <= height) return box
  return { ...box, top: box.bottom - height }
}

function boxOf(block: Blockly.BlockSvg): Box {
  const rect = block.getBoundingRectangle()
  return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }
}

/** Um lugar livre para um programa novo. */
function freeSpot(
  workspace: Blockly.WorkspaceSvg,
  block: Blockly.BlockSvg,
): Blockly.utils.Coordinate {
  const others = workspace
    .getTopBlocks(false)
    .filter((top) => top !== block)
    .map((top) => boxOf(top as Blockly.BlockSvg))
  const view = workspace.getMetricsManager().getViewMetrics(true)
  const spot = freeColumnSpot(others, block.getHeightWidth(), view.height)
  return new Blockly.utils.Coordinate(spot.x, spot.y)
}

const overlaps = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/**
 * A pilha que cresceu com o toque não cobre a de baixo (24/12/2026: no foguete da mesa 3D, o quarto
 * Andar escondia o Encostar). Quem ela alcança desce, ou vai para a direita se está ao lado dela; quem
 * ninguém alcança fica onde a criança deixou. Devolve quanto cada vizinha anda (`null` = não anda).
 */
export function makeRoomBelow(
  grown: Box,
  others: readonly Box[],
  gap = GAP,
): ({ dx: number; dy: number } | null)[] {
  const result = others.map<{ dx: number; dy: number } | null>(() => null)
  if (!others.some((box) => overlaps(grown, box))) return result

  // A ordem do Blockly muda com o último toque. Percorra de cima para baixo, mantendo
  // cada coluna na ordem original mesmo se o primeiro deslocamento for muito longo.
  const order = others
    .map((_, i) => i)
    .sort((a, b) => others[a]!.top - others[b]!.top || others[a]!.left - others[b]!.left)
  const placed: Box[] = [grown]
  const moved: Box[] = []
  for (const i of order) {
    const original = others[i]!
    let box = original
    const hit = overlaps(grown, box)
    if (hit || moved.some((other) => overlaps(other, original))) {
      box = { ...original }
      if (hit) {
        if (box.top - grown.top < gap) {
          const dx = grown.right + gap - box.left
          box.left += dx
          box.right += dx
        } else {
          box.top = grown.bottom + gap
          box.bottom += box.top - original.top
        }
      }
      // Quem já foi posicionado está em ordem de altura final. Basta uma passagem,
      // pois o deslocamento vertical sempre aumenta e nunca volta a uma pilha anterior.
      for (const other of placed) {
        if (other.top >= box.bottom) break
        if (!overlaps(other, box)) continue
        const dy = other.bottom + gap - box.top
        box.top += dy
        box.bottom += dy
      }
      moved.push(box)
      result[i] = { dx: box.left - original.left, dy: box.top - original.top }
    }
    let at = placed.length
    while (at > 0 && placed[at - 1]!.top > box.top) at--
    placed.splice(at, 0, box)
  }
  return result
}

/** Rola só o necessário para a pilha inteira ficar à vista, fora do canto do zoom. */
function reveal(workspace: Blockly.WorkspaceSvg, block: Blockly.BlockSvg): void {
  const root = block.getRootBlock() as Blockly.BlockSvg
  // A pilha só tem o tamanho novo no próximo quadro: abrir espaço entra no mesmo Desfazer do toque.
  const group = Blockly.Events.getGroup()
  const show = () => {
    if (root.isDisposed() || workspace.isDragging()) return
    const others = workspace.getTopBlocks(false).filter((top) => top !== root) as Blockly.BlockSvg[]
    const previousGroup = Blockly.Events.getGroup()
    Blockly.Events.setGroup(group)
    try {
      for (const [i, step] of makeRoomBelow(boxOf(root), others.map(boxOf)).entries())
        if (step) others[i]!.moveBy(step.dx, step.dy)
    } finally {
      Blockly.Events.setGroup(previousGroup)
    }
    const view = workspace.getMetricsManager().getViewMetrics(true)
    const box = revealBox(
      boxOf(root),
      {
        left: view.left,
        top: view.top,
        right: view.left + view.width,
        bottom: view.top + view.height,
      },
      workspace.scale,
    )
    workspace.scrollBoundsIntoView?.(
      new Blockly.utils.Rect(box.top, box.bottom, box.left, box.right),
      16,
    )
  }
  // O encaixe só redesenha a pilha no próximo quadro: a caixa antes disso é a antiga.
  const pending = Blockly.renderManagement?.finishQueuedRenders?.()
  if (pending) void pending.then(show, () => {})
  else show()
}

/** Põe um programa novo (um chapéu recém-criado) no primeiro lugar livre e o mostra. */
export function placeNewRoot(workspace: Blockly.WorkspaceSvg, block: Blockly.BlockSvg): void {
  block.moveTo(freeSpot(workspace, block))
  reveal(workspace, block)
}

export function attachTapToAdd(
  workspace: Blockly.WorkspaceSvg,
  options: TapToAddOptions,
): () => void {
  installBumpHook()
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
    tap = null
    awaitingPlace.delete(workspace)
    const type = flyoutBlockType(event.target)
    press = type ? { x: event.clientX, y: event.clientY, type, id: event.pointerId } : null
  }
  const onUp = (event: PointerEvent) => {
    if (!press || event.pointerId !== press.id) return
    const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y)
    if (moved <= TAP_SLOP_PX) {
      tap = { type: press.type, at: Date.now() }
      awaitingPlace.set(workspace, tap.at)
    }
    press = null
  }

  const place = (block: Blockly.BlockSvg) => {
    if (options.isRoot(block.type)) {
      block.moveTo(freeSpot(workspace, block))
      lastRoot = block
    } else if (options.isCommand(block.type)) {
      const tops = workspace.getTopBlocks(true)
      const starter = tops.length === 1 && tops[0] === block ? options.startEmptyProgram?.() : null
      const target =
        lastRoot && !lastRoot.isDisposed()
          ? lastRoot
          : (starter ?? tops.find((top) => options.isRoot(top.type)) ?? null)
      const connection = target ? nextSlot(target) : null
      // Sem programa, ou com o Fim no final, o bloco fica onde o Blockly o pôs (a criança arrasta).
      if (!connection || !block.previousConnection) return
      if (!workspace.connectionChecker.canConnect(block.previousConnection, connection, false))
        return
      connection.connect(block.previousConnection)
      if (starter) {
        lastRoot = starter
        placeNewRoot(workspace, starter)
        return
      }
    } else return
    reveal(workspace, block)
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
    if (
      !block ||
      !fresh ||
      block.type !== tap.type ||
      workspace.isDragging() ||
      block.getParent() ||
      !created.recordUndo
    )
      return
    tap = null
    awaitingPlace.delete(workspace)
    const previousGroup = Blockly.Events.getGroup()
    Blockly.Events.setGroup(created.group || true)
    try {
      place(block as Blockly.BlockSvg)
    } finally {
      Blockly.Events.setGroup(previousGroup)
    }
  }

  root.addEventListener('pointerdown', onDown, true)
  window.addEventListener('pointerup', onUp, true)
  workspace.addChangeListener(listener)
  return () => {
    awaitingPlace.delete(workspace)
    root.removeEventListener('pointerdown', onDown, true)
    window.removeEventListener('pointerup', onUp, true)
    workspace.removeChangeListener(listener)
  }
}
