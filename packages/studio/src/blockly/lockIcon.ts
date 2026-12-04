import * as Blockly from 'blockly/core'

/**
 * TRAVAS da atividade guiada: um bloco travado não sai do lugar, não vai para a lixeira e não
 * deixa mudar os campos. A trava em si é do Blockly (`movable`/`deletable`/`editable: false`, que a
 * serialização já guarda e a `projectValidation` aceita); aqui mora o que faltava para a criança
 * ENTENDER: um cadeado branco pequeno no canto do bloco, posto e tirado por um observador.
 *
 * O cadeado não é serializado (não tem `saveState`): ele é sempre derivado da trava, ao carregar e
 * a cada mudança, e um projeto salvo nunca carrega um ícone que não confere com os blocos.
 */

export const LOCK_ICON_TYPE = new Blockly.icons.IconType<LockIcon>('sz_lock')

const LOCK_SIZE = 16
const LOCK_OPACITY = '0.92'
const LOCK_TOOLTIP = 'Este bloco está travado: ele fica aqui do jeito que está.'

export class LockIcon extends Blockly.icons.Icon {
  constructor(sourceBlock: Blockly.Block) {
    super(sourceBlock)
    this.setTooltip(LOCK_TOOLTIP)
  }

  override getType(): Blockly.icons.IconType<LockIcon> {
    return LOCK_ICON_TYPE
  }

  override initView(pointerdownListener: (e: PointerEvent) => void): void {
    if (this.svgRoot) return
    super.initView(pointerdownListener)
    const root = this.svgRoot as SVGGElement | null
    if (!root) return
    root.classList.add('sz-lock-icon')
    // Inline: o Blockly apaga os ícones parados (`opacity: .6` na folha dele) e o cadeado sumia
    // sobre os blocos claros.
    root.style.opacity = LOCK_OPACITY
    const { createSvgElement } = Blockly.utils.dom
    const { Svg } = Blockly.utils
    // Alça: um arco sobre o corpo.
    createSvgElement(
      Svg.PATH,
      {
        class: 'sz-lock-shackle',
        d: 'M5 8V5.5a3 3 0 0 1 6 0V8',
        fill: 'none',
        stroke: '#ffffff',
        'stroke-width': '2',
        'stroke-linecap': 'round',
      },
      root,
    )
    // Corpo: retângulo arredondado.
    createSvgElement(
      Svg.RECT,
      {
        class: 'sz-lock-body',
        x: '2.5',
        y: '7.5',
        width: '11',
        height: '8',
        rx: '2',
        ry: '2',
        fill: '#ffffff',
      },
      root,
    )
  }

  override getSize(): Blockly.utils.Size {
    return new Blockly.utils.Size(LOCK_SIZE, LOCK_SIZE)
  }

  /** Antes do mutador, do aviso e do recado: o cadeado é o primeiro do canto. */
  override getWeight(): number {
    return 0
  }

  /** Bloco fechado continua travado: o cadeado fica à vista. */
  override isShownWhenCollapsed(): boolean {
    return true
  }

  override isClickableInFlyout(): boolean {
    return false
  }

  /** Só desenho: o teclado não para no cadeado. */
  override canBeFocused(): boolean {
    return false
  }
}

/** O bloco tem alguma trava própria (mover, apagar ou mudar). */
export function isBlockLocked(block: Blockly.Block): boolean {
  return !block.isOwnMovable() || !block.isOwnDeletable() || !block.isOwnEditable()
}

/**
 * O cadeado aparece no bloco travado que não está DENTRO de outro bloco travado: num "se" travado,
 * os blocos de dentro também ficam presos, mas um cadeado só (o de fora) já diz isso. Sombras
 * (os números e textos dos soquetes) nunca ganham cadeado.
 */
export function shouldShowLock(block: Blockly.Block): boolean {
  if (block.isShadow() || block.isInsertionMarker() || !isBlockLocked(block)) return false
  const around = block.getSurroundParent()
  return !around || !isBlockLocked(around)
}

/** Põe ou tira o cadeado de um bloco conforme a trava. */
export function syncLockIcon(block: Blockly.Block): void {
  if (block.isDeadOrDying()) return
  const wants = shouldShowLock(block)
  const has = block.hasIcon(LOCK_ICON_TYPE)
  if (wants && !has) block.addIcon(new LockIcon(block))
  else if (!wants && has) block.removeIcon(LOCK_ICON_TYPE)
}

/** Confere o cadeado de todos os blocos do espaço (barato: só lê três booleanos por bloco). */
export function syncLockIcons(workspace: Blockly.Workspace): void {
  for (const block of workspace.getAllBlocks(false)) syncLockIcon(block)
}

/**
 * Trava (ou destrava) o bloco e o que está DENTRO dele: os blocos dos encaixes de comando e os dos
 * soquetes, com as sombras. A pilha que vem DEPOIS do bloco não muda (não está dentro dele).
 */
export function setBlockLocked(block: Blockly.Block, locked: boolean): void {
  const targets: Blockly.Block[] = [block]
  for (const input of block.inputList) {
    const child = input.connection?.targetBlock()
    if (child) targets.push(...child.getDescendants(false))
    // A sombra escondida atrás de um bloco encaixado não aparece em `getDescendants`; ela só
    // nasce quando o bloco sai, e nasce sem trava (o soquete fica livre para a criança).
  }
  for (const target of targets) {
    target.setMovable(!locked)
    target.setDeletable(!locked)
    target.setEditable(!locked)
  }
}

/**
 * Observador do cadeado: confere tudo ao terminar uma carga e cada bloco criado depois (colar,
 * desfazer, a Ponte). Trocar a trava não gera evento no Blockly; quem trava chama
 * `syncLockIcons` em seguida (o menu de autoria faz isso).
 */
export function attachLockIcons(workspace: Blockly.Workspace): () => void {
  syncLockIcons(workspace)
  const listener = (event: Blockly.Events.Abstract) => {
    if (event.type === Blockly.Events.FINISHED_LOADING) {
      syncLockIcons(workspace)
      return
    }
    // Encaixar num bloco travado (ou tirar dele) muda quem está "dentro": o cadeado acompanha.
    if (event.type === Blockly.Events.BLOCK_MOVE) {
      const moved = workspace.getBlockById((event as Blockly.Events.BlockMove).blockId ?? '')
      if (moved) syncLockIcon(moved)
      return
    }
    if (event.type !== Blockly.Events.BLOCK_CREATE) return
    for (const id of (event as Blockly.Events.BlockCreate).ids ?? []) {
      const block = workspace.getBlockById(id)
      if (block) syncLockIcon(block)
    }
  }
  workspace.addChangeListener(listener)
  return () => workspace.removeChangeListener(listener)
}
