import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import * as Blockly from 'blockly/core'
import type { JSX } from 'react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BLOCKLY_MEDIA_PATH } from '../../blockly/media'
import { javaScriptProject } from '../../core/editableProject'
import 'blockly/blocks'
import { useShallow } from 'zustand/react/shallow'
import {
  applyDraftDiagnostics,
  applySemanticDiagnostics,
  attachProjectAreaGuard,
  buildCoreToolbox,
  buildIRFromWorkspace,
  ensureBlocklyInitialized,
  HTMLConnectionChecker,
  isPaletteBlockAllowed,
  type PasteTargetHandlers,
  registerClassesFlyout,
  registerFunctionsFlyout,
  registerPasteTarget,
  setSearchProfileForWorkspace,
  szGridColourFor,
  szThemeFor,
  unregisterPasteTarget,
  withWorkspaceLoad,
} from '#blockly'
import { type InstalledExtension, isCategoryAllowed, type LearningProfile } from '#core'
import { extensionMinLevel } from '#extensions'
import { generateProjectFilesWithMap } from '#generators'
import { deepEqualIR } from '#ir'
import { findExtension } from '#official-extensions'
import { onBlockMetadataChange, setWorkspaceAuthoring } from '../../blockly/authoring'
import { SERVER_BLOCK_CATALOG } from '../../blockly/blockCatalog'
import { isBlockInView } from '../../blockly/blockInView'
import { isProgramStructureChange, isPureWorkspaceLayoutMove } from '../../blockly/changeSemantics'
import type { OrganizerWorkspace, ZappyOpenerWorkspace } from '../../blockly/contextMenuWords'
import { installCornerSpacer, showBlocksFromTop } from '../../blockly/cornerSpacer'
import type { DeferredTailLoad } from '../../blockly/deferredTail'
import { blocklyPortalsInside } from '../../blockly/dialogPortals'
import { EXTENSION_DATA_CHANGE_EVENT } from '../../blockly/extensionWorkspaceData'
import {
  attachAnimationNameWatcher,
  refreshAnimationNames,
} from '../../blockly/fields/FieldAnimationPicker'
import {
  attachSpriteThumbWatcher,
  refreshSpriteThumbs,
} from '../../blockly/fields/FieldSpritePicker'
import { comFichasDoInventor } from '../../blockly/inventorToolbox'
import { jsonStringify, sameLoadedBlocks } from '../../blockly/jsonPlainCopy'
import { loadWorkspaceState } from '../../blockly/loadWorkspaceState'
import { attachLockIcons } from '../../blockly/lockIcon'
import { MORE_BLOCKS_KIND, type MoreBlocksWorkspace } from '../../blockly/moreBlocksItem'
import type { OffscreenBodies } from '../../blockly/offscreenBodies'
import {
  disposeDeferredDrawing,
  mayHaveManyBlocks,
  OFFSCREEN_BODIES_MIN_BLOCKS,
  onDemandMountingEnabled,
  WORKSPACE_SEARCH_MIN_BLOCKS,
} from '../../blockly/offscreenThreshold'
import { blockFontSpec, waitForOpeningFonts } from '../../blockly/openingRender'
import { arrangeUnplacedLessonAreas } from '../../blockly/organize'
import { acenderPilhas, pilhaEscolhida } from '../../blockly/pilhaDaParte'
import {
  revealBlockInWorkspace,
  runtimeErrorBlockId,
  setRuntimeErrorBlock,
} from '../../blockly/runtimeMark'
import { saveWorkspaceState } from '../../blockly/savedWorkspaceState'
import { SearchAwareHorizontalFlyout } from '../../blockly/searchHorizontalFlyout'
import { attachTapToPlace } from '../../blockly/tapToPlace'
import { TitledVerticalFlyout } from '../../blockly/titledFlyout'
import {
  differsOnlyInStackPositions,
  forgetShownWhenTouched,
  isBumpWhileShowing,
} from '../../blockly/transientExpansion'
import { attachZappyMarks } from '../../blockly/zappyMark'
import { projectBlockTypes } from '../../core/projectDocument'
import { useCrossHighlight } from '../../hooks/useCrossHighlight'
import { useHostAppearanceRevision } from '../../hooks/useHostAppearanceRevision'
import {
  cenaRegularCategory,
  chosenActorOf,
  ensureCenaDrawerStyle,
  exploradorToolbox,
  faiscaToolbox,
  withCenaActor,
} from '../../official-extensions/cena-viva/faisca'
import {
  applyCenaArrumacaoToWorkspace,
  applyCenaStageRequestToWorkspace,
  showCenaActorBlocks,
} from '../../official-extensions/cena-viva/stageWorkspace'
import { scriptDoTeste } from '../../preview/trialRun'
import { blockGenerationInput } from '../../state/blockGenerationInput'
import { getDisplayedSourceMap, primeCanonicalSourceMap } from '../../state/canonicalSourceMap'
import { cssSourceCompatible } from '../../state/cssSourceCompatibility'
import { useDiagnosticsStoreApi } from '../../state/diagnosticsStore'
import { installExtension, reregisterInstalledExtensions } from '../../state/extensionsAdapter'
import { useHighlightStore, useHighlightStoreApi } from '../../state/highlightStore'
import { htmlSourceCompatible } from '../../state/htmlSourceCompatibility'
import { isBlockTypeKnown, useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { decideSavedSource, type SavedSourceDecision } from '../../state/savedSourceDecision'
import { useSettingsStore } from '../../state/settingsStore'
import { useSourcemapStore } from '../../state/sourcemapStore'
import { useEditorHistory, usePendingEditorEdits } from '../../state/studioStores'
import { useUIStore, useUIStoreApi } from '../../state/uiStore'
import { useStudioGuided } from '../../studio/authoring'
import { useStudioConfig } from '../../studio/config'
import { useStudioEditDrawing } from '../../studio/edit-drawing'
import { useT } from '../../studio/i18n'
import { useStudioLayout } from '../../studio/layoutContext'
import { useStudioExecution } from '../../studio/observation'
import { useStudioPortalContainer } from '../../studio/portal-container'
import { useStudioRecordedSpeech } from '../../studio/recorded-speech'
import { useStudioTheme } from '../../studio/theme'
import { useStudioTutor } from '../../studio/tutor'
import { useTelaDoKids } from '../../studio/useTelaDoKids'
import { INVENTOR_COPY } from '../inventor/inventorCopy'
import { Spinner } from '../layout/LoadingViews'
import { STUDIO_COMPACT_MAX_PX } from '../layout/layoutBreakpoints'
import { AssemblerPanel } from './AssemblerPanel'
import { createBlocklyHistory, forgetBlocklyHistory } from './blocklyHistory'
import {
  attachCenaHold,
  attachCenaTap,
  attachExploradorEditor,
  attachFaiscaEditor,
  keepCenaDrawerOpen,
  setCenaLitBlocks,
} from './faiscaEditor'
import { InventorQuemMaisUsa } from './InventorQuemMaisUsa'
import { openTutorCategory } from './tutorCategory'

ensureBlocklyInitialized()

const EMPTY_INSTALLED_EXTENSIONS: InstalledExtension[] = []
const BLOCKLY_REGENERATION_DELAY_MS = 120
function blocklyWorkspaceConfiguration(
  theme: 'dark' | 'light',
  horizontalLayout: boolean,
  /** Container do canvas: de onde as cores do tema vigente são LIDAS. */
  root: Element | null,
  largeControls = false,
  /** Os controles do canto são os do Blockly; no Kids são os `BotoesDaMesa`. */
  nativeControls = true,
  embeddedLesson = false,
): Blockly.BlocklyOptions {
  return {
    media: BLOCKLY_MEDIA_PATH,
    theme: szThemeFor(theme, root),
    renderer: 'zelos',
    grid: { spacing: 24, length: 3, colour: szGridColourFor(theme, root), snap: true },
    // D8 (redesenho de 11/2026): zoom inicial 1,0 no computador, o tamanho em que os blocos foram
    // desenhados; no celular (a paleta em faixa) um pouco menor, para caber uma linha de bloco.
    zoom: {
      controls: nativeControls,
      wheel: true,
      startScale: largeControls
        ? horizontalLayout
          ? 1
          : 1.15
        : embeddedLesson
          ? 0.65
          : horizontalLayout
            ? 0.8
            : 1,
      minScale: 0.4,
      maxScale: 1.8,
    },
    move: { scrollbars: true, drag: true, wheel: true },
    trashcan: true,
    // No celular, a toolbox vira uma faixa horizontal: o flyout passa a usar a
    // largura inteira em vez de começar depois de uma árvore lateral de ~200 px.
    horizontalLayout,
    toolboxPosition: 'start',
    // Habilita "Recolher/Expandir blocos" no menu de contexto nativo.
    collapse: true,
    plugins: {
      connectionChecker: HTMLConnectionChecker,
      flyoutsHorizontalToolbox: SearchAwareHorizontalFlyout,
      flyoutsVerticalToolbox: TitledVerticalFlyout,
    },
    // `sounds:false` DESLIGA o preload automático do Blockly, que — sem `media`
    // configurado — baixaria click/disconnect/delete .mp3 do servidor demo
    // (blockly-demo.appspot.com) → bloqueado pela CSP do host, sujando o console.
    // Os sons VOLTAM servidos pelo próprio app (mesma origem) via `preloadBlockSounds`
    // após a injeção (ver abaixo); `hasSounds` só gateia o preload, `play()` sempre toca.
    sounds: false,
  }
}

// Caminho (MESMA ORIGEM) onde cada app que embarca o Estúdio serve os 3 sons do
// Blockly (copiados de `blockly/media` → `public/studio-sounds/`). Mesma origem passa
// na CSP `media-src 'self'` de todos os apps — diferente de deixar o Blockly baixá-los
// do servidor demo externo (bloqueado). App que não sirva os arquivos fica só sem som.
const STUDIO_SOUNDS_PATH = '/studio-sounds/'

/**
 * Recarrega os sons de ENCAIXAR (`click`)/DESCONECTAR (`disconnect`)/DESCARTAR
 * (`delete`) bloco a partir dos arquivos servidos pelo HOST, já que a config tem
 * `sounds:false` (que impede o preload do servidor demo). Espelha o próprio preload do
 * Blockly (`load(['<media>click.mp3'], 'click')` etc.), só trocando a origem. Defensivo:
 * sem audio manager ou com 404 (app sem os arquivos) → fica em silêncio, nunca quebra.
 */
function preloadBlockSounds(workspace: Blockly.WorkspaceSvg): void {
  try {
    const audio = workspace.getAudioManager?.() as unknown as
      | { load(filenames: string[], name: string): void }
      | undefined
    if (!audio) return
    audio.load([`${STUDIO_SOUNDS_PATH}click.mp3`], 'click')
    audio.load([`${STUDIO_SOUNDS_PATH}disconnect.mp3`], 'disconnect')
    audio.load([`${STUDIO_SOUNDS_PATH}delete.mp3`], 'delete')
  } catch {
    // Sem som se algo faltar — nunca derruba a injeção.
  }
}

/**
 * Captura a posição de cada pilha top-level por **id**, para restaurar após um
 * recarregamento programático do MESMO estado (ex.: normalização do Blockly).
 * A preservação de colunas numa reconstrução da Ponte é feita pelo próprio
 * `blocksState` (layout embutido), não aqui — por isso não há fallback por
 * categoria (que empilharia várias pilhas do mesmo tipo numa âncora só).
 */
function captureStackPositions(workspace: Blockly.Workspace): Map<string, [number, number]> {
  const byId = new Map<string, [number, number]>()
  const tops = workspace.getTopBlocks(false) as Blockly.BlockSvg[]
  for (const top of tops) {
    if (typeof top.getRelativeToSurfaceXY !== 'function') continue
    const xy = top.getRelativeToSurfaceXY()
    byId.set(top.id, [xy.x, xy.y])
  }
  return byId
}

/** Reposiciona as pilhas cujos ids casam com as posições capturadas. */
function restoreStackPositions(
  workspace: Blockly.Workspace,
  positions: Map<string, [number, number]>,
): boolean {
  const tops = workspace.getTopBlocks(false) as Blockly.BlockSvg[]
  let moved = false
  for (const top of tops) {
    if (typeof top.getRelativeToSurfaceXY !== 'function') continue
    const target = positions.get(top.id)
    if (!target) continue
    const cur = top.getRelativeToSurfaceXY()
    top.moveBy(target[0] - cur.x, target[1] - cur.y)
    moved = true
  }
  return moved
}

function resizeBlocklyWorkspace(workspace: Blockly.WorkspaceSvg): void {
  try {
    Blockly.svgResize(workspace)
  } catch {
    // Workspace pode ter sido descartado entre o agendamento e o resize.
  }
}

/**
 * Re-renderiza TODOS os blocos do workspace. Após uma carga programática, blocos
 * com filhos aninhados (tomadas de valor / corpos) às vezes desenham COLAPSADOS —
 * o valor/corpo encaixado só aparece após um re-layout, e o aluno precisava usar
 * "Organizar blocos" (que faz exatamente este `ws.render()`) toda vez. Chamamos
 * uma vez no `FINISHED_LOADING`: um re-render do workspace inteiro conserta todos
 * de uma vez (mais geral que remendar bloco a bloco). Agendado também em rAF para
 * cobrir o caso de a 1ª medição (fonte/layout) ainda não estar pronta no load.
 */
function rerenderBlocklyWorkspace(workspace: Blockly.WorkspaceSvg): void {
  try {
    workspace.render?.()
  } catch {
    // Workspace pode ter sido descartado entre o agendamento e o render.
  }
}

/**
 * A abertura que não desenha a cauda distante (`deferredTail.ts`) só é baixada para projeto
 * grande, junto da espera da fonte. Se o download falhar, o projeto abre como sempre abriu.
 */
function loadDeferredTail(serialized: string) {
  if (!onDemandMountingEnabled() || !mayHaveManyBlocks(serialized)) return null
  return import('../../blockly/deferredTail').catch((error: unknown) => {
    console.warn('Abrindo sem adiar o desenho:', error)
    return null
  })
}

/** Roda depois dos eventos que o Blockly já enfileirou (mesmo caminho do despacho dele). */
function afterBlocklyEventDispatch(callback: () => void): void {
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => setTimeout(callback, 0))
    return
  }
  setTimeout(callback, 0)
}

function scheduleBlocklyRerender(workspace: Blockly.WorkspaceSvg): void {
  const render = () => rerenderBlocklyWorkspace(workspace)
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(render)
    return
  }
  setTimeout(render, 0)
}

function scheduleBlocklyResize(workspace: Blockly.WorkspaceSvg): void {
  const resize = () => resizeBlocklyWorkspace(workspace)
  queueMicrotask(resize)
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      resize()
      requestAnimationFrame(resize)
    })
    return
  }
  setTimeout(resize, 0)
}

/**
 * Algum bloco top-level INTERSECTA a viewport atual? (Diferente do
 * `isBlockInView`, que exige o bloco INTEIRO visível — um frame mais alto que a
 * tela nunca passaria e o recentro dispararia em todo load.) Erro de medição →
 * false: recentrar é inofensivo; ficar com o canvas "vazio" não é.
 */
function isAnyTopBlockInViewport(workspace: Blockly.WorkspaceSvg): boolean {
  try {
    const metricsManager = workspace.getMetricsManager?.()
    if (!metricsManager || typeof metricsManager.getViewMetrics !== 'function') return false
    const view = metricsManager.getViewMetrics(true)
    const tops = workspace.getTopBlocks(false) as Blockly.BlockSvg[]
    for (const top of tops) {
      if (typeof top.getRelativeToSurfaceXY !== 'function') continue
      const xy = top.getRelativeToSurfaceXY()
      const size = top.getHeightWidth()
      if (
        xy.x < view.left + view.width &&
        xy.x + size.width > view.left &&
        xy.y < view.top + view.height &&
        xy.y + size.height > view.top
      ) {
        return true
      }
    }
    return false
  } catch {
    return false
  }
}

/**
 * Traz o conteúdo para a viewport quando NENHUM bloco está visível após um
 * load. É a raiz do "blocos não renderizam ao reabrir": o x/y salvo é a fonte
 * da verdade do layout, mas um arranjo salvo longe da origem renderizava FORA
 * da tela — canvas aparentemente vazio até a Ponte reconstruir perto da origem.
 * Não é guiado por listener (só pós-load), então não briga com o scroll do
 * aluno nem entra em loop.
 */
function scrollWorkspaceIntoViewIfHidden(workspace: Blockly.WorkspaceSvg): void {
  try {
    if (workspace.getTopBlocks(false).length === 0) return
    if (isAnyTopBlockInViewport(workspace)) return
    workspace.scrollCenter()
  } catch {
    // Workspace descartado entre o agendamento e o scroll.
  }
}

/**
 * Repaint pós-load: um único layout depois que fonte e container assentaram.
 * Fazer o mesmo render imediatamente e de novo num double-rAF custava duas
 * travessias completas do SVG — dezenas de milhares de nós nos projetos grandes.
 */
function schedulePostLoadRepaint(workspace: Blockly.WorkspaceSvg): void {
  const repaint = () => {
    resizeBlocklyWorkspace(workspace)
    rerenderBlocklyWorkspace(workspace)
    scrollWorkspaceIntoViewIfHidden(workspace)
  }
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(repaint)
    return
  }
  setTimeout(repaint, 0)
}

export interface BlocklyPanelProps {
  className?: string
  onWorkspaceReady?: (workspace: Blockly.WorkspaceSvg | null) => void
}

// Procurar no programa: só em projeto grande, baixado sob demanda (fora do pacote de abertura).
const WorkspaceSearch = lazy(() => import('./WorkspaceSearch'))
const BotoesDaMesa = lazy(() => import('./BotoesDaMesa').then((m) => ({ default: m.BotoesDaMesa })))
const AltoDaGaveta = lazy(() => import('./AltoDaGaveta').then((m) => ({ default: m.AltoDaGaveta })))
const ZappyDicaDaFaixa = lazy(() =>
  import('./ZappyDicaDaFaixa').then((m) => ({ default: m.ZappyDicaDaFaixa })),
)

export function BlocklyPanel({ className, onWorkspaceReady }: BlocklyPanelProps): JSX.Element {
  const presentation = useCreatorPresentation()
  const largeControlsRef = useRef(presentation?.supports.largeControls ?? false)
  largeControlsRef.current = presentation?.supports.largeControls ?? false
  const { blocksState, installedExtensions, projectMode, blocksHydration, projectToolsKey } =
    useProjectStore(
      useShallow((s) => ({
        blocksState: javaScriptProject(s.project)?.blocksState ?? null,
        projectToolsKey: javaScriptProject(s.project)?.projectTools?.join('\n') ?? '',
        installedExtensions:
          javaScriptProject(s.project)?.installedExtensions ?? EMPTY_INSTALLED_EXTENSIONS,
        projectMode: javaScriptProject(s.project)?.mode ?? 'blocks',
        blocksHydration: s.blocksHydration,
      })),
    )
  const applyProjectState = useProjectStore((s) => s.applyProjectState)
  const hydrateProjectState = useProjectStore((s) => s.hydrateProjectState)
  const projectStoreApi = useProjectStoreApi()
  const editDrawing = useStudioEditDrawing()
  const editDrawingRef = useRef(editDrawing)
  editDrawingRef.current = editDrawing
  const diagnosticsStoreApi = useDiagnosticsStoreApi()
  const pendingEditorEdits = usePendingEditorEdits()
  const editorHistory = useEditorHistory()
  const studioTheme = useStudioTheme()
  // Sobe quando o HOST troca de aparência (Padrão ⇄ Pink no kids e no adulto): os dois temas são
  // "claro" para o Estúdio, então só isto manda o canvas reler a paleta.
  const hostAppearance = useHostAppearanceRevision()
  // Ref para a injeção (efeito de mount único) usar o tema vigente sem re-injetar.
  const studioThemeRef = useRef(studioTheme)
  studioThemeRef.current = studioTheme
  const setSourceMap = useSourcemapStore((s) => s.setMap)
  const selectBlock = useHighlightStore((s) => s.selectBlock)
  const tutorTarget = useHighlightStore((s) => s.tutorTarget)
  const editorCursorLine = useHighlightStore((s) => s.cursorLine)
  const editorCursorColumn = useHighlightStore((s) => s.cursorColumn)
  const editorCursorFile = useHighlightStore((s) => s.cursorFile)
  const highlightSource = useHighlightStore((s) => s.source)
  const runtimeMark = useHighlightStore((s) => s.runtimeMark)
  const revealRequest = useHighlightStore((s) => s.revealRequest)
  const cenaRunningLines = useHighlightStore((s) => s.cenaRunningLines)
  const highlightApi = useHighlightStoreApi()
  // Um pedido de "Mostrar o bloco" feito ANTES de este editor montar não é para ele.
  const handledRevealRef = useRef(highlightApi.getState().revealRequest?.nonce ?? 0)
  const cross = useCrossHighlight()

  // Cobre com um spinner o intervalo entre montar/agendar e o
  // `workspaces.load` (que renderiza TODOS os blocos de forma síncrona — caro em
  // projetos grandes). Como adiamos o load um frame, o painel e este overlay
  // pintam ANTES do trabalho pesado, então o aluno vê "carregando" em vez de uma
  // tela congelada.
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(false)
  // A restauração dos blocos falhou (lote 3, conserto B, 21/11/2026): o `load` do Blockly 12 parava
  // no meio (numa sequência única de ~2 mil blocos, o desenho recursa na cadeia de pais), o erro
  // virava só um aviso no console e a regeneração seguinte GRAVAVA o workspace parcial: 10 mil
  // blocos viravam ~2,1 mil, calados. Com a trava, nada do workspace vai para o projeto até uma
  // carga dar certo, e a área de blocos diz que nada se perdeu.
  const [restoreFailed, setRestoreFailed] = useState(false)
  const restoreFailedRef = useRef(false)
  const [searchAvailable, setSearchAvailable] = useState(false)
  // A paleta horizontal (painel estreito na injeção) ocupa o alto: a busca vai para baixo.
  const [toolboxHorizontal, setToolboxHorizontal] = useState(false)
  // A limpeza da falha não conseguiu esvaziar o canvas: descartá-lo também pode lançar.
  const restoreClearFailedRef = useRef(false)
  const [searchOpenPending, setSearchOpenPending] = useState(false)
  const handleSearchOpened = useCallback(() => setSearchOpenPending(false), [])

  const blocklyRef = useRef<HTMLDivElement>(null)
  const onWorkspaceReadyRef = useRef(onWorkspaceReady)
  onWorkspaceReadyRef.current = onWorkspaceReady
  const [workspace, setWorkspace] = useState<Blockly.WorkspaceSvg | null>(null)
  // Preference reads can finish after injection. Resize the same workspace; keep its blocks,
  // undo history and the learner's voluntary zoom. Never reinject for a support change.
  useEffect(() => {
    if (!workspace || !presentation?.supports.largeControls) return
    const horizontal = blocklyRef.current?.dataset.szToolboxLayout === 'horizontal'
    const minimum = horizontal ? 1 : 1.15
    if (workspace.scale < minimum) workspace.setScale(minimum)
  }, [workspace, presentation?.supports.largeControls])
  // São dois invariantes diferentes. Um snapshot pode já estar aplicado/salvo
  // no workspace sem que a IR correspondente tenha sido reconstruída ainda.
  // Misturar os dois estados fazia um BLOCK_MOVE só-de-layout, entregue antes
  // do BLOCK_MOVE de conexão do mesmo gesto, envenenar o dedupe do compilador.
  const lastAppliedBlocksStateRef = useRef<string>('')
  // Um afastamento causado por "Mostrar o bloco" ficou fora da gravação desde o último estado
  // aplicado (`isBumpWhileShowing`): a comparação da saída e do Jogar ignora só essa diferença.
  const bumpSkippedRef = useRef(false)
  // O OBJETO cujo texto é o `lastAppliedBlocksStateRef`, quando ele é o mesmo que foi à store (lote
  // 3, 21/11/2026). A store guarda o estado sem copiar e nunca o altera, então a volta do estado
  // que este painel acabou de gravar é reconhecida pela identidade, sem serializar de novo: com 10
  // mil blocos, a comparação pelo texto custava 14 ms de cada gesto. `null` quando o texto veio de
  // um estado que não foi guardado (o que o workspace salvou depois de uma carga).
  const lastAppliedBlocksStateObjectRef = useRef<object | null>(null)
  // O estado da store que a ÚLTIMA carga pôs no canvas (objeto e texto). O `FINISHED_LOADING` dela
  // chega depois (um quadro + `setTimeout(0)`): se a store já tem outros blocos nessa hora, a carga
  // foi superada e a regeneração dela não pode valer (ver `regenerateFromBlocks`).
  const loadedBlocksStateRef = useRef<{ state: unknown; serialized: string } | null>(null)
  const lastRegeneratedBlocksStateRef = useRef<string>('')
  // One load checkpoint, paired with Blockly's own undo stack (not a second history).
  const loadedGenerationRef = useRef<{
    projectId: string
    ir: ReturnType<typeof blockGenerationInput>['ir']
    jsHeader: string | undefined
  } | null>(null)
  // A decisão de manter o CSS e o HTML salvos no lugar do gerado, por projeto
  // (`state/savedSourceDecision.ts`, C5 da revisão de 20/11/2026).
  const savedCssRef = useRef<{ projectId: string; decision: SavedSourceDecision } | null>(null)
  const savedHtmlRef = useRef<{ projectId: string; decision: SavedSourceDecision } | null>(null)
  const isApplyingStateRef = useRef(false)
  // Uma carga agendada que ainda não começou (o quadro adiado e a espera pela fonte, até
  // 1,5 s). O canvas que está à vista vai ser trocado pelo estado salvo: nada feito nele conta
  // como edição. Separado do `isApplyingStateRef` porque o cancelamento sempre o desliga.
  const loadPendingRef = useRef(false)
  const isSelectingFromEditorRef = useRef(false)
  const initialViewDoneRef = useRef(false)
  const t = useT()
  const shouldRegenerateAfterDragRef = useRef(false)
  const shouldPersistLayoutAfterDragRef = useRef(false)
  const regenerationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingRegenerationWorkspaceRef = useRef<Blockly.Workspace | null>(null)
  const appliedToolboxRef = useRef<ReturnType<typeof buildCoreToolbox> | null>(null)
  // Após uma carga de blocosState, pede UM re-render quando o painel ganhar tamanho
  // real. No Estúdio Completo o workspace injeta ANTES do blocksState chegar (async) e
  // o render de carga pode rodar num container ainda não dimensionado → blocos
  // colapsados/invisíveis até alternar de modo. O ResizeObserver dispara o re-render
  // no 1º tamanho > 0 (o mesmo que a remontagem da Ponte fazia).
  const needsPostLoadRenderRef = useRef(false)

  // Aviso gentil do copiar/colar de blocos entre projetos (toast efêmero).
  const [pasteNotice, setPasteNotice] = useState<string | null>(null)
  const pasteNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const notifyPaste = useCallback((message: string) => {
    setPasteNotice(message)
    if (pasteNoticeTimerRef.current) clearTimeout(pasteNoticeTimerRef.current)
    pasteNoticeTimerRef.current = setTimeout(() => setPasteNotice(null), 4500)
  }, [])
  useEffect(() => {
    return () => {
      if (pasteNoticeTimerRef.current) clearTimeout(pasteNoticeTimerRef.current)
    }
  }, [])
  // Dentro de um diálogo modal do host, os campos, as listas e o botão direito do Blockly abrem
  // dentro dele (fora, o `showModal()` os deixaria inertes).
  const portalContainer = useStudioPortalContainer()
  useEffect(
    () => (portalContainer ? blocklyPortalsInside(portalContainer) : undefined),
    [portalContainer],
  )
  const initialToolboxRef = useRef<ReturnType<typeof buildCoreToolbox> | null>(null)
  // Posições das pilhas a restaurar após um recarregamento programático, para
  // preservar onde o aluno deixou os blocos quando a Ponte reconstrói o estado.
  const preservedPositionsRef = useRef<Map<string, [number, number]> | null>(null)

  // Chave PRIMITIVA (conteúdo, não identidade — padrão do `allowedModesKey` do
  // StudioCore): a hidratação/sanitização do projeto recria o array
  // `installedExtensions` sem mudar o conteúdo. Keiar a toolbox pela identidade
  // fazia `updateToolbox` re-rodar segundos após o load e FECHAVA o flyout que o
  // aluno tinha acabado de abrir (regressão guardada no e2e/smoke).
  const installedIdsKey = useMemo(
    () => installedExtensions.map((e) => e.id).join('\n'),
    [installedExtensions],
  )

  // Registra os blocos das extensões instaladas ANTES de qualquer
  // `workspaces.load(blocksState)`. Síncrono (este componente já está no chunk do
  // Blockly, com import estático) e idempotente. O efeito roda na montagem, e o
  // load é adiado um frame (requestAnimationFrame abaixo) — então as definições
  // sempre existem quando os blocos salvos são desserializados. Antes, a única
  // inscrição vinha do efeito ASSÍNCRONO do Shell (dynamic import), que perdia a
  // corrida no 1º carregamento e fazia o load lançar "Invalid block definition
  // for type: sz_g2d_*" até o aluno dar reload.
  useEffect(() => {
    reregisterInstalledExtensions({ installedExtensions })
  }, [installedExtensions])

  // Perfil de aprendizado: o professor fixa o nível (config); o aluno pode
  // revelar o avançado (settings), se o professor permitir.
  const studioConfig = useStudioConfig()
  const inventor = studioConfig.inventor
  // O editor no jeito da faixa Faísca e as palavras do Explorador: fixados na montagem do editor
  // (as opções do Blockly, como o raio de encaixe, só valem na injeção).
  const faiscaRef = useRef(studioConfig.faisca)
  const blockWordsRef = useRef(studioConfig.blockWords)
  const exploradorRef = useRef(studioConfig.explorador)
  const telaDoKids = useTelaDoKids()
  const telaDoKidsRef = useRef(telaDoKids)
  // O "toc" do encaixe da Faísca obedece ao som do Estúdio (lido na hora: o botão muda em uso).
  const execution = useStudioExecution()
  const mutedRef = useRef(execution.muted)
  mutedRef.current = execution.muted
  // A marca "veio do Zappy" só no editor do Construtor (fixada na montagem, como as outras faixas).
  const construtorRef = useRef(studioConfig.construtor)
  // O Inventor no toque: tocar no bloco da gaveta e depois no lugar (prancha T2).
  const inventorRef = useRef(studioConfig.inventor)
  const zappySuggestionRef = useRef(highlightApi)
  // As falas gravadas da Cena Viva: a escolha dos pais, ao vivo (sem ela, nem gravador nem "falar"
  // na paleta da faixa Faísca).
  const recordedSpeech = useStudioRecordedSpeech()
  // Atividade guiada (menu de autoria e montador por cartões), latchada por instância.
  const guided = useStudioGuided()
  const { isNarrow } = useStudioLayout()
  const learning = studioConfig.learning
  // "Mais blocos" no pé da paleta só onde o host oferece extensões (a aula pode não oferecer).
  const offersMoreBlocks = studioConfig.extensions
  const setShowExtensions = useUIStore((s) => s.setShowExtensions)
  const revealAdvanced = useSettingsStore((s) => s.revealAdvanced)
  const projectTools = useMemo(() => {
    const requested = new Set(projectToolsKey.split('\n'))
    const installed = new Set(installedIdsKey.split('\n'))
    return SERVER_BLOCK_CATALOG.filter(
      (entry) => requested.has(entry.type) && (!entry.extension || installed.has(entry.extension)),
    ).map((entry) => entry.type)
  }, [projectToolsKey, installedIdsKey])
  // A categoria "Blocos deste jogo" espelha o programa salvo, não o histórico
  // de ferramentas. A chave de conteúdo evita reconstruir a toolbox ao mover
  // blocos sem mudar seus tipos (o que fecharia o flyout aberto).
  const currentBlockTypesKey = useMemo(
    () => projectBlockTypes(blocksState).join('\n'),
    [blocksState],
  )
  const profile = useMemo<LearningProfile>(
    () => ({
      level: learning.level,
      revealed: learning.allowLevelReveal && revealAdvanced,
      allowBlocks: learning.allowBlocks,
      grantedBlockIds: learning.grantedBlockIds,
      projectTools,
      currentBlockTypes: currentBlockTypesKey ? currentBlockTypesKey.split('\n') : [],
      allowCategories: learning.allowCategories,
    }),
    [learning, revealAdvanced, projectTools, currentBlockTypesKey],
  )

  // Faísca: só as 6 gavetas da Cena Viva, com ícone. A paleta NÃO depende dos blocos do projeto
  // (refazê-la fecharia a gaveta aberta a cada bloco novo); os chapéus nascem com o escolhido.
  const cenaInstalled = installedIdsKey.split('\n').includes('cena-viva')
  const chosenActor = useMemo(() => chosenActorOf(blocksState), [blocksState])
  // Os blocos que a aula e o curso liberam, pela mesma régua da paleta comum. Sem os blocos já
  // usados no projeto (`currentBlockTypes`): com eles, a paleta se refaria a cada bloco novo.
  const faiscaProfile = useMemo<LearningProfile>(
    () => ({
      level: learning.level,
      revealed: learning.allowLevelReveal,
      allowBlocks: learning.allowBlocks,
      grantedBlockIds: learning.grantedBlockIds,
      projectTools,
      allowCategories: learning.allowCategories,
    }),
    [learning, projectTools],
  )
  const faiscaPalette = useMemo(
    () =>
      faiscaRef.current && cenaInstalled
        ? faiscaToolbox(chosenActor, {
            recordedSpeech,
            allowed: (type) => isPaletteBlockAllowed(type, faiscaProfile),
          })
        : null,
    [cenaInstalled, chosenActor, recordedSpeech, faiscaProfile],
  )
  const exploradorActor = exploradorRef.current && cenaInstalled ? chosenActor : undefined
  useEffect(() => {
    if (!workspace || !exploradorRef.current || !cenaInstalled) return
    const detachTap = attachCenaTap(workspace)
    const detachHold = attachCenaHold(workspace, { keepTouchMenu: true })
    return () => {
      detachTap()
      detachHold()
    }
  }, [workspace, cenaInstalled])
  const regularToolbox = useMemo(() => {
    const ids = installedIdsKey === '' ? [] : installedIdsKey.split('\n')
    const extras = ids
      .map((id) => findExtension(id))
      .filter((e): e is NonNullable<ReturnType<typeof findExtension>> => Boolean(e))
      // Gateia a categoria da extensão pelo seu `minLevel` (Kits de Jogo facilitam →
      // 2D no iniciante-2d, 3D no iniciante-3d). O default de extensão sem minLevel
      // vive em `extensionMinLevel` (fonte única).
      .filter((e) =>
        isCategoryAllowed(e.blockly.toolboxCategory.name, extensionMinLevel(e), profile),
      )
      // A Cena Viva sem a autorização dos responsáveis não oferece o "falar" (não há gravador).
      .map((e) =>
        e.manifest.id === 'cena-viva'
          ? cenaRegularCategory({ recordedSpeech, gavetas: exploradorRef.current })
          : e.blockly.toolboxCategory,
      )
    const montada = buildCoreToolbox(extras, profile, ids)
    // O Explorador vê as gavetas da Cena Viva direto na coluna.
    const comum = withCenaActor(
      exploradorRef.current ? exploradorToolbox(montada) : montada,
      exploradorActor,
    )
    // O Inventor chama os objetos de "Fichas e coleções" (prancha F2); os blocos são os mesmos.
    const core = inventor ? comFichasDoInventor(comum, INVENTOR_COPY.fichas.categoria) : comum
    if (!offersMoreBlocks) return core
    return {
      ...core,
      contents: [
        ...core.contents,
        { kind: MORE_BLOCKS_KIND, text: t('blocks.moreBlocks') },
      ] as typeof core.contents,
    }
  }, [installedIdsKey, profile, offersMoreBlocks, t, recordedSpeech, inventor, exploradorActor])
  const toolbox = faiscaPalette ?? regularToolbox
  // A primeira edição também atualiza as ferramentas do projeto. Comparar a paleta
  // efetiva antes de entregá-la ao Blockly, que anota os blocos ao abrir cada gaveta.
  // Vale também no Explorador: a paleta igual não se refaz, e a gaveta aberta continua aberta.
  const faiscaKey = useMemo(
    () => (faiscaPalette || exploradorRef.current ? JSON.stringify(toolbox) : null),
    [faiscaPalette, toolbox],
  )
  const initialFaiscaKey = useRef(faiscaKey)
  const appliedFaiscaKey = useRef<string | null>(null)
  initialToolboxRef.current ??= toolbox

  // Regenera arquivos/IR a partir dos blocos. Só deve ser chamada para edições
  // REAIS do aluno nos blocos (ver o listener abaixo) — nunca durante uma carga
  // programática, senão sobrescreveria o código escrito à mão.
  const regenerateFromBlocks = useCallback(
    (workspace: Blockly.Workspace, options: { force?: boolean } = {}) => {
      // Workspace de uma restauração que falhou: o que está nele é parte do projeto, nunca ele.
      if (restoreFailedRef.current) return
      // Blocos DEFASADOS em relação aos arquivos (o aluno editou CÓDIGO na Ponte
      // e o reverse-parse não assentou — trocou de modo dentro da janela, e o
      // worker morre com a Ponte): uma CARGA (force) nunca pode regenerar
      // arquivos/IR a partir deles — perderia o código digitado. O BlocksMode
      // deriva os blocos do código (recovery) e o reload subsequente re-dispara
      // este force já com blocos frescos. Edição REAL de bloco (sem force) segue
      // valendo: o aluno agiu — os blocos viram a autoridade (semântica de
      // precedência já documentada no epoch do BridgeMode).
      {
        const s = projectStoreApi.getState()
        if (
          options.force &&
          (javaScriptProject(s.project)?.bridgeCodeAhead === true ||
            s.bridgeCodeEditEpoch > s.bridgeBlocksSyncedEpoch)
        )
          return
        // Carga SUPERADA: a store recebeu outros blocos depois dela e a carga nova já foi pedida.
        // É a recuperação da Ponte (o `BlocksMode` refaz os blocos do código digitado) chegando
        // entre a carga dos blocos velhos e o `FINISHED_LOADING` dela: a trava de cima já não vê o
        // código à frente, e regenerar daqui gravava arquivos e blocos a partir do canvas VELHO por
        // cima do código digitado (o canvas ficava vazio; intermitente do `css-learning`, 21/11/2026).
        // A carga nova regenera quando terminar.
        const loaded = loadedBlocksStateRef.current
        const current = javaScriptProject(s.project)?.blocksState ?? null
        if (
          options.force &&
          loaded &&
          current !== loaded.state &&
          (jsonStringify(current) ?? '') !== loaded.serialized
        )
          return
      }
      const before = saveWorkspaceState(workspace)
      const input = jsonStringify(before) ?? ''
      if (!options.force && input === lastRegeneratedBlocksStateRef.current) return
      // A leitura dos chapéus pode acrescentar ou retirar um personagem automático.
      // A bandeja e o salvamento precisam do mesmo elenco que acabou de ir para a prévia.
      let settled = false
      const built = buildIRFromWorkspace(workspace, () => {
        settled = true
      })
      const state = settled ? saveWorkspaceState(workspace) : before
      const serialized = settled ? (jsonStringify(state) ?? '') : input
      lastAppliedBlocksStateRef.current = serialized
      lastAppliedBlocksStateObjectRef.current = state
      lastRegeneratedBlocksStateRef.current = serialized
      bumpSkippedRef.current = false

      // Lê o projeto mais recente do store (evita closure obsoleta) e preserva a
      // casca do documento (head/doctype) que os blocos não representam.
      const current = javaScriptProject(projectStoreApi.getState().project)
      let generationInput: ReturnType<typeof blockGenerationInput>
      try {
        generationInput = blockGenerationInput(built, current, options.force === true)
      } catch {
        diagnosticsStoreApi
          .getState()
          .setSemanticIssues([
            { message: 'Não foi possível recuperar o documento salvo. Seu código foi preservado.' },
          ])
        return
      }
      const { ir } = generationInput
      if (current && options.force) {
        loadedGenerationRef.current = {
          projectId: current.id,
          ir,
          jsHeader: generationInput.jsHeader,
        }
      } else {
        const loaded = loadedGenerationRef.current
        if (
          loaded &&
          current?.id === loaded.projectId &&
          workspace.getUndoStack().length === 0 &&
          deepEqualIR(ir, loaded.ir)
        )
          generationInput.jsHeader = loaded.jsHeader
      }
      const { jsHeader } = generationInput
      // ⭐ Abrir não é editar. Na CARGA (force) com os mesmos blocos que estão salvos,
      // nada do que a criança fez mudou: o que falta completar é só o que DERIVA deles.
      // A casca do projeto chega SEM a IR (o load não lê essa partição:
      // `loadProjectShellById` monta `ir: null`), então ela vai pela hidratação, que não
      // carimba `updatedAt` nem acorda o autosave. Antes ia por `applyProjectState`, e
      // só abrir um jogo mudava o "Atualizado em" do card e o subia para a nuvem como
      // uma versão nova (a régua de "quem é mais novo" é esse `updatedAt`).
      const blocksUnchanged =
        options.force === true &&
        current !== null &&
        sameLoadedBlocks(current.blocksState, before, input)
      // Comparação ESTRUTURAL do IR (uma só varredura) no lugar de
      // `JSON.stringify(a) === JSON.stringify(b)` (duas serializações O(N) do
      // projeto inteiro) — caminho de carga, mas sem desperdiçar duas strings.
      const hydrateDerivedIR = () => {
        if (settled) hydrateProjectState({ ir, blocksState: state })
        else if (current && !deepEqualIR(current.ir, ir)) hydrateProjectState({ ir })
      }
      // As mensagens já vêm escritas para a criança; publicá-las é o que permite
      // ao Zappy apontar "o nome X não existe" em vez de adivinhar.
      const collectIssues = (issues: { blockId?: string; message: string }[]) =>
        diagnosticsStoreApi.getState().setSemanticIssues(issues)
      if (!applySemanticDiagnostics(workspace, ir, collectIssues)) {
        // O desenho inválido continua salvo para a criança poder corrigi-lo, mas
        // o preview fica no último estado válido em vez de virar uma tela vazia.
        // Na carga, esse desenho JÁ é o que está salvo: regravá-lo seria só carimbo.
        if (blocksUnchanged) return
        applyProjectState({ blocksState: state })
        return
      }
      const projectNameForGen = generationInput.projectName
      const { files, sourceMap } = generateProjectFilesWithMap(generationInput)
      // Semeia o memo por `ir`: na Ponte, o efeito canônico do BridgeMode reusa
      // este mapa em vez de regerar o projeto de novo com o MESMO `ir`.
      primeCanonicalSourceMap(ir, projectNameForGen, jsHeader, sourceMap, files['style.css'])
      // O CSS que difere do gerado só na ordem das declarações e o HTML que difere só na ordem dos
      // atributos (o bloco guarda a classe à parte) ficam como estão ao abrir: abrir não regrava o
      // arquivo nem recarrega a prévia. A decisão é lembrada por par (gerado, salvo): uma edição
      // que não mexe no arquivo gerado a reaproveita sem analisar de novo, e uma que mexe (até só
      // na ordem dos blocos) vale como a criança fez.
      if (current) {
        const opening = options.force === true
        const decide = (
          ref: typeof savedCssRef,
          file: 'style.css' | 'index.html',
          compatible: (saved: string, canonical: string) => boolean,
        ) => {
          const previous = ref.current?.projectId === current.id ? ref.current.decision : null
          const decision = decideSavedSource({
            previous,
            canonical: files[file],
            saved: current.files[file],
            opening,
            compatible,
          })
          ref.current = decision ? { projectId: current.id, decision } : null
          if (decision?.keep) files[file] = decision.saved
        }
        decide(savedCssRef, 'style.css', cssSourceCompatible)
        decide(savedHtmlRef, 'index.html', htmlSourceCompatible)
      }
      const displayedMap = () =>
        getDisplayedSourceMap(ir, projectNameForGen, jsHeader, files['style.css'])
      // Modo Ponte: ao CARREGAR os blocos (force), NUNCA reescrever os arquivos do
      // aluno com o canônico — "código é sagrado". Só sincronizamos o IR (para os
      // ids/__declIds e o sourcemap de HTML/JS ficarem completos) e o blocksState
      // (posições restauradas). A formatação do CSS do aluno é preservada e o
      // realce bloco↔código funciona via sourcemap posicional (ver BridgeMode).
      // Edições REAIS de bloco (sem `force`) continuam gerando os arquivos abaixo.
      if (options.force && current?.mode === 'bridge') {
        // NÃO definimos o sourcemap aqui: na Ponte, o BridgeMode é a ÚNICA
        // autoridade do sourcemap — ele deriva o cabeçalho do JS do TEXTO EXIBIDO
        // (código do aluno pode não ter o cabeçalho canônico) e usa o CSS
        // posicional. Definir o canônico (cabeçalho fixo) aqui sobrescrevia o do
        // BridgeMode e deslocava as linhas do realce/seleção bloco↔código.
        if (blocksUnchanged) {
          hydrateDerivedIR()
          return
        }
        applyProjectState({ ir, blocksState: state })
        return
      }
      if (
        blocksUnchanged &&
        current.files['index.html'] === files['index.html'] &&
        current.files['style.css'] === files['style.css'] &&
        current.files['script.js'] === files['script.js']
      ) {
        hydrateDerivedIR()
        setSourceMap(displayedMap())
        return
      }
      applyProjectState({ ir, blocksState: state, files })
      setSourceMap(displayedMap())
      // Os arquivos acabaram de ser gerados DESTES blocos — eles refletem a
      // época corrente de edição de código (autoridade retomada).
      const storeState = projectStoreApi.getState()
      storeState.markBridgeBlocksSynced(storeState.bridgeCodeEditEpoch)
    },
    [applyProjectState, hydrateProjectState, setSourceMap, projectStoreApi, diagnosticsStoreApi],
  )

  const flushScheduledRegeneration = useCallback(() => {
    if (regenerationTimerRef.current) {
      clearTimeout(regenerationTimerRef.current)
      regenerationTimerRef.current = null
    }
    const pending = pendingRegenerationWorkspaceRef.current
    pendingRegenerationWorkspaceRef.current = null
    if (pending) {
      regenerateFromBlocks(pending)
      return
    }
    // Edição que o Blockly ainda NÃO entregou ao painel: ele despacha os eventos num quadro +
    // `setTimeout(0)`, e com a aba escondida o quadro nem vem (o iPad descarta a aba sem
    // `pagehide`). Entre o gesto e esse despacho não há regeneração agendada, e a gravação de
    // saída lia o projeto de antes (lacuna "a janela de 120 ms dos blocos", 22/11/2026). Aqui o
    // canvas é comparado com o último estado APLICADO a ele (não com o último regenerado: depois
    // de uma carga com o código da Ponte à frente, o regenerado fica velho, e regenerar dele
    // escreveria os arquivos a partir dos blocos defasados).
    if (!workspace || isApplyingStateRef.current || loadPendingRef.current) return
    if (restoreFailedRef.current) return
    const svgWorkspace = workspace as Blockly.WorkspaceSvg
    if (typeof svgWorkspace.isDragging === 'function' && svgWorkspace.isDragging()) return
    const serialized = jsonStringify(saveWorkspaceState(workspace)) ?? ''
    if (serialized === lastAppliedBlocksStateRef.current) return
    // Só a pilha que "Mostrar o bloco" afastou: mostrar não é editar, nem no Jogar.
    if (
      bumpSkippedRef.current &&
      differsOnlyInStackPositions(serialized, lastAppliedBlocksStateRef.current)
    )
      return
    regenerateFromBlocks(workspace)
  }, [regenerateFromBlocks, workspace])

  const scheduleRegenerateFromBlocks = useCallback(
    (targetWorkspace: Blockly.Workspace) => {
      pendingRegenerationWorkspaceRef.current = targetWorkspace
      if (regenerationTimerRef.current) return
      regenerationTimerRef.current = setTimeout(() => {
        regenerationTimerRef.current = null
        const pending = pendingRegenerationWorkspaceRef.current
        pendingRegenerationWorkspaceRef.current = null
        if (pending) regenerateFromBlocks(pending)
      }, BLOCKLY_REGENERATION_DELAY_MS)
    },
    [regenerateFromBlocks],
  )

  // O host pode pedir o snapshot imediatamente após uma edição, antes dos
  // 120 ms usados para agrupar eventos do Blockly. Nesse limite, materializa o
  // workspace atual no Project para que enviar/salvar nunca leia a versão
  // anterior. O coordenador é por instância: dois Studios não se atravessam.
  useEffect(() => {
    if (!pendingEditorEdits) return
    return pendingEditorEdits.register(flushScheduledRegeneration)
  }, [pendingEditorEdits, flushScheduledRegeneration])

  // Desfazer/refazer da barra do editor: a pilha dos blocos entra no registro da instância, e
  // tocar (ou focar) o canvas faz dos blocos o alvo da Ponte. Um gesto na barra ou uma mudança
  // feita por programa não passa por aqui, então não troca o alvo.
  useEffect(() => {
    if (!workspace || !editorHistory) return
    const adapter = createBlocklyHistory(workspace)
    const unregister = editorHistory.register('blocks', adapter)
    return () => {
      unregister()
      adapter.dispose()
    }
  }, [workspace, editorHistory])
  useEffect(() => {
    const container = blocklyRef.current
    if (!container || !editorHistory) return
    const markBlocks = () => editorHistory.markActive('blocks')
    container.addEventListener('pointerdown', markBlocks, true)
    container.addEventListener('focusin', markBlocks)
    return () => {
      container.removeEventListener('pointerdown', markBlocks, true)
      container.removeEventListener('focusin', markBlocks)
    }
  }, [editorHistory])

  const persistWorkspaceLayout = useCallback(
    (targetWorkspace: Blockly.Workspace) => {
      // ⚠️⚠️ Uma regeneração JÁ agendada é superconjunto disto: ela grava
      // blocksState, IR, arquivos e diagnósticos. Persistir o layout aqui seria
      // trabalho duplicado.
      //
      // Foi exatamente assim que colar blocos parou de reconstruir a IR quando
      // o movimento só-de-layout passou a pular a regeneração: o BLOCK_CREATE
      // do "Colar blocos" AGENDA, e o `moveBy` que posiciona o bloco colado
      // dispara um BLOCK_MOVE sem pai e com as duas coordenadas — ou seja,
      // "só layout" — que rodava ANTES do timer e engolia o agendamento. O
      // sintoma era mudo: os blocos apareciam e ficavam salvos, mas preview,
      // arquivos e avisos do bloco continuavam no estado anterior.
      if (regenerationTimerRef.current || pendingRegenerationWorkspaceRef.current) return
      if (restoreFailedRef.current) return
      const state = saveWorkspaceState(targetWorkspace)
      const serialized = jsonStringify(state) ?? ''
      if (serialized === lastAppliedBlocksStateRef.current) return
      // Isto evita que o efeito de restore recarregue o workspace, mas NÃO marca
      // o snapshot como compilado. Num arrasto que conecta, o Blockly entrega
      // antes um movimento de coordenadas e depois o movimento de conexão; a IR
      // ainda precisa processar o estado final quando o segundo evento chegar.
      lastAppliedBlocksStateRef.current = serialized
      lastAppliedBlocksStateObjectRef.current = state
      bumpSkippedRef.current = false
      applyProjectState({ blocksState: state })
    },
    [applyProjectState],
  )

  // O primeiro resize precisa acontecer depois que o SVG foi injetado e o
  // painel já recebeu tamanho real. Sem isso, o Blockly pode montar com
  // viewport 0 e só pintar depois de uma troca de modo ou resize global.
  useEffect(() => {
    if (!workspace) return
    scheduleBlocklyResize(workspace as Blockly.WorkspaceSvg)
  }, [workspace])

  // Atividade guiada: o menu de autoria vale SÓ neste espaço de blocos (por instância). Trava e
  // marca do montador mudam o bloco sem evento do Blockly: o aviso agenda a gravação.
  useEffect(() => {
    if (!workspace) return
    setWorkspaceAuthoring(workspace, guided.authoring)
    const stop = onBlockMetadataChange(workspace, () => scheduleRegenerateFromBlocks(workspace))
    return () => {
      stop()
      setWorkspaceAuthoring(workspace, null)
    }
  }, [workspace, guided.authoring, scheduleRegenerateFromBlocks])

  // Categorias dinâmicas "Funções" e "Classes": registra os flyouts assim que o
  // workspace existe.
  useEffect(() => {
    if (!workspace) return
    const unregisterFunctionsFlyout = registerFunctionsFlyout(
      workspace as Blockly.WorkspaceSvg,
      profile,
    )
    registerClassesFlyout(workspace as Blockly.WorkspaceSvg, profile)
    return unregisterFunctionsFlyout
  }, [workspace, profile])

  // "Procurar no programa" só aparece em projeto grande: a contagem é refeita (num quadro) quando
  // blocos nascem ou somem, sem andar a árvore com recursão (`getAllBlocks(false)` é em largura).
  useEffect(() => {
    if (!workspace) return
    let frame = 0
    const check = () => {
      frame = 0
      setSearchAvailable(workspace.getAllBlocks(false).length >= WORKSPACE_SEARCH_MIN_BLOCKS)
    }
    const listener = (event: Blockly.Events.Abstract) => {
      if (
        frame ||
        (event.type !== Blockly.Events.BLOCK_CREATE &&
          event.type !== Blockly.Events.BLOCK_DELETE &&
          event.type !== Blockly.Events.FINISHED_LOADING)
      )
        return
      frame = requestAnimationFrame(check)
    }
    check()
    workspace.addChangeListener(listener)
    return () => {
      workspace.removeChangeListener(listener)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [workspace])

  // Cena Viva: as falas gravadas (a escolha dos pais, ao vivo). Com a autorização, o bloco "falar"
  // oferece "gravar uma fala", que abre o gravador; sem ela, a opção nem existe.
  const uiStoreApi = useUIStoreApi()
  // Lido pela montagem do Blockly (que roda uma vez): o teste da parte do Inventor é registrado nele.
  const uiStoreRef = useRef(uiStoreApi)
  useEffect(() => {
    if (!workspace) return
    const target = workspace as unknown as {
      __szRecordSpeech?: (onSaved: (name: string) => void) => void
    }
    target.__szRecordSpeech = recordedSpeech
      ? (onSaved) => uiStoreApi.setState({ speechRecorder: { onSaved } })
      : undefined
    return () => {
      target.__szRecordSpeech = undefined
      // Sem autorização, ao desmontar ou ao trocar de projeto, um gravador aberto não sobrevive
      // (guardar levaria a fala para outro projeto, ou ele voltaria sem ninguém pedir).
      uiStoreApi.setState({ speechRecorder: null })
    }
  }, [workspace, recordedSpeech, uiStoreApi])

  // Cena Viva: o palco pede o que é do projeto (a casa de um personagem, o escolhido, a cena do
  // começo). A prévia já conferiu o pedido; aqui ele vira dado do palco no workspace.
  // A fila é CONSUMIDA: só os pedidos do projeto aberto, só com os blocos dele carregados (nunca
  // durante uma carga ou com a hidratação pendente), e a fila esvazia. Um pedido de outro projeto
  // é descartado, nunca aplicado aqui.
  const cenaStageRequests = useUIStore((s) => s.cenaStageRequests)
  // Sem o editor de blocos (modo Código), o palco não arruma o projeto: nada fica na fila.
  useEffect(() => {
    if (!workspace) return
    uiStoreApi.setState({ cenaStageEditorOpen: true })
    return () =>
      uiStoreApi.setState({ cenaStageEditorOpen: false, cenaStageRequests: [], cenaArrumacao: [] })
  }, [workspace, uiStoreApi])
  useEffect(() => {
    if (!workspace || cenaStageRequests.length === 0) return
    if (isApplyingStateRef.current || loadPendingRef.current) return
    if (blocksState == null && blocksHydration === 'pending') return
    const projectId = projectStoreApi.getState().project?.id
    uiStoreApi.setState({ cenaStageRequests: [] })
    for (const entry of cenaStageRequests) {
      if (entry.projectId !== projectId) continue
      const changed = applyCenaStageRequestToWorkspace(workspace, entry.request)
      // F7 (L4 do canvas): trocar o escolhido mostra os "Quando" dele por um instante, na Faísca e
      // no Explorador ("o escolhido é o que aparece nos Quando").
      const request = entry.request as { acao?: unknown; quem?: unknown }
      if (
        changed &&
        request.acao === 'escolhido' &&
        typeof request.quem === 'string' &&
        (faiscaRef.current || exploradorRef.current)
      )
        showCenaActorBlocks(workspace, request.quem, { onlyHats: true })
    }
  }, [workspace, cenaStageRequests, blocksState, blocksHydration, projectStoreApi, uiStoreApi])
  // A arrumação do painel do Estúdio (pôr e tirar personagem), com as mesmas cercas.
  const cenaArrumacao = useUIStore((s) => s.cenaArrumacao)
  useEffect(() => {
    if (!workspace || cenaArrumacao.length === 0) return
    if (isApplyingStateRef.current || loadPendingRef.current) return
    if (blocksState == null && blocksHydration === 'pending') return
    const projectId = projectStoreApi.getState().project?.id
    uiStoreApi.setState({ cenaArrumacao: [] })
    for (const entry of cenaArrumacao)
      if (entry.projectId === projectId) applyCenaArrumacaoToWorkspace(workspace, entry.request)
  }, [workspace, cenaArrumacao, blocksState, blocksHydration, projectStoreApi, uiStoreApi])
  // "Ver os blocos" do cartão do escolhido: rola até os programas do personagem e os destaca.
  const cenaVerBlocos = useUIStore((s) => s.cenaVerBlocos)
  useEffect(() => {
    if (!workspace || !cenaVerBlocos) return
    uiStoreApi.setState({ cenaVerBlocos: null })
    if (cenaVerBlocos.projectId !== projectStoreApi.getState().project?.id) return
    showCenaActorBlocks(workspace, cenaVerBlocos.quem)
  }, [workspace, cenaVerBlocos, projectStoreApi, uiStoreApi])

  // Pilhas executáveis fora das Áreas do projeto são preservadas como rascunho,
  // mas precisam ficar inequivocamente diferentes do código que entra no preview.
  useEffect(() => {
    if (!workspace) return
    let disposed = false
    let refreshQueued = false
    const refresh = () => {
      refreshQueued = false
      if (disposed) return
      // O retorno (ids das pilhas SOLTAS) era descartado. Publicá-lo é o que
      // permite ao Zappy dizer "essa parte está salva mas nunca roda" em vez de
      // tratar rascunho morto como se fosse código ativo.
      diagnosticsStoreApi.getState().setDraftBlockIds(applyDraftDiagnostics(workspace))
    }
    const scheduleRefresh = () => {
      if (refreshQueued) return
      refreshQueued = true
      queueMicrotask(refresh)
    }
    const listener = (event: Blockly.Events.Abstract) => {
      if (isProgramStructureChange(event as Blockly.Events.BlockMove)) scheduleRefresh()
    }
    refresh()
    workspace.addChangeListener(listener)
    return () => {
      disposed = true
      workspace.removeChangeListener(listener)
    }
  }, [workspace, diagnosticsStoreApi])

  // Regeneração código a partir dos blocos. Filtra eventos para reagir apenas a
  // edições reais (criar/apagar/mover/alterar bloco). Eventos disparados durante
  // uma carga programática são ignorados via `isApplyingStateRef`; ao terminar a
  // carga (`FINISHED_LOADING`), zera o guard e ressincroniza o snapshot com o
  // estado REAL salvo — assim normalizações do Blockly não regeneram nem
  // sobrescrevem o código (bug de perda de código ao entrar na Ponte).
  // biome-ignore lint/correctness/useExhaustiveDependencies: o listener captura estado via refs de propósito (não re-subscrever a cada edição)
  useEffect(() => {
    if (!workspace) return
    const listener = (event: Blockly.Events.Abstract) => {
      // Antes de gravar: o gesto da criança num bloco aberto só para mostrar tira a marca dele.
      forgetShownWhenTouched(workspace, event)
      if (event.type === Blockly.Events.FINISHED_LOADING) {
        isApplyingStateRef.current = false
        // Se havia posições a preservar (recarregamento durante edição), as
        // pilhas voltam para onde o aluno as deixou. Só na abertura de uma aula sem
        // posições úteis as áreas recebem o arranjo inicial.
        const preserved = preservedPositionsRef.current
        preservedPositionsRef.current = null
        if (preserved && preserved.size > 0) {
          Blockly.Events.disable()
          try {
            restoreStackPositions(workspace, preserved)
          } finally {
            Blockly.Events.enable()
          }
        }
        lastAppliedBlocksStateRef.current = jsonStringify(saveWorkspaceState(workspace)) ?? ''
        lastAppliedBlocksStateObjectRef.current = null
        // Regenera o IR/sourcemap a partir dos blocos recém-carregados também
        // em modo Ponte. Sem isso, um projeto salvo antes da introdução de
        // `ctorId`/`__declIds` no IR continuaria com o sourcemap incompleto
        // (construtor/método/declarações CSS sem entrada) até a primeira
        // edição em blocos. O guard interno de `regenerateFromBlocks` evita
        // sobrescrever files quando a estrutura visual não mudou.
        regenerateFromBlocks(workspace, { force: true })
        // Repaint robusto: resize + re-render (conserta filhos COLAPSADOS, o
        // mesmo que "Organizar blocos" faz) + recentro quando o arranjo salvo
        // ficou fora da viewport — agora e num double-rAF.
        schedulePostLoadRepaint(workspace as Blockly.WorkspaceSvg)
        // Se o painel ainda não tinha tamanho (inject antes do blocksState async),
        // repinta quando o ResizeObserver ver o 1º tamanho real.
        needsPostLoadRenderRef.current = true
        return
      }
      if (event.type === Blockly.Events.BLOCK_DRAG) {
        const dragEvent = event as Blockly.Events.BlockDrag
        if (dragEvent.isStart) {
          shouldRegenerateAfterDragRef.current = false
          shouldPersistLayoutAfterDragRef.current = false
        } else if (shouldRegenerateAfterDragRef.current) {
          shouldRegenerateAfterDragRef.current = false
          shouldPersistLayoutAfterDragRef.current = false
          scheduleRegenerateFromBlocks(workspace)
        } else if (shouldPersistLayoutAfterDragRef.current) {
          shouldPersistLayoutAfterDragRef.current = false
          persistWorkspaceLayout(workspace)
        }
        return
      }
      if (isApplyingStateRef.current || loadPendingRef.current || event.isUiEvent) return
      if (
        event.type !== EXTENSION_DATA_CHANGE_EVENT &&
        event.type !== Blockly.Events.BLOCK_CREATE &&
        event.type !== Blockly.Events.BLOCK_DELETE &&
        event.type !== Blockly.Events.BLOCK_CHANGE &&
        event.type !== Blockly.Events.BLOCK_MOVE
      ) {
        return
      }
      // Ao desfazer uma pilha inteira, o Blockly entrega o movimento antes da
      // exclusão, mas a pilha já saiu do canvas. Gravar esse vazio como layout
      // junto do programa anterior faria o modo Blocos recriar a pilha apagada.
      const layoutOnly =
        event.type === Blockly.Events.BLOCK_MOVE &&
        isPureWorkspaceLayoutMove(event as Blockly.Events.BlockMove) &&
        !!workspace.getBlockById((event as Blockly.Events.BlockMove).blockId ?? '')
      // O afastamento automático causado por uma função aberta só para mostrar não é gravado.
      if (layoutOnly && isBumpWhileShowing(workspace, event)) {
        bumpSkippedRef.current = true
        return
      }
      const svgWorkspace = workspace as Blockly.WorkspaceSvg
      if (typeof svgWorkspace.isDragging === 'function' && svgWorkspace.isDragging()) {
        if (layoutOnly) shouldPersistLayoutAfterDragRef.current = true
        else shouldRegenerateAfterDragRef.current = true
        return
      }
      if (layoutOnly) {
        persistWorkspaceLayout(workspace)
        return
      }
      scheduleRegenerateFromBlocks(workspace)
    }
    workspace.addChangeListener(listener)
    return () => {
      workspace.removeChangeListener(listener)
      flushScheduledRegeneration()
    }
  }, [
    workspace,
    projectMode,
    regenerateFromBlocks,
    scheduleRegenerateFromBlocks,
    persistWorkspaceLayout,
    flushScheduledRegeneration,
  ])

  // Publica seleção de bloco no store de highlight — o painel Monaco escuta
  // para rolar até a linha mapeada.
  useEffect(() => {
    if (!workspace) return
    const listener = (event: Blockly.Events.Abstract) => {
      if (event.type !== Blockly.Events.SELECTED) return
      if (isSelectingFromEditorRef.current) return
      const selectedId = (event as Blockly.Events.Selected).newElementId ?? null
      selectBlock(selectedId)
    }
    workspace.addChangeListener(listener)
    return () => workspace.removeChangeListener(listener)
  }, [workspace, selectBlock])

  // Após eventos de toolbox/clique, o flyout pode fechar e deixar scrollbar
  // órfã visível. Forçamos um reflow do SVG para o Blockly recomputar o
  // viewport e esconder scrollbars que não correspondem mais a conteúdo.
  useEffect(() => {
    if (!workspace) return
    const svgWorkspace = workspace as Blockly.WorkspaceSvg
    const reflow = () => {
      resizeBlocklyWorkspace(svgWorkspace)
    }
    const listener = (event: Blockly.Events.Abstract) => {
      if (
        event.type === Blockly.Events.TOOLBOX_ITEM_SELECT ||
        event.type === Blockly.Events.CLICK
      ) {
        queueMicrotask(reflow)
      }
    }
    workspace.addChangeListener(listener)
    return () => workspace.removeChangeListener(listener)
  }, [workspace])

  // O Blockly não escuta mudanças de tamanho do container por conta própria —
  // se o painel é redimensionado (ex.: arrastar o handle do PanelGroup), o SVG
  // fica com o tamanho antigo até algum evento global de resize. ResizeObserver
  // garante que o workspace sempre acompanhe o container.
  useEffect(() => {
    if (!workspace || !blocklyRef.current) return
    const svgWorkspace = workspace as Blockly.WorkspaceSvg
    const container = blocklyRef.current
    const observer = new ResizeObserver(() => {
      resizeBlocklyWorkspace(svgWorkspace)
      // Blocos carregados enquanto o painel tinha tamanho 0 (inject antes do
      // blocksState async, no Estúdio Completo) desenham colapsados/invisíveis. No
      // 1º tamanho REAL, repinta uma vez — mesmo efeito da remontagem da Ponte.
      if (
        needsPostLoadRenderRef.current &&
        container.clientWidth > 0 &&
        container.clientHeight > 0
      ) {
        needsPostLoadRenderRef.current = false
        scheduleBlocklyRerender(svgWorkspace)
      }
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [workspace])

  // O react-blockly reexecutava `workspace.updateToolbox(toolbox)` logo após a
  // injeção inicial, mesmo a toolbox já tendo sido passada ao `Blockly.inject`.
  // Essa segunda montagem recriava os nós da toolbox e fechava o flyout aberto
  // pelo primeiro clique do aluno. Controlamos a injeção aqui para atualizar a
  // toolbox somente quando a lista de categorias realmente mudar.
  useEffect(() => {
    if (!workspace) return
    if (appliedToolboxRef.current === toolbox) return
    if (faiscaKey !== null && appliedFaiscaKey.current === faiscaKey) return
    const restoreDrawer = exploradorRef.current ? keepCenaDrawerOpen(workspace) : undefined
    workspace.updateToolbox(toolbox)
    restoreDrawer?.()
    appliedFaiscaKey.current = faiscaKey
    appliedToolboxRef.current = toolbox
    scheduleBlocklyResize(workspace)
  }, [workspace, toolbox, faiscaKey])

  // Publica o perfil deste workspace para a busca de blocos filtrar a oferta por
  // nível (a categoria de busca é um registro GLOBAL e não conhece o perfil por
  // instância; sem isto, a busca vazaria Funções/Classes acima do nível fixado).
  useEffect(() => {
    if (workspace) setSearchProfileForWorkspace(workspace, profile)
  }, [workspace, profile])

  // Reage a mudança de cursor no Monaco: encontra o bloco que gerou aquela
  // linha e o seleciona/centraliza no workspace.
  useEffect(() => {
    if (!workspace) return
    if (highlightSource !== 'editor') return
    if (!editorCursorFile || editorCursorLine == null) return
    const id = cross.lookupLine(editorCursorFile, editorCursorLine, editorCursorColumn ?? undefined)
    if (!id) return
    const block = workspace.getBlockById(id)
    if (!block) return
    isSelectingFromEditorRef.current = true
    try {
      block.select()
      // centerOnBlock só existe em WorkspaceSvg. Só recentraliza quando o bloco
      // está fora da viewport, para não sacudir o canvas a cada sincronização.
      const svgWorkspace = workspace as Blockly.WorkspaceSvg
      if (
        typeof svgWorkspace.centerOnBlock === 'function' &&
        !isBlockInView(svgWorkspace, block as Blockly.BlockSvg)
      ) {
        svgWorkspace.centerOnBlock(id, false)
      }
    } finally {
      queueMicrotask(() => {
        isSelectingFromEditorRef.current = false
      })
    }
  }, [workspace, editorCursorFile, editorCursorLine, editorCursorColumn, highlightSource, cross])

  // O "Mais blocos" da paleta abre a janela das extensões desta instância.
  useEffect(() => {
    if (!workspace) return
    const target = workspace as unknown as MoreBlocksWorkspace & OrganizerWorkspace
    target.__szOpenExtensions = () => setShowExtensions(true)
    // Só aqui o "Arrumar blocos" nativo sai do menu (fica o "Organizar blocos" pelas áreas).
    target.__szOrganizes = true
    return () => {
      target.__szOpenExtensions = undefined
      target.__szOrganizes = undefined
    }
  }, [workspace, setShowExtensions])

  // "Perguntar ao Zappy sobre este bloco" (botão direito): seleciona o bloco, que vira o contexto
  // da conversa, e abre o Zappy. Sem tutor configurado, o item não aparece.
  const tutor = useStudioTutor()
  const tutorConfigured = Boolean(tutor.config)
  const openTutor = tutor.setOpen
  useEffect(() => {
    if (!workspace) return
    const target = workspace as unknown as ZappyOpenerWorkspace
    target.__szAskZappy = tutorConfigured
      ? (block) => {
          selectBlock(block.id)
          openTutor(true)
        }
      : undefined
    return () => {
      target.__szAskZappy = undefined
    }
  }, [workspace, tutorConfigured, openTutor, selectBlock])

  // "Solte aqui para apagar": a frase que o CSS mostra na paleta quando um bloco é arrastado
  // para ela (o CSS lê o atributo, para a frase seguir o idioma do Estúdio).
  useEffect(() => {
    const toolbox = (workspace as Blockly.WorkspaceSvg | null)
      ?.getInjectionDiv()
      ?.querySelector('.blocklyToolbox')
    toolbox?.setAttribute('data-sz-delete-hint', t('blocks.dropToDelete'))
  }, [workspace, t])

  // O sinal vermelho no bloco onde o jogo parou (redesenho do clássico, 11/2026): a prévia
  // publica a linha do erro no script.js e o mapa de origem diz qual bloco a gerou. Sem erro
  // (jogo novo, edição), o sinal sai.
  useEffect(() => {
    if (!workspace) return
    const id =
      runtimeMark?.file === 'script.js'
        ? cross.lookupLine('script.js', runtimeMark.line, runtimeMark.column ?? undefined)
        : null
    setRuntimeErrorBlock(workspace as Blockly.WorkspaceSvg, id, runtimeMark?.message ?? '')
  }, [workspace, runtimeMark, cross])
  // O bloco aceso do Explorador (L8) e da Faísca (L4 do canvas, F6): as linhas que a Cena Viva roda agora viram os blocos delas
  // pelo mapa de origem, com a classe que o CSS das gavetas pinta (`cenaDrawerCss`).
  const litBlocksRef = useRef<string[]>([])
  useEffect(() => {
    if (!workspace || !(exploradorRef.current || faiscaRef.current)) return
    const ids = cenaRunningLines.flatMap((line) => {
      const id = cross.lookupLine('script.js', line)
      return id ? [id] : []
    })
    litBlocksRef.current = setCenaLitBlocks(
      workspace as Blockly.WorkspaceSvg,
      litBlocksRef.current,
      ids,
    )
  }, [workspace, cenaRunningLines, cross])
  const markLookupRef = useRef({ runtimeMark, cross })
  markLookupRef.current = { runtimeMark, cross }

  // "Mostrar o bloco" (cartão do palco e aba Problemas): rola até o bloco, seleciona e abre o
  // balão. Dois quadros de espera: no estreito o pedido também troca a aba, e o Blockly só mede
  // o canvas depois que ele aparece.
  useEffect(() => {
    if (!workspace || !revealRequest || revealRequest.nonce === handledRevealRef.current) return
    handledRevealRef.current = revealRequest.nonce
    const svgWorkspace = workspace as Blockly.WorkspaceSvg
    const target = revealRequest.target
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const { runtimeMark: mark, cross: map } = markLookupRef.current
        let id =
          target.kind === 'runtime'
            ? runtimeErrorBlockId(svgWorkspace)
            : target.kind === 'block'
              ? target.blockId
              : target.file === 'script.js'
                ? map.lookupLine('script.js', target.line)
                : null
        if (!id && target.kind === 'runtime' && mark?.file === 'script.js') {
          // O erro chegou antes de os blocos terminarem de carregar: marca agora pela linha.
          const found = map.lookupLine('script.js', mark.line, mark.column ?? undefined)
          setRuntimeErrorBlock(svgWorkspace, found, mark.message)
          id = runtimeErrorBlockId(svgWorkspace)
        }
        if (!id) return
        Blockly.svgResize(svgWorkspace)
        isSelectingFromEditorRef.current = true
        try {
          // Só para mostrar (22/11/2026): a função recolhida que envolve o bloco abre sem virar
          // edição (sem desfazer, sem regerar e salvar o projeto, que segue gravando-a recolhida).
          revealBlockInWorkspace(svgWorkspace, id, true, { transient: true })
        } finally {
          queueMicrotask(() => {
            isSelectingFromEditorRef.current = false
          })
        }
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [workspace, revealRequest])

  // Chip do Zappy: centraliza uma instância existente; sem instância, abre a
  // categoria real preenchida pelo servidor a partir do catálogo (nunca nome livre da IA).
  useEffect(() => {
    if (!workspace || highlightSource !== 'tutor' || !tutorTarget) return
    const block = tutorTarget.blockId ? workspace.getBlockById(tutorTarget.blockId) : null
    if (block) {
      isSelectingFromEditorRef.current = true
      try {
        block.select()
        const svgWorkspace = workspace as Blockly.WorkspaceSvg
        if (typeof svgWorkspace.centerOnBlock === 'function') {
          svgWorkspace.centerOnBlock(block.id, false)
        }
      } finally {
        queueMicrotask(() => {
          isSelectingFromEditorRef.current = false
        })
      }
      return
    }
    openTutorCategory(
      workspace as Blockly.WorkspaceSvg,
      tutorTarget.blockType,
      tutorTarget.category,
      tutorTarget.subcategory,
    )
  }, [workspace, highlightSource, tutorTarget])

  // Restaura blocksState quando trocar de projeto ou quando a Ponte gerar
  // blocos a partir do código.
  // biome-ignore lint/correctness/useExhaustiveDependencies: restaura só quando workspace/blocksState mudam; demais leituras via ref são intencionais
  useEffect(() => {
    if (!workspace) return
    if (!blocksState) {
      isApplyingStateRef.current = true
      // Cerca de carga: `clear()` emite um BLOCK_DELETE por bloco; sem a cerca,
      // cada bloco-mutador varreria o workspace a cada remoção (O(N·M)).
      withWorkspaceLoad(() => workspace.clear())
      loadedBlocksStateRef.current = null
      // O canvas vazio é o próprio projeto: uma falha de restauração anterior não vale mais.
      if (restoreFailedRef.current) workspace.setIsReadOnly(false)
      restoreFailedRef.current = false
      setRestoreFailed(false)
      // O canvas foi trocado POR FORA: a pilha de desfazer de antes não vale mais.
      forgetBlocklyHistory(workspace)
      lastAppliedBlocksStateRef.current = jsonStringify(saveWorkspaceState(workspace)) ?? ''
      lastAppliedBlocksStateObjectRef.current = null
      scheduleBlocklyResize(workspace as Blockly.WorkspaceSvg)
      queueMicrotask(() => {
        isApplyingStateRef.current = false
      })
      return
    }
    // A fronteira de abertura já entregou o documento atual.
    const stateToLoad = blocksState
    // O estado que este painel acabou de gravar voltando da store: nada a carregar.
    if (stateToLoad === lastAppliedBlocksStateObjectRef.current) return
    const serialized = jsonStringify(stateToLoad) ?? ''
    if (serialized === lastAppliedBlocksStateRef.current) return
    setIsLoadingWorkspace(true)

    // Adia o `workspaces.load` (render síncrono de TODOS os blocos) um frame,
    // para o overlay de "carregando" pintar primeiro e a aba não congelar antes
    // do feedback.
    //
    // ⚠️ Os efeitos colaterais (snapshot `lastAppliedBlocksStateRef`, guard
    // `isApplyingStateRef`, captura de posições) ficam DENTRO do rAF, NÃO antes.
    // Antes, o snapshot era setado ANTES do load; se o efeito
    // re-rodasse e CANCELASSE este rAF (cleanup) antes do frame, o workspace nunca
    // era carregado, mas o snapshot já "mentia" que aquele estado estava aplicado —
    // então a re-execução caía no early-return (serialized === snapshot) e os blocos
    // NUNCA carregavam, com o spinner preso para sempre ("loading na área de blocos,
    // mas não carrega"). Mantendo tudo no rAF, um rAF cancelado é um no-op total e a
    // próxima execução recarrega corretamente; o cleanup ainda solta o spinner.
    let cancelled = false
    loadPendingRef.current = true
    const load = (deferredTail: Awaited<ReturnType<typeof loadDeferredTail>>) => {
      if (cancelled) return
      loadPendingRef.current = false
      // Guarda onde estão as pilhas antes de recarregar; restauradas no FINISHED_LOADING.
      preservedPositionsRef.current = captureStackPositions(workspace)
      isApplyingStateRef.current = true
      lastAppliedBlocksStateRef.current = serialized
      lastAppliedBlocksStateObjectRef.current = null
      loadedBlocksStateRef.current = { state: stateToLoad, serialized }
      let deferredLoad: DeferredTailLoad | null | undefined = null
      try {
        // Projeto grande: a cauda de cada área longe da vista nasce sem desenho (fecha no `finally`).
        deferredLoad = deferredTail?.prepareDeferredTail(
          workspace as Blockly.WorkspaceSvg,
          stateToLoad,
          !initialViewDoneRef.current,
        )
        // Cerca de carga: o `load` emite N BLOCK_CREATE antes do FINISHED_LOADING
        // final. A cerca faz os blocos-mutador ignorarem os eventos
        // intermediários (deixando passar só o FINISHED_LOADING, onde resolvem a
        // assinatura uma única vez) — evita o O(N·M) ao abrir projetos grandes.
        // Se o `load` lançar, `loadWorkspaceState` devolve o que ele mudou no Blockly (o desfazer,
        // o grupo de eventos, o cache de texto e o redimensionar) antes de o erro chegar aqui.
        withWorkspaceLoad(() =>
          loadWorkspaceState(
            (deferredLoad?.state ?? stateToLoad) as Record<string, unknown>,
            workspace,
          ),
        )
        if (restoreFailedRef.current) workspace.setIsReadOnly(false)
        restoreFailedRef.current = false
        setRestoreFailed(false)
        // Esta carga veio de FORA do canvas (a Ponte reconstruindo os blocos a partir do código,
        // outro projeto): "Desfazer nos blocos" não pode repetir passos de antes dela.
        forgetBlocklyHistory(workspace)
        scheduleBlocklyResize(workspace as Blockly.WorkspaceSvg)
        // D8: na PRIMEIRA carga deste editor, os blocos começam no alto (depois do resize).
        if (!initialViewDoneRef.current && workspace.getTopBlocks(false).length > 0) {
          arrangeUnplacedLessonAreas(workspace, projectStoreApi.getState().project?.id)
          initialViewDoneRef.current = true
          const svgWorkspace = workspace as Blockly.WorkspaceSvg
          requestAnimationFrame(() => showBlocksFromTop(svgWorkspace))
        }
        // `FINISHED_LOADING` é quem normalmente zera o guard e ressincroniza o
        // snapshot com o estado REAL salvo. O microtask é só um fallback (caso o
        // evento não dispare): também ressincroniza para que o dedup do listener
        // continue confiável e nenhuma normalização regenere/sobrescreva o código.
        // ⚠️ O Blockly despacha eventos em `requestAnimationFrame → setTimeout(0)`
        // (events/utils.ts `fireInternal`). Um microtask rodava SEMPRE antes do
        // FINISHED_LOADING, e a abertura salvava, regenerava e repintava o projeto inteiro
        // DUAS vezes (medido em 19/11/2026: duas repinturas completas por abertura). No mesmo
        // caminho do despacho, este fallback entra na fila DEPOIS dele e só trabalha quando o
        // evento de fato não veio.
        afterBlocklyEventDispatch(() => {
          // A troca de parte/layout pode descartar este canvas antes do despacho. Um canvas
          // descartado está vazio: ele nunca pode regenerar e sobrescrever o projeto vivo.
          if (cancelled || !isApplyingStateRef.current) return
          // Fallback caso FINISHED_LOADING não dispare: restaura posições aqui.
          const preserved = preservedPositionsRef.current
          preservedPositionsRef.current = null
          if (preserved && preserved.size > 0) {
            Blockly.Events.disable()
            try {
              restoreStackPositions(workspace, preserved)
            } finally {
              Blockly.Events.enable()
            }
          }
          lastAppliedBlocksStateRef.current = jsonStringify(saveWorkspaceState(workspace)) ?? ''
          lastAppliedBlocksStateObjectRef.current = null
          // Idem ao listener de FINISHED_LOADING: regenerar também em modo
          // Ponte garante que o IR no store contenha os ids do construtor,
          // métodos e declarações CSS — sem isso o sourcemap ficaria incompleto
          // até a primeira edição.
          regenerateFromBlocks(workspace, { force: true })
          isApplyingStateRef.current = false
          // Fallback sem FINISHED_LOADING: mesmo repaint robusto do caminho
          // principal (resize + re-render + recentro-se-invisível) + agenda o
          // re-render pós-tamanho.
          schedulePostLoadRepaint(workspace as Blockly.WorkspaceSvg)
          needsPostLoadRenderRef.current = true
        })
      } catch (e) {
        // A trava vem antes de qualquer coisa: os eventos da carga parcial ainda estão na fila do
        // Blockly e chegariam ao ouvinte que regenera e grava.
        restoreFailedRef.current = true
        setRestoreFailed(true)
        isApplyingStateRef.current = false
        // Sem os blocos parciais à vista: a criança não pode editar meio projeto achando que é ele.
        Blockly.Events.disable()
        try {
          workspace.clear()
        } catch (clearError) {
          // A cadeia parcial pode ser funda demais até para limpar: a trava já protege o projeto, e
          // o descarte do canvas, na saída, passa a esperar o mesmo erro.
          restoreClearFailedRef.current = true
          console.warn('Não foi possível limpar o canvas da restauração que falhou:', clearError)
        } finally {
          Blockly.Events.enable()
        }
        // O canvas limpo fica só para ler: nada colado ou arrastado ali, embaixo do recado, se
        // perderia calado (revisão do lote 3, achado 2).
        workspace.setIsReadOnly(true)
        console.warn('Não foi possível restaurar blocksState:', e)
      } finally {
        deferredLoad?.finish()
        setIsLoadingWorkspace(false)
      }
    }
    const handle = requestAnimationFrame(() => {
      if (cancelled) return
      // Fonte ainda chegando: espera um pouco (no máximo 1,5 s) para medir os textos uma vez só,
      // com a fonte certa. Com a fonte pronta, a carga segue na mesma tarefa, como antes. No
      // projeto grande, o módulo da abertura adiada é baixado durante essa mesma espera.
      void Promise.all([
        waitForOpeningFonts(document, undefined, blockFontSpec(workspace as Blockly.WorkspaceSvg)),
        loadDeferredTail(serialized),
      ]).then(([, deferredTail]) => load(deferredTail))
    })
    return () => {
      cancelled = true
      loadPendingRef.current = false
      cancelAnimationFrame(handle)
      // rAF cancelado antes de rodar: solta o spinner (o `finally` dentro do rAF
      // nunca correrá). Sem isto o overlay "carregando" ficava preso.
      setIsLoadingWorkspace(false)
    }
  }, [workspace, blocksState, projectMode, regenerateFromBlocks])

  useEffect(() => {
    const container = blocklyRef.current
    if (!container) return
    const initialToolbox = initialToolboxRef.current
    if (!initialToolbox) return

    const horizontalToolbox = container.clientWidth < STUDIO_COMPACT_MAX_PX
    container.dataset.szToolboxLayout = horizontalToolbox ? 'horizontal' : 'vertical'
    const injected = Blockly.inject(container, {
      ...blocklyWorkspaceConfiguration(
        studioThemeRef.current,
        horizontalToolbox,
        container,
        largeControlsRef.current,
        !telaDoKidsRef.current,
        Boolean(container.closest('.kz-estudio-na-aula')),
      ),
      toolbox: initialToolbox,
    })
    appliedToolboxRef.current = initialToolbox
    appliedFaiscaKey.current = initialFaiscaKey.current
    // Projeto muito grande: o corpo dos blocos longe da vista sai da página (`offscreenBodies.ts`).
    // O módulo só carrega quando o projeto passa do limiar (fora do pacote de abertura): até lá
    // um vigia barato olha só a carga terminada e os blocos criados.
    let offscreenBodies: OffscreenBodies | null = null
    let offscreenDisposed = false
    let offscreenLoading = false
    const offscreenGate = (event: Blockly.Events.Abstract) => {
      if (offscreenLoading || offscreenBodies || !onDemandMountingEnabled()) return
      if (
        event.type !== Blockly.Events.FINISHED_LOADING &&
        event.type !== Blockly.Events.BLOCK_CREATE
      )
        return
      if (injected.getAllBlocks(false).length < OFFSCREEN_BODIES_MIN_BLOCKS) return
      offscreenLoading = true
      injected.removeChangeListener(offscreenGate)
      void import('../../blockly/offscreenBodies').then(({ createOffscreenBodies }) => {
        if (offscreenDisposed) return
        offscreenBodies = createOffscreenBodies(injected, {
          // À vista dos testes de navegador e de quem depura: quantos corpos estão fora da página.
          onChange: (count) => {
            container.dataset.szOffscreenBodies = String(count)
          },
        })
        offscreenBodies.sync()
      })
    }
    injected.addChangeListener(offscreenGate)
    // Acessor POR INSTÂNCIA dos assets do projeto, lido pelo FieldAssetPicker ao
    // abrir o seletor de imagem (multi-instância: nada de global). `projectStoreApi`
    // é estável (store desta instância), então o efeito segue rodando uma vez.
    ;(injected as unknown as { __szAssets?: () => unknown }).__szAssets = () =>
      javaScriptProject(projectStoreApi.getState().project)?.assets ?? []
    // Cópia de uma arte pronta de extensão (Jogo de Treino) para a criança mudar no Pinta.
    ;(
      injected as unknown as { __szAddAsset?: (name: string, dataUrl: string) => string | null }
    ).__szAddAsset = (name, dataUrl) => projectStoreApi.getState().addAsset({ name, dataUrl })
    // As palavras ao lado das figuras (faixa Explorador): lidas pelos blocos ao nascer.
    ;(injected as unknown as { __szBlockWords?: boolean }).__szBlockWords = blockWordsRef.current
    // Os campos da Cena Viva em pílula branca (Faísca e Explorador, L3 da proposta do canvas).
    ;(injected as unknown as { __szCenaPills?: boolean }).__szCenaPills =
      faiscaRef.current || exploradorRef.current
    Object.assign(injected, {
      __szCenaExplorador: exploradorRef.current,
      __szCenaEditPose: editDrawingRef.current
        ? (id: string) => editDrawingRef.current?.(id, undefined, true)
        : undefined,
    })
    // A palavra do Explorador no tamanho da prancha E9 (a regra é da página, fora do modo Faísca).
    if (blockWordsRef.current || exploradorRef.current) ensureCenaDrawerStyle()
    const detachFaisca = faiscaRef.current
      ? attachFaiscaEditor(injected, { isMuted: () => mutedRef.current })
      : exploradorRef.current
        ? attachExploradorEditor(injected, { isMuted: () => mutedRef.current })
        : () => {}
    // Miniaturas de sprite NO BLOCO: refresh automático quando um declarador de
    // sprite muda (watcher de eventos do workspace) e quando os ASSETS do projeto
    // mudam (renomear/trocar imagem na aba "Imagens" não gera evento Blockly —
    // observa a identidade de project.assets no store da instância).
    const detachSpriteThumbs = attachSpriteThumbWatcher(injected)
    // Nome da animação no bloco "Animar sprite": campo de exibição NÃO
    // serializado — re-derivado de FROM/TO/FPS + metadado do asset a cada
    // carga/reconstrução (senão a seleção "some" ao reabrir ou voltar da Ponte).
    const detachAnimNames = attachAnimationNameWatcher(injected)
    const detachProjectAreaGuard = attachProjectAreaGuard(injected)
    // Cadeado nos blocos travados (atividade guiada): posto ao carregar e a cada bloco novo.
    const detachLockIcons = attachLockIcons(injected)
    // A marca "veio do Zappy" (Construtor): o bloco tirado da paleta depois de tocar na sugestão.
    const detachZappyMarks = construtorRef.current
      ? attachZappyMarks(injected, {
          takeSuggestion: (type) => zappySuggestionRef.current.getState().takeZappySuggestion(type),
        })
      : () => {}
    const detachTapToPlace =
      inventorRef.current && window.matchMedia?.('(pointer: coarse)').matches
        ? attachTapToPlace(injected)
        : () => {}
    // O teste da parte do Inventor: as peças ficam no uiStore para a prévia e as partes usarem sem
    // pôr o gerador na abertura do modo Blocos (este painel já o carrega).
    if (inventorRef.current)
      uiStoreRef.current.setState({
        testeDaParte: { script: scriptDoTeste, pilhaEscolhida, acender: acenderPilhas },
      })
    let prevAssets = javaScriptProject(projectStoreApi.getState().project)?.assets
    const unsubscribeAssetsWatch = projectStoreApi.subscribe((state) => {
      const assets = javaScriptProject(state.project)?.assets
      if (assets === prevAssets) return
      prevAssets = assets
      refreshSpriteThumbs(injected)
      if (faiscaRef.current || exploradorRef.current) {
        for (const block of injected.getBlocksByType('sz_cv_desenho', false))
          block.getField('QUADRO')?.forceRerender()
      }
      // Assets chegam DEPOIS do blocksState (hidratação async): re-deriva os
      // nomes quando o metadado do Pinta aparecer/mudar.
      refreshAnimationNames(injected)
    })
    // Sons de encaixar/desconectar/descartar bloco, servidos pelo host (mesma origem).
    preloadBlockSounds(injected)
    // Lixeira e zoom mais para cima (ver `cornerSpacer.ts`). Faísca: os dois num cartão só (A6 da
    // proposta do canvas dela), sem o "centralizar". No Kids são os `BotoesDaMesa`.
    if (!telaDoKidsRef.current) installCornerSpacer(injected, { dock: faiscaRef.current })
    // Corrida de fonte web: o Blockly mede a geometria dos blocos com a fonte
    // vigente NO RENDER; se Baloo 2/Nunito ainda não aplicaram, o texto mede
    // errado e os blocos saem tortos/colapsados — e o load da fonte NÃO muda o
    // tamanho do container, então o ResizeObserver nunca socorre. Um re-render
    // ÚNICO quando as fontes assentam (mesmo padrão do ensureFontsReady do
    // screenshot.ts). `.then` único — não loopa.
    let fontsRepaintDisposed = false
    const fontsReady = (document as Document & { fonts?: { ready?: Promise<unknown> } }).fonts
      ?.ready
    if (fontsReady && typeof fontsReady.then === 'function') {
      void fontsReady
        .then(() => {
          if (fontsRepaintDisposed) return
          resizeBlocklyWorkspace(injected)
          rerenderBlocklyWorkspace(injected)
        })
        .catch(() => {
          // Fontes bloqueadas/indisponíveis: segue com a fonte de fallback.
        })
    }
    setToolboxHorizontal(horizontalToolbox)
    setWorkspace(injected)
    onWorkspaceReadyRef.current?.(injected)

    // Handlers POR INSTÂNCIA do colar de blocos (os itens de menu são GLOBAIS):
    // mapeia o workspace de volta ao projectStore desta instância + ao aviso.
    const pasteHandlers: PasteTargetHandlers = {
      getInstalledExtensions: () =>
        javaScriptProject(projectStoreApi.getState().project)?.installedExtensions ??
        EMPTY_INSTALLED_EXTENSIONS,
      installExtensionById: (id) => {
        const ext = findExtension(id)
        if (!ext) return false
        return installExtension(ext, projectStoreApi).ok
      },
      isBlockTypeKnown: (type) =>
        isBlockTypeKnown(
          type,
          javaScriptProject(projectStoreApi.getState().project)?.installedExtensions ??
            EMPTY_INSTALLED_EXTENSIONS,
        ),
      notify: notifyPaste,
    }
    registerPasteTarget(injected, pasteHandlers)

    // O Blockly 12 escuta o pointerup do arrasto no DOCUMENTO (sem pointer
    // capture). Soltar o botão com o cursor sobre o <iframe> do preview (outro
    // documento) ou fora da janela faz esse pointerup NUNCA chegar aqui — o pan
    // fica "grudado" no mouse até um clique com o botão direito (que cancela o
    // gesto pelo menu de contexto). Guarda: movimento SEM nenhum botão apertado
    // durante um arrasto = o soltar foi perdido → encerra o gesto na posição
    // atual. Fase de captura para enxergar o evento antes de stopPropagation.
    const releaseLostPointerUp = (e: PointerEvent) => {
      if (e.buttons === 0 && injected.isDragging()) injected.cancelCurrentGesture()
    }
    document.addEventListener('pointermove', releaseLostPointerUp, true)

    return () => {
      fontsRepaintDisposed = true
      document.removeEventListener('pointermove', releaseLostPointerUp, true)
      if (pendingRegenerationWorkspaceRef.current === injected) {
        pendingRegenerationWorkspaceRef.current = null
      }
      unsubscribeAssetsWatch()
      detachFaisca()
      detachProjectAreaGuard()
      detachLockIcons()
      detachZappyMarks()
      detachTapToPlace()
      if (inventorRef.current) uiStoreRef.current.setState({ testeDaParte: null, trialRun: null })
      detachAnimNames()
      detachSpriteThumbs()
      unregisterPasteTarget(injected)
      onWorkspaceReadyRef.current?.(null)
      offscreenDisposed = true
      injected.removeChangeListener(offscreenGate)
      offscreenBodies?.dispose()
      disposeDeferredDrawing(injected)
      if (restoreClearFailedRef.current) {
        try {
          injected.dispose()
        } catch (error) {
          // Os blocos parciais da restauração que falhou recursam no descarte do Blockly; o projeto
          // não depende deste canvas (a trava impediu qualquer gravação a partir dele).
          console.warn('Não foi possível descartar o canvas da restauração que falhou:', error)
        }
      } else injected.dispose()
      appliedToolboxRef.current = null
    }
  }, [projectStoreApi, notifyPaste])

  // Troca de tema ao vivo (toggle do Topbar/host): o Theme cobre workspace,
  // toolbox e flyout; só a cor da grade fica da injeção inicial (detalhe sutil).
  // A troca de aparência do HOST (`hostAppearance`) também relê; `szThemeFor` devolve o MESMO
  // objeto para a mesma paleta, então só re-pinta quando a cor de fato mudou.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `hostAppearance` é o GATILHO da releitura (o valor não entra na conta)
  useEffect(() => {
    if (!workspace) return
    const proximo = szThemeFor(studioTheme, blocklyRef.current)
    if (workspace.getTheme() !== proximo) workspace.setTheme(proximo)
  }, [workspace, studioTheme, hostAppearance])

  // Enquanto a partição de blocos hidrata em 2º plano (reabertura rápida), o
  // canvas está VAZIO mas os blocos salvos estão a caminho: cobre com o overlay
  // BLOQUEANDO interação — uma edição nessa janela viraria "trabalho vivo" e
  // (se criasse blocos) descartaria a restauração. O timeout do service
  // ('pending'→'failed' em ~10s) garante que o overlay nunca prende.
  const isHydrationPending = blocksState == null && blocksHydration === 'pending'

  return (
    <div
      className={['relative h-full w-full', className].filter(Boolean).join(' ')}
      onKeyDownCapture={(event) => {
        // Ctrl+F na área de blocos abre "Procurar no programa" (só onde a busca existe).
        if (!searchAvailable || restoreFailed) return
        if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'f') {
          event.preventDefault()
          setSearchOpenPending(true)
        }
      }}
    >
      {guided.assembler ? (
        // Montador por cartões: ao lado da paleta (que fica à esquerda) ou, estreito, acima dela.
        <div className={['flex h-full w-full', isNarrow ? 'flex-col' : 'flex-row'].join(' ')}>
          {workspace && !restoreFailed ? (
            <AssemblerPanel workspace={workspace} strip={isNarrow} />
          ) : null}
          <div ref={blocklyRef} className="relative min-h-0 min-w-0 flex-1" />
        </div>
      ) : (
        <div ref={blocklyRef} className="h-full w-full" />
      )}
      {telaDoKids && workspace && !restoreFailed ? (
        <Suspense fallback={null}>
          <BotoesDaMesa workspace={workspace} />
          {studioConfig.explorador ? (
            <ZappyDicaDaFaixa workspace={workspace} />
          ) : (
            <AltoDaGaveta workspace={workspace} />
          )}
        </Suspense>
      ) : null}
      {/* O Inventor vê as outras pilhas que usam o nome do bloco escolhido (prancha P5). */}
      {inventor && workspace && !restoreFailed ? (
        <InventorQuemMaisUsa workspace={workspace} />
      ) : null}
      {searchAvailable && !restoreFailed && workspace && (
        <div
          className={[
            // Acima da paleta (`.blocklyToolbox` tem z-index 70); com a paleta horizontal no alto,
            // embaixo à esquerda, longe da lixeira e do zoom.
            'pointer-events-none absolute z-[80] flex',
            toolboxHorizontal ? 'bottom-3 left-3 justify-start' : 'top-3 right-3 justify-end',
          ].join(' ')}
        >
          <Suspense fallback={null}>
            <WorkspaceSearch
              workspace={workspace}
              openPending={searchOpenPending}
              onOpenHandled={handleSearchOpened}
              onReveal={(blockId) =>
                highlightApi.getState().revealBlock({ kind: 'block', blockId })
              }
            />
          </Suspense>
        </div>
      )}
      {(isLoadingWorkspace || isHydrationPending) && (
        <div
          aria-busy="true"
          data-sz-blocks-loading=""
          // Segura o clique enquanto o canvas à vista vai ser trocado pelo estado salvo: com a
          // espera pela fonte (até 1,5 s), arrastar um bloco ali apagava a carga pendente.
          className={[
            'pointer-events-auto',
            'absolute inset-0 z-10 flex items-center justify-center bg-sz-bg/60',
          ].join(' ')}
        >
          <Spinner />
        </div>
      )}
      {restoreFailed && !isLoadingWorkspace && (
        <div
          data-sz-blocks-restore-failed=""
          className="absolute inset-0 z-[80] flex items-center justify-center bg-sz-bg/80 p-6"
        >
          <div
            role="alert"
            className="max-w-md rounded-2xl border-2 border-sz-border bg-sz-panel px-5 py-4 text-center text-sz-fg shadow-lg"
          >
            <p className="font-bold">{t('blocks.restoreFailed.title')}</p>
            <p className="mt-2 text-sm">
              {/* Só aponta a Ponte onde ela existe: a aula gravada, por exemplo, só tem Blocos. */}
              {t(
                studioConfig.allowedModes.includes('bridge')
                  ? 'blocks.restoreFailed.body'
                  : 'blocks.restoreFailed.bodyNoBridge',
              )}
            </p>
          </div>
        </div>
      )}
      {pasteNotice && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-3">
          <output className="pointer-events-auto max-w-md rounded-2xl border-2 border-sz-border bg-sz-panel px-4 py-2.5 text-center font-medium text-sm text-sz-fg shadow-lg">
            {pasteNotice}
          </output>
        </div>
      )}
    </div>
  )
}
