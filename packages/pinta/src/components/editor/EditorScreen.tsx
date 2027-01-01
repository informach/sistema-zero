import {
  creationEditorBand,
  FAIXA_NA_AULA,
  FAIXA_NO_PIXEL,
} from '@sistemazero/core/creations/named-versions'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { EditorFrameBar, EditorFrameHeader } from '@sistemazero/ui/editor-frame'
import { type AcaoDaBarra, TelaDaFerramenta, usePecasDoKids } from '@sistemazero/ui/kids'
import { BarraOriginal, LinhaDoTrabalho, LugarDaLinha } from './BarraOriginal'
import { CarinhasButton } from './Carinhas'
import {
  FRAME_COPY,
  FramedEditorFooter,
  FrameSaveAnnouncer,
  frameSaveOf,
  useEditorFrame,
} from './EditorFrame'
import { SaveBadge } from './EditorSaveBadge'
/**
 * Tela do editor de UM asset: cria as stores (editor + sessão), liga o flush
 * do autosave em pagehide/unmount/voltar e monta o layout por tipo de asset.
 * Barra de cima (11/09/2026, a tela-modelo): [menu][voltar] · o ícone do papel e o nome ·
 * tamanho · desfazer/refazer · "Salvo" · a nuvem do host; à direita atalhos · Baixar · Jogar
 * meu mapa · Usar no Estúdio (os dois últimos só quando o host dá o callback).
 *
 * Layout (desktop, ≥768px; 11/09/2026, a área da tela-modelo): coluna BRANCA das
 * ferramentas à esquerda, o palco no tom claro no meio e a coluna BRANCA dos painéis à
 * direita, de borda a borda, separadas por fios de 1px (`.pin-col`, `.pin-stage`); embaixo,
 * atravessando a largura inteira, a faixa azul-céu dos quadros/peças + zoom (`.pin-band`).
 * Dentro das colunas os painéis viram SEÇÕES sem moldura (`PanelLook value="flat"`). A cadeia
 * min-h-0 + overflow interno fecha a altura sem rolagem de página. Em tela estreita o palco
 * domina: rail horizontal em cima, paleta em linha única e prévia/animações colapsáveis (os
 * painéis ali seguem em cartão).
 */

import type { JSX } from 'react'
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useStore } from 'zustand'
import {
  isPintaMemoryAsset,
  isWorkshopProjectedMap,
  type PintaMemoryAsset,
  type PintaWorkshopAsset,
} from '../../core/assetMemory'
import { resizeTargetOf } from '../../core/assetResize'
import { COPY } from '../../core/copy'
import { isTextEntryTarget } from '../../core/dom'
import { fitZoomFor } from '../../core/guidedCanvas'
import { withinLessonMapLimits } from '../../core/lessonLimits'
import {
  assetRole,
  assetStyle,
  isTilesetKind,
  type PintaAsset,
  type PintaAssetRole,
} from '../../core/project'
import type { WorkshopProjectedMap } from '../../core/projectedDocument'
import { observePintaReferences, SceneMapClosureError } from '../../core/sceneMapClosure'
import { type ShortcutEditor, shortcut } from '../../core/shortcuts'
import { filterTools } from '../../core/toolCuration'
import { buildStudioMapBundle, StudioMapBundleError } from '../../export/studioMapBundle'
import { createEditorStore, type PintaEditorStore } from '../../state/editorStore'
import { isLocalRegionAsset } from '../../state/localRegionAssetAuthority'
import {
  isPintaStorageBudgetError,
  markPintaAssetClosed,
  markPintaAssetOpen,
  PintaLocalConflictError,
} from '../../state/persistence'
import { renomearDesenho } from '../../state/renomearDesenho'
import {
  createSessionStore,
  type PintaSessionState,
  type PintaSessionStore,
  TILEMAP_ZOOM_LEVELS,
  VECTOR_ZOOM_LEVELS,
  ZOOM_LEVELS,
} from '../../state/sessionStore'
import { createTilesetEditorView } from '../../state/tilesetEditorView'
import { usePintaApp, usePintaGallery } from '../appContext'
import { ExportDialog } from '../export/ExportDialog'
import { WorkshopMapDownload } from '../export/WorkshopMapDownload'
import { HostCloudStatus, HostMenuButton, usePintaHostChrome } from '../hostChrome'
import { Button, IconButton } from '../ui/Button'
import {
  ArrowLeft,
  ChevronDown,
  Download,
  Gamepad2,
  Image as ImageIcon,
  Keyboard,
  type LucideIcon,
  Map as MapIcon,
  PersonStanding,
  Puzzle,
  Redo2,
  Rocket,
  Scaling,
  Undo2,
} from '../ui/icons'
import { PanelLook } from '../ui/Panel'
import { useToast } from '../ui/Toast'
import { PintaEditorProvider, PintaToolCurationProvider, useEditor } from './editorContext'
import { FaiscaVectorEditor } from './faisca/FaiscaVectorEditor'
import type { FaixaDoEditor } from './faisca/faiscaEditor'
import { FaiscaPixelEditor } from './faisca/pixel/FaiscaPixelEditor'
import { LayerPanel } from './LayerPanel'
import { MapSetEditor, RegionalSetEditor } from './MapSetEditor'
import { PaletteBar } from './PaletteBar'
import { PixelCanvas } from './PixelCanvas'
import { PreviewPlayer } from './PreviewPlayer'
import { ProjectedMapWorkspace } from './ProjectedMapWorkspace'
import { ResizeAssetDialog } from './ResizeAssetDialog'
import { ScrollMoreHint } from './ScrollMoreHint'
import { ShortcutsDialog, type ShortcutsDialogTool } from './ShortcutsDialog'
import { SpriteSheetPanel } from './SpriteSheetPanel'
import { TilemapEditor } from './TilemapEditor'
import { MAP_TOOLS } from './TilemapPanels'
import { TileStrip } from './TileStrip'
import { PIXEL_TOOL_SHORTCUTS, ToolBar } from './ToolBar'
import { isPintaModalOpen, useActionShortcuts } from './useActionShortcuts'
import { useMediaQuery } from './useMediaQuery'
import { useScrollMore } from './useScrollMore'
import { useStudioResync } from './useStudioResync'
import { VectorEditorScope } from './vector/VectorEditorScope'
import { VectorPanelsDisclosure, VectorRightColumn } from './vector/VectorRightColumn'
import { VectorSelectionBar } from './vector/VectorSelectionBar'
import { VectorStage } from './vector/VectorStage'
import { VectorToolbox } from './vector/VectorToolbox'
import { TOOLS as VECTOR_TOOLS } from './vector/vectorTools'
import { ZoomControls } from './ZoomControls'

const DoisDesenhos = lazy(() => import('./DoisDesenhos'))

/** Os desenhos cujo corpo é o `EditorBody`: com a moldura, o zoom deles sai da faixa para o rodapé. */
const FRAME_ZOOM_KINDS: ReadonlySet<PintaAsset['kind']> = new Set<PintaAsset['kind']>([
  'pixel-sprite',
  'pixel-background',
  'tileset',
  'vector-sprite',
  'vector-background',
  'vector-tileset',
])

/** O ícone de linha de cada PAPEL (os mesmos dos filtros da galeria), na cor do papel. */
const ROLE_ICON: Record<PintaAssetRole, LucideIcon> = {
  sprite: PersonStanding,
  background: ImageIcon,
  tileset: Puzzle,
  tilemap: MapIcon,
}
const ROLE_ICON_TONE: Record<PintaAssetRole, string> = {
  sprite: 'text-pin-kind-sprite',
  background: 'text-pin-kind-background',
  tileset: 'text-pin-kind-tileset',
  tilemap: 'text-pin-kind-tilemap',
}

/** Coluna ESQUERDA dos kinds PIXEL (desktop): só o rail de ferramentas, na coluna branca. */
function PixelLeftColumn(): JSX.Element {
  return (
    <div className="pin-col pin-col--start flex min-h-0 shrink-0 flex-col overflow-y-auto">
      <ToolBar />
    </div>
  )
}

/**
 * Coluna ESQUERDA dos kinds VETORIAIS (desktop): gêmea da do pixel. O wrapper
 * não é decoração: é ele quem recebe o `stretch` da linha do palco. Sem ele a
 * caixa (que é o `.pin-panel` visível) esticava até a altura do palco e o
 * `flex-1` do miolo virava um vão branco acima das duas cores.
 */
function VectorLeftColumn(): JSX.Element {
  return (
    <div className="pin-col pin-col--start flex min-h-0 shrink-0 flex-col overflow-y-auto">
      <VectorToolbox />
    </div>
  )
}

/**
 * Coluna DIREITA dos kinds de pixel (desktop): prévia (só sprite animado — ela
 * se auto-remove nos demais) → CAMADAS → CORES, todos na mesma largura
 * (`w-68`). Os três rolam JUNTOS por dentro da coluna; os detalhes da animação
 * vivem numa modal (engrenagem da prévia).
 *
 * ⚠️ "Rolam juntos" só voltou a ser verdade em 04/09/2026: o `overflow-hidden`
 * do `Panel` deixava os três ENCOLHEREM em vez de a coluna rolar (a Prévia
 * perdia a fileira Reproduzir/Editar em 768px, medido 204 de 254). Hoje nenhum
 * painel encolhe (`shrink-0` no `Panel`) e a `.pin-scroll-y` esconde a barra
 * clássica, que roubaria 17px e cortaria a borda direita dos painéis `w-68`;
 * o degradê no pé (`useScrollMore`) é a pista de que tem mais embaixo — aqui
 * não há accordion nem cabeçalho recolhido para dar essa pista.
 */
function PixelRightColumn(): JSX.Element {
  const columnRef = useRef<HTMLDivElement>(null)
  const more = useScrollMore(columnRef)
  return (
    <div className="pin-col pin-col--end relative flex min-h-0 w-68 shrink-0 flex-col">
      <div
        ref={columnRef}
        data-pin-right-column=""
        className="pin-scroll-y flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto"
      >
        <PanelLook value="flat">
          <PreviewPlayer />
          <LayerPanel />
          <PaletteBar />
        </PanelLook>
      </div>
      {more ? <ScrollMoreHint /> : null}
    </div>
  )
}

/** Coluna DIREITA das PEÇAS de pixel (desktop): só as cores (peça não tem camadas nem prévia). */
function TilesetRightColumn(): JSX.Element {
  return (
    <div className="pin-col pin-col--end pin-scroll-y flex min-h-0 w-68 shrink-0 flex-col overflow-x-hidden overflow-y-auto">
      <PanelLook value="flat">
        <PaletteBar />
      </PanelLook>
    </div>
  )
}

/**
 * Tela estreita: a prévia + os detalhes da animação viram uma seção COLAPSÁVEL
 * (fechada por padrão — o palco domina; abrir empurra in-flow, o canvas encolhe
 * via min-h-0, nada de fixed/portal por cima da tab bar do host). A faixa
 * Spritesheet fica sempre visível no rodapé.
 */
function SpritePanelDisclosure(): JSX.Element {
  const [open, setOpen] = useState(false)
  return (
    <div className="pin-panel shrink-0 p-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-2 text-sm font-bold text-pin-text transition hover:bg-pin-border/40"
      >
        {COPY.animation.panel}
        <ChevronDown
          aria-hidden="true"
          className={`size-5 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open ? (
        // `.pin-scroll-x`: o LayerPanel é `w-68` e não encolhe mais (`shrink-0` no
        // `Panel`), então em 375px a fileira rola de lado; a barra clássica
        // somaria 17px de altura acima do palco (a faixa cresce e o palco pula).
        <div className="pin-scroll-x flex gap-2 overflow-x-auto pt-2">
          <div className="w-44 shrink-0">
            <PreviewPlayer />
          </div>
          <LayerPanel />
        </div>
      ) : null}
    </div>
  )
}

/**
 * A faixa do rodapé, no azul-céu da tela-modelo (`.pin-band`). Sprites (pixel e vetor) ganham a
 * faixa "Spritesheet" (uma linha por animação, com os quadros inline) + o zoom no cabeçalho
 * dela. Peças mantêm a tira de tiles; cenários ficam só com o zoom encostado à direita. Em tela
 * estreita (`stacked`) a faixa é um cartão entre os outros, com os cantos redondos.
 */
function EditorFooter({
  asset,
  stacked = false,
}: {
  asset: PintaAsset
  stacked?: boolean
}): JSX.Element | null {
  const hasFrames = asset.kind === 'pixel-sprite' || asset.kind === 'vector-sprite'
  const hasTiles = asset.kind === 'tileset' || asset.kind === 'vector-tileset'
  // Com a moldura do Família o zoom mora no rodapé dela (`FramedEditorFooter`); a faixa fica só
  // com o que é dela (quadros ou peças), e o cenário fica sem faixa.
  const framed = useEditorFrame() !== null
  const band = stacked
    ? 'pin-band shrink-0 rounded-2xl border border-pin-border px-2 py-2'
    : 'pin-band shrink-0 px-3 py-2'
  if (hasFrames) {
    return (
      <div className={band}>
        <PanelLook value="band">
          <SpriteSheetPanel zoomSlot={framed ? undefined : <ZoomControls />} />
        </PanelLook>
      </div>
    )
  }
  if (framed) {
    if (!hasTiles) return null
    return stacked ? (
      <div className={band}>
        <TileStrip />
      </div>
    ) : (
      <div className={`${band} flex items-center gap-2`}>
        <TileStrip className="min-w-0 flex-1" />
      </div>
    )
  }
  if (stacked) {
    return (
      <div className={`${band} flex flex-col gap-2`}>
        {hasTiles ? <TileStrip /> : null}
        <div className="flex justify-end">
          <ZoomControls />
        </div>
      </div>
    )
  }
  return (
    <div className={`${band} flex items-center gap-2`}>
      {hasTiles ? <TileStrip className="min-w-0 flex-1" /> : <div className="flex-1" />}
      <ZoomControls />
    </div>
  )
}

/** No Kids, em cima da folha ficam as opções do desenho inteiro. */
function Folha({ children }: { children: JSX.Element }): JSX.Element {
  return usePecasDoKids() ? (
    <div className="pin-original__folha">
      <LugarDaLinha />
      {children}
    </div>
  ) : (
    children
  )
}

function EditorBody({ asset }: { asset: PintaAsset }): JSX.Element {
  const wide = useMediaQuery('(min-width: 768px)')
  if (
    asset.kind === 'pixel-sprite' ||
    asset.kind === 'pixel-background' ||
    asset.kind === 'tileset'
  ) {
    if (wide) {
      return (
        // A faixa de baixo (Spritesheet/peças + zoom) atravessa a LARGURA
        // INTEIRA. Isso só cabe porque as cores saíram da coluna esquerda (que
        // agora tem só as ferramentas): era a soma ferramentas+cores que não
        // cabia em 1366×768 quando a faixa era um rodapé de tudo.
        <div className="pin-work flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 items-stretch">
            <PixelLeftColumn />
            <Folha>
              <PixelCanvas />
            </Folha>
            {/* A coluna existe também no CENÁRIO (que não tem prévia) porque é
                onde moram camadas e cores; peças não têm camadas. */}
            {asset.kind === 'tileset' ? <TilesetRightColumn /> : <PixelRightColumn />}
          </div>
          <EditorFooter asset={asset} />
        </div>
      )
    }
    return (
      <div className="pin-work flex min-h-0 flex-1 flex-col gap-2 p-2">
        <ToolBar orientation="horizontal" />
        <PixelCanvas />
        <PaletteBar layout="row" />
        {asset.kind === 'tileset' ? null : <SpritePanelDisclosure />}
        <EditorFooter asset={asset} stacked />
      </div>
    )
  }
  if (asset.kind === 'tilemap') {
    return <TilemapEditor />
  }
  if (asset.kind === 'map-set') return <MapSetEditor />
  // Kinds vetoriais: o MESMO arranjo do pixel — caixa de ferramentas à
  // esquerda, palco no meio, UMA coluna direita `w-68` (prévia → cores →
  // aparência) e a faixa (Spritesheet/peças + zoom) em LARGURA TOTAL embaixo.
  const isVectorSprite = asset.kind === 'vector-sprite'
  if (wide) {
    // O escopo envolve TUDO (não só a linha do palco) para a faixa da seleção
    // poder nascer colada na barra de cima. Ele é só um Provider, não vira DOM.
    return (
      <VectorEditorScope>
        <div className="pin-work flex min-h-0 flex-1 flex-col">
          <VectorSelectionBar />
          <div className="flex min-h-0 flex-1 items-stretch">
            <VectorLeftColumn />
            <Folha>
              <VectorStage />
            </Folha>
            <VectorRightColumn />
          </div>
          <EditorFooter asset={asset} />
        </div>
      </VectorEditorScope>
    )
  }
  return (
    <div className="pin-work flex min-h-0 flex-1 flex-col gap-2 p-2">
      <VectorEditorScope>
        <VectorToolbox orientation="horizontal" />
        <VectorStage />
        <VectorPanelsDisclosure />
      </VectorEditorScope>
      {isVectorSprite ? <SpritePanelDisclosure /> : null}
      <EditorFooter asset={asset} stacked />
    </div>
  )
}

type WorkshopToolbarStore = Pick<
  PintaEditorStore<PintaWorkshopAsset>,
  'getState' | 'getInitialState' | 'subscribe'
>
function EditorTopbar({
  onBack,
  closing,
  editor,
  session,
  linha,
}: {
  onBack: () => void
  closing: boolean
  editor: WorkshopToolbarStore
  session: PintaSessionStore
  linha: HTMLElement | null
}): JSX.Element {
  const kids = usePecasDoKids()
  const band = useCreatorPresentation()?.band ?? 'realizador'
  const { adapter, gallery, lesson } = usePintaApp()
  const hostChrome = usePintaHostChrome()
  const frame = useEditorFrame()
  const { showToast } = useToast()
  const editorState = useStore(editor, (state) => state)
  const { asset, savedAsset, canUndo, canRedo } = editorState
  const animationId = useStore(session, (state) => state.animationId)
  const frameIndex = useStore(session, (state) => state.frameIndex)
  const [sending, setSending] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [resizeOpen, setResizeOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const shortcutEditor = shortcutEditorFor(asset)
  const allowTools = adapter.allowTools
  const shortcutTools = useMemo(
    () => shortcutToolsFor(shortcutEditor, allowTools),
    [shortcutEditor, allowTools],
  )
  // `?` abre a janela de atalhos (o botão do topo faz o mesmo).
  useActionShortcuts([{ combo: shortcut('help'), run: () => setShortcutsOpen(true) }])
  // `null` = kind que não muda de tamanho (peças: o tile é whitelist do motor), OU aula em que o
  // professor fixou o tamanho.
  const resizeTarget =
    (lesson && !lesson.allowResize) || isWorkshopProjectedMap(asset) || isLocalRegionAsset(asset)
      ? null
      : resizeTargetOf(asset)
  const canExport = !lesson || lesson.allowExport
  const resynced = useStudioResync({
    asset: savedAsset,
    animationId,
    frameIndex,
    gallery,
    send: adapter.resyncToStudio,
    // Só a falha REAL da ponte avisa (o "ainda não está no Estúdio" é silêncio):
    // sem o toast a criança seguia desenhando achando que o jogo se atualizou.
    onFailure: (message) => showToast(message ?? COPY.editor.studioSyncFailed),
  })

  const role = assetRole(asset.kind)
  const RoleIcon = ROLE_ICON[role]
  // A pílula azul é UMA: o "Usar no Estúdio" (desenho de um jogo do Pensa) quando ele aparece;
  // senão, o "Baixar".
  const sendsToStudio = Boolean(adapter.sendToStudio && asset.projectRef)

  /** Captura o desenho e as dependências completas do mapa pela mesma porta da biblioteca. */
  async function exportForStudio(): Promise<import('../../core/types').PintaExportedAsset | null> {
    return buildStudioMapBundle(asset, gallery.getState().assets, { animationId, frameIndex })
  }

  function exportError(error: unknown): string {
    return error instanceof SceneMapClosureError || error instanceof StudioMapBundleError
      ? error.message
      : COPY.sendToStudio.error
  }

  async function handleSendToStudio(): Promise<void> {
    if (!adapter.sendToStudio || sending) return
    setSending(true)
    try {
      const payload = await exportForStudio()
      if (!payload) {
        showToast(COPY.sendToStudio.error)
        return
      }
      const result = await adapter.sendToStudio(payload)
      const successCopy =
        payload.tilemap || payload.scene || payload.regional
          ? adapter.studioOwned
            ? COPY.sendToStudio.mapSuccess
            : COPY.sendToStudio.mapSuccessLocked
          : adapter.studioOwned
            ? COPY.sendToStudio.success
            : COPY.sendToStudio.successLocked
      showToast(result.ok ? successCopy : (result.error ?? COPY.sendToStudio.error))
    } catch (error) {
      showToast(exportError(error))
    } finally {
      setSending(false)
    }
  }

  /** The same complete world as the manual send and the library import. */
  async function handlePlayMap(): Promise<void> {
    if (!adapter.sendGameToStudio || sending) return
    setSending(true)
    try {
      const payload = await exportForStudio()
      if (!payload?.tilemap && !payload?.scene && !payload?.regional) {
        showToast(COPY.sendToStudio.error)
        return
      }
      const result = await adapter.sendGameToStudio(payload)
      showToast(
        result.ok ? COPY.sendToStudio.playSuccess : (result.error ?? COPY.sendToStudio.error),
      )
    } catch (error) {
      showToast(exportError(error))
    } finally {
      setSending(false)
    }
  }

  // O lápis do título, só na moldura do Família. Cenário regional e mapa projetado gravam pela
  // autoridade de revisões: lá ele não aparece.
  const canRename = !isWorkshopProjectedMap(asset) && !isLocalRegionAsset(asset)
  async function renameDrawing(name: string): Promise<void> {
    const erro = await renomearDesenho(editor, gallery, name)
    if (erro) showToast(erro)
  }

  const undoRedo = (
    <>
      <IconButton
        aria-label={COPY.editor.undo}
        title={`${COPY.editor.undo} (Ctrl+Z)`}
        disabled={!canUndo}
        onClick={() => editorState.undo()}
      >
        <Undo2 aria-hidden="true" className="size-5" />
      </IconButton>
      <IconButton
        aria-label={COPY.editor.redo}
        title={`${COPY.editor.redo} (Ctrl+Y)`}
        disabled={!canRedo}
        onClick={() => editorState.redo()}
      >
        <Redo2 aria-hidden="true" className="size-5" />
      </IconButton>
    </>
  )
  const resizeButton = resizeTarget ? (
    <Button variant="barQuiet" onClick={() => setResizeOpen(true)}>
      <Scaling aria-hidden="true" />
      {COPY.editor.resize.button(resizeTarget.width, resizeTarget.height)}
    </Button>
  ) : null
  const resyncedNote = resynced ? (
    <span className="text-pin-text-soft text-xs" role="status">
      {COPY.sendToStudio.resynced}
    </span>
  ) : null
  const commands = (
    <>
      <IconButton
        tone="quiet"
        aria-label={COPY.shortcuts.button}
        title={`${COPY.shortcuts.button} (?)`}
        aria-haspopup="dialog"
        onClick={() => setShortcutsOpen(true)}
      >
        <Keyboard aria-hidden="true" className="size-5" />
      </IconButton>
      {canExport ? (
        <Button
          variant={sendsToStudio ? 'barOutline' : 'barPrimary'}
          onClick={() => setExportOpen(true)}
        >
          <Download aria-hidden="true" />
          {COPY.editor.download}
        </Button>
      ) : null}
      {asset.kind === 'tilemap' && adapter.sendGameToStudio ? (
        <Button variant="barOutline" disabled={sending} onClick={() => void handlePlayMap()}>
          <Gamepad2 aria-hidden="true" />
          {COPY.tiles.playMap}
        </Button>
      ) : null}
      {/* O foguete só existe em desenho DE UM JOGO do Pensa (projectRef): é
          onde ele marca o progresso da missão. Desenho avulso chega ao
          Estúdio pelo "Trazer do Pinta" de lá (decisão da dona, 08/2026). */}
      {sendsToStudio ? (
        <Button variant="barPrimary" disabled={sending} onClick={() => void handleSendToStudio()}>
          <Rocket aria-hidden="true" />
          {sending ? COPY.sendToStudio.sending : COPY.editor.sendToStudio}
        </Button>
      ) : null}
    </>
  )
  const dialogs = (
    <>
      {resizeTarget && !isWorkshopProjectedMap(asset) && !isLocalRegionAsset(asset) ? (
        <ResizeAssetDialog
          open={resizeOpen}
          onClose={() => setResizeOpen(false)}
          asset={asset}
          target={resizeTarget}
          onResize={(next) => {
            // UM commit: o tamanho é uma edição comum e o Ctrl+Z devolve tudo.
            const current = editor.getState()
            if (current.asset !== asset || !current.commit(next)) return false
            showToast(COPY.editor.resize.done)
            return true
          }}
        />
      ) : null}
      {canExport && (isWorkshopProjectedMap(asset) || isLocalRegionAsset(asset)) ? (
        <WorkshopMapDownload open={exportOpen} asset={asset} onClose={() => setExportOpen(false)} />
      ) : canExport && !isWorkshopProjectedMap(asset) && !isLocalRegionAsset(asset) ? (
        <ExportDialog
          open={exportOpen}
          asset={asset}
          frameRef={{ animationId, frameIndex }}
          onClose={() => setExportOpen(false)}
        />
      ) : null}
      <ShortcutsDialog
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        editor={shortcutEditor}
        tools={shortcutTools}
        allowTools={allowTools}
      />
    </>
  )

  // A moldura do Família (17/12/2026): o cabeçalho marinho leva o menu, a seta para Criar, o nome
  // com o lápis, o estado de guardar em palavras, o selo da nuvem com aviso, "Meus desenhos" (o
  // mesmo Voltar de sempre) e os Apoios; a barra branca leva os comandos de sempre, na mesma
  // ordem, com Desfazer e Refazer no fim. Ver `EditorFrame.tsx`.
  if (frame) {
    const attention =
      hostChrome?.status &&
      (hostChrome.status.tone === 'warn' || hostChrome.status.tone === 'danger')
        ? hostChrome.status
        : null
    return (
      <>
        <EditorFrameHeader
          frame={frame}
          menu={hostChrome?.menu ? <HostMenuButton menu={hostChrome.menu} /> : null}
          back={hostChrome?.back ?? null}
          title={asset.name}
          {...(canRename ? { onRename: (name: string) => void renameDrawing(name) } : {})}
          renameLabel={FRAME_COPY.renameLabel}
          save={frameSaveOf(editorState, hostChrome)}
          status={
            <>
              <FrameSaveAnnouncer
                saveState={editorState.saveState}
                saveError={editorState.saveError}
              />
              {attention ? <HostCloudStatus status={attention} variant="bar" /> : null}
            </>
          }
          onCollection={onBack}
          prefs={<CreatorPresentationControls />}
        />
        <EditorFrameBar label={FRAME_COPY.bar} end={undoRedo}>
          {(asset.kind === 'pixel-sprite' || asset.kind === 'vector-sprite') && <CarinhasButton />}
          {resizeButton}
          {resyncedNote}
          {commands}
        </EditorFrameBar>
        {dialogs}
      </>
    )
  }

  if (kids) {
    const acoes: AcaoDaBarra[] = []
    if (canExport)
      acoes.push({
        id: 'baixar',
        nome: COPY.editor.download,
        icone: Download,
        onClick: () => setExportOpen(true),
      })
    if (asset.kind === 'tilemap' && adapter.sendGameToStudio)
      acoes.push({
        id: 'jogar',
        nome: COPY.tiles.playMap,
        icone: Gamepad2,
        parada: sending,
        onClick: () => void handlePlayMap(),
      })
    if (sendsToStudio)
      acoes.push({
        id: 'estudio',
        nome: sending ? COPY.sendToStudio.sending : COPY.editor.sendToStudio,
        icone: Rocket,
        parada: sending,
        onClick: () => void handleSendToStudio(),
      })
    const doDesenho: AcaoDaBarra[] = [
      {
        id: 'atalhos',
        nome: COPY.shortcuts.button,
        icone: Keyboard,
        onClick: () => setShortcutsOpen(true),
      },
    ]
    if (resizeTarget)
      doDesenho.unshift({
        id: 'tamanho',
        nome: COPY.editor.resize.button(resizeTarget.width, resizeTarget.height),
        icone: Scaling,
        onClick: () => setResizeOpen(true),
      })
    return (
      <>
        <BarraOriginal
          faixa={band}
          estado={editorState}
          onBack={lesson ? null : onBack}
          closing={closing}
          comNome={canRename}
          acoes={acoes}
          doDesenho={doDesenho}
          linha={linha}
          avisoDoEstudio={resynced ? COPY.sendToStudio.resynced : null}
        />
        {dialogs}
      </>
    )
  }

  return (
    <header className="pin-bar shrink-0">
      {/* Numa aula não há para onde voltar (nem menu da comunidade a esconder): o desenho é
          a tela inteira do bloco. Fora dela, o botão do menu do HOST vem primeiro — é o
          canto mais perto do painel que ele controla. */}
      {lesson ? null : (
        <div className="flex shrink-0 items-center gap-1">
          {hostChrome?.menu ? <HostMenuButton menu={hostChrome.menu} /> : null}
          <CreatorPresentationControls />
          <IconButton
            tone="quiet"
            aria-label={COPY.editor.back}
            title={COPY.editor.back}
            disabled={closing}
            aria-busy={closing}
            onClick={onBack}
          >
            <ArrowLeft aria-hidden="true" className="size-5" />
          </IconButton>
        </div>
      )}
      <span className="pin-bar-name">
        <RoleIcon aria-hidden="true" className={ROLE_ICON_TONE[role]} />
        <span className="pin-bar-name__text" title={asset.name}>
          {asset.name}
        </span>
      </span>
      {(asset.kind === 'pixel-sprite' || asset.kind === 'vector-sprite') && <CarinhasButton />}
      {resizeButton}
      {undoRedo}
      <SaveBadge saveState={editorState.saveState} saveError={editorState.saveError} />
      {/* "Guardado na sua conta" do host, ao lado do "Salvo" local (07/09/2026). */}
      {!lesson && hostChrome?.status ? (
        <HostCloudStatus status={hostChrome.status} variant="bar" />
      ) : null}
      {resyncedNote}
      <div className="ml-auto flex flex-wrap items-center gap-2">{commands}</div>
      {dialogs}
    </header>
  )
}

/** Qual catálogo de atalhos vale para o asset aberto (pixel · vetor · mapa). */
function shortcutEditorFor(asset: PintaWorkshopAsset): ShortcutEditor {
  if (asset.kind === 'tilemap') return 'tilemap'
  return assetStyle(asset.kind) === 'vector' ? 'vector' : 'pixel'
}

/** As letras de ferramenta do editor aberto, lidas das próprias caixas (já CURADAS). */
function shortcutToolsFor(
  editor: ShortcutEditor,
  allowTools: readonly string[] | undefined,
): ReadonlyArray<ShortcutsDialogTool> {
  const source =
    editor === 'vector' ? VECTOR_TOOLS : editor === 'tilemap' ? MAP_TOOLS : PIXEL_TOOL_SHORTCUTS
  return filterTools(source, allowTools).map((t) => ({ label: t.label, shortcut: t.shortcut }))
}

/**
 * Defaults da sessão por tipo de editor: o vetor usa a escala de zoom própria
 * (o palco desenha em px de documento) e começa num zoom confortável para o
 * tamanho; o mapa usa níveis onde o fator É a escala real da célula.
 */
function sessionDefaultsFor(asset: PintaWorkshopAsset, fit = false): Partial<PintaSessionState> {
  // A tela com molde (o host) abre com a planificação inteira à vista.
  if (fit && asset.kind === 'pixel-background') {
    const cel = asset.cels[0]
    if (cel) return { zoom: fitZoomFor(cel.width, cel.height, ZOOM_LEVELS) }
  }
  if (asset.kind === 'tilemap' || asset.kind === 'map-set')
    return { zoom: 2, zoomLevels: TILEMAP_ZOOM_LEVELS }
  if (assetStyle(asset.kind) !== 'vector') return {}
  const docSize =
    asset.kind === 'vector-sprite'
      ? Math.max(asset.frameWidth, asset.frameHeight)
      : asset.kind === 'vector-tileset'
        ? asset.tileSize
        : asset.kind === 'vector-background'
          ? Math.max(asset.width, asset.height)
          : 0
  const zoom = docSize <= 48 ? 8 : docSize <= 160 ? 4 : 1
  // A grade do vetor NASCE desligada (pedido da usuária: papel liso, com a
  // grade como apoio opcional) — no pixel ela segue ligada por padrão.
  return { zoom, zoomLevels: VECTOR_ZOOM_LEVELS, showGrid: false }
}

/**
 * Avisa o host a cada revisão CONFIRMADA (é assim que o bloco de aula salva no backend).
 *
 * Componente próprio, e não um efeito no `EditorScreen`, para que salvar não re-renderize o
 * editor inteiro — mesmo motivo do `InitialAssetOpener`.
 *
 * ⚠️ A trava é a IDENTIDADE do `savedAsset`, nunca um booleano "já montei": em StrictMode o React
 * monta → limpa → monta, e a 2ª montagem passaria pelo booleano — foi assim que o reenvio ao
 * Estúdio disparava só por abrir o desenho.
 */
function AssetChangeReporter({ onChange }: { onChange: (asset: PintaAsset) => void }): null {
  const savedAsset = useEditor((state) => state.savedAsset)
  const lastRef = useRef(savedAsset)

  useEffect(() => {
    if (savedAsset === lastRef.current) return
    lastRef.current = savedAsset
    onChange(savedAsset)
  }, [savedAsset, onChange])

  return null
}

function DocumentChangeReporter({
  editor,
  onChange,
}: {
  editor: WorkshopToolbarStore
  onChange: () => void
}): null {
  const saved = useStore(editor, (state) => state.savedAsset)
  const last = useRef(saved)
  useEffect(() => {
    if (saved === last.current) return
    last.current = saved
    onChange()
  }, [saved, onChange])
  return null
}

function AssetOpenMarker({ editor }: { editor: WorkshopToolbarStore }): null {
  const id = useStore(editor, (state) => state.asset.id)
  useEffect(() => {
    markPintaAssetOpen(id)
    return () => markPintaAssetClosed(id)
  }, [id])
  return null
}

export function EditorScreen({
  assetId,
  fit = false,
}: {
  assetId: string
  /** Abre com o zoom em que o desenho cabe inteiro (a tela com molde do host). */
  fit?: boolean
}): JSX.Element | null {
  const {
    adapter,
    gallery,
    persistence,
    closeEditor,
    onEditorReady,
    onWorkshopEditorReady,
    onDocumentChange,
    lesson,
  } = usePintaApp()
  const catalog = usePintaGallery((state) => state.assets)
  const { showToast } = useToast()
  const band = useCreatorPresentation()?.band
  const frame = useEditorFrame()
  /** O desenho ficou em duas versões: a de outra janela e a daqui, que segue aberta. */
  const [emDois, setEmDois] = useState<{ daqui: PintaWorkshopAsset; deLa: string } | null>(null)
  const naTela = useRef(true)
  const [stores] = useState(() => {
    const asset = gallery.getState().assets.find((a) => a.id === assetId)
    if (!asset) return null
    function build<Asset extends PintaWorkshopAsset>(
      initial: Asset,
      accepts: (candidate: PintaWorkshopAsset) => candidate is Asset,
    ) {
      return createEditorStore<Asset>({
        asset: initial,
        acceptEdit: (next: Asset) => {
          if (
            persistence.nativeWriterVersion !== undefined &&
            ('schema' in next ? (next.schema ?? 0) : 0) > persistence.nativeWriterVersion
          ) {
            showToast(COPY.editor.nativeWriterUnavailable)
            return false
          }
          if (
            lesson &&
            !lesson.nativeDocument &&
            (!isPintaMemoryAsset(next) || isLocalRegionAsset(next) || !withinLessonMapLimits(next))
          ) {
            showToast(COPY.editor.lessonMapLimit)
            return false
          }
          return true
        },
        ...(persistence.observesReferences
          ? {
              observeResources: (next: Asset) =>
                observePintaReferences(next, gallery.getState().assets),
            }
          : {}),
        ...(persistence.persistRevision ? { persistRevision: persistence.persistRevision } : {}),
        persist: (saved, linked, layout, resources, slotLineage) =>
          persistence.observesReferences
            ? persistence.persistAssets([saved, ...linked], {
                ...(layout ? { layout } : {}),
                ...(slotLineage ? { slotLineage } : {}),
                resources: resources ?? [],
              })
            : persistence.persistAssets([saved, ...linked]),
        persistErrorMessage: (error) =>
          isPintaStorageBudgetError(error) ? COPY.gallery.storageBudget : COPY.editor.saveError,
        onSaved: (saved, linked) => gallery.getState().absorbMany([saved, ...linked]),
        recoverPersisted: (error, sourceId) => {
          if (lesson?.nativeDocument || !(error instanceof PintaLocalConflictError)) return null
          const copies: ReadonlyMap<string, PintaWorkshopAsset> = error.forks
          const copy = copies.get(sourceId),
            linked = [...copies.values()].filter((a) => a.id !== copy?.id)
          if (!copy || !accepts(copy) || !linked.every(accepts)) return null
          // Saindo do desenho, a janela não daria tempo de ler: fica o recado curto.
          if (naTela.current) setEmDois({ daqui: copy, deLa: sourceId })
          else showToast(COPY.gallery.recoveredLocal)
          gallery.getState().acknowledgeRecovery()
          return { asset: copy, linked }
        },
      })
    }
    const session = createSessionStore(sessionDefaultsFor(asset, fit))
    if (isWorkshopProjectedMap(asset))
      return {
        projected: true as const,
        regional: false as const,
        session,
        editor: build<WorkshopProjectedMap>(asset, isWorkshopProjectedMap),
      }
    if (persistence.workshopReader && isTilesetKind(asset)) {
      const owner = build<PintaMemoryAsset>(asset, isPintaMemoryAsset)
      const lens = createTilesetEditorView(owner)
      return {
        projected: false as const,
        regional: false as const,
        session,
        editor: lens.view,
        workshopEditor: owner,
        listen: lens.subscribe,
      }
    }
    if (isLocalRegionAsset(asset))
      return {
        projected: false as const,
        regional: true as const,
        session,
        editor: build<PintaMemoryAsset>(asset, isPintaMemoryAsset),
      }
    return {
      projected: false as const,
      regional: false as const,
      session,
      editor: build<PintaAsset>(
        asset,
        (a): a is PintaAsset => !isWorkshopProjectedMap(a) && !isLocalRegionAsset(a),
      ),
    }
  })
  useLayoutEffect(() => (stores && 'listen' in stores ? stores.listen?.() : undefined), [stores])
  const [closing, setClosing] = useState(false)
  const kids = usePecasDoKids()
  const [linha, setLinha] = useState<HTMLElement | null>(null)

  // Asset sumiu (apagado em outra aba / id inválido)? Volta pra galeria.
  useEffect(() => {
    if (!stores) closeEditor()
  }, [stores, closeEditor])

  // O host (o bloco de aula) alcança o desenho vivo por aqui — ver `PintaHandle`. De layout, não
  // de efeito (28/10/2026, teste intermitente no CI): ao voltar para a galeria, o desregistro
  // precisa acontecer no mesmo commit que desmonta o editor. Com `useEffect` ele vinha depois da
  // galeria já na tela, e um `flush()` do host nessa janela recebia o desenho já fechado.
  useLayoutEffect(() => {
    if (!stores) return
    if (stores.regional || stores.projected) {
      onWorkshopEditorReady?.(stores.editor)
      return () => onWorkshopEditorReady?.(null)
    }
    onEditorReady?.(stores.editor)
    return () => onEditorReady?.(null)
  }, [stores, onEditorReady, onWorkshopEditorReady])

  // O primeiro desenho aberto nesta sessão passa a ser o output vinculado do
  // Cartão de Criação. Recarregar é idempotente; trocar de desenho religa.
  //
  // ⚠⚠ A dependência é o `progress`, NÃO o objeto da sessão (18/09/2026, achado do full review
  // da seta que recolhe o brief). O host remonta o `taskSession` a cada mudança do adapter — e
  // desde a seta isso acontece a cada clique nela —, enquanto o `progress` vem por REFERÊNCIA do
  // handoff e só muda quando o progresso muda de verdade. Com o objeto nas deps, um clique na
  // seta enquanto a tarefa ainda está `planned` (ou com o primeiro PATCH em voo, ou depois de um
  // PATCH que falhou offline) re-disparava a marcação com o MESMO `expectedUpdatedAt`: 409,
  // recarga do brief e o toast de erro. Ou seja, recolher o painel dava erro de sincronização.
  // A sessão vem de um ref para o corpo usar sempre a mais fresca, sem entrar nas deps.
  const taskSessionRef = useRef(adapter.taskSession)
  taskSessionRef.current = adapter.taskSession
  const missionId = adapter.taskSession?.mission.id
  const alreadyLinked = Boolean(adapter.taskSession?.progress.deliveries.length)
  useEffect(() => {
    const session = taskSessionRef.current
    const slot = session?.assetSlots[0]
    if (
      !stores ||
      !session ||
      session.mission.id !== missionId ||
      !slot ||
      session.assetSlots.length !== 1 ||
      alreadyLinked ||
      session.progress.status === 'completed'
    )
      return
    let active = true
    void stores.editor
      .getState()
      .flush()
      .then(async (saved) => {
        if (!saved.ok || !active) return
        await session.onBindCreation({
          assetSlotId: slot.id,
          creationId: stores.editor.getState().asset.id,
        })
      })
      .catch(() => {
        if (active) showToast(COPY.editor.taskLinkError)
      })
    return () => {
      active = false
    }
  }, [stores, missionId, alreadyLinked, showToast])

  // Flush do autosave em pagehide e no desmonte (voltar/troca de tela).
  useEffect(() => {
    if (!stores) return
    const flush = (): void => {
      void stores.editor.getState().flush()
    }
    window.addEventListener('pagehide', flush)
    naTela.current = true
    return () => {
      naTela.current = false
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [stores])

  // Atalhos de desfazer/refazer (07/2026): Ctrl/Cmd+Z desfaz; Ctrl/Cmd+Shift+Z
  // e Ctrl/Cmd+Y refazem. Ignora campos de texto (mesmo guard do VectorEditor);
  // undo/redo são no-op sem histórico, então não precisa checar canUndo/canRedo.
  useEffect(() => {
    if (!stores) return
    const editorStore = stores.editor
    function onKeyDown(event: KeyboardEvent): void {
      if (!(event.ctrlKey || event.metaKey)) return
      if (isTextEntryTarget(event.target)) return
      // Desfazer por trás de um modal aberto mexeria no que a criança não está olhando.
      if (isPintaModalOpen()) return
      const key = event.key.toLowerCase()
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault()
        editorStore.getState().undo()
      } else if ((key === 'z' && event.shiftKey) || key === 'y') {
        event.preventDefault()
        editorStore.getState().redo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stores])

  const editorContext = useMemo(
    () =>
      stores && !stores.regional && !stores.projected
        ? {
            editor: stores.editor,
            workshopEditor: stores.workshopEditor,
            session: stores.session,
          }
        : null,
    [stores],
  )
  if (!stores) return null
  const region = stores.regional
    ? {
        editor: stores.editor,
        session: stores.session,
        gallery: catalog.filter(isPintaMemoryAsset),
      }
    : null
  const back = (): void => {
    if (closing) return
    setClosing(true)
    naTela.current = false
    void stores.editor
      .getState()
      .flush()
      .then((result) => {
        if (result.ok) {
          closeEditor()
          return
        }
        setClosing(false)
        naTela.current = true
        showToast(result.error)
      })
  }
  // Na aula, o vetor da Faísca já usava a tela da faixa antes do rollout das demais.
  const naAulaVale = !lesson || FAIXA_NA_AULA.liga
  const faixa = creationEditorBand(band)
  const faixaDoEditor: FaixaDoEditor | null = naAulaVale || faixa === 'faisca' ? faixa : null
  const faixaAsset = stores.editor.getState().asset
  // O Construtor e o Inventor só no personagem e no cenário vetoriais (as camadas e as versões
  // são deles); as peças vetoriais seguem no editor comum.
  const faiscaVector =
    faixaDoEditor !== null &&
    editorContext !== null &&
    assetStyle(faixaAsset.kind) === 'vector' &&
    ((faixaDoEditor !== 'construtor' &&
      faixaDoEditor !== 'inventor' &&
      faixaDoEditor !== 'arquiteto' &&
      faixaDoEditor !== 'visionario') ||
      faixaAsset.kind === 'vector-sprite' ||
      faixaAsset.kind === 'vector-background')
  // Mapas e peças de pixel continuam no editor comum.
  const faixaNoPixel: FaixaDoEditor | null =
    FAIXA_NO_PIXEL.liga &&
    naAulaVale &&
    editorContext !== null &&
    (faixaAsset.kind === 'pixel-sprite' || faixaAsset.kind === 'pixel-background')
      ? faixa
      : null
  // A moldura do Família veste o editor comum (nunca a faixa da Faísca/Explorador nem a aula). O
  // zoom vai para o rodapé dela só quando o corpo é o editor de desenho (`EditorBody`, pixel e
  // vetor); os mapas seguem com o zoom na faixa deles.
  const framedFooter =
    frame && !faiscaVector && !faixaNoPixel ? (
      <FramedEditorFooter
        frame={frame}
        editor={stores.editor}
        session={stores.session}
        zoom={
          !stores.projected &&
          !region &&
          FRAME_ZOOM_KINDS.has(stores.editor.getState().asset.kind as PintaAsset['kind'])
        }
      />
    ) : null
  const barraOriginal = (
    <EditorTopbar
      editor={stores.editor}
      session={stores.session}
      closing={closing}
      onBack={back}
      linha={linha}
    />
  )
  const corpoOriginal = stores.projected ? (
    <ProjectedMapWorkspace
      editor={stores.editor}
      catalog={catalog}
      readOnly={(persistence.nativeWriterVersion ?? 0) < 9}
    />
  ) : region ? (
    region.editor.getState().asset.kind === 'map-set' ? (
      <RegionalSetEditor workspace={region} />
    ) : (
      <TilemapEditor regional={region} />
    )
  ) : (
    <EditorBodyBound />
  )
  const screen = (
    <>
      <AssetOpenMarker editor={stores.editor} />
      {onDocumentChange ? (
        <DocumentChangeReporter editor={stores.editor} onChange={onDocumentChange} />
      ) : editorContext && adapter.onChange ? (
        <AssetChangeReporter onChange={adapter.onChange} />
      ) : null}
      {faiscaVector || faixaNoPixel || !kids || frame ? (
        <div className="flex min-h-0 flex-1 flex-col">
          {faiscaVector ? (
            <VectorEditorScope>
              <FaiscaVectorEditor
                onBack={lesson ? null : back}
                closing={closing}
                band={faixaDoEditor ?? 'faisca'}
              />
            </VectorEditorScope>
          ) : faixaNoPixel ? (
            <FaiscaPixelEditor
              onBack={lesson ? null : back}
              closing={closing}
              band={faixaNoPixel}
            />
          ) : (
            <>
              {barraOriginal}
              {corpoOriginal}
            </>
          )}
          {framedFooter}
        </div>
      ) : (
        // O editor original no Kids: a moldura e a barra das outras telas em volta dos painéis dele.
        <LinhaDoTrabalho.Provider value={setLinha}>
          <TelaDaFerramenta
            nome={faixaAsset.name}
            className="pin-original"
            medeAltura
            barra={barraOriginal}
          >
            {corpoOriginal}
          </TelaDaFerramenta>
        </LinhaDoTrabalho.Provider>
      )}
      {emDois ? (
        <Suspense fallback={null}>
          <DoisDesenhos
            {...emDois}
            aoVerTodos={lesson ? null : back}
            onFechar={() => setEmDois(null)}
          />
        </Suspense>
      ) : null}
    </>
  )
  // A curadoria vale em todo editor, inclusive no cenário grande e no mapa projetado.
  return (
    <PintaToolCurationProvider value={adapter.allowTools}>
      {editorContext ? (
        <PintaEditorProvider value={editorContext}>{screen}</PintaEditorProvider>
      ) : (
        screen
      )}
    </PintaToolCurationProvider>
  )
}

function EditorBodyBound(): JSX.Element {
  const asset = useEditor((state) => state.asset)
  // Sem as "Dicas rápidas" de primeiro uso (18/12/2026, decisão dela: mais atrapalhavam do que
  // ajudavam). As dicas de cada ferramenta continuam no "Como fazer".
  return <EditorBody key={asset.id} asset={asset} />
}
