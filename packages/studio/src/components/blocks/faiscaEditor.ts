import * as Blockly from 'blockly/core'
import { extensionWorkspaceData } from '../../blockly/extensionWorkspaceData'
import { attachHoldToHear } from '../../blockly/holdToHear'
import { attachSnapFeedback } from '../../blockly/snapFeedback'
import { attachTapToAdd, placeNewRoot } from '../../blockly/tapToAdd'
import { speak as deviceSpeak, primeSpeech, speechAvailable } from '../../core/deviceSpeech'
import type { ProjectAsset } from '../../core/projectAssets'
import { CENA_STAGE_DATA_KEY } from '../../official-extensions/cena-viva/areas'
import { cenaReadyArt, svgDataUrl } from '../../official-extensions/cena-viva/art'
import { usesTableStage } from '../../official-extensions/cena-viva/blocks'
import { CENA_DRAWERS } from '../../official-extensions/cena-viva/catalog'
import {
  cenaBlockFieldNames,
  cenaBlockSpeech,
  cenaBlockSpeechIsFixed,
  cenaDrawerSpeech,
  chosenActorOfStage,
  ensureCenaDrawerStyle,
  isCenaCommandType,
  isCenaHatType,
} from '../../official-extensions/cena-viva/faisca'
import { CENA_ICONS } from '../../official-extensions/cena-viva/icons'
import { cenaActorPoseArt } from '../../official-extensions/cena-viva/pills'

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

/** A paleta do Explorador se refaz quando a criança escolhe outro personagem (os "Quando" passam a
 * nascer com ele). A gaveta que estava aberta continua aberta; a que saiu da paleta, não. */
export function keepCenaDrawerOpen(workspace: Blockly.WorkspaceSvg): (() => void) | undefined {
  const selected = workspace.getToolbox()?.getSelectedItem()
  if (!(selected instanceof Blockly.ToolboxCategory)) return
  const name = selected.getName()
  return () => {
    const toolbox = workspace.getToolbox()
    if (!(toolbox instanceof Blockly.Toolbox)) return
    const drawer = toolbox
      .getToolboxItems()
      .find((item) => item instanceof Blockly.ToolboxCategory && item.getName() === name)
    if (drawer && toolbox.getSelectedItem() !== drawer) toolbox.setSelectedItem(drawer)
  }
}

/** Encaixe por toque da Cena Viva nas duas faixas, sem mudar o arraste. */
export function attachCenaTap(workspace: Blockly.WorkspaceSvg): () => void {
  return attachTapToAdd(workspace, {
    isRoot: isCenaHatType,
    isCommand: isCenaCommandType,
    startEmptyProgram: () => (canStart(workspace) ? appendStarter(workspace) : null),
  })
}

/** Segurar para ouvir os blocos e as gavetas, na Faísca e no Explorador (23/12/2026). */
export function attachCenaHold(
  workspace: Blockly.WorkspaceSvg,
  { keepTouchMenu = false }: { keepTouchMenu?: boolean } = {},
): () => void {
  return attachHoldToHear(workspace, {
    keepTouchMenu,
    blockText: (block) => {
      const values = Object.fromEntries(
        cenaBlockFieldNames(block.type).map((name) => [name, String(block.getFieldValue(name))]),
      )
      const tooltip = typeof block.tooltip === 'string' ? block.tooltip : null
      const text = cenaBlockSpeech(block.type, values, usesTableStage(block.workspace)) ?? tooltip
      // O "Quem faz" com um desenho do projeto fica na voz do aparelho (o nome é da criança).
      return text ? { text, fixa: cenaBlockSpeechIsFixed(block.type, values) } : null
    },
    categoryText: (name) => {
      const text = cenaDrawerSpeech(name)
      return text ? { text, fixa: true } : null
    },
  })
}

/**
 * O retorno do encaixe e o "Começar" da bancada vazia no Explorador (24/12/2026): os da Faísca, com
 * a palavra escrita e sem falar sozinho (quem lê ouve segurando o botão).
 */
export function attachExploradorEditor(
  workspace: Blockly.WorkspaceSvg,
  options: FaiscaEditorOptions = {},
): () => void {
  const detachSnap = attachSnapFeedback(workspace, { isMuted: options.isMuted ?? (() => false) })
  const detachGhost = attachCenaStarterGhost(workspace, { word: 'Começar' })
  return () => {
    detachSnap()
    detachGhost()
  }
}

export function attachFaiscaEditor(
  workspace: Blockly.WorkspaceSvg,
  options: FaiscaEditorOptions = {},
): () => void {
  ensureCenaDrawerStyle()
  const releaseSnap = holdSnapRadius()
  const detachHold = attachCenaHold(workspace)
  const detachTap = attachCenaTap(workspace)
  const detachSnap = attachSnapFeedback(workspace, { isMuted: options.isMuted ?? (() => false) })
  const detachGhost = attachCenaStarterGhost(workspace)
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
/** O que a voz diz do fantasma (prancha F8 do canvas da Faísca). */
export const CENA_GHOST_SPEECH = 'Comece pela bandeira'
/** Segurar o fantasma por este tempo diz a frase (o mesmo do "segurar para ouvir"). */
const GHOST_HOLD_MS = 600
const GHOST_SLOP_PX = 10

function toolboxOffers(workspace: Blockly.WorkspaceSvg, type: string): boolean {
  const tree = workspace.options.languageTree
  return !!tree && JSON.stringify(tree).includes(`"${type}"`)
}

/** O fantasma aparece? Bancada vazia, editável e com o chapéu liberado na paleta. */
export function starterGhostWanted(workspace: Blockly.WorkspaceSvg): boolean {
  return canStart(workspace) && workspace.getTopBlocks(false).length === 0
}

function canStart(workspace: Blockly.WorkspaceSvg): boolean {
  return (
    !workspace.options.readOnly &&
    !!Blockly.Blocks[CENA_STARTER_HAT] &&
    toolboxOffers(workspace, CENA_STARTER_HAT)
  )
}

/**
 * Põe o "Quando começar" na bancada vazia (o toque no fantasma): um gesto com Desfazer, no
 * primeiro lugar livre, com o escolhido do palco. Bancada com blocos ou só de leitura: nada.
 */
export function placeCenaStarterHat(workspace: Blockly.WorkspaceSvg): Blockly.BlockSvg | null {
  if (!starterGhostWanted(workspace)) return null
  const group = Blockly.Events.getGroup()
  if (!group) Blockly.Events.setGroup(true)
  try {
    const block = appendStarter(workspace)
    placeNewRoot(workspace, block)
    return block
  } finally {
    if (!group) Blockly.Events.setGroup(false)
  }
}

function appendStarter(workspace: Blockly.WorkspaceSvg): Blockly.BlockSvg {
  const escolhido = chosenOf(workspace)
  return Blockly.serialization.blocks.append(
    {
      type: CENA_STARTER_HAT,
      ...(escolhido ? { fields: { QUEM: escolhido } } : {}),
    },
    workspace,
    { recordUndo: true },
  ) as Blockly.BlockSvg
}

function chosenOf(workspace: Blockly.WorkspaceSvg): string | undefined {
  return chosenActorOfStage(extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY))
}

export interface CenaStarterGhostOptions {
  /** A palavra escrita no botão (Explorador). Com ela, o botão não fala sozinho ao aparecer. */
  word?: string
  /** A voz do aparelho (os testes trocam). */
  speak?: (text: string) => void
  /** O que o toque faz (os testes trocam): põe o "Quando começar". */
  place?: (workspace: Blockly.WorkspaceSvg) => unknown
}

/**
 * O botão fantasma, sobre a bancada (abaixo da paleta aberta), só enquanto ela está vazia (F8):
 * a bandeira e a figura do escolhido do palco, a mãozinha que vem da paleta até ele e a voz
 * "Comece pela bandeira" quando ele aparece (o iOS pode recusar a fala sem um toque antes) e ao
 * segurá-lo. Depois de ouvir, soltar não põe o bloco.
 */
export function attachCenaStarterGhost(
  workspace: Blockly.WorkspaceSvg,
  options: CenaStarterGhostOptions = {},
): () => void {
  const say =
    options.speak ??
    ((text: string) => {
      // "Comece pela bandeira" é fala do código: vai à voz do Zappy quando o host a liga.
      if (speechAvailable()) deviceSpeak(text, { fixa: true })
    })
  const place = options.place ?? placeCenaStarterHat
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
  const figure = document.createElement('img')
  figure.className = `${CENA_GHOST_CLASS}__figura`
  figure.alt = ''
  figure.hidden = true
  const hand = document.createElement('span')
  hand.className = `${CENA_GHOST_CLASS}__mao`
  hand.style.setProperty('--sz-cv-mao', `url("${CENA_ICONS.toque}")`)
  hand.setAttribute('aria-hidden', 'true')
  ghost.append(icon, figure, hand)
  if (options.word) {
    const word = document.createElement('span')
    word.className = `${CENA_GHOST_CLASS}__palavra`
    word.textContent = options.word
    figure.after(word)
  }
  ghost.hidden = true

  let holdTimer = 0
  let holdStart: { x: number; y: number } | null = null
  let heard = false
  const stopHold = () => {
    if (holdTimer) window.clearTimeout(holdTimer)
    holdTimer = 0
    holdStart = null
  }
  ghost.addEventListener('pointerdown', (event) => {
    stopHold()
    heard = false
    if (event.button > 0) return
    holdStart = { x: event.clientX, y: event.clientY }
    primeSpeech()
    holdTimer = window.setTimeout(() => {
      holdTimer = 0
      heard = true
      say(CENA_GHOST_SPEECH)
    }, GHOST_HOLD_MS)
  })
  ghost.addEventListener('pointermove', (event) => {
    if (!holdStart) return
    if (Math.hypot(event.clientX - holdStart.x, event.clientY - holdStart.y) > GHOST_SLOP_PX)
      stopHold()
  })
  ghost.addEventListener('pointerup', stopHold)
  ghost.addEventListener('pointercancel', stopHold)
  ghost.addEventListener('click', () => {
    if (heard) {
      heard = false
      return
    }
    place(workspace)
    update()
  })
  host.append(ghost)

  let spoken = false
  let figureOf: unknown = null
  const update = () => {
    const show = starterGhostWanted(workspace)
    ghost.hidden = !show
    if (!show) return
    if (!spoken) {
      spoken = true
      if (!options.word) say(CENA_GHOST_SPEECH)
    }
    const chosen = chosenOf(workspace)
    if (chosen !== figureOf) {
      figureOf = chosen
      const art = typeof chosen === 'string' ? cenaReadyArt(chosen) : undefined
      // Um material do projeto (o Zappy de uma criação nova, um desenho do Pinta): a figura do
      // 1º quadro, pelo mesmo resolvedor das pílulas.
      const own =
        !art && typeof chosen === 'string'
          ? cenaActorPoseArt(
              chosen,
              1,
              (workspace as { __szAssets?: () => ProjectAsset[] }).__szAssets?.() ?? [],
            )
          : null
      const src = art ? svgDataUrl(art.svg) : own
      figure.hidden = !src
      if (src) figure.src = src
      else figure.removeAttribute('src')
    }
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
    stopHold()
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
