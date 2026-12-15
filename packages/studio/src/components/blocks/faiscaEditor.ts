import * as Blockly from 'blockly/core'
import { extensionWorkspaceData } from '../../blockly/extensionWorkspaceData'
import { attachHoldToHear } from '../../blockly/holdToHear'
import { attachSnapFeedback } from '../../blockly/snapFeedback'
import { attachTapToAdd, placeNewRoot } from '../../blockly/tapToAdd'
import { CENA_STAGE_DATA_KEY } from '../../official-extensions/cena-viva/areas'
import { CENA_DRAWERS, isCenaName } from '../../official-extensions/cena-viva/catalog'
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
 * - as gavetas com ícone (CSS das gavetas, uma vez na página);
 * - o encaixe que quica e faz "toc" (sem som com o Estúdio mudo) e a lixeira que reage (A3);
 * - na bancada vazia, o "Começar" fantasma: um toque põe o chapéu de verdade (F8).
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

export interface FaiscaEditorOptions {
  /** O som do Estúdio está desligado? (o "toc" do encaixe obedece) */
  isMuted?: () => boolean
}

export function attachFaiscaEditor(
  workspace: Blockly.WorkspaceSvg,
  options: FaiscaEditorOptions = {},
): () => void {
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
  const detachSnap = attachSnapFeedback(workspace, { isMuted: options.isMuted ?? (() => false) })
  const detachGhost = attachStarterGhost(workspace)
  return () => {
    detachHold()
    detachTap()
    detachSnap()
    detachGhost()
    releaseSnap()
  }
}

/** O chapéu que o fantasma põe: "Quando começar", com o personagem escolhido no palco. */
export const CENA_STARTER_HAT = 'sz_frame_cv_comecar'
export const CENA_GHOST_CLASS = 'sz-cv-fantasma'

function toolboxOffers(workspace: Blockly.WorkspaceSvg, type: string): boolean {
  const tree = workspace.options.languageTree
  return !!tree && JSON.stringify(tree).includes(`"${type}"`)
}

/** O fantasma aparece? Bancada vazia, editável e com o chapéu liberado na paleta. */
export function starterGhostWanted(workspace: Blockly.WorkspaceSvg): boolean {
  return (
    !workspace.options.readOnly &&
    !!Blockly.Blocks[CENA_STARTER_HAT] &&
    workspace.getTopBlocks(false).length === 0 &&
    toolboxOffers(workspace, CENA_STARTER_HAT)
  )
}

/**
 * Põe o "Quando começar" na bancada vazia (o toque no fantasma): um gesto com Desfazer, no
 * primeiro lugar livre, com o escolhido do palco. Bancada com blocos ou só de leitura: nada.
 */
export function placeCenaStarterHat(workspace: Blockly.WorkspaceSvg): Blockly.BlockSvg | null {
  if (!starterGhostWanted(workspace)) return null
  const data = extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY) as
    | { escolhido?: unknown }
    | undefined
  const escolhido = data?.escolhido
  Blockly.Events.setGroup(true)
  try {
    const block = Blockly.serialization.blocks.append(
      {
        type: CENA_STARTER_HAT,
        ...(isCenaName(escolhido) ? { fields: { QUEM: escolhido } } : {}),
      },
      workspace,
    ) as Blockly.BlockSvg
    placeNewRoot(workspace, block)
    return block
  } finally {
    Blockly.Events.setGroup(false)
  }
}

/** O botão fantasma, sobre a bancada (abaixo da paleta aberta), só enquanto ela está vazia. */
function attachStarterGhost(workspace: Blockly.WorkspaceSvg): () => void {
  const host = workspace.getInjectionDiv()
  const ghost = document.createElement('button')
  ghost.type = 'button'
  ghost.className = CENA_GHOST_CLASS
  ghost.setAttribute('aria-label', 'Começar: toque para pôr o primeiro bloco')
  const icon = document.createElement('span')
  icon.className = `${CENA_GHOST_CLASS}__icone`
  const quando = CENA_DRAWERS.find((drawer) => drawer.id === 'quando')
  if (quando) icon.style.setProperty('--sz-cv-icone', `url("${quando.icon}")`)
  icon.setAttribute('aria-hidden', 'true')
  ghost.append(icon)
  ghost.hidden = true
  ghost.addEventListener('click', () => {
    placeCenaStarterHat(workspace)
    update()
  })
  host.append(ghost)

  const update = () => {
    const show = starterGhostWanted(workspace)
    ghost.hidden = !show
    if (!show) return
    const area = workspace.getMetricsManager().getAbsoluteMetrics()
    ghost.style.left = `${area.left + 24}px`
    ghost.style.top = `${area.top + 24}px`
  }
  const listener = (event: Blockly.Events.Abstract) => {
    if (event.isUiEvent && event.type !== Blockly.Events.FINISHED_LOADING) return
    update()
  }
  workspace.addChangeListener(listener)
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null
  resize?.observe(host)
  update()
  return () => {
    workspace.removeChangeListener(listener)
    resize?.disconnect()
    ghost.remove()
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
