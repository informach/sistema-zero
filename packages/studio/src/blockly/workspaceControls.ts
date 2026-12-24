import * as Blockly from 'blockly/core'

/**
 * A lixeira e o zoom do Blockly no Estúdio. Baixado à parte, logo depois da injeção
 * (`installCornerSpacer`, em `cornerSpacer.ts`): o pacote de abertura do modo Blocos está no teto.
 *
 * 1. Mais altos (pedido dela, 08/11/2026: "está muito para baixo e a lixeira está muito
 *    escondida"). O Blockly empilha os controles a partir do canto oposto à paleta, cada um
 *    desviando dos retângulos já ocupados (`savedPositions`). O espaçador invisível ocupa a faixa
 *    de baixo desse canto ANTES da lixeira (peso entre o da paleta solta, 1, e o da lixeira, 2):
 *    lixeira e zoom desviam dele e sobem juntos. Só API pública (`IPositionable` +
 *    `ComponentManager`).
 * 2. A lixeira por cima dos blocos (pedido dela, 20/11/2026). O Blockly 12 põe a lixeira ANTES da
 *    camada dos blocos (`addTrashcan`: `insertBefore(lixeira, canvas)`) e o zoom no fim: os blocos
 *    cobriam a lixeira e a tampa abrindo. Ela vai para logo depois da camada dos balões, onde o
 *    Blockly a punha antes da versão 12, junto do zoom. O bloco que está sendo arrastado continua
 *    por cima de tudo (ele mora noutra camada, a do arrasto).
 * 3. O desenho em vetor (pedido dela, 20/11/2026: "mais feios do que antes"). Os cinco desenhos
 *    (corpo e tampa da lixeira, centralizar, aproximar e afastar) usam o `sprites.svg` do MESMO
 *    SDK instalado (o que o Blockly 13 passou a usar; o servidor de demonstração tirou o
 *    `sprites.png`, e foi por isso que os ícones sumiram antes de 17/11). O `sprites.png` de
 *    96x124 ampliado saía serrilhado em tela densa. O checkmark das listas segue no
 *    `sprites.png`: é fundo de CSS, recortado em pixels.
 *
 * Os três continuam sendo os controles nativos: arrastar para a lixeira, a tampa abrindo, a
 * lixeira com os blocos apagados, o zoom.
 */
const SPACER_WEIGHT = 1.5
/** Quanto a pilha sobe: livra a barra de rolagem de baixo e a borda da janela. */
export const CORNER_SPACER_HEIGHT_PX = 56
const SPACER_WIDTH_PX = 48
const MARGIN_PX = 20

class CornerSpacer implements Blockly.IPositionable {
  readonly id = 'szCornerSpacer'
  private rect: Blockly.utils.Rect | null = null

  constructor(
    private readonly workspace: Blockly.WorkspaceSvg,
    private readonly height: number,
  ) {}

  position(metrics: Blockly.MetricsManager.UiMetrics, savedPositions: Blockly.utils.Rect[]): void {
    const corner = Blockly.uiPosition.getCornerOppositeToolbox(this.workspace, metrics)
    const start = Blockly.uiPosition.getStartPositionRect(
      corner,
      new Blockly.utils.Size(SPACER_WIDTH_PX, this.height),
      MARGIN_PX,
      0,
      metrics,
      this.workspace,
    )
    const bump =
      corner.vertical === Blockly.uiPosition.verticalPosition.TOP
        ? Blockly.uiPosition.bumpDirection.DOWN
        : Blockly.uiPosition.bumpDirection.UP
    this.rect = Blockly.uiPosition.bumpPositionRect(start, 0, bump, savedPositions)
  }

  getBoundingRectangle(): Blockly.utils.Rect | null {
    return this.rect
  }
}

/** Margem do cartão do canto em volta da lixeira e do zoom. */
const DOCK_PAD_PX = 8
const DOCK_WEIGHT = 10

/**
 * A6 da proposta do canvas da Faísca (15/12/2026): zoom e lixeira num cartão só, de ~60 px, por
 * cima dos blocos (os blocos passam por baixo dele, como passam pela lixeira). É um componente
 * posicionável que o Blockly chama DEPOIS da lixeira e do zoom (peso 10, os dois são 2 e 3): ele
 * só lê onde os dois ficaram e desenha o retângulo atrás deles. Não ocupa lugar
 * (`getBoundingRectangle` nulo) e não recebe toque (`pointer-events: none` no CSS).
 */
class DockCard implements Blockly.IPositionable {
  readonly id = 'szDockCard'
  readonly element: SVGRectElement
  /** O traço entre o zoom e a lixeira (Faísca e Explorador, pelo CSS). */
  private readonly line: SVGLineElement

  constructor(private readonly workspace: Blockly.WorkspaceSvg) {
    this.element = Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.RECT, {
      class: 'sz-dock-card',
      rx: 22,
      ry: 22,
    })
    this.line = Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.LINE, {
      class: 'sz-dock-traco',
    })
    const root = workspace.getSvgGroup()
    const trash = root.querySelector(':scope > .blocklyTrash')
    const zoom = root.querySelector(':scope > .blocklyZoom, :scope > g > .blocklyZoom')
    const first = trash ?? zoom?.closest(':scope > g') ?? null
    if (first?.parentNode === root) root.insertBefore(this.element, first)
    else root.appendChild(this.element)
    this.element.after(this.line)
    dressZoomButtons(workspace)
  }

  position(): void {
    const boxes = [
      this.workspace.trashcan?.getBoundingRectangle() ?? null,
      this.workspace.zoomControls_?.getBoundingRectangle() ?? null,
    ].filter((box): box is Blockly.utils.Rect => box !== null)
    if (boxes.length === 0) {
      this.element.setAttribute('display', 'none')
      return
    }
    const left = Math.min(...boxes.map((box) => box.left)) - DOCK_PAD_PX
    const top = Math.min(...boxes.map((box) => box.top)) - DOCK_PAD_PX
    const right = Math.max(...boxes.map((box) => box.right)) + DOCK_PAD_PX
    const bottom = Math.max(...boxes.map((box) => box.bottom)) + DOCK_PAD_PX
    this.element.removeAttribute('display')
    this.element.setAttribute('x', String(left))
    this.element.setAttribute('y', String(top))
    this.element.setAttribute('width', String(right - left))
    this.element.setAttribute('height', String(bottom - top))
    const [upper, lower] = [...boxes].sort((one, other) => one.top - other.top)
    if (boxes.length < 2 || !upper || !lower) {
      this.line.setAttribute('display', 'none')
      return
    }
    const middle = (upper.left + upper.right) / 2
    const y = (upper.bottom + lower.top) / 2
    this.line.removeAttribute('display')
    this.line.setAttribute('x1', String(middle - 20))
    this.line.setAttribute('x2', String(middle + 20))
    this.line.setAttribute('y1', String(y))
    this.line.setAttribute('y2', String(y))
  }

  getBoundingRectangle(): Blockly.utils.Rect | null {
    return null
  }
}

/**
 * O desenho dos botões de zoom da Faísca e do Explorador (canvas "Cena Viva: blocos e palco redesenhados",
 * 15/12/2026): círculo branco com fio e o sinal azul-escuro, desenhado ATRÁS da figura do Blockly,
 * dentro do grupo de cada botão (anda com ele). O CSS das duas deixa a figura transparente (ela
 * continua recebendo o toque). O Explorador tem também o "centralizar", com a mira.
 */
function dressZoomButtons(workspace: Blockly.WorkspaceSvg): void {
  const zoom = workspace.zoomControls_ as unknown as {
    zoomInGroup?: SVGGElement | null
    zoomOutGroup?: SVGGElement | null
    zoomResetGroup?: SVGGElement | null
  } | null
  const buttons: [SVGGElement | null | undefined, string][] = [
    [zoom?.zoomInGroup, 'M16 10v12M10 16h12'],
    [zoom?.zoomOutGroup, 'M10 16h12'],
    [zoom?.zoomResetGroup, 'M16 7v5M16 20v5M7 16h5M20 16h5M16 15.9v.2'],
  ]
  for (const [group, d] of buttons) {
    if (!group || group.querySelector(':scope > .sz-dock-botao')) continue
    const face = Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.G, { class: 'sz-dock-botao' })
    Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.CIRCLE, { cx: 16, cy: 16, r: 15 }, face)
    Blockly.utils.dom.createSvgElement(Blockly.utils.Svg.PATH, { d }, face)
    group.insertBefore(face, group.firstChild)
  }
}

/**
 * Tira o "centralizar" do zoom (a criança da Faísca não usa, e ele parece mais um botão de
 * aproximar). O Blockly só cria o botão quando o workspace se move e não tem opção para tirá-lo;
 * sem o grupo, a conta da altura do zoom (`getBoundingRectangle`) já desconta o lugar dele.
 */
function removeZoomReset(workspace: Blockly.WorkspaceSvg): void {
  const zoom = workspace.zoomControls_ as unknown as { zoomResetGroup?: SVGGElement | null } | null
  if (!zoom?.zoomResetGroup) return
  zoom.zoomResetGroup.remove()
  zoom.zoomResetGroup = null
}

export interface WorkspaceControlsOptions {
  /** Faísca e Explorador: zoom e lixeira num cartão só; `withoutReset` tira o "centralizar". */
  dock?: { withoutReset: boolean }
}

/** O desenho em vetor do SDK, na mesma pasta de mídia da injeção. */
export const VECTOR_SPRITE = 'sprites.svg'

/**
 * Liga tudo num workspace com lixeira ou zoom (idempotente). Editor já descartado (o módulo
 * chegou depois de fechar): não faz nada.
 */
export function installWorkspaceControls(
  workspace: Blockly.WorkspaceSvg,
  height = CORNER_SPACER_HEIGHT_PX,
  options: WorkspaceControlsOptions = {},
): void {
  const root = workspace.getSvgGroup()
  if (!root?.isConnected) return
  const trash = root.querySelector(':scope > .blocklyTrash')
  if (trash) workspace.getBubbleCanvas().after(trash)
  const vector = `${workspace.options.pathToMedia}${VECTOR_SPRITE}`
  for (const image of root.querySelectorAll('.blocklyTrash image, .blocklyZoom image'))
    image.setAttributeNS(Blockly.utils.dom.XLINK_NS, 'xlink:href', vector)
  const manager = workspace.getComponentManager()
  if (!manager.getComponent('szCornerSpacer'))
    manager.addComponent({
      component: new CornerSpacer(workspace, height),
      weight: SPACER_WEIGHT,
      capabilities: [Blockly.ComponentManager.Capability.POSITIONABLE],
    })
  if (options.dock) {
    if (options.dock.withoutReset) removeZoomReset(workspace)
    if (!manager.getComponent('szDockCard'))
      manager.addComponent({
        component: new DockCard(workspace),
        weight: DOCK_WEIGHT,
        capabilities: [Blockly.ComponentManager.Capability.POSITIONABLE],
      })
  }
  workspace.resize()
  workspace.getInjectionDiv().setAttribute('data-sz-controls', 'ready')
}
