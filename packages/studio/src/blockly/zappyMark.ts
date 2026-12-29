import * as Blockly from 'blockly/core'
import { onBlockMetadataChange, updateBlockMetadata } from './blockMetadataEvents'

/**
 * A marca "veio do Zappy" (faixa Construtor, proposta visual de 11/12/2026, prancha F4): o bloco
 * que a criança pegou da sugestão do Zappy fica com o contorno tracejado roxo e o selo "Zappy",
 * até ela testar e "Tirar a marca do Zappy".
 *
 * - A marca é DADO do projeto: mora no `data` do bloco (`{ "szZappy": true }`, junto do que já
 *   estiver lá, como o `szAssembler` do montador), então viaja ao salvar, à conta e ao publicar,
 *   como qualquer campo do estado dos blocos. Projeto sem a marca abre igual.
 * - O selo e o contorno são DESENHO derivado da marca (como o cadeado das travas): o ícone não tem
 *   `saveState` e nunca vai para o projeto salvo.
 * - Só o editor do Construtor liga o observador (`attachZappyMarks`); nas outras faixas a marca, se
 *   existir, fica guardada sem aparecer.
 */

export const ZAPPY_MARK_KEY = 'szZappy'
export const ZAPPY_MARK_CLASS = 'sz-zappy-marca'
export const ZAPPY_ICON_TYPE = new Blockly.icons.IconType<ZappyIcon>('sz_zappy')
export const ZAPPY_UNMARK_MENU_ID = 'sz_zappy_unmark'

const SELO_LARGURA = 44
const SELO_ALTURA = 16
const SELO_COR = '#8b5cf6'
const SELO_DICA =
  'Este bloco veio de uma sugestão do Zappy. Rode o jogo e teste. Quando funcionar, clique com o botão direito no bloco e escolha "Tirar a marca do Zappy".'

type DataRecord = Record<string, unknown>

/** O `data` do bloco como objeto; null quando ele tem um texto que não é JSON de objeto. */
function readData(block: Blockly.Block): DataRecord | null {
  const raw = block.data
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as DataRecord)
      : null
  } catch {
    return null
  }
}

/** O bloco veio de uma sugestão do Zappy (e a criança ainda não tirou a marca). */
export function isZappyMarked(block: Blockly.Block): boolean {
  return readData(block)?.[ZAPPY_MARK_KEY] === true
}

/**
 * Põe ou tira a marca, preservando o resto do `data`. Um `data` que não é JSON de objeto (texto
 * livre de outra ferramenta) não é tocado: devolve false.
 */
export function setZappyMark(block: Blockly.Block, marked: boolean): boolean {
  const data = readData(block)
  if (data === null) return false
  const next: DataRecord = { ...data }
  if (marked) next[ZAPPY_MARK_KEY] = true
  else delete next[ZAPPY_MARK_KEY]
  block.data = Object.keys(next).length > 0 ? JSON.stringify(next) : null
  return true
}

/** A marca existe em algum bloco deste estado salvo (para contar ou conferir sem o Blockly). */
export function blocksStateHasZappyMark(state: unknown): boolean {
  const pending: unknown[] = [state]
  const seen = new WeakSet<object>()
  while (pending.length) {
    const value = pending.pop()
    if (!value || typeof value !== 'object' || seen.has(value)) continue
    seen.add(value)
    if ('type' in value && 'data' in value && typeof value.data === 'string') {
      try {
        const data: unknown = JSON.parse(value.data)
        if (data && typeof data === 'object' && (data as DataRecord)[ZAPPY_MARK_KEY] === true)
          return true
      } catch {
        // `data` em texto livre: não é a marca.
      }
    }
    pending.push(...Object.values(value))
  }
  return false
}

/** O selo roxo "Zappy" no canto do bloco. */
export class ZappyIcon extends Blockly.icons.Icon {
  constructor(sourceBlock: Blockly.Block) {
    super(sourceBlock)
    this.setTooltip(SELO_DICA)
  }

  override getType(): Blockly.icons.IconType<ZappyIcon> {
    return ZAPPY_ICON_TYPE
  }

  override initView(pointerdownListener: (e: PointerEvent) => void): void {
    if (this.svgRoot) return
    super.initView(pointerdownListener)
    const root = this.svgRoot as SVGGElement | null
    if (!root) return
    root.classList.add('sz-zappy-selo')
    // Inline: o Blockly apaga os ícones parados (`opacity: .6` na folha dele).
    root.style.opacity = '1'
    const { createSvgElement } = Blockly.utils.dom
    const { Svg } = Blockly.utils
    createSvgElement(
      Svg.RECT,
      {
        class: 'sz-zappy-selo-fundo',
        x: '0',
        y: '0',
        width: String(SELO_LARGURA),
        height: String(SELO_ALTURA),
        rx: '8',
        ry: '8',
        fill: '#ffffff',
        stroke: SELO_COR,
        'stroke-width': '1.5',
      },
      root,
    )
    const texto = createSvgElement(
      Svg.TEXT,
      {
        class: 'sz-zappy-selo-texto',
        x: String(SELO_LARGURA / 2),
        y: '12',
        'text-anchor': 'middle',
        'font-size': '10',
        'font-weight': '800',
        fill: SELO_COR,
      },
      root,
    )
    texto.textContent = 'Zappy'
  }

  override getSize(): Blockly.utils.Size {
    return new Blockly.utils.Size(SELO_LARGURA, SELO_ALTURA)
  }

  /** Depois do cadeado (peso 0): o selo é o segundo do canto. */
  override getWeight(): number {
    return 1
  }

  override isShownWhenCollapsed(): boolean {
    return true
  }

  override isClickableInFlyout(): boolean {
    return false
  }

  /** Só desenho: o teclado não para no selo. */
  override canBeFocused(): boolean {
    return false
  }
}

/** Põe ou tira o selo e o contorno conforme a marca. Sombras nunca ganham selo. */
export function syncZappyMark(block: Blockly.Block): void {
  if (block.isDeadOrDying()) return
  const wants = !block.isShadow() && !block.isInsertionMarker() && isZappyMarked(block)
  const has = block.hasIcon(ZAPPY_ICON_TYPE)
  if (wants && !has) block.addIcon(new ZappyIcon(block))
  else if (!wants && has) block.removeIcon(ZAPPY_ICON_TYPE)
  const svg = block as Blockly.BlockSvg
  if (typeof svg.addClass === 'function') {
    if (wants) svg.addClass(ZAPPY_MARK_CLASS)
    else svg.removeClass(ZAPPY_MARK_CLASS)
  }
}

export function syncZappyMarks(workspace: Blockly.Workspace): void {
  for (const block of workspace.getAllBlocks(false)) syncZappyMark(block)
}

/** Marca (ou desmarca) com desfazer: o evento de metadados entra na pilha e o autosave grava. */
export function markFromZappy(block: Blockly.Block, marked = true): void {
  if (isZappyMarked(block) === marked) return
  updateBlockMetadata(block, () => {
    setZappyMark(block, marked)
  })
  syncZappyMark(block)
}

/** Os espaços de blocos com a marca ligada (o editor do Construtor). */
const ENABLED = new WeakSet<Blockly.Workspace>()

export function zappyMarksEnabled(workspace: Blockly.Workspace): boolean {
  return ENABLED.has(workspace)
}

/** "Tirar a marca do Zappy" no menu do bloco marcado. Idempotente. */
export function registerZappyMarkContextMenu(): void {
  const registry = Blockly.ContextMenuRegistry.registry
  if (registry.getItem(ZAPPY_UNMARK_MENU_ID)) return
  registry.register({
    id: ZAPPY_UNMARK_MENU_ID,
    weight: 25,
    scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
    displayText: 'Tirar a marca do Zappy',
    preconditionFn: (scope) => {
      const block = scope.block
      return block &&
        !block.isInFlyout &&
        zappyMarksEnabled(block.workspace) &&
        isZappyMarked(block)
        ? 'enabled'
        : 'hidden'
    },
    callback: (scope) => {
      if (scope.block) markFromZappy(scope.block, false)
    },
  })
}

const STYLE_ID = 'sz-zappy-marca-estilo'

/** O contorno tracejado roxo (o `.fx-ia` da plataforma, no Blockly). Uma vez por página. */
export function ensureZappyMarkStyle(doc: Document = document): void {
  if (doc.getElementById(STYLE_ID)) return
  const style = doc.createElement('style')
  style.id = STYLE_ID
  style.textContent = `.${ZAPPY_MARK_CLASS}>.blocklyPath{stroke:${SELO_COR}!important;stroke-width:3px!important;stroke-dasharray:7 4}`
  doc.head.appendChild(style)
}

export interface ZappyMarkOptions {
  /**
   * A sugestão do Zappy que está esperando o bloco: devolve true (e a consome) quando a criança
   * acabou de pegar um bloco deste tipo depois de tocar na sugestão.
   */
  takeSuggestion(blockType: string): boolean
}

/**
 * Observador da marca no editor do Construtor: confere os selos ao carregar, a cada bloco novo e a
 * cada mudança de metadados (desfazer e refazer a marca), e marca o bloco que a criança tirou da paleta logo
 * depois de tocar na sugestão do Zappy.
 */
export function attachZappyMarks(
  workspace: Blockly.Workspace,
  options: ZappyMarkOptions,
): () => void {
  ENABLED.add(workspace)
  registerZappyMarkContextMenu()
  if (typeof document !== 'undefined') ensureZappyMarkStyle()
  syncZappyMarks(workspace)
  const listener = (event: Blockly.Events.Abstract) => {
    if (event.type === Blockly.Events.FINISHED_LOADING) {
      syncZappyMarks(workspace)
      return
    }
    if (event.type !== Blockly.Events.BLOCK_CREATE) return
    const created = event as Blockly.Events.BlockCreate
    // A carga do projeto (e o desfazer) recria blocos que já existiam: só a criança cria um novo.
    const fresh = event.recordUndo && !workspace.isFlyout && created.blockId
    const root = fresh ? workspace.getBlockById(created.blockId ?? '') : null
    if (root && !root.isShadow() && options.takeSuggestion(root.type)) {
      Blockly.Events.setGroup(created.group || true)
      try {
        markFromZappy(root, true)
      } finally {
        Blockly.Events.setGroup(false)
      }
    }
    for (const id of created.ids ?? []) {
      const block = workspace.getBlockById(id)
      if (block) syncZappyMark(block)
    }
  }
  workspace.addChangeListener(listener)
  // Desfazer/refazer a marca (e as travas da autoria) avisam por aqui: o selo acompanha.
  const stopMetadata = onBlockMetadataChange(workspace, () => syncZappyMarks(workspace))
  return () => {
    ENABLED.delete(workspace)
    workspace.removeChangeListener(listener)
    stopMetadata()
  }
}
