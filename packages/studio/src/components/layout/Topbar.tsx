import {
  STUDIO_RECORDED_VOICE_REFUSAL,
  studioProjectHasRecordedVoice,
} from '@sistemazero/core/studio/recorded-voice'
import {
  STUDIO_UNRELEASED_EXTENSION_REFUSAL,
  studioProjectUsesUnreleasedExtension,
} from '@sistemazero/core/studio/unreleased-extensions'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { EditorFrameBar, EditorFrameHeader } from '@sistemazero/ui/editor-frame'
import type { JSX } from 'react'
import { lazy, Suspense, useContext, useEffect, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { modesForKind } from '#core'
import {
  ConfirmDialog,
  cn,
  IconBlocks,
  IconBox,
  IconEye,
  IconEyeOff,
  IconFileOutput,
  IconGlobe,
  IconGraduation,
  IconGrid,
  IconImage,
  IconKeyboard,
  IconLaptop,
  IconMessageSquare,
  IconMoon,
  IconMore,
  IconPuzzle,
  IconRefresh,
  IconSave,
  IconShare,
  IconSparkles,
  IconSpeaker,
  IconSun,
  IconTerminal,
  Menu,
  type MenuItem,
  type MenuSection,
  Modal,
} from '#ui'
import type { EditableStudioProject as Project } from '../../core/editableProject'
import { javaScriptProject } from '../../core/editableProject'
import { downloadProjectAsJSON, triggerDownload } from '../../export/download'
import { flushProjectOperations } from '../../state/projectOperations'
import { useProjectStore } from '../../state/projectStore'
import { useSettingsStore } from '../../state/settingsStore'
import { StudioStoresContext } from '../../state/storesContext'
import { useStudioPersistence } from '../../state/studioStores'
import { resolveConsoleVisibility, useUIStore, useUIStoreApi } from '../../state/uiStore'
import { useStudioCloudSync } from '../../studio/cloud-sync'
import { useStudioConfig } from '../../studio/config'
import { useStudioHostChrome } from '../../studio/host-chrome'
import { useT } from '../../studio/i18n'
import { useStudioLayout } from '../../studio/layoutContext'
import { useStudioMoldaLibrary } from '../../studio/molda-library'
import { useStudioExecution } from '../../studio/observation'
import { useStudioOpenProject } from '../../studio/open-project'
import { useStudioRuntimeEnvironment } from '../../studio/runtime-environment'
import { useStudioShare, useStudioShareDisabledReason } from '../../studio/share'
import { useStudioTheme } from '../../studio/theme'
import { useStudioTutor } from '../../studio/tutor'
import { projectHas3DMaterials } from '../assets/has3DConsumer'
import { useClassicDockTabs } from './classicDockTabs'
import { frameSaveState, useStudioFrame } from './frame/useStudioFrame'
import { HostMenuButton } from './HostMenuButton'
import { LoadingScreen } from './LoadingViews'
import {
  proLayoutTier,
  STUDIO_BAR_COMPACT_MAX_PX,
  STUDIO_BAR_LABELS_MIN_PX,
  STUDIO_BAR_UNDO_MIN_PX,
  STUDIO_BRAND_MIN_PX,
  STUDIO_PHONE_BAR_MAX_PX,
  STUDIO_ZAPPY_LABEL_MIN_PX,
} from './layoutBreakpoints'
import { ShareDialog } from './ShareDialog'
import { BackBrand } from './topbar/BackBrand'
import { BarraDaFaixa } from './topbar/BarraDaFaixa'
import { blocksVersionExists } from './topbar/blocksVersion'
import { HostStatusSeal } from './topbar/HostStatusSeal'
import { ModeSegment } from './topbar/ModeSegment'
import { STUDIO_MENU_LAYOUT, type StudioMenuItemId } from './topbar/menuLayout'
import { ProjectNameField } from './topbar/ProjectNameField'
import { ProRunControls } from './topbar/ProRunControls'
import { SavePill, type SaveTone } from './topbar/SavePill'
import { UndoRedo, undoRedoMenuItems, useUndoRedo } from './topbar/UndoRedo'
import { BotaoDasVersoes, JanelaDasVersoes } from './VersoesDoProjeto'

// The compiler/export workflow loads only when requested.
const ExportDialog = lazy(() =>
  import('./ExportDialog').then((module) => ({ default: module.ExportDialog })),
)
const ProShortcutsDialog = lazy(() =>
  import('./topbar/ProShortcutsDialog').then((module) => ({
    default: module.ProShortcutsDialog,
  })),
)

/** O que cada item do menu "⋯" FAZ. O nome, o grupo e a ordem vêm da árvore editorial. */
interface MenuItemBehavior {
  icon: MenuItem['icon']
  onSelect: () => void
  /** Sobrepõe o rótulo da árvore quando ele é dinâmico ("Salvando…", "Baixando…"). */
  label?: string
  active?: boolean
  disabled?: boolean
  /** Sobrepõe a linha de apoio da árvore quando ela depende do estado (o motivo do desligado). */
  hint?: string
}

export interface TopbarProps {
  /** Sai do editor (host decide o destino). Sem ela, logo vira estático e o item "Projetos" some. */
  onExit?: () => void
  /** Executado após a promoção já ter sido salva no adapter. */
  onPromoteToPro?: (project: Project) => void | Promise<void>
  /** Mostra o controle claro/escuro (false quando o host fixa o tema via prop). */
  canToggleTheme?: boolean
  /** Onde "Mais opções" abre na barra do design system: a área do trabalho, embaixo da barra. */
  lugarDoPainel?: HTMLElement | null
}

/**
 * A barra do editor no desenho da tela-modelo do Estúdio (11/09/2026): TRÊS grupos numa linha.
 * À esquerda [menu do host][← marca][nome ✎][Salvo][nuvem]; no MEIO o segmentado dos modos (no
 * projeto Pro, Rodar / Parar, desde o redesenho de 11/2026); à
 * direita [Zappy][desfazer][refazer][olho da prévia][⋯][Compartilhar] (no compacto desfazer e
 * refazer moram no "⋯"). As regras visuais são as `.sz-bar-*` do
 * `studio.css`: é o MESMO componente do Estúdio Completo, do bloco de aula, do admin e da
 * comunidade adulta, e só o kids importa o `tool-chrome.css`.
 *
 * Largo (a partir de 1024px) = 68px; estreito e compacto = 52px, com o segmentado e as pílulas
 * da direita só no ícone (o nome acessível não muda). O segmentado fica no meio do espaço livre
 * entre as pontas (como na tela-modelo); quando não sobra espaço, quem encolhe é o NOME do
 * projeto (reticências), nunca um botão.
 */
export function Topbar({
  onExit,
  onPromoteToPro,
  canToggleTheme,
  lugarDoPainel = null,
}: TopbarProps): JSX.Element {
  const presentation = useCreatorPresentation()
  const t = useT()
  const { hasProject, projectId, projectName, projectMode, projectKind, python, has3DInProject } =
    useProjectStore(
      useShallow((s) => ({
        hasProject: Boolean(s.project),
        projectId: s.project?.id,
        projectName: s.project?.name ?? '',
        projectMode: s.project?.mode ?? 'blocks',
        projectKind: s.project?.kind,
        python: s.project?.programmingLanguage === 'python',
        // ⚠️ Um BOOLEAN, nunca a referência do projeto: o `useShallow` compara o que
        // sai daqui, e devolver `s.project` re-renderizaria a barra inteira a cada
        // tecla. A régua em si é memoizada por identidade do `blocksState` (ver
        // `has3DConsumer.ts`) — sem isso, este seletor faria um `JSON.stringify` do
        // estado dos blocos a cada `set()` da store.
        has3DInProject: projectHas3DMaterials(s.project, false),
      })),
    )
  // Cena Viva (C4, 12/12/2026): o jogo se controla pelo PALCO (Rodar, Parar e Começo moram nele).
  // A barra de cima não repete "Rodar de novo" nem "Parar", e a única ação colorida dela é o
  // Compartilhar. Um boolean só: a barra não re-renderiza a cada edição.
  const cenaViva = useProjectStore(
    (s) =>
      javaScriptProject(s.project)?.installedExtensions?.some(
        (extension) => extension.id === 'cena-viva',
      ) ?? false,
  )
  const isDirty = useProjectStore((s) => s.isDirty)
  const persistence = useStudioPersistence()
  const saveError = useProjectStore((s) => s.saveError)
  const setMode = useProjectStore((s) => s.setMode)
  const rename = useProjectStore((s) => s.rename)
  const showExtensions = useUIStore((s) => s.showExtensions)
  const setShowExtensions = useUIStore((s) => s.setShowExtensions)
  const showAssets = useUIStore((s) => s.showAssets)
  const assetsTab = useUIStore((s) => s.assetsTab)
  const openAssetsTab = useUIStore((s) => s.openAssetsTab)
  const showPreview = useUIStore((s) => s.showPreview)
  const setShowPreview = useUIStore((s) => s.setShowPreview)
  const consoleVisibilityOverride = useUIStore((s) => s.consoleVisibilityOverride)
  const setConsoleVisibilityOverride = useUIStore((s) => s.setConsoleVisibilityOverride)
  const classicDockTab = useUIStore((s) => s.classicDock)
  const setClassicDock = useUIStore((s) => s.setClassicDock)
  const dockTabs = useClassicDockTabs()
  const showTerminal = useUIStore((s) => s.showTerminal)
  const setShowTerminal = useUIStore((s) => s.setShowTerminal)
  const config = useStudioConfig()
  const execution = useStudioExecution()
  const runtimeEnvironment = useStudioRuntimeEnvironment()
  const showConsole = resolveConsoleVisibility(projectMode, consoleVisibilityOverride)
  const { width, isNarrow, isCompact } = useStudioLayout()
  const theme = useStudioTheme()
  const setTheme = useSettingsStore((s) => s.setTheme)
  const share = useStudioShare()
  const tutor = useStudioTutor()
  // Motivo p/ desabilitar o Compartilhar (ex.: "envie ao professor primeiro"); null = ok.
  const hostShareDisabledReason = useStudioShareDisabledReason()
  // Extensão ainda em construção (Multiplayer, 06/12/2026): o servidor recusa publicar; o botão
  // já diz por quê, antes de a equipe preencher o diálogo.
  const usesUnreleasedExtension = useProjectStore((s) =>
    studioProjectUsesUnreleasedExtension(s.project),
  )
  // Fala gravada pela criança (proteção do menor, 07/12/2026): o servidor recusa tornar público; o
  // botão já diz por quê e volta sozinho quando as falas gravadas saem do projeto.
  const hasRecordedVoice = useProjectStore((s) => studioProjectHasRecordedVoice(s.project))
  const shareDisabledReason =
    hostShareDisabledReason ??
    (usesUnreleasedExtension
      ? STUDIO_UNRELEASED_EXTENSION_REFUSAL
      : hasRecordedVoice
        ? STUDIO_RECORDED_VOICE_REFUSAL
        : null)
  // "Trazer o que eu enviei" (Estúdio da aula) — null = host não passou o callback.
  const onCloudSync = useStudioCloudSync()
  // Botão do menu lateral + selo "Guardado na sua conta" do host (community-kids); null fora dele.
  const hostChrome = useStudioHostChrome()
  // A moldura do Família (17/12/2026): só a conta adulta do Família manda; nunca na Faísca.
  const frame = useStudioFrame()
  // "Trazer do Molda" — null quando o host não passa o adapter.
  // ⚠️ Em linha PRÓPRIA: dentro de um `||` o curto-circuito pularia a chamada
  // quando o lado esquerdo já fosse verdadeiro, e a ordem dos hooks mudaria de
  // um render para o outro (o biome pegou).
  const moldaLibrary = useStudioMoldaLibrary()
  // A porta "Modelos 3D" acompanha a ABA da janela pela FONTE ÚNICA da régua.
  const has3DMaterials = has3DInProject || Boolean(moldaLibrary)
  // Stores da INSTÂNCIA: usados só para LER o projeto sob demanda (no clique do
  // Baixar), sem assinar re-render a cada edição. Fora de um <Studio> (null), o
  // fallback lê a store default via a estática. Ver storesContext.ts.
  const stores = useContext(StudioStoresContext)
  // Desfazer/refazer do editor em uso (os blocos, o código ou, na Ponte, o último tocado).
  const undoRedo = useUndoRedo(projectMode)
  // "Abrir a versão em blocos" (proposta aprovada em 21/11/2026): o Pro que veio de "Virar
  // profissional" guarda o id da cópia em blocos. Só a string entra no seletor: a barra não
  // re-renderiza a cada edição.
  const onOpenProject = useStudioOpenProject()
  const originProjectId = useProjectStore((s) =>
    s.project?.kind === 'pro' && 'proMeta' in s.project
      ? (s.project.proMeta?.origin?.projectId ?? null)
      : null,
  )
  // A cópia ainda existe neste aparelho? `null` enquanto não se sabe (o item fica ligado).
  const [originGone, setOriginGone] = useState<boolean | null>(null)
  useEffect(() => {
    setOriginGone(null)
    if (!originProjectId || !onOpenProject) return
    let active = true
    void blocksVersionExists(originProjectId).then((exists) => {
      if (active) setOriginGone(exists === null ? null : !exists)
    })
    return () => {
      active = false
    }
  }, [originProjectId, onOpenProject])

  const [saving, setSaving] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const sourceDownload = useRef<AbortController | null>(null)
  const [downloadNotice, setDownloadNotice] = useState<{
    error: boolean
    messages: string[]
  } | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: changing document/instance cancels this instance-owned download even before its dynamic import completes.
  useEffect(() => {
    setDownloadNotice(null)
    setDownloading(false)
    return () => {
      sourceDownload.current?.abort()
      sourceDownload.current = null
    }
  }, [projectId, stores])
  const showShare = useUIStore((s) => s.compartilhando)
  const estadoDaTela = useUIStoreApi()
  const setShowShare = (compartilhando: boolean) => estadoDaTela.setState({ compartilhando })
  // O projeto já tem post no Mural? O botão diz "Atualizar no Mural". Consulta leve
  // (sem comparar o jogo), refeita ao trocar de projeto e ao fechar o diálogo.
  const [sharePublished, setSharePublished] = useState(false)
  // O id do post (MP-50): a cópia exportada de um jogo com Multiplayer aponta o player oficial dele.
  const [sharePlayId, setSharePlayId] = useState<string | undefined>(undefined)
  // biome-ignore lint/correctness/useExhaustiveDependencies: o projeto é lido da store na hora; trocar de projeto (projectId) refaz a consulta.
  useEffect(() => {
    setSharePublished(false)
    setSharePlayId(undefined)
    const status = share?.status
    if (!status || showShare) return
    const project = (stores?.project ?? useProjectStore).getState().project
    if (!project) return
    const abort = new AbortController()
    status({ project, compare: false }, abort.signal)
      .then((value) => {
        if (abort.signal.aborted) return
        setSharePublished(value.published)
        setSharePlayId(value.published ? value.playId : undefined)
      })
      .catch(() => {})
    return () => abort.abort()
  }, [share, projectId, showShare, stores])
  const [showExport, setShowExport] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [showConvert, setShowConvert] = useState(false)
  const [converting, setConverting] = useState(false)
  const [conversionError, setConversionError] = useState<string | null>(null)

  const availableModes = modesForKind(projectKind).filter(
    (m) => projectKind === 'pro' || config.allowedModes.includes(m),
  )

  if (!hasProject) return <div />

  const exitToProjects = async () => {
    if (!onExit) return
    if (isDirty || projectKind === 'pro') {
      try {
        await persistence.save()
      } catch {
        return
      }
    }
    // A miniatura do card NÃO é tirada aqui: o gatilho mora no unmount do
    // `StudioCore`, que cobre TODOS os jeitos de sair (este botão, a navegação
    // do host, o voltar do navegador) em vez de só este. Capturar nos dois
    // lugares bootaria o jogo escondido duas vezes por saída.
    onExit()
  }

  // Sai para a cópia em blocos como o "Meus projetos" sai: grava o que estiver pendente antes.
  const openBlocksVersion = async (originId: string) => {
    if (!onOpenProject) return
    try {
      await persistence.save()
    } catch {
      return
    }
    onOpenProject(originId)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await persistence.save()
    } catch {
      // O erro persistente é exibido no badge; evita rejection não tratada no evento.
    } finally {
      setSaving(false)
    }
  }

  // Baixar a FONTE do projeto (ZIP para continuar no VSCode). Lê o projeto da
  // instância sob demanda. Buffers, writers, snapshot e escopo são coordenados
  // pelo mesmo caminho; avisos e falhas aparecem para quem pediu o download.
  const handleDownload = async () => {
    if (sourceDownload.current) return
    const store = stores?.project ?? useProjectStore
    if (!store.getState().project) return
    const controller = new AbortController()
    sourceDownload.current = controller
    setDownloading(true)
    setDownloadNotice(null)
    try {
      const { prepareSourceDownload } = await import('../../export/sourceDownload')
      const { blob, filename, warnings } = await prepareSourceDownload(
        store,
        stores?.pendingEditorEdits,
        controller.signal,
        {
          runtimeCatalog: runtimeEnvironment?.catalog,
          // MP-49: só um projeto Python com Multiplayer chama (o pacote de rede de casa).
          pythonMultiplayer: async () => {
            const { createPythonMultiplayerDownloadPort } = await import(
              '../../official-extensions/multiplayer/editorHost/pythonDownloadPort'
            )
            return createPythonMultiplayerDownloadPort({
              environment: () => runtimeEnvironment,
              document: window.document,
            })
          },
          platformOrigin: window.location.origin,
          ...(sharePlayId ? { publicationPlayId: sharePlayId } : {}),
        },
      )
      controller.signal.throwIfAborted()
      triggerDownload(blob, filename)
      if (warnings.length > 0) setDownloadNotice({ error: false, messages: warnings })
    } catch (err) {
      if (!controller.signal.aborted)
        setDownloadNotice({
          error: true,
          messages: [err instanceof Error ? err.message : String(err)],
        })
    } finally {
      if (sourceDownload.current === controller) {
        sourceDownload.current = null
        setDownloading(false)
      }
    }
  }

  // Exporta o projeto ATUAL como `.szproject.json` (mesmo formato da listagem) p/
  // levar ao Estúdio Completo. Lê o projeto sob demanda (sem assinar re-render).
  const handleExportStudio = async () => {
    const store = stores?.project ?? useProjectStore
    const projectId = store.getState().project?.id
    if (!projectId) return
    try {
      await flushProjectOperations(store, projectId)
      const project = store.getState().project
      if (project?.id === projectId) downloadProjectAsJSON(project)
    } catch (error) {
      store.getState().markSaveFailed(error instanceof Error ? error.message : String(error))
    }
  }

  const handleConvert = async () => {
    setConverting(true)
    setConversionError(null)
    try {
      await persistence.promoteToPro()
      // O callback do host costuma fazer uma navegação completa para a rota
      // COOP/COEP. Salva antes para essa navegação nunca interromper a promoção.
      const promoted = stores
        ? stores.project.getState().project
        : useProjectStore.getState().project
      if (promoted?.kind === 'pro') await onPromoteToPro?.(promoted)
      setShowConvert(false)
    } catch (error) {
      setConversionError(error instanceof Error ? error.message : String(error))
    } finally {
      setConverting(false)
    }
  }

  // Menu "⋯": o comportamento de CADA item, indexado pelo id da árvore editorial
  // (`topbar/menuLayout.ts`). A lista que aparece é DERIVADA dali — é o mesmo par
  // dado-puro + derivação da paleta do Jogo 2D (`palette.ts` × `blocks.ts`), e é
  // o que permite o drift cobrar que nada apareça fora da árvore nem se perca dela.
  // Item AUSENTE deste mapa não aparece: é assim que as features desligadas pelo
  // host (aula, admin) somem, e por isso não há nenhum `if` de exibição abaixo.
  // (O Preview NÃO entra: no wide é ícone primário; no narrow vira aba no
  // NarrowLayout. Salvar e Baixar VIVEM aqui — só o "Compartilhar" fica solto na
  // Topbar, que exibe apenas a ação principal; o badge "Salvo"/"Não salvo" segue
  // na barra comunicando o estado.)
  const behaviors: Partial<Record<StudioMenuItemId, MenuItemBehavior>> = {}

  // Abaixo de `STUDIO_BAR_UNDO_MIN_PX` desfazer e refazer não cabem na barra: moram no "⋯".
  // Faísca: o Desfazer fica sempre à vista (a faixa não tem o menu ⋯).
  // Na moldura do Família a barra branca quebra linha: desfazer e refazer ficam sempre no fim dela.
  const daFaixa = config.explorador && projectKind !== 'pro'
  const undoInMenu =
    width < (daFaixa ? STUDIO_PHONE_BAR_MAX_PX : STUDIO_BAR_UNDO_MIN_PX) && !config.faisca && !frame
  if (undoRedo && undoInMenu) {
    for (const item of undoRedoMenuItems(undoRedo, t)) {
      behaviors[item.id] = {
        icon: item.icon,
        disabled: item.disabled,
        onSelect: item.onSelect,
      }
    }
  }

  behaviors.save = {
    label: saving ? t('topbar.saving') : daFaixa ? t('topbar.saveNow') : undefined,
    icon: <IconSave />,
    onSelect: () => {
      if (!saving) void handleSave()
    },
  }
  // "Trazer o que eu enviei" (só na aula — o host passa o callback). Logo após
  // Salvar: é a ação de "recuperar do servidor" do mesmo grupo.
  if (onCloudSync) behaviors.sync = { icon: <IconRefresh />, onSelect: () => onCloudSync() }
  // O Pro em JavaScript não usa extensões de blocos (é a árvore Vite); o Pro em Python usa
  // (Turtle, Pygame Zero, Pygame-ce, Raylib moram nas extensões).
  if (config.extensions && !(projectKind === 'pro' && !python)) {
    behaviors.extensions = {
      icon: <IconPuzzle />,
      active: showExtensions,
      onSelect: () => setShowExtensions(!showExtensions),
    }
  }

  // As três portas dos materiais: a MESMA janela, cada uma na sua aba. Só no
  // editor básico (jogos) — o Pro gerencia arquivos direto na árvore e não
  // precisa da janela. Ligada fica só a porta da aba que está ABERTA: marcar as
  // três diria que há três janelas.
  if (projectMode !== 'code') {
    behaviors.assetsImages = {
      icon: <IconImage />,
      active: showAssets && assetsTab === 'images',
      onSelect: () => openAssetsTab('images'),
    }
    behaviors.assetsSounds = {
      icon: <IconSpeaker />,
      active: showAssets && assetsTab === 'sounds',
      onSelect: () => openAssetsTab('sounds'),
    }
    // A porta do 3D acompanha a ABA: ela existe com um consumidor 3D instalado
    // OU com algum arquivo 3D no projeto (um órfão precisa continuar gerenciável).
    if (has3DMaterials) {
      behaviors.assetsModels = {
        icon: <IconBox />,
        active: showAssets && assetsTab === 'models3d',
        onSelect: () => openAssetsTab('models3d'),
      }
    }
  }

  // Mostrar/esconder cada painel. O Console deriva do modo até a primeira ação
  // manual; depois, a preferência desta instância prevalece. As escolhas valem
  // nos dois layouts (no wide a barra inferior some quando tudo é escondido; no
  // narrow a aba some). O Preview tem ainda o ícone dedicado na própria Topbar.
  // Blocos e Ponte do clássico têm a gaveta sempre à vista (redesenho de 11/2026): o item abre e
  // fecha a aba "Mensagens do jogo" dela. No estreito a gaveta é uma aba fixa, e o item some.
  const classicDock = projectKind !== 'pro' && projectMode !== 'code'
  if (classicDock && !isNarrow && dockTabs.includes('console')) {
    behaviors.console = {
      label: t(python ? 'pro.dock.messages.program' : 'pro.dock.messages.game'),
      icon: <IconMessageSquare />,
      active: classicDockTab === 'console',
      onSelect: () => setClassicDock(classicDockTab === 'console' ? 'closed' : 'console'),
    }
  } else if (config.console && !classicDock) {
    behaviors.console = {
      // No Pro, a aba que este item mostra se chama "Mensagens do jogo/do programa".
      label:
        projectKind === 'pro'
          ? t(python ? 'pro.dock.messages.program' : 'pro.dock.messages.game')
          : undefined,
      icon: <IconMessageSquare />,
      active: showConsole,
      onSelect: () => setConsoleVisibilityOverride(!showConsole),
    }
  }
  // "Mostrar o jogo" (era o olhinho da barra): esconde e mostra o palco ao lado dos blocos. No
  // estreito o jogo é uma aba e no Pro o palco tem o segmentado dele, então o item some.
  if (config.preview && !isNarrow && projectKind !== 'pro') {
    behaviors.stage = {
      icon: showPreview ? <IconEye /> : <IconEyeOff />,
      active: showPreview,
      onSelect: () => setShowPreview(!showPreview),
    }
  }
  // O terminal é o do WebContainer (JavaScript); o Python não tem.
  if (projectMode === 'code' && config.terminal && !python) {
    behaviors.terminal = {
      icon: <IconTerminal />,
      active: showTerminal,
      onSelect: () => setShowTerminal(!showTerminal),
    }
  }

  // "Levar para o Estúdio" (.szproject.json) — SEM gate: vale no editor da aula E
  // no Estúdio Completo (a criança leva o projeto para importar no Completo).
  behaviors.exportStudio = { icon: <IconFileOutput />, onSelect: handleExportStudio }
  if (config.download) {
    behaviors.download = {
      label: downloading ? t('topbar.downloading') : undefined,
      icon: <IconLaptop />,
      onSelect: () => {
        if (!downloading) void handleDownload()
      },
    }
  }
  if (config.export) behaviors.export = { icon: <IconGlobe />, onSelect: () => setShowExport(true) }
  if (config.professional && projectKind !== 'pro') {
    behaviors.convert = { icon: <IconGraduation />, onSelect: () => setShowConvert(true) }
  }

  if (canToggleTheme) {
    behaviors.theme = {
      icon: theme === 'dark' ? <IconSun /> : <IconMoon />,
      onSelect: () => void setTheme(theme === 'dark' ? 'light' : 'dark'),
    }
  }
  // Só no Pro: os atalhos listados (Ir para um arquivo, Mapa do arquivo, Todas as ações…) são do
  // editor do Pro; o modo Código clássico não tem nenhum deles.
  if (projectKind === 'pro' && projectMode === 'code')
    behaviors.shortcuts = { icon: <IconKeyboard />, onSelect: () => setShowShortcuts(true) }
  if (onExit) behaviors.projects = { icon: <IconGrid />, onSelect: () => void exitToProjects() }
  if (originProjectId && onOpenProject)
    behaviors.blocksVersion = {
      icon: <IconBlocks />,
      disabled: originGone === true,
      hint: originGone === true ? t('topbar.hint.blocksVersionGone') : undefined,
      onSelect: () => void openBlocksVersion(originProjectId),
    }

  const sections: MenuSection[] = STUDIO_MENU_LAYOUT.map((group) => ({
    id: group.id,
    label: t(group.labelKey),
    items: group.items.flatMap((entry): MenuItem[] => {
      const behavior = behaviors[entry.id]
      if (!behavior) return []
      return [
        {
          id: entry.id,
          label: behavior.label ?? t(entry.labelKey),
          hint: behavior.hint ?? ('hintKey' in entry ? t(entry.hintKey) : undefined),
          icon: behavior.icon,
          active: behavior.active,
          disabled: behavior.disabled,
          onSelect: behavior.onSelect,
        },
      ]
    }),
  })).filter((section) => section.items.length > 0)

  const saveTone: SaveTone = saveError ? 'danger' : isDirty ? 'warn' : 'ok'
  const saveStatusLabel = saveError
    ? 'Erro ao salvar'
    : isDirty
      ? t('project.unsaved')
      : t('project.saved')
  // A marca escrita só quando sobra espaço para o NOME do projeto (ver `STUDIO_BRAND_MIN_PX`);
  // abaixo disso fica o círculo da seta, com a marca no nome acessível.
  const showBrand = width >= STUDIO_BRAND_MIN_PX
  // A barra de 52px (estreito e compacto). As pílulas da direita e o segmentado também ficam só
  // no ícone no largo apertado (`STUDIO_BAR_LABELS_MIN_PX`), sem mudar a altura da barra.
  const tight = isNarrow || isCompact
  // O jeito compacto da BARRA começa antes do compacto do Studio (ver `STUDIO_BAR_COMPACT_MAX_PX`).
  const compactBar = isCompact || width < STUDIO_BAR_COMPACT_MAX_PX
  const iconOnly =
    presentation?.supports.words === false || tight || width < STUDIO_BAR_LABELS_MIN_PX
  const zappyIconOnly = iconOnly || width < STUDIO_ZAPPY_LABEL_MIN_PX
  // Um selo só (redesenho do clássico, 11/2026): com a nuvem do host em repouso, o "Salvo" diz
  // tudo e a frase da conta vira a dica dele. Quando a nuvem tem o que contar (guardando, sem
  // internet, erro), o selo dela volta a aparecer ao lado.
  const hostStatus = hostChrome?.status ?? null
  const hostSealVisible = Boolean(hostStatus && hostStatus.tone !== 'ok')
  // O visto verde do disco não pode antecipar a confirmação da conta.
  const showCloudSave = !saveError && !isDirty && hostStatus?.icon === 'upload'

  // As peças da direita, iguais na barra de sempre e na barra branca da moldura (mesmo DOM).
  const zappyButton =
    tutor.config && !config.faisca ? (
      <button
        type="button"
        aria-label={tutor.open ? 'Fechar Zappy' : 'Abrir Zappy'}
        aria-expanded={tutor.open}
        aria-controls="sz-zappy-panel"
        onClick={() => tutor.setOpen(!tutor.open)}
        title={zappyIconOnly ? 'Zappy' : undefined}
        className={cn('sz-bar-pill sz-bar-pill--soft', zappyIconOnly && 'sz-bar-pill--icon')}
      >
        <IconSparkles />
        {!zappyIconOnly ? <span>Zappy</span> : null}
      </button>
    ) : null
  const moreMenu =
    sections.length > 0 && !config.faisca ? (
      <Menu
        trigger={<IconMore size={18} />}
        label={t('topbar.more')}
        sections={sections}
        triggerVariant="bar"
      />
    ) : null
  const shareButton = share ? (
    // Wrapper `group` recebe hover/foco MESMO com o botão inerte (botão
    // `disabled` engole os eventos → a dica nunca aparecia, e nunca no toque).
    <span className="group relative inline-flex">
      <button
        type="button"
        onClick={() => {
          if (!shareDisabledReason) setShowShare(true)
        }}
        // Não usar `disabled` nativo: bloqueia só a AÇÃO (guard no onClick) mas
        // mantém o botão focável/tocável p/ revelar a bolha de dica.
        aria-disabled={Boolean(shareDisabledReason)}
        aria-label={
          shareDisabledReason ?? t(sharePublished ? 'share.updateAction' : 'share.action')
        }
        className={cn(
          'sz-bar-pill',
          // O azul é do Rodar: o Compartilhar ganha o amarelo da alegria.
          'sz-bar-pill--joy',
          iconOnly && 'sz-bar-pill--icon',
        )}
      >
        <IconShare />
        {!iconOnly ? (
          <span>{t(sharePublished ? 'share.updateAction' : 'share.action')}</span>
        ) : null}
      </button>
      {shareDisabledReason ? (
        // Bolha visível (não depende do `title` nativo): aparece no hover/foco/toque.
        <span
          role="tooltip"
          className="pointer-events-none absolute right-0 top-full z-50 mt-1.5 w-56 rounded-lg border border-sz-border bg-sz-panel px-3 py-2 text-xs font-medium leading-snug text-sz-fg opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
        >
          {shareDisabledReason}
        </span>
      ) : null}
    </span>
  ) : null
  // O meio da barra de sempre (e o começo da barra branca da moldura): Rodar / Parar.
  const showRunControls = config.preview && proLayoutTier(width) !== 'phone' && !cenaViva
  const frameSave = frame
    ? frameSaveState({
        saveError,
        isDirty,
        saving,
        hostStatus,
        account: Boolean(hostChrome?.account),
      })
    : null
  return (
    <>
      {frame ? (
        // A moldura do Família (17/12/2026): o cabeçalho marinho com o que era da esquerda da
        // barra (menu, voltar, nome, guardar, apoios, "Meus jogos") e a barra branca com os
        // comandos, na mesma ordem. Os modos moram no rodapé (`frame/StudioFrameFooter`).
        <>
          <EditorFrameHeader
            frame={frame}
            back={hostChrome?.back ?? null}
            menu={hostChrome?.menu ? <HostMenuButton menu={hostChrome.menu} /> : undefined}
            title={projectName}
            onRename={rename}
            renameLabel="Nome do projeto"
            save={frameSave}
            status={
              hostStatus && hostSealVisible ? (
                <HostStatusSeal status={hostStatus} dot={compactBar} />
              ) : null
            }
            onCollection={onExit ? () => void exitToProjects() : undefined}
            prefs={<CreatorPresentationControls />}
          />
          <EditorFrameBar
            label="Comandos do Estúdio"
            end={undoRedo && !undoInMenu ? <UndoRedo state={undoRedo} /> : null}
          >
            {showRunControls ? <ProRunControls iconOnly={iconOnly} /> : null}
            {zappyButton}
            <BotaoDasVersoes iconOnly={iconOnly} />
            {moreMenu}
            {shareButton}
          </EditorFrameBar>
        </>
      ) : daFaixa ? (
        <BarraDaFaixa
          nome={projectName}
          onMudarNome={rename}
          onSair={onExit ? () => void exitToProjects() : undefined}
          cenaViva={cenaViva}
          guardar={{
            erro: saveError,
            pendente: isDirty || saving,
            tentar: () => void handleSave(),
          }}
          desfazer={undoRedo}
          secoes={sections}
          compartilhar={
            share
              ? {
                  rotulo: t(sharePublished ? 'share.updateAction' : 'share.action'),
                  porQueNao: shareDisabledReason,
                  abrir: () => setShowShare(true),
                }
              : null
          }
          meio={
            showRunControls || availableModes.length > 1 ? (
              <>
                {showRunControls ? <ProRunControls iconOnly={iconOnly} /> : null}
                {availableModes.length > 1 ? (
                  <ModeSegment
                    modes={availableModes}
                    active={projectMode}
                    onSelect={setMode}
                    iconOnly={iconOnly}
                  />
                ) : null}
              </>
            ) : null
          }
          lugarDoPainel={lugarDoPainel}
        />
      ) : (
        <header
          className={cn('sz-bar', tight && 'sz-bar--tight', compactBar && 'sz-bar--compact')}
          data-sz-cena-viva={cenaViva ? '' : undefined}
        >
          <div className="sz-bar__start">
            {/* Esconder/mostrar o menu da comunidade (host): PRIMEIRO da barra, no canto mais
              perto do painel que ele controla, na receita compartilhada das ferramentas. */}
            {hostChrome?.menu ? <HostMenuButton menu={hostChrome.menu} /> : null}
            {/* Na Faísca os apoios moram na direita, entre o som e o desfazer (canvas "Cena Viva:
              blocos e palco redesenhados", 15/12/2026): a esquerda é só voltar, marca, nome e Salvo. */}
            {config.faisca ? null : <CreatorPresentationControls />}
            <BackBrand
              onExit={onExit ? () => void exitToProjects() : undefined}
              showName={showBrand}
            />
            {showBrand ? <span aria-hidden="true" className="sz-bar-divider" /> : null}
            <ProjectNameField name={projectName} onRename={rename} iconOnly={compactBar} />
            {showCloudSave ? (
              <HostStatusSeal status={hostStatus} dot={compactBar} />
            ) : (
              <SavePill
                tone={saveTone}
                label={saveStatusLabel}
                error={saveError}
                hint={hostStatus && !hostSealVisible ? hostStatus.text : null}
                dot={compactBar}
              />
            )}
            {/* A nuvem do host só quando tem o que contar: a frase curta no largo, a bolinha
              abaixo dele. Em repouso a frase dela está na dica do "Salvo". */}
            {hostStatus && hostSealVisible && !showCloudSave ? (
              // Com Rodar / Parar e os modos na barra, a frase da nuvem só cabe a partir de 1600px;
              // abaixo, a bolinha com a frase no nome acessível e na dica.
              <HostStatusSeal status={hostStatus} dot={zappyIconOnly} />
            ) : null}
          </div>

          {/* O meio da barra é Rodar / Parar, no Pro e no clássico (redesenhos de 11/2026): o único
            lugar de onde o jogo é posto para rodar. Sem prévia (o host desligou) não há centro: a
            direita vai à ponta pelo `.sz-bar__start + .sz-bar__end`. No celular o Rodar é o botão
            flutuante e o par embaixo do palco. */}
          {showRunControls ? (
            <div className="sz-bar__center">
              <ProRunControls iconOnly={iconOnly} />
            </div>
          ) : null}

          <div className="sz-bar__end">
            {/* Faísca: sem Ponte (só Blocos) e sem Zappy, que a faixa não tem; sem o menu ⋯. */}
            {projectKind !== 'pro' && availableModes.length > 0 && !config.faisca ? (
              <ModeSegment
                modes={availableModes}
                active={projectMode}
                onSelect={setMode}
                iconOnly={iconOnly}
              />
            ) : null}
            {zappyButton}
            {/* Faísca: o som do jogo liga e desliga daqui (F10), quando o host não o fixou. */}
            {config.faisca && execution.soundControl ? <SoundToggle /> : null}
            {config.faisca ? <CreatorPresentationControls lado="fim" /> : null}
            {undoRedo && !undoInMenu ? <UndoRedo state={undoRedo} /> : null}
            {/* As Versões do projeto (o componente confere a faixa). */}
            <BotaoDasVersoes iconOnly={iconOnly} />
            {moreMenu}
            {shareButton}
          </div>
        </header>
      )}
      <JanelaDasVersoes />
      <Modal
        open={Boolean(downloadNotice)}
        title={downloadNotice?.error ? t('topbar.downloadFailed') : t('topbar.downloadWarnings')}
        onClose={() => setDownloadNotice(null)}
        footer={
          <button
            type="button"
            className="min-h-10 rounded border border-sz-border px-3"
            onClick={() => setDownloadNotice(null)}
          >
            {t('topbar.closeDownloadNotice')}
          </button>
        }
      >
        <ul className="list-disc space-y-2 pl-4" role={downloadNotice?.error ? 'alert' : 'status'}>
          {downloadNotice?.messages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      </Modal>
      <ShareDialog open={showShare} onClose={() => setShowShare(false)} adapter={share} />
      {showShortcuts && (
        <Suspense fallback={null}>
          <ProShortcutsDialog
            open
            onClose={() => setShowShortcuts(false)}
            python={python}
            zappy={Boolean(tutor.config)}
          />
        </Suspense>
      )}
      {showExport && (
        <Suspense
          fallback={
            <Modal open title={t('export.title')} onClose={() => setShowExport(false)}>
              <LoadingScreen message={t('app.loading')} />
            </Modal>
          }
        >
          <ExportDialog open onClose={() => setShowExport(false)} publicationPlayId={sharePlayId} />
        </Suspense>
      )}
      <ConfirmDialog
        open={showConvert}
        title={t('convert.title')}
        confirmLabel={converting ? t('convert.working') : t('convert.confirm')}
        cancelLabel={t('convert.cancel')}
        busy={converting}
        onCancel={() => setShowConvert(false)}
        onConfirm={handleConvert}
      >
        {t('convert.body')}
        {conversionError ? (
          <p role="alert" className="mt-3 text-sz-error">
            {conversionError}
          </p>
        ) : null}
      </ConfirmDialog>
    </>
  )
}

/** O botão de som da Faísca (F10 da proposta do canvas): figura do alto-falante, sem texto. */
function SoundToggle(): JSX.Element {
  const ui = useUIStoreApi()
  const off = useUIStore((s) => s.soundOff)
  const label = off ? 'Ligar o som do jogo' : 'Desligar o som do jogo'
  return (
    <button
      type="button"
      className="sz-bar-pill sz-bar-pill--soft sz-bar-pill--icon"
      aria-label={label}
      aria-pressed={off}
      title={label}
      onClick={() => ui.setState({ soundOff: !off })}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
        {off ? (
          <path
            d="M16 9l5 6M21 9l-5 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        )}
      </svg>
    </button>
  )
}
