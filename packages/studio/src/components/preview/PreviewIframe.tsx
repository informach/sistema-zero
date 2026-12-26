import {
  CLASSIC_SHELL_LOAD,
  CLASSIC_SHELL_PATH,
  classicShellLoadedSeq,
  isClassicShellLoaded,
  isClassicShellReady,
} from '@sistemazero/core/studio/classic-shell'
import { CLASSIC_GAME_FRAME_ALLOW } from '@sistemazero/core/studio/frame-permissions'
import { IconeParar } from '@sistemazero/ui/kids'
import { Clock } from 'lucide-react'
import type { JSX } from 'react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import {
  asset3DManifest,
  assetManifest,
  assetMetaManifest,
  type ExtraFile,
  type InstalledExtension,
  type Project,
  type ProjectAsset,
  soundManifest,
} from '#core'
import {
  extensionBootstrapContext,
  extensionBootstrapVariantsKey,
  extensionsEsmImports,
  loadExtensionBootstrapScripts,
  uniqueExtensionIds,
} from '#extensions'
import {
  isPreviewMessage,
  isPreviewSnapshotMessage,
  isPreviewStorageWriteMessage,
  PREVIEW_SNAPSHOT_REQUEST,
  sanitizePreviewStorageData,
} from '#preview'
import { javaScriptProject } from '../../core/editableProject'
import {
  hasRegionalPintaReference,
  PRIVATE_REGIONAL_PROJECT,
  UNSUPPORTED_PINTA_REGION,
} from '../../core/pintaRegionalReference'
import { criarTransporteDeCenas3D } from '../../core/scene3d/transporte'
import { resolveCoverAsset } from '../../cover/coverAsset'
import { rememberProjectSnapshot } from '../../cover/latestSnapshot'
import { useDebounced } from '../../hooks/useDebounced'
import {
  buildCenaArrumarRuntime,
  CENA_MONTAGEM,
} from '../../official-extensions/cena-viva/arrumacaoAoVivo'
import { preloadPlayModels } from '../../official-extensions/cena-viva/readyModels'
import {
  CENA_VIVA_FAISCA_HINT,
  CENA_VIVA_HOLD_HINT,
} from '../../official-extensions/cena-viva/stageHint'
import {
  codigoDoJogo,
  readCenaRunningLines,
  readCenaStageMessage,
} from '../../official-extensions/cena-viva/stageRequests'
import { loadGameUiFont } from '../../official-extensions/gameUiFont'
import { resolveGameUiFontId } from '../../official-extensions/gameUiFonts/resolve'
import { buildTrocaSemPiscarRuntime } from '../../preview/trocaSemPiscar'
import {
  buildJavaScriptClassicDocument,
  resolveJavaScriptClassicExtensions,
} from '../../runtime/javascript/classicDocument'
import type { JavaScriptRegionalMaterials } from '../../runtime/javascript/pintaRegionalMaterials'
import { glossErrorMessage } from '../../state/errorGloss'
import { loadGameStorage, writeGameStorage } from '../../state/gameStorage'
import { useHighlightStoreApi } from '../../state/highlightStore'
import { previewErrorLocation, useLogsStore } from '../../state/logsStore'
import type { PreviewDocumentFactory } from '../../state/previewDocumentFactory'
import { projectSourceKey } from '../../state/projectSourceKey'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { type ProRunActions, type ProRunState, useProRunApi } from '../../state/proRun'
import {
  usePendingEditorEdits,
  usePreviewDocumentSource,
  useStudioPersistence,
} from '../../state/studioStores'
import { useUIStore, useUIStoreApi } from '../../state/uiStore'
import { useStudioConfig } from '../../studio/config'
import { useT } from '../../studio/i18n'
import { useStudioExecution } from '../../studio/observation'
import { carregarModuloDeCenas3D, type ModuloDeCenas3D } from '../../three/scene3dResources'
import { AvisoDaPrevia } from './AvisoDaPrevia'
import { validateIsolatedPreviewUrl } from './playerOriginAdapter'
import { createRunPreparation } from './prepareRun'
import {
  estimatePreviewInputChars,
  PREVIEW_RENDER_INPUT_LIMIT_CHARS,
  type PreviewBudgetInput,
  shouldPausePreviewRender,
} from './previewBudget'
import {
  armRunTripwire,
  disarmRunTripwire,
  forgetInterruptedRuns,
  wasRunInterrupted,
} from './runTripwire'
import { useCenaSemRecarga } from './useCenaSemRecarga'
import { useTrocaSemPiscar } from './useTrocaSemPiscar'
import {
  projectUsesKeyboardControls,
  useTouchInput,
  VirtualGamepad,
  type VirtualGamepadInput,
} from './VirtualGamepad'

const EMPTY_EXTRA_FILES: ExtraFile[] = []
const EMPTY_INSTALLED_EXTENSIONS: InstalledExtension[] = []
const EMPTY_ASSETS: ProjectAsset[] = []

/** Espera antes da 1ª foto: o jogo precisa desenhar antes de valer a pena. */
const SNAPSHOT_FIRST_DELAY_MS = 2_500
/** Intervalo entre fotos. Longo de propósito: a capa não precisa ser ao vivo. */
const SNAPSHOT_INTERVAL_MS = 20_000

/**
 * Com capa ESCOLHIDA (e RESOLVIDA: a imagem existe no projeto) o preview não tira fotos, porque
 * a capa vem da imagem. Um nome pendurado (a imagem apagada por outro aparelho, um snapshot sem
 * os assets) NÃO segura as fotos: nesse caso o `resolveThumb` cai na foto automática, e ela
 * precisa existir.
 */
export function chosenCoverPausesSnapshots(
  project: Pick<Project, 'assets' | 'coverAssetName'> | null | undefined,
): boolean {
  return project ? resolveCoverAsset(project) !== null : false
}

/** A ponte das abas Investigar e Desempenho, baixada só quando a medida liga. */
type DevtoolsBridgeModule = typeof import('../../preview/devtoolsBridge')

export function PreviewIframe(): JSX.Element {
  const execution = useStudioExecution()
  const regionalScope = execution[PRIVATE_REGIONAL_PROJECT]
  // As abas Desempenho e Investigar: o jogo é montado com a ponte (e recomeça ao ligar/desligar).
  const measuring = useUIStore((s) => s.measuring)
  const investigating = useUIStore((s) => s.investigating)
  // "Testar só esta parte" (o Inventor): só o script.js da prévia troca; o projeto não muda.
  const trialRun = useUIStore((s) => s.trialRun)
  const devtoolsOn = measuring || investigating
  const ui = useUIStoreApi()
  const locale = useT().locale
  // Casca canônica (lote 3.2/LG07): o jogo roda num srcdoc opaco. Entrega no Worker em outro
  // site, ou na página fixa do host para WebKit. Desligada sem shellUrl; nunca junto do
  // adaptador de origem nem da sala isolada.
  // O escopo identifica o perfil leitor, mesmo sem material regional. A admissão abaixo valida
  // os materiais antes de compor o mesmo documento autossuficiente enviado à casca.
  const configuredShell = useMemo(() => {
    if (!execution.shellUrl || execution.originAdapter || execution.requireIsolatedPreview)
      return null
    if (typeof window === 'undefined') return null
    try {
      // Só esta página fixa confiável pode usar a origem do host (WebKit).
      // URLs de publicação/autoria continuam exigindo outra origem no validador existente.
      const url =
        execution.shellUrl === CLASSIC_SHELL_PATH
          ? new URL(CLASSIC_SHELL_PATH, window.location.origin).href
          : validateIsolatedPreviewUrl(execution.shellUrl, window.location.origin)
      return { url, origin: new URL(url).origin }
    } catch {
      return null
    }
  }, [execution.shellUrl, execution.originAdapter, execution.requireIsolatedPreview])
  // A casca que não avisa que está pronta (rota sem as origens, origem barrada, rede) não pode
  // deixar o palco mudo com a barra dizendo "rodando" (revisão da missão, achado E5): depois de
  // `SHELL_READY_TIMEOUT_MS` a prévia volta ao documento direto e avisa no console do jogo.
  const [shellFailedFor, setShellFailedFor] = useState<string | null>(null)
  const shell = configuredShell && shellFailedFor !== configuredShell.url ? configuredShell : null
  const projectStore = useProjectStoreApi()
  const persistence = useStudioPersistence()
  const pendingEdits = usePendingEditorEdits()
  const [preparingRun, setPreparingRun] = useState(false)
  const [preparationError, setPreparationError] = useState<string | null>(null)
  const [sourceVersion, setSourceVersion] = useState(0)
  const fullProject = useProjectStore((s) => javaScriptProject(s.project))
  const { projectId, html, css, js, ir, installedExtensions, extraFiles, assets, hasChosenCover } =
    useProjectStore(
      useShallow((s) => ({
        projectId: javaScriptProject(s.project)?.id ?? null,
        hasChosenCover: chosenCoverPausesSnapshots(javaScriptProject(s.project)),
        html: javaScriptProject(s.project)?.files['index.html'] ?? '',
        css: javaScriptProject(s.project)?.files['style.css'] ?? '',
        js: javaScriptProject(s.project)?.files['script.js'] ?? '',
        ir: javaScriptProject(s.project)?.ir ?? null,
        installedExtensions:
          javaScriptProject(s.project)?.installedExtensions ?? EMPTY_INSTALLED_EXTENSIONS,
        extraFiles: javaScriptProject(s.project)?.extraFiles ?? EMPTY_EXTRA_FILES,
        assets: javaScriptProject(s.project)?.assets ?? EMPTY_ASSETS,
      })),
    )
  const runIdentity = useMemo(
    () => ({
      projectId,
      editingAccess: execution.editingAccess,
      writerEpoch: execution.writerEpoch,
    }),
    [projectId, execution.editingAccess, execution.writerEpoch],
  )
  const preparation = useMemo(
    () =>
      createRunPreparation({
        project: () => {
          const project = projectStore.getState().project
          return runIdentity.editingAccess === 'author' && project?.id === runIdentity.projectId
            ? project
            : null
        },
        dirty: () => projectStore.getState().isDirty,
        flush: () => pendingEdits?.flush(),
        save: () => persistence.save(),
        pending: setPreparingRun,
        error: setPreparationError,
      }),
    [projectStore, runIdentity, persistence, pendingEdits],
  )
  const pushLog = useLogsStore((s) => s.push)
  const { previewSecurity, explorador, faisca } = useStudioConfig()
  const previewRunning = useUIStore((s) => s.previewRunning)
  const setPreviewRunning = useUIStore((s) => s.setPreviewRunning)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  // O último sinal de vida do jogo (qualquer mensagem dele).
  const lastFrameSignalRef = useRef(0)
  // A ponte (e quem escuta o que ela manda) só é baixada quando uma das abas liga: no pacote de
  // abertura do modo Blocos ela pesaria para todos. As mensagens chegam do MESMO iframe, e os
  // comandos do painel (Pausar, Continuar, Avançar) vão a ele.
  const [devtoolsBridge, setDevtoolsBridge] = useState<DevtoolsBridgeModule | null>(null)
  useEffect(() => {
    if (!devtoolsOn) return
    let module: DevtoolsBridgeModule | null = null
    let stop: (() => void) | undefined
    let alive = true
    void import('../../preview/devtoolsBridge').then((m) => {
      if (!alive) return
      module = m
      setDevtoolsBridge(m)
      stop = m.listenToDevtools(() => iframeRef.current?.contentWindow, ui)
      m.setDevtoolsSender(ui, (cmd) =>
        iframeRef.current?.contentWindow?.postMessage(m.commandMessage(cmd), '*'),
      )
    })
    return () => {
      alive = false
      stop?.()
      module?.setDevtoolsSender(ui, null)
    }
  }, [devtoolsOn, ui])
  // O nome do leitor das variáveis desta prévia (sorteado uma vez).
  const investigationScope = useMemo(
    () => devtoolsBridge?.createInvestigationScope() ?? null,
    [devtoolsBridge],
  )
  const touchInput = useTouchInput()
  const usesKeyboardControls = useMemo(() => projectUsesKeyboardControls(ir), [ir])
  const sendVirtualGamepadInput = useCallback((input: VirtualGamepadInput) => {
    iframeRef.current?.contentWindow?.postMessage({ type: 'sz:gamepad', ...input }, '*')
  }, [])
  // Quando o aluno clica EXPLICITAMENTE em Reproduzir/Atualizar, focamos o iframe
  // assim que ele recarrega — senão o foco fica no botão (no parent) e as setas do
  // teclado nunca chegam ao jogo (o iframe sandbox só recebe teclado com FOCO no
  // conteúdo). Só em ação explícita: um reload por auto-debounce durante a edição
  // NÃO rouba o foco do editor de blocos.
  const focusOnLoadRef = useRef(false)
  // Watchdog de heartbeat (Camada B): se o thread do iframe travar num cálculo
  // síncrono, o interceptor para de emitir heartbeats e mostramos o aviso.
  const lastHeartbeatRef = useRef(0)
  const [previewStalled, setPreviewStalled] = useState(false)
  // A "geração" do iframe (a `key` dele). Um jogo preso num cálculo sem fim segura o processo
  // da prévia, e trocar o `srcDoc` do MESMO iframe só vale quando o cálculo termina (medido:
  // 19 s para um travamento de 20 s). Um iframe NOVO no lugar roda na hora (20 ms), porque o
  // navegador descarta o processo preso junto com o iframe antigo. Por isso a geração sobe ao
  // PARAR e ao Rodar de novo com a prévia sem responder, e só aí: no caminho normal o iframe é
  // o mesmo de sempre (remontá-lo a cada edição deixava a prévia em branco de vez em quando).
  const [frameGeneration, setFrameGeneration] = useState(0)
  // Intervalo SEM iframe na troca de um jogo preso (18/11/2026). No Chromium completo os iframes
  // com sandbox da mesma página dividem UM processo: o iframe novo, criado no mesmo instante em que
  // o antigo sai, cai no processo ainda ocupado e só anda quando o travamento acaba (visto no
  // Windows, Chromium 148: o conserto não rodava em 15 s). Sem nenhum iframe por um instante, o
  // processo fica sem página e o navegador o descarta; o próximo iframe nasce num processo novo.
  // O tempo que o navegador leva para descartar não é documentado: cada tentativa espera mais.
  const [frameAbsent, setFrameAbsent] = useState(false)
  const frameGapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const frameGapStepRef = useRef(0)
  // O documento que travou o iframe trocado (achado E4): enquanto o próximo carrega os recursos,
  // a prévia segura o documento anterior, e o iframe novo não pode recebê-lo de novo.
  const stuckDocumentRef = useRef<string | null>(null)
  const swapFrame = useCallback((stuck: boolean) => {
    if (!stuck) {
      setFrameGeneration((n) => n + 1)
      return
    }
    stuckDocumentRef.current = attemptedDocumentRef.current
    const step = Math.min(frameGapStepRef.current, FRAME_GAPS_MS.length - 1)
    frameGapStepRef.current += 1
    setFrameAbsent(true)
    if (frameGapTimerRef.current) clearTimeout(frameGapTimerRef.current)
    frameGapTimerRef.current = setTimeout(() => {
      frameGapTimerRef.current = null
      setFrameGeneration((n) => n + 1)
      setFrameAbsent(false)
    }, FRAME_GAPS_MS[step])
  }, [])
  useEffect(
    () => () => {
      if (frameGapTimerRef.current) clearTimeout(frameGapTimerRef.current)
    },
    [],
  )
  const wasRunningRef = useRef(false)
  // Incrementado quando o preview precisa executar/reexecutar o documento atual
  // mesmo que o HTML/CSS/JS gerado seja idêntico.
  const [renderNonce, setRenderNonce] = useState(0)
  // O erro que parou o jogo da vez (redesenho do clássico, 11/2026): o primeiro erro de execução
  // do documento atual. Vira a fase `error` no `proRun` (o cartão "Opa" do palco e a aba
  // Problemas) e o sinal vermelho no bloco. Um documento novo (Rodar, Rodar de novo, edição) zera.
  const [gameError, setGameError] = useState<{
    text: string
    line?: number
    column?: number
  } | null>(null)
  const autoStartedProjectId = useRef<string | null>(null)
  const [loadedSrcDoc, setLoadedSrcDoc] = useState<string | null>(null)
  // An executable document may block before its first load event. Remember the
  // submitted attempt, not only the last successfully loaded document.
  const attemptedDocumentRef = useRef<string | null>(null)
  const recordDocumentAttempt = useCallback((attempt: string | null) => {
    if (attempt !== null && attemptedDocumentRef.current !== attempt) {
      lastHeartbeatRef.current = Date.now()
      setPreviewStalled(false)
    }
    attemptedDocumentRef.current = attempt
  }, [])
  // Quando o documento da vez entrou (ver o filtro dos erros no ouvinte de mensagens).
  const docStartedAtRef = useRef(0)
  const [renderLargePreviewForInput, setRenderLargePreviewForInput] =
    useState<PreviewBudgetInput | null>(null)
  // Mirror em memória do `localStorage` persistido do projeto (blocos
  // "guardar/ler"). É SEMEADO no doc do preview a cada build (lido como ref, NÃO
  // como dependência — senão cada escrita reconstruiria o doc e RECARREGARIA o
  // preview, zerando o programa que acabou de salvar). As mutações chegam por
  // postMessage do bridge e são persistidas (debounced) no IndexedDB.
  const gameStorageRef = useRef<Record<string, string>>({})
  const projectIdRef = useRef<string | null>(projectId)
  projectIdRef.current = projectId
  // Throttle de gravação. O bridge posta o store INTEIRO a cada mutação (pode ser
  // muitas por segundo). Guardamos só o ÚLTIMO payload e o processamos (sanitiza +
  // mirror + persiste) na BORDA DE SUBIDA e no máximo a cada STORAGE_FLUSH_MS:
  // limita o custo de sanitização na main-thread e impede que um programa que
  // escreve em laço ASSÍNCRONO (fora do alcance do loopGuard) resete um debounce
  // pra sempre e nunca persista. O payload mais recente sempre vence (última
  // escrita preservada).
  const latestStoragePayload = useRef<Record<string, string> | null>(null)
  const storageFlushTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastStorageFlushAt = useRef(0)
  // Cap de taxa de mensagens (defesa contra flood). O handler abaixo faz
  // structured-clone + validação em TODA mensagem; um programa do aluno (ou um
  // Worker/microtask) que poste em rajada degradaria o thread do host. Mantemos um
  // contador por janela de 1s e DESCARTAMOS o excedente ANTES da validação pesada.
  // O teto é generoso (acomoda heartbeat 1/s + escritas de jogo em laço), só corta
  // abuso real.
  const messageWindowStartRef = useRef(0)
  const messageWindowCountRef = useRef(0)
  // Gate da primeira execução: só liberamos o doc AO VIVO depois de hidratar o
  // estado salvo. Sem isso, um Play disparado antes da leitura do IndexedDB
  // semearia o preview vazio e o primeiro setItem do programa (ex.: fome=100)
  // sobrescreveria a fome salva — perda de dado no 1º run.
  const [storageReady, setStorageReady] = useState(false)

  // Processa o payload pendente DO PROJETO ATUAL: atualiza o mirror (para o
  // próximo build semear fresco) e persiste no IndexedDB.
  const processStorageNow = useCallback(() => {
    if (storageFlushTimer.current) {
      clearTimeout(storageFlushTimer.current)
      storageFlushTimer.current = null
    }
    const raw = latestStoragePayload.current
    if (raw == null) return
    latestStoragePayload.current = null
    lastStorageFlushAt.current = Date.now()
    const data = sanitizePreviewStorageData(raw)
    gameStorageRef.current = data
    const id = projectIdRef.current
    if (id) void writeGameStorage(id, data)
  }, [])

  const scheduleStorageFlush = useCallback(() => {
    if (storageFlushTimer.current) return // trailing já agendado — coalesce
    const sinceLast = Date.now() - lastStorageFlushAt.current
    if (sinceLast >= STORAGE_FLUSH_MS) {
      processStorageNow() // borda de subida: persiste já a 1ª escrita ociosa
    } else {
      storageFlushTimer.current = setTimeout(processStorageNow, STORAGE_FLUSH_MS - sinceLast)
    }
  }, [processStorageNow])

  useEffect(() => {
    if (!projectId) {
      autoStartedProjectId.current = null
    }
  }, [projectId])

  // Hidrata o mirror ao abrir/trocar de projeto; ao sair, descarrega o payload
  // pendente do projeto que estava aberto (não some com a última jogada).
  useEffect(() => {
    let cancelled = false
    gameStorageRef.current = {}
    setStorageReady(false)
    if (projectId) {
      void loadGameStorage(projectId).then((data) => {
        if (cancelled) return
        gameStorageRef.current = data
        setStorageReady(true)
      })
    } else {
      setStorageReady(true)
    }
    const previousProjectId = projectId
    return () => {
      cancelled = true
      // Persiste o pendente NO PROJETO QUE ESTAVA ABERTO. projectIdRef já aponta
      // para o NOVO projeto após a troca, então usamos previousProjectId explícito
      // (processStorageNow gravaria no projeto errado aqui).
      if (storageFlushTimer.current) {
        clearTimeout(storageFlushTimer.current)
        storageFlushTimer.current = null
      }
      const raw = latestStoragePayload.current
      latestStoragePayload.current = null
      if (raw != null && previousProjectId) {
        void writeGameStorage(previousProjectId, sanitizePreviewStorageData(raw))
      }
    }
  }, [projectId])

  /**
   * O jogo da vez parou de dar sinal de vida: o aviso de travado já apareceu, ou os batimentos
   * (um por segundo) faltam há mais de `UNRESPONSIVE_AFTER_MS`. Com a aba escondida o navegador
   * segura os batimentos, e a falta deles não quer dizer nada.
   */
  const previewNeedsProcessGap = () => {
    const attempt = attemptedDocumentRef.current
    if (!previewRunning || attempt === null) return false
    // Canceling an unfinished startup must not reuse its potentially busy
    // process, even before a heartbeat timeout or while the tab is hidden.
    if (loadedSrcDoc !== attempt) return true
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return false
    return previewStalled || Date.now() - lastHeartbeatRef.current > UNRESPONSIVE_AFTER_MS
  }

  const markCurrentProjectStarted = () => {
    if (projectId) autoStartedProjectId.current = projectId
  }

  const rerenderPreview = () => {
    // Rodar de novo com o jogo preso: sem iframe novo, o documento novo esperaria o travamento.
    if (previewNeedsProcessGap()) swapFrame(true)
    setRenderNonce((n) => n + 1)
  }

  // Cena Viva: o documento que nasce de arrumar o palco (a casa de um personagem, a cena do começo)
  // abre PARADO, para a criança seguir arrumando; só o Rodar roda (`cenaVivaStageHint`).
  const cenaHoldRef = useRef(false)
  // F2 (proposta do canvas da Faísca, 15/12/2026): o palco está parado (o Parar do palco, ou o
  // documento que abriu parado depois de arrumar). A pílula diz "Parado" e o botão diz "Rodar".
  const [cenaHeld, setCenaHeld] = useState(false)
  // Lido pelo ouvinte de mensagens (que não refaz a cada render): o projeto usa a Cena Viva?
  const cenaInstalledRef = useRef(false)
  cenaInstalledRef.current = installedExtensions.some((extension) => extension.id === 'cena-viva')
  // O Explorador monta com o jogo parado (26/12/2026, pedido dela): o projeto abre parado, mudar um
  // bloco para o jogo e só o Rodar roda. Nas outras faixas o projeto abre rodando, sem "Parado".
  const montaParado = explorador === true && cenaInstalledRef.current
  const [porTestar, setPorTestar] = useState(false)
  const codigoVisto = useRef({ projectId, codigo: '' })
  // biome-ignore lint/correctness/useExhaustiveDependencies: `projectId` é só o GATILHO
  useEffect(() => {
    // Rodar com o jogo escondido traz o jogo de volta já rodando.
    const parado = montaParado && !ui.getState().cenaRodarAoAbrir
    cenaHoldRef.current = parado
    setCenaHeld(parado)
    setPorTestar(false)
    codigoVisto.current = { projectId, codigo: codigoDoJogo(js) }
  }, [projectId, montaParado])
  useEffect(() => {
    if (!montaParado) return
    const codigo = codigoDoJogo(js)
    const visto = codigoVisto.current
    if (visto.projectId !== projectId || visto.codigo === codigo) return
    codigoVisto.current = { projectId, codigo }
    cenaHoldRef.current = true
    setCenaHeld(true)
    setPorTestar(true)
  }, [montaParado, projectId, js])
  // Arrumar pelo painel do Estúdio (`CenaArrumacao`: pôr, tirar, escolher, trocar o cenário) também
  // não roda o programa: o documento seguinte abre parado, como ao arrumar no palco.
  useEffect(
    () =>
      ui.subscribe((state, previous) => {
        if (!cenaInstalledRef.current) return
        if (
          state.cenaArrumacao.length > previous.cenaArrumacao.length ||
          state.cenaStageRequests.length > previous.cenaStageRequests.length
        ) {
          cenaHoldRef.current = true
          setCenaHeld(true)
        }
      }),
    [ui],
  )
  // O bloco aceso do Explorador: a prévia escreve as linhas que rodam (e as apaga a cada documento).
  const cenaHighlight = useHighlightStoreApi()

  const handleTogglePreviewRunning = () => {
    if (execution.editingAccess === 'observer') return
    if (previewRunning) {
      preparation.cancel()
      setPreviewRunning(false)
      return
    }
    handleRefresh()
  }

  /** Rodar roda: nada fica parado, e conta como um teste no "Uma mudança, um teste". */
  const cenaRodou = (codigo: string) => {
    cenaHoldRef.current = false
    setCenaHeld(false)
    setPorTestar(false)
    codigoVisto.current = { projectId, codigo: codigoDoJogo(codigo) }
    ui.setState((state) => ({ cenaRodadas: state.cenaRodadas + 1 }))
  }

  const handleRefresh = () => {
    if (execution.editingAccess === 'observer') return
    // O próximo documento não abre parado, mesmo logo depois de arrumar o palco.
    cenaHoldRef.current = false
    setCenaHeld(false)
    void preparation.run((project) => {
      // De novo aqui: o que o editor ainda segurava acabou de descer e contaria como mudança.
      cenaRodou(javaScriptProject(project)?.files['script.js'] ?? '')
      processStorageNow()
      markCurrentProjectStarted()
      setSourceVersion((version) => version + 1)
      setPreviewRunning(true)
      focusOnLoadRef.current = true
      rerenderPreview()
    })
  }

  useEffect(() => {
    setPreparationError(null)
    return () => preparation.cancel()
  }, [preparation])

  const installedIds = uniqueExtensionIds(
    installedExtensions.map((extension) => extension.id),
  ).join(',')

  const sourceIdentity = `${projectId}:${sourceVersion}`
  const debouncedHtml = useDebounced(html, 800, sourceIdentity)
  const debouncedCss = useDebounced(css, 800, sourceIdentity)
  // O teste vem do painel de blocos (`testeDaParte`), que já carrega o gerador.
  const testeDaParte = useUIStore((s) => s.testeDaParte)
  // biome-ignore lint/correctness/useExhaustiveDependencies: `js` muda quando os blocos mudam: o teste é refeito
  const trialJs = useMemo(() => {
    if (!trialRun || trialRun.projectId !== projectId || !testeDaParte) return null
    const teste = testeDaParte.script(
      javaScriptProject(projectStore.getState().project),
      trialRun.rootIds,
    )
    return 'js' in teste ? teste.js : null
  }, [trialRun, projectId, projectStore, testeDaParte, js])
  const settledJs = useDebounced(trialJs ?? js, 800, sourceIdentity)
  // Arrumar o palco da Cena Viva não refaz o documento: o palco aberto recebe só a arrumação.
  const cenaLive = useCenaSemRecarga({
    ligado:
      cenaInstalledRef.current &&
      previewRunning &&
      trialJs === null &&
      !devtoolsOn &&
      execution.editingAccess !== 'observer',
    identidade: sourceIdentity,
    agora: js,
    assentado: settledJs,
    parado: cenaHoldRef,
    montagem: montaParado,
    iframeRef,
    recarregar: () => rerenderPreview(),
  })
  const debouncedJs = cenaLive.documentJs
  const { envelheceu } = cenaLive
  // biome-ignore lint/correctness/useExhaustiveDependencies: o documento novo deixa de ser velho
  const programaVelho = useMemo(
    () => montaParado && envelheceu(js),
    [montaParado, envelheceu, js, debouncedJs],
  )
  // O Rodar do palco roda o que está no documento. Com o programa velho (ou uma edição que o editor
  // ainda segurava), quem roda é o Rodar da barra, com um documento novo.
  const rodarDoPalcoRef = useRef(() => {})
  rodarDoPalcoRef.current = () => {
    if (montaParado) pendingEdits?.flush()
    const codigo = javaScriptProject(projectStore.getState().project)?.files['script.js'] ?? ''
    if (montaParado && envelheceu(codigo)) handleRefresh()
    else cenaRodou(codigo)
  }
  const debouncedIds = useDebounced(installedIds, 800, sourceIdentity)
  const debouncedExtraFiles = useDebounced(extraFiles, 800, sourceIdentity)

  const [runtimeAttempt, setRuntimeAttempt] = useState(0)
  const [extensionRuntimeState, setExtensionRuntimeState] = useState<{
    key: string
    status: 'loading' | 'ready' | 'error'
    scripts: string[]
    cenas3d?: ModuloDeCenas3D
    materials?: JavaScriptRegionalMaterials
    regionalRequest?: object
    error?: string
  }>({ key: '', status: 'ready', scripts: [] })

  const extensionContext = useMemo(() => {
    try {
      return {
        ...resolveJavaScriptClassicExtensions(debouncedIds ? debouncedIds.split(',') : []),
        error: undefined,
      }
    } catch (error) {
      return {
        extensions: [],
        extensionImports: {},
        installedPermissions: [],
        error:
          error instanceof Error
            ? error.message
            : 'Não foi possível conferir as extensões deste projeto.',
      }
    }
  }, [debouncedIds])

  // O código do aluno decide a VARIANTE de cada runtime (o Jogo 3D sem o Kit Plataforma, por
  // exemplo). O mesmo contexto da capa e do export; os runtimes só recarregam quando a variante
  // muda (`runtimeKey`), não a cada tecla. O efeito lê o contexto pelo ref: ele muda a cada
  // edição, e a variante que ele produz já está na chave.
  const bootstrapContext = useMemo(
    () =>
      extensionBootstrapContext({
        html: debouncedHtml,
        js: debouncedJs,
        extraFiles: debouncedExtraFiles,
      }),
    [debouncedHtml, debouncedJs, debouncedExtraFiles],
  )
  const bootstrapContextRef = useRef(bootstrapContext)
  bootstrapContextRef.current = bootstrapContext
  // Conferir o cenário durante o render não pode derrubar o editor: o problema vai para a
  // gaveta de Problemas e o jogo roda sem o cenário (o bloco dele avisa ao procurá-lo).
  const cenas = useMemo(() => {
    try {
      return { transporte: criarTransporteDeCenas3D(assets), erro: null }
    } catch (erro) {
      return { transporte: undefined, erro: erro instanceof Error ? erro.message : String(erro) }
    }
  }, [assets])
  const transporteDeCenas = cenas.transporte
  const comCenas3D = !!transporteDeCenas
  useEffect(() => {
    if (!cenas.erro) return
    pushLog({
      source: 'sz-preview',
      kind: 'error',
      parts: [cenas.erro],
      error: { message: cenas.erro },
      timestamp: Date.now(),
    })
  }, [cenas, pushLog])
  // Com uma aba da gaveta ligada (e a ponte já baixada), os motores 3D vêm na variante
  // `investigar`, que só a ponte sabe pedir (`loadDevtoolsExtensionScripts`).
  const devtoolsEngines = devtoolsOn && devtoolsBridge ? devtoolsBridge : null
  const regionalRequest = useMemo(
    () =>
      assets.some(hasRegionalPintaReference)
        ? { assets, installedExtensions, regionalScope }
        : undefined,
    [assets, installedExtensions, regionalScope],
  )
  const runtimeKey = useMemo(
    () =>
      `${debouncedIds}|${extensionBootstrapVariantsKey(extensionContext.extensions, bootstrapContext)}|cenas:${comCenas3D}|abas:${devtoolsEngines !== null}`,
    [debouncedIds, extensionContext, bootstrapContext, comCenas3D, devtoolsEngines],
  )

  useEffect(() => {
    void runtimeAttempt
    if (extensionContext.error) {
      setExtensionRuntimeState({
        key: runtimeKey,
        status: 'error',
        scripts: [],
        regionalRequest,
        error: extensionContext.error,
      })
      return
    }
    const { extensions } = extensionContext
    if (extensions.length === 0 && !comCenas3D && !regionalRequest) {
      setExtensionRuntimeState({ key: runtimeKey, status: 'ready', scripts: [] })
      return
    }
    const lifetime = new AbortController()
    setExtensionRuntimeState({
      key: runtimeKey,
      status: 'loading',
      scripts: [],
      regionalRequest,
    })
    void Promise.all([
      devtoolsEngines
        ? devtoolsEngines.loadDevtoolsExtensionScripts(extensions, bootstrapContextRef.current)
        : loadExtensionBootstrapScripts(extensions, bootstrapContextRef.current),
      comCenas3D ? carregarModuloDeCenas3D() : undefined,
      regionalRequest
        ? import('../../runtime/javascript/pintaRegionalMaterials').then(
            ({ prepareJavaScriptRegionalMaterials }) => {
              if (execution.requireIsolatedPreview) throw new Error(UNSUPPORTED_PINTA_REGION)
              return prepareJavaScriptRegionalMaterials(
                regionalRequest.assets,
                regionalRequest.installedExtensions,
                regionalScope,
                lifetime.signal,
              )
            },
          )
        : undefined,
    ]).then(
      ([scripts, cenas3d, materials]) => {
        if (lifetime.signal.aborted) return
        if (
          materials &&
          !extensions.some((extension) => extension.manifest.id === materials.extensionId)
        )
          return
        const projected = materials
          ? extensions.map((extension, index) =>
              extension.manifest.id === materials.extensionId ? materials.script : scripts[index]!,
            )
          : scripts
        setExtensionRuntimeState({
          key: runtimeKey,
          status: 'ready',
          scripts: projected,
          cenas3d,
          materials,
          regionalRequest,
        })
      },
      (cause: unknown) => {
        if (!lifetime.signal.aborted)
          setExtensionRuntimeState({
            key: runtimeKey,
            status: 'error',
            scripts: [],
            regionalRequest,
            error: regionalRequest && cause instanceof Error ? cause.message : undefined,
          })
      },
    )
    return () => {
      lifetime.abort()
    }
  }, [
    runtimeKey,
    runtimeAttempt,
    extensionContext,
    comCenas3D,
    devtoolsEngines,
    regionalRequest,
    regionalScope,
    execution.requireIsolatedPreview,
  ])

  // ⚠️ A escolha sai do JS JÁ DEBOUNCED, não da IR: varrer a árvore do Reino Zero
  // (32 grades) a cada tecla seria caro, e o script gerado é a mesma verdade — o
  // resolvedor tem justamente esse caminho de leitura.
  const gameUiFontId = resolveGameUiFontId({ files: { 'script.js': debouncedJs } })
  const [gameUiFontState, setGameUiFontState] = useState<{
    key: string
    bundle: { id: string; family: string; css: string } | null
  }>({ key: '', bundle: null })

  useEffect(() => {
    if (!debouncedIds) {
      setGameUiFontState({ key: `${debouncedIds}|${gameUiFontId}`, bundle: null })
      return
    }
    let active = true
    void loadGameUiFont(gameUiFontId).then((bundle) => {
      if (active) setGameUiFontState({ key: `${debouncedIds}|${gameUiFontId}`, bundle })
    })
    return () => {
      active = false
    }
  }, [debouncedIds, gameUiFontId])

  const gameUiFontReady = gameUiFontState.key === `${debouncedIds}|${gameUiFontId}`

  // O palco claro do Explorador (a dica do jeito, a folha e a letra) só baixa no Estúdio dele.
  const [palcoExplorador, setPalcoExplorador] = useState<string | null>(null)
  useEffect(() => {
    if (!explorador) return
    let active = true
    void import('../../official-extensions/cena-viva/palcoExplorador')
      .then((modulo) => modulo.loadPalcoExplorador(iframeRef.current))
      .then((script) => {
        if (active) setPalcoExplorador(script)
      })
    return () => {
      active = false
    }
  }, [explorador])

  const ownsMaterials =
    extensionRuntimeState.regionalRequest === regionalRequest && !regionalScope?.signal?.aborted
  const extensionRuntimesReady =
    ownsMaterials &&
    extensionRuntimeState.key === runtimeKey &&
    extensionRuntimeState.status === 'ready'
  const extensionRuntimeFailed =
    ownsMaterials &&
    extensionRuntimeState.key === runtimeKey &&
    extensionRuntimeState.status === 'error'
  const extensionRuntimesLoading =
    ownsMaterials &&
    extensionRuntimeState.key === runtimeKey &&
    extensionRuntimeState.status === 'loading'
  const extensionScripts = extensionRuntimesReady ? extensionRuntimeState.scripts : []
  const moduloDeCenas = extensionRuntimesReady ? extensionRuntimeState.cenas3d : undefined

  const { installedPermissions } = extensionContext
  // Os módulos ESM seguem a VARIANTE de cada runtime (o palco 3D da Cena Viva pede o three; o 2D,
  // nada): mudam junto com a chave das variantes, não a cada tecla.
  const variantsKey = extensionBootstrapVariantsKey(extensionContext.extensions, bootstrapContext)
  // biome-ignore lint/correctness/useExhaustiveDependencies: a variante decide os imports sozinha (variantsKey); o contexto vem pelo ref.
  const extensionImports = useMemo(
    () => extensionsEsmImports(extensionContext.extensions, bootstrapContextRef.current),
    [extensionContext.extensions, variantsKey],
  )

  // Manifesto de assets (nome → dataUrl) semeado no preview. Recomputa só quando a
  // lista de assets muda (add/remover/renomear) — não a cada tecla. Não entra no
  // orçamento de render: assets são dados PASSIVOS (decode de imagem), não custo de
  // CPU do código do aluno, então não devem disparar o "preview pausado".
  const proof = ownsMaterials ? extensionRuntimeState.materials?.proof : undefined
  const assetsManifest = useMemo(
    () => (regionalRequest && !proof ? undefined : assetManifest(assets, proof)),
    [assets, proof, regionalRequest],
  )
  // Metadados de preview (mapa de tiles do Pinta/fatiador) — mesmo ciclo de vida
  // do manifesto; ENTRA nas deps do doc: reenviar um mapa alterado tem que
  // atualizar o preview sem reload manual.
  const assetsMeta = useMemo(
    () =>
      regionalRequest && !proof ? undefined : assetMetaManifest(assets, bootstrapContext, proof),
    [assets, bootstrapContext, proof, regionalRequest],
  )
  // Manifesto de sons (nome → dataUrl de áudio) — mesmo ciclo de vida do de imagem.
  const soundsManifest = useMemo(() => soundManifest(assets), [assets])
  // Binários 3D (modelo GLB / céu HDR) — canal próprio (o de imagem os filtraria).
  // Uma falha de modelo não pode virar uma cena vazia apresentada como jogo pronto.
  const courseModelRequest = useMemo(
    () => ({ assets, code: debouncedJs, attempt: renderNonce }),
    [assets, debouncedJs, renderNonce],
  )
  const [courseModelState, setCourseModelState] = useState<{
    request: typeof courseModelRequest
    manifest: ReturnType<typeof asset3DManifest> | null
    error: string | null
  } | null>(null)
  useEffect(() => {
    let active = true
    void preloadPlayModels(courseModelRequest.assets, courseModelRequest.code).then(
      (models) => {
        if (active)
          setCourseModelState({
            request: courseModelRequest,
            manifest: asset3DManifest(models),
            error: null,
          })
      },
      (error: unknown) => {
        if (active)
          setCourseModelState({
            request: courseModelRequest,
            manifest: null,
            error:
              error instanceof Error
                ? error.message
                : 'Não consegui carregar os modelos do jogo. Tente de novo.',
          })
      },
    )
    return () => {
      active = false
    }
  }, [courseModelRequest])
  const courseModelsReady =
    courseModelState?.request === courseModelRequest && courseModelState.manifest !== null
  const courseModelError =
    courseModelState?.request === courseModelRequest ? courseModelState.error : null
  const models3dManifest = courseModelsReady ? courseModelState!.manifest! : undefined
  // The document and toolbar share the same asynchronous preparation gate.
  const documentResourcesReady =
    extensionRuntimesReady &&
    gameUiFontReady &&
    courseModelsReady &&
    (!explorador || palcoExplorador !== null) &&
    (!projectId || storageReady)

  const previewBudgetInput = useMemo(
    () => ({
      html: debouncedHtml,
      css: debouncedCss,
      js: debouncedJs,
      extensionScripts: moduloDeCenas
        ? [moduloDeCenas.script, ...extensionScripts]
        : extensionScripts,
      regionalWireChars: extensionRuntimesReady
        ? extensionRuntimeState.materials?.wireChars
        : undefined,
      gameUiFont: gameUiFontState.bundle ?? undefined,
      extraFiles: debouncedExtraFiles,
    }),
    [
      debouncedHtml,
      debouncedCss,
      debouncedJs,
      extensionScripts,
      extensionRuntimesReady,
      extensionRuntimeState.materials?.wireChars,
      moduloDeCenas,
      gameUiFontState.bundle,
      debouncedExtraFiles,
    ],
  )
  const previewInputChars = useMemo(
    () => estimatePreviewInputChars(previewBudgetInput),
    [previewBudgetInput],
  )
  const previewPaused =
    shouldPausePreviewRender(previewBudgetInput) &&
    renderLargePreviewForInput !== previewBudgetInput
  const currentProjectHasRun =
    projectId !== null && autoStartedProjectId.current === projectId && renderNonce > 0

  useEffect(() => {
    if (!projectId || !previewRunning || previewPaused) return
    if (!execution.autoRun || execution.editingAccess === 'observer') return
    if (autoStartedProjectId.current === projectId) return
    if (loadedSrcDoc !== PAUSED_PREVIEW_DOC) return
    autoStartedProjectId.current = projectId
    // A última execução deste projeto nunca deu sinal de vida (a aba congelou ou caiu com o
    // jogo rodando): desta vez a prévia espera o Rodar em vez de rodar sozinha.
    if (wasRunInterrupted(projectId)) {
      forgetInterruptedRuns(projectId)
      setPreviewRunning(false)
      return
    }
    // A prévia pode montar já rodando com uma edição ainda não gravada (o Rodar do palco com o
    // jogo escondido, a troca Blocos ⇄ Ponte, o olho). Pela mesma preparação do Rodar: sem
    // edição pendente roda na hora, como antes; com ela, grava e só executa a revisão confirmada.
    void preparation.run(() => {
      ui.setState({ cenaRodarAoAbrir: false })
      setRenderNonce((n) => n + 1)
    })
  }, [
    projectId,
    previewRunning,
    previewPaused,
    loadedSrcDoc,
    execution.autoRun,
    execution.editingAccess,
    setPreviewRunning,
    preparation,
    ui,
  ])

  useEffect(() => {
    if (renderLargePreviewForInput && renderLargePreviewForInput !== previewBudgetInput) {
      setRenderLargePreviewForInput(null)
    }
  }, [previewBudgetInput, renderLargePreviewForInput])

  // ⭐ Foto do card tirada do preview que JÁ está rodando (ver `snapshotBridge`).
  //
  // Substitui o print da SAÍDA, que abria um iframe novo e dependia de o
  // navegador continuar entregando quadros justamente quando a criança está
  // saindo — ele não entrega, e o resultado era "não é toda vez que tira, e
  // quando sai é só o fundo". Aqui o jogo está desenhando na tela, na aba ativa.
  //
  // ⚠️ Custo mantido baixo de propósito: o pedido só sai com o preview RODANDO e
  // a aba VISÍVEL, no máximo um a cada `SNAPSHOT_INTERVAL_MS`, e o bridge devolve
  // a imagem já reduzida ao tamanho do card (JPEG ~15 KB). Aba escondida não
  // recebe quadros, então pedir ali só renderia uma foto velha.
  useEffect(() => {
    if (!projectId || !previewRunning || previewPaused || hasChosenCover) return
    const pedir = () => {
      if (typeof document !== 'undefined' && document.hidden) return
      iframeRef.current?.contentWindow?.postMessage(
        { type: PREVIEW_SNAPSHOT_REQUEST },
        // Origem opaca do sandbox: não há origem específica para mirar. O bridge
        // do outro lado confere que o remetente é o próprio parent.
        '*',
      )
    }
    // A primeira espera o jogo desenhar; as seguintes mantêm a capa fresca.
    const primeira = setTimeout(pedir, SNAPSHOT_FIRST_DELAY_MS)
    const timer = setInterval(pedir, SNAPSHOT_INTERVAL_MS)
    return () => {
      clearTimeout(primeira)
      clearInterval(timer)
    }
    // ⚠️ `loadedSrcDoc` fica FORA das dependências de propósito. O preview
    // recarrega a cada edição (debounce), e reiniciar o ciclo a cada recarga
    // dispararia uma foto poucos segundos depois de CADA mudança — exatamente o
    // custo que este desenho evita. O ritmo é o do intervalo, e o bridge do doc
    // novo responde ao próximo pedido normalmente.
  }, [projectId, previewRunning, previewPaused, hasChosenCover])

  const candidateDoc = useMemo(() => {
    if (execution.editingAccess === 'observer') return PAUSED_PREVIEW_DOC
    // Parar (Play desligado): esvazia o iframe → mata setInterval/timers em execução.
    if (!previewRunning) return PAUSED_PREVIEW_DOC
    if (previewPaused) return PAUSED_PREVIEW_DOC
    if (!currentProjectHasRun) return PAUSED_PREVIEW_DOC
    if (!documentResourcesReady) return PAUSED_PREVIEW_DOC
    // Na casca, o `parent` do jogo é a casca: as mensagens do jogo vão a ela, que as repassa.
    const parentOrigin =
      shell?.origin ?? (typeof window !== 'undefined' ? window.location.origin : undefined)
    // A medida da aba Desempenho: a ponte entra como mais um script confiável, depois dos motores,
    // com o registro dos inspetores ligado (o documento de sempre não muda um byte).
    const investigate = investigating && devtoolsBridge && investigationScope
    const devtoolsRuntime =
      devtoolsOn && devtoolsBridge
        ? devtoolsBridge.buildDevtoolsBridgeRuntime(parentOrigin, {
            measure: measuring,
            scope: investigate ? investigationScope : undefined,
            labels:
              locale === 'en' ? devtoolsBridge.EN_VALUE_LABELS : devtoolsBridge.PT_BR_VALUE_LABELS,
          })
        : null
    const documentJs = cenaLive.codigoDoDocumento(debouncedJs)
    const base = buildJavaScriptClassicDocument({
      html: debouncedHtml,
      css: debouncedCss,
      // Investigar: o leitor das variáveis entra no script (as linhas não mudam de número).
      js: investigate
        ? devtoolsBridge.instrumentForInvestigation(documentJs, investigationScope)
        : documentJs,
      resources: {
        extensionScripts: [
          ...extensionScripts,
          ...(devtoolsRuntime ? [devtoolsRuntime] : []),
          // Lido do ref, como o estado salvo: arrumar o palco não reconstrói o doc sozinho.
          ...(cenaHoldRef.current ? [CENA_VIVA_HOLD_HINT] : []),
          ...(parentOrigin && cenaInstalledRef.current
            ? [buildCenaArrumarRuntime(parentOrigin)]
            : []),
          ...(parentOrigin ? [buildTrocaSemPiscarRuntime(parentOrigin)] : []),
          // O jeito do Explorador no palco da Cena Viva (Começo, número das estrelas, bloco aceso).
          ...(explorador && cenaInstalledRef.current && palcoExplorador ? [palcoExplorador] : []),
          // E o da Faísca (F6): o mesmo guia, sem os textos.
          ...(faisca && !explorador && cenaInstalledRef.current ? [CENA_VIVA_FAISCA_HINT] : []),
        ],
        extensionImports,
        installedPermissions,
        gameUiFont: gameUiFontState.bundle ?? undefined,
        cenas3d: moduloDeCenas,
      },
      extraFiles: debouncedExtraFiles,
      parentOrigin,
      fetchAllowedOrigins: previewSecurity.fetchAllowedOrigins,
      loopBudgetMs: previewSecurity.loopBudgetMs,
      // Semeia o estado salvo (lido do ref: deliberadamente FORA das deps do memo
      // — uma escrita não deve reconstruir o doc e recarregar o preview).
      localStorageSnapshot: gameStorageRef.current,
      // No teste de uma parte, o jogo não lê nem grava os dados salvos de verdade.
      storageProjectId: trialJs === null ? (projectId ?? undefined) : undefined,
      // Manifesto de assets: ESTE entra nas deps (adicionar/remover imagem deve
      // reconstruir o doc para o sprite aparecer/sumir no preview).
      assets: assetsManifest,
      assetsMeta,
      sounds: soundsManifest,
      models3d: models3dManifest,
      cenas3d: transporteDeCenas,
      runtimeInspection: devtoolsRuntime !== null,
      checkScope: investigate ? investigationScope : undefined,
    })
    // O botão "Atualizar" muda `renderNonce`. Embutimos o nonce no próprio documento
    // para que o `srcDoc` mude e o iframe recarregue (re-executando o código) mesmo
    // quando o conteúdo é idêntico. Fazemos isso em vez de remontar o iframe via
    // `key`, porque remontar um iframe `srcDoc` corre com o load do navegador e
    // deixava o preview branco de forma intermitente.
    const built = `${base}\n<!-- r:${renderNonce} -->`
    cenaLive.montou(built, documentJs, debouncedJs)
    return built
  }, [
    cenaLive.codigoDoDocumento,
    cenaLive.montou,
    previewRunning,
    previewPaused,
    currentProjectHasRun,
    documentResourcesReady,
    gameUiFontState.bundle,
    projectId,
    trialJs,
    debouncedHtml,
    debouncedCss,
    debouncedJs,
    extensionScripts,
    moduloDeCenas,
    transporteDeCenas,
    debouncedExtraFiles,
    installedPermissions,
    extensionImports,
    assetsManifest,
    assetsMeta,
    soundsManifest,
    models3dManifest,
    previewSecurity,
    explorador,
    palcoExplorador,
    faisca,
    renderNonce,
    execution.editingAccess,
    shell?.origin,
    measuring,
    investigating,
    devtoolsOn,
    devtoolsBridge,
    investigationScope,
    locale,
  ])

  // "Meus testes": a prévia entrega à instância a receita do documento do jogo (os mesmos
  // motores, materiais, fonte e cenas), para o teste rodar o jogo que a criança vê. Antes, a regra
  // do Rodar: o que o editor ainda segura desce para o projeto e o projeto é gravado (o teste roda o
  // projeto gravado, nunca o valor atrasado da prévia: um código recém-colado na Ponte ainda não
  // chegou nela). O teste roda do zero: sem o armazenamento guardado do jogo e sem gravar nele
  // (sem `storageProjectId`), e o quadro dele mora na página do editor (a origem vem de quem pede,
  // nunca a da casca).
  const previewDocument = usePreviewDocumentSource()
  const previewFactoryLifetime = useRef<{
    identity: typeof runIdentity
    controller: AbortController
  } | null>(null)
  useLayoutEffect(() => {
    const lifetime = { identity: runIdentity, controller: new AbortController() }
    previewFactoryLifetime.current = lifetime
    return () => {
      lifetime.controller.abort()
      if (previewFactoryLifetime.current === lifetime) previewFactoryLifetime.current = null
    }
  }, [runIdentity])
  const testDocumentFactory = useCallback<PreviewDocumentFactory>(
    async (request) => {
      const {
        transformScript,
        trustedScripts,
        parentOrigin,
        runtimeInspection,
        multiplayer,
        checkScope,
      } = request
      const lifetime = previewFactoryLifetime.current
      if (execution.editingAccess === 'observer' || !documentResourcesReady)
        return { unavailable: 'loading' }
      if (
        multiplayer &&
        (!lifetime ||
          lifetime.identity !== runIdentity ||
          lifetime.controller.signal.aborted ||
          multiplayer.signal.aborted)
      )
        return { unavailable: 'loading' }
      const prepared = await new Promise<{
        project: ReturnType<typeof javaScriptProject>
        failed: boolean
      }>((resolve) => {
        let failed = false
        let started = false
        void createRunPreparation({
          project: () => {
            const project = projectStore.getState().project
            return project?.id === projectId ? project : null
          },
          dirty: () => projectStore.getState().isDirty,
          flush: () => pendingEdits?.flush(),
          save: () => persistence.save(),
          pending: () => undefined,
          error: (message) => {
            if (message) failed = true
          },
        })
          .run((project) => {
            started = true
            resolve({ project: javaScriptProject(project), failed: false })
          })
          .then(() => {
            if (!started) resolve({ project: null, failed })
          })
      })
      const project = prepared.project
      if (!project) return { unavailable: prepared.failed ? 'unsaved' : 'loading' }
      if (multiplayer && lifetime) {
        const { buildSavedMultiplayerDocument } = await import(
          '../../runtime/javascript/multiplayerDocument'
        )
        // A gravação que acabou de acontecer troca o objeto da store (a data muda) sem mudar o
        // que roda: a partida só fica velha quando as fontes ou o projeto aberto mudam.
        const sources = projectSourceKey(project)
        return buildSavedMultiplayerDocument(
          project,
          request,
          lifetime.controller.signal,
          () => {
            const open = projectStore.getState().project
            return open === project || (open !== null && projectSourceKey(open) === sources)
          },
          previewSecurity,
        )
      }
      return {
        document: buildJavaScriptClassicDocument({
          html: project.files['index.html'] ?? '',
          css: project.files['style.css'] ?? '',
          js: transformScript(project.files['script.js'] ?? ''),
          resources: {
            extensionScripts: [...extensionScripts, ...trustedScripts],
            extensionImports,
            installedPermissions,
            gameUiFont: gameUiFontState.bundle ?? undefined,
            cenas3d: moduloDeCenas,
          },
          extraFiles: project.extraFiles,
          parentOrigin,
          fetchAllowedOrigins: previewSecurity.fetchAllowedOrigins,
          loopBudgetMs: previewSecurity.loopBudgetMs,
          assets: assetsManifest,
          assetsMeta,
          sounds: soundsManifest,
          models3d: models3dManifest,
          cenas3d: transporteDeCenas,
          runtimeInspection: runtimeInspection === true,
          checkScope,
        }),
      }
    },
    [
      execution.editingAccess,
      runIdentity,
      documentResourcesReady,
      projectStore,
      projectId,
      pendingEdits,
      persistence,
      extensionScripts,
      extensionImports,
      installedPermissions,
      gameUiFontState.bundle,
      moduloDeCenas,
      previewSecurity,
      assetsManifest,
      assetsMeta,
      soundsManifest,
      models3dManifest,
      transporteDeCenas,
    ],
  )
  useLayoutEffect(
    () => previewDocument?.register(testDocumentFactory),
    [previewDocument, testDocumentFactory],
  )

  // Keep the committed game while the next document's resources are loading.
  // Navigating live → blank → live during an asynchronous runtime/font change
  // can leave Chromium showing the intervening blank document. Only commit a
  // complete replacement. Stop, project/access changes and budget pauses still
  // install the blank document immediately.
  const committedDoc = useRef({ projectId, regionalScope, document: PAUSED_PREVIEW_DOC })
  const waitingForDocumentResources =
    !documentResourcesReady &&
    currentProjectHasRun &&
    !previewPaused &&
    (!extensionRuntimeFailed || !!regionalRequest) &&
    !courseModelError &&
    execution.editingAccess !== 'observer'
  const nextDoc = heldPreviewDocument({
    holding:
      previewRunning &&
      (preparingRun || preparationError !== null || waitingForDocumentResources) &&
      committedDoc.current.projectId === projectId &&
      committedDoc.current.regionalScope === regionalScope &&
      !regionalScope?.signal?.aborted,
    held: committedDoc.current.document,
    stuck: stuckDocumentRef.current,
    candidate: candidateDoc,
  })
  // Jogo no lugar de jogo: o que sai fica na tela até a foto dele chegar (`useTrocaSemPiscar`).
  const swap = useTrocaSemPiscar(iframeRef, projectId)
  const holdForPicture = swap.segurar(
    nextDoc,
    nextDoc !== committedDoc.current.document &&
      nextDoc !== PAUSED_PREVIEW_DOC &&
      committedDoc.current.document !== PAUSED_PREVIEW_DOC &&
      committedDoc.current.projectId === projectId &&
      committedDoc.current.regionalScope === regionalScope &&
      !regionalScope?.signal?.aborted &&
      loadedSrcDoc === committedDoc.current.document &&
      !frameAbsent &&
      !execution.originAdapter &&
      !execution.requireIsolatedPreview &&
      Date.now() - lastFrameSignalRef.current <= UNRESPONSIVE_AFTER_MS,
  )
  const doc = holdForPicture ? committedDoc.current.document : nextDoc
  useLayoutEffect(() => {
    committedDoc.current = { projectId, regionalScope, document: doc }
  }, [doc, projectId, regionalScope])

  const [remoteDocument, setRemoteDocument] = useState<{
    document: string
    url: string | null
    error: string | null
  } | null>(null)
  const originAdapter = regionalScope ? undefined : execution.originAdapter
  const projectForOrigin = useRef(fullProject)
  projectForOrigin.current = fullProject
  useEffect(() => {
    if (!originAdapter || doc === PAUSED_PREVIEW_DOC || !projectForOrigin.current) return
    const project = projectForOrigin.current
    const controller = new AbortController()
    let active = true
    let publishedUrl: string | null = null
    const release = (url: string) => {
      void Promise.resolve(originAdapter.releasePreviewUrl?.(url)).catch(() => {})
    }
    const publishTimer = setTimeout(() => {
      void originAdapter
        .createPreviewUrl({
          project,
          document: doc,
          signal: controller.signal,
        })
        .then(
          (url) => {
            publishedUrl = url
            if (!active) {
              release(url)
              return
            }
            try {
              const validated = validateIsolatedPreviewUrl(url, window.location.origin)
              setRemoteDocument({ document: doc, url: validated, error: null })
            } catch (error) {
              release(url)
              publishedUrl = null
              setRemoteDocument({
                document: doc,
                url: null,
                error:
                  error instanceof Error ? error.message : 'Não foi possível abrir o jogo isolado.',
              })
            }
          },
          (error: unknown) => {
            if (active)
              setRemoteDocument({
                document: doc,
                url: null,
                error:
                  error instanceof Error
                    ? error.message
                    : 'Não foi possível abrir o jogo isolado. Tente reproduzir novamente.',
              })
          },
        )
    }, 250)
    return () => {
      active = false
      clearTimeout(publishTimer)
      controller.abort()
      if (publishedUrl) release(publishedUrl)
    }
  }, [doc, originAdapter])
  const isolatedUrl = remoteDocument?.document === doc ? remoteDocument.url : null
  const requiresRemoteDocument = Boolean(originAdapter) || execution.requireIsolatedPreview
  const effectiveDoc = requiresRemoteDocument ? PAUSED_PREVIEW_DOC : doc
  // O documento que o iframe montado mostra. Com outra origem (`src`), o atributo `srcdoc` não
  // existe: lê-lo deixava `loadedSrcDoc` nulo e desligava a detecção de jogo preso, o Parar que
  // troca o iframe preso e o Rodar de novo com a prévia muda (lote 3.1, 19/11/2026).
  const frameDocumentRef = useRef(effectiveDoc)
  const directDocument = isolatedUrl ? doc : effectiveDoc
  // Na casca, quem diz o documento é a mensagem enviada a ela (efeito abaixo), não o render.
  if (!shell) frameDocumentRef.current = directDocument
  // A casca da geração atual do iframe avisou que está pronta para receber o documento.
  const [shellReadyGeneration, setShellReadyGeneration] = useState(-1)
  // O número do último documento mandado à casca (achado E7): o "carregou" de um documento que já
  // foi trocado não vale pelo atual.
  const shellLoadSeqRef = useRef(0)
  const frameGenerationRef = useRef(frameGeneration)
  frameGenerationRef.current = frameGeneration
  const shellReady = shell !== null && !frameAbsent && shellReadyGeneration === frameGeneration
  useEffect(() => {
    if (!shell || shellReady || frameAbsent) return
    const timer = setTimeout(() => {
      setShellFailedFor(shell.url)
      pushLog({
        source: 'sz-preview',
        kind: 'warn',
        parts: ['A prévia isolada não respondeu; o jogo roda no modo de sempre.'],
        timestamp: Date.now(),
      })
    }, SHELL_READY_TIMEOUT_MS)
    return () => clearTimeout(timer)
  }, [shell, shellReady, frameAbsent, pushLog])
  useLayoutEffect(() => {
    if (frameAbsent) {
      recordDocumentAttempt(null)
      return
    }
    if (!previewRunning) return
    if (shell) {
      if (!shellReady) recordDocumentAttempt(null)
    } else if (directDocument !== PAUSED_PREVIEW_DOC) {
      recordDocumentAttempt(directDocument)
    }
    // A requested blank document is not proof the preceding work stopped.
    // Keep its attempt until the blank load is acknowledged or the frame leaves.
  }, [frameAbsent, previewRunning, shell, shellReady, directDocument, recordDocumentAttempt])
  useEffect(() => {
    if (!shell || !shellReady) return
    const target = iframeRef.current?.contentWindow
    if (!target) return
    frameDocumentRef.current = effectiveDoc
    if (previewRunning && effectiveDoc !== PAUSED_PREVIEW_DOC) recordDocumentAttempt(effectiveDoc)
    shellLoadSeqRef.current += 1
    target.postMessage(
      { type: CLASSIC_SHELL_LOAD, document: effectiveDoc, seq: shellLoadSeqRef.current },
      shell.origin,
    )
  }, [shell, shellReady, effectiveDoc, previewRunning, recordDocumentAttempt])
  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage({ type: 'sz:audio', muted: execution.muted }, '*')
  }, [execution.muted])

  const docIsLive = doc !== PAUSED_PREVIEW_DOC
  const { arrumar } = cenaLive
  const documentoAberto = docIsLive && loadedSrcDoc === doc ? loadedSrcDoc : null
  useEffect(() => arrumar(documentoAberto), [arrumar, documentoAberto])
  // O Explorador em montagem: o palco aberto para, sabe se o programa dele ficou velho e destaca o
  // Rodar enquanto há mudança por testar (`palcoExplorador.ts`).
  useEffect(() => {
    if (!montaParado || documentoAberto === null) return
    iframeRef.current?.contentWindow?.postMessage(
      { type: CENA_MONTAGEM, parar: cenaHeld, velho: programaVelho, testar: porTestar },
      '*',
    )
    // O bloco que estava aceso apaga: a linha dele já pode ser de outro bloco.
    if (cenaHeld && porTestar && cenaHighlight.getState().cenaRunningLines.length)
      cenaHighlight.setState({ cenaRunningLines: [] })
  }, [montaParado, documentoAberto, cenaHeld, programaVelho, porTestar, cenaHighlight])
  // A foto da troca sai já na edição, enquanto ela assenta: a troca não espera por ela.
  const editPending =
    (trialJs ?? js) !== settledJs ||
    html !== debouncedHtml ||
    css !== debouncedCss ||
    installedIds !== debouncedIds ||
    extraFiles !== debouncedExtraFiles
  // biome-ignore lint/correctness/useExhaustiveDependencies: cada edição pede uma foto nova
  useEffect(() => {
    if (editPending && docIsLive && loadedSrcDoc === doc && !cenaLive.soArrumacao())
      swap.adiantar(montaParado)
  }, [editPending, js, trialJs, html, css, installedIds, extraFiles])

  // Documento novo que não entra: o `srcDoc` mudou e o iframe não deu `load` dele em
  // `SWAP_STUCK_AFTER_MS`. É o jogo anterior preso segurando o processo (por exemplo: a criança
  // conserta o código logo depois de rodar o que trava). Um iframe novo carrega na hora. Uma vez
  // por documento: num aparelho lento, um jogo grande que só demora a carregar não entra em laço.
  // Até `FRAME_GAPS_MS.length` tentativas por documento, cada uma com um intervalo sem iframe maior.
  // Só sem sinal de vida (revisão da missão, achado E3): a ponte do documento novo manda um
  // batimento assim que o começo dele roda. Um documento que só demora (módulos 3D chegando,
  // tablet) já falou; o processo preso pelo jogo anterior não fala. Trocar o lento derrubava o
  // download e a execução e repetia o código de topo até três vezes.
  // E só quando o documento ANTERIOR pode estar segurando o processo (lote 2 da missão e a revisão
  // dele, 21/11/2026). Um programa que prende a si mesmo logo no começo (um laço no topo) não dá o
  // batimento imediato a tempo no Chromium: a mensagem entre processos só sai quando a tarefa acaba.
  // Trocar o iframe não adianta: o novo roda o mesmo programa e prende de novo, e as três trocas
  // atrasavam o aviso da guarda de laços em ~15 s. Por isso a primeira troca não arma quando:
  // - o que está carregado é o documento em branco (depois do Parar, na abertura, com a marca de
  //   execução): ele não tem programa e não segura processo nenhum;
  // - o documento anterior falou há menos de `RESCUE_PREVIOUS_SILENT_MS` (o batimento é de 1 por
  //   segundo): ele estava vivo no pedido.
  // O que prende a si mesmo fica com o vigia de batimentos ("O preview parece travado") e o Parar.
  const swapRescueRef = useRef<{ doc: string; count: number } | null>(null)
  // A geração do iframe em que o `loadedSrcDoc` entrou. O documento em branco só prova o processo
  // livre se entrou NESTE iframe: depois de uma troca, o iframe novo pode ter caído no processo
  // ainda preso e não ter carregado nada (e2e `preview-startup`: o primeiro arranque preso).
  const loadedGenerationRef = useRef(-1)
  useEffect(() => {
    if (isolatedUrl || frameAbsent || loadedSrcDoc === null || loadedSrcDoc === effectiveDoc) return
    const rescued = swapRescueRef.current?.doc === effectiveDoc ? swapRescueRef.current.count : 0
    if (rescued >= FRAME_GAPS_MS.length) return
    if (
      rescued === 0 &&
      ((loadedSrcDoc === PAUSED_PREVIEW_DOC && loadedGenerationRef.current === frameGeneration) ||
        Date.now() - lastFrameSignalRef.current <= RESCUE_PREVIOUS_SILENT_MS)
    )
      return
    const requestedAt = Date.now()
    const timer = setTimeout(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return
      if (lastFrameSignalRef.current >= requestedAt) return
      swapRescueRef.current = { doc: effectiveDoc, count: rescued + 1 }
      swapFrame(true)
    }, SWAP_STUCK_AFTER_MS)
    return () => clearTimeout(timer)
  }, [effectiveDoc, loadedSrcDoc, isolatedUrl, frameGeneration, frameAbsent, swapFrame])

  // PARAR com o jogo preso troca o iframe por um novo (ver `frameGeneration`): é o que tira da
  // frente um jogo preso, por qualquer caminho que o Parar tenha vindo (a barra, o cartão de
  // travado, o host). Com o jogo VIVO, o próprio iframe vai ao documento em branco: trocar o
  // iframe a cada Parar deixava o quadro descartado preso no processo da prévia (revisão do lote
  // 2, 21/11/2026: no Chromium 159, 8 Parar e Rodar deixaram 8 documentos a mais, mesmo com um
  // programa vazio; 8 edições no mesmo iframe, nenhum). A rede de segurança é o jogo que prendeu
  // há pouco, ainda com batimento recente: se o documento em branco não entra em
  // `STOP_SWAP_AFTER_MS`, o Parar troca como preso.
  // ⚠️ Este efeito precisa ficar ANTES do que zera o relógio dos batimentos (logo abaixo): é o
  // relógio do jogo que acabou de parar que diz se ele estava preso.
  const stopSwapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const loadedSrcDocRef = useRef(loadedSrcDoc)
  loadedSrcDocRef.current = loadedSrcDoc
  useEffect(
    () => () => {
      if (stopSwapTimerRef.current) clearTimeout(stopSwapTimerRef.current)
    },
    [],
  )
  // biome-ignore lint/correctness/useExhaustiveDependencies: só a virada de `previewRunning` dispara; o resto é lido na hora
  useEffect(() => {
    if (stopSwapTimerRef.current) {
      clearTimeout(stopSwapTimerRef.current)
      stopSwapTimerRef.current = null
    }
    if (wasRunningRef.current && !previewRunning) {
      const visible = typeof document === 'undefined' || document.visibilityState === 'visible'
      const attempt = attemptedDocumentRef.current
      const stuck =
        attempt !== null &&
        (loadedSrcDoc !== attempt ||
          (visible &&
            (previewStalled || Date.now() - lastHeartbeatRef.current > UNRESPONSIVE_AFTER_MS)))
      if (stuck || isolatedUrl) swapFrame(stuck)
      else
        stopSwapTimerRef.current = setTimeout(() => {
          stopSwapTimerRef.current = null
          if (loadedSrcDocRef.current !== PAUSED_PREVIEW_DOC) swapFrame(true)
        }, STOP_SWAP_AFTER_MS)
      recordDocumentAttempt(null)
    }
    wasRunningRef.current = previewRunning
  }, [previewRunning])

  // Reseta o relógio do heartbeat sempre que o documento muda (novo render):
  // dá ao iframe a janela completa antes de considerar travado. `doc` é o
  // GATILHO (não lido no corpo), por isso fica na lista de propósito.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `doc` é o gatilho do reset, não uma dependência lida
  useEffect(() => {
    lastHeartbeatRef.current = Date.now()
    setPreviewStalled(false)
  }, [doc])

  // Sinal de vida anterior não prova que o jogo vai continuar respondendo. A marca só sai
  // quando a execução termina de maneira controlada ou a página viva encerra.
  // Arme na fase de layout do mesmo commit do srcdoc: um efeito passivo deixava o
  // documento executável visível antes da marca e podia perder uma execução travada.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `doc` é o gatilho de uma nova execução
  useLayoutEffect(() => {
    // Só o jogo RODANDO põe a marca. Parado (inclusive na abertura), nada mexe nela: é a marca
    // deixada por uma aba que congelou que a abertura seguinte precisa encontrar.
    if (!projectId || !docIsLive) return
    armRunTripwire(projectId)
    // Recarregar ou sair com a página VIVA também tira a marca (a desmontagem do React não roda
    // nessa hora). Numa aba congelada este aviso nunca chega a rodar, e a marca fica.
    const leaving = () => disarmRunTripwire(projectId)
    window.addEventListener('pagehide', leaving)
    return () => {
      window.removeEventListener('pagehide', leaving)
      disarmRunTripwire(projectId)
    }
  }, [doc, docIsLive, projectId])

  // Loop do watchdog: marca travado se nenhum heartbeat chegar dentro do timeout.
  //
  // ⚠️ Medido em 17/11/2026 (`scripts/measure-preview-isolation.mjs`): no Chromium de mesa o
  // iframe srcdoc com sandbox JÁ roda em outro processo, e o host não trava com ele. O texto
  // abaixo segue valendo para os navegadores ainda não medidos (Firefox, Safari, Android), e o
  // que o Parar faz com o jogo preso está em `frameGeneration`.
  // LIMITAÇÃO CONHECIDA do sandbox de MESMA THREAD: o iframe srcdoc
  // null-origin compartilha a thread principal do host. O loopGuard (Camada A)
  // corta laços síncronos instrumentados, mas trabalho síncrono NÃO-laço — p.ex.
  // `Array.from({ length: 1e10 })`, um `JSON.parse` gigante, ReDoS ou recursão
  // profunda — congela a thread compartilhada. Este watchdog só consegue
  // DETECTAR o congelamento (pela ausência de heartbeats), não INTERROMPÊ-LO: o
  // próprio `setPreviewRunning` fica enfileirado na thread travada e só roda
  // quando ela destrava. O remédio definitivo é mover o preview para
  // CROSS-ORIGIN/CROSS-PROCESS (iframe servido de outra origem isolada, com
  // process/site isolation do navegador dando uma thread própria que pode ser
  // morta) — fora do escopo desta camada. Ver docs/embedding.md.
  useEffect(() => {
    if (!docIsLive) return
    const id = setInterval(() => {
      if (attemptedDocumentRef.current === null) return
      // Aba em segundo plano: o navegador ESTRANGULA o setInterval do heartbeat
      // (e este também), então a ausência de heartbeats é esperada e NÃO indica
      // travamento — só consideramos travado com a aba visível, evitando o falso
      // positivo de "preview travado" ao voltar para uma aba que ficou de lado.
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return
      if (Date.now() - lastHeartbeatRef.current > previewSecurity.heartbeatTimeoutMs) {
        setPreviewStalled(true)
      }
    }, 1000)
    return () => clearInterval(id)
  }, [docIsLive, previewSecurity.heartbeatTimeoutMs])

  const swapReceive = swap.receber
  const swapAdiantar = swap.adiantar
  const cenaLiveReceive = cenaLive.receber
  useEffect(() => {
    const handler = (ev: MessageEvent) => {
      // Autenticação da mensagem: `ev.source === contentWindow` é a verificação
      // pretendida e SUFICIENTE — a identidade do `source` (referência ao Window
      // do nosso próprio iframe) é estritamente mais forte que `ev.origin`.
      // O iframe é sandbox SEM `allow-same-origin`, então sua origem é "null" e
      // ele não pode forjar essa referência. `allow-same-origin` NUNCA pode ser
      // adicionado ao sandbox (daria ao iframe a nossa origem). A checagem de
      // origem abaixo é só defesa em profundidade — "null" do sandbox, ou a
      // própria origem caso o navegador a reporte.
      const source = iframeRef.current?.contentWindow
      if (!source || ev.source !== source) return
      if (shell && ev.origin === shell.origin) {
        // Os avisos da própria casca (o jogo não consegue mandá-los: a casca os barra). Eles NÃO
        // contam como sinal de vida do jogo: a casca mora em outro site e fala mesmo com o jogo
        // preso, e o pronto da casca nova parava a cadeia de trocas na primeira tentativa
        // (revisão do lote 2, 21/11/2026).
        if (isClassicShellReady(ev.data)) {
          setShellReadyGeneration(frameGenerationRef.current)
          return
        }
        if (isClassicShellLoaded(ev.data)) {
          // Sem número (casca publicada antes de 20/11/2026), o aviso vale como antes.
          const seq = classicShellLoadedSeq(ev.data)
          if (seq === null || seq === shellLoadSeqRef.current) frameLoadedRef.current()
          return
        }
      } else if (ev.origin !== 'null' && ev.origin !== window.location.origin) return
      // Qualquer outra mensagem autenticada do iframe é sinal de que o processo do jogo está vivo.
      lastFrameSignalRef.current = Date.now()
      // Cap de taxa: depois da autenticação barata (referência + origem) e ANTES
      // da validação/structured-clone caras. Conta mensagens por janela de 1s e
      // descarta o excedente — uma rajada (Worker/microtask) não derruba o host.
      const nowTs = Date.now()
      if (nowTs - messageWindowStartRef.current >= MESSAGE_RATE_WINDOW_MS) {
        messageWindowStartRef.current = nowTs
        messageWindowCountRef.current = 0
      }
      messageWindowCountRef.current += 1
      if (messageWindowCountRef.current > MESSAGE_RATE_MAX_PER_WINDOW) return
      // Escrita no armazenamento persistente do programa do aluno (guardar/ler).
      if (isPreviewStorageWriteMessage(ev.data)) {
        // Descarta escrita de um doc de OUTRO projeto: na janela de troca de
        // projeto, o programa ANTIGO (iframe ainda vivo) não pode gravar no
        // projeto NOVO. O carimbo projectId vem do doc que produziu a mensagem.
        if (ev.data.projectId !== projectIdRef.current) return
        // Guarda só o último payload; o throttle sanitiza/persiste (ver acima).
        latestStoragePayload.current = ev.data.data
        scheduleStorageFlush()
        return
      }
      if (isPreviewSnapshotMessage(ev.data)) {
        // Mesma cerca do storageWrite: o iframe ANTIGO não pode carimbar foto no
        // projeto NOVO durante a troca.
        if (ev.data.projectId !== projectIdRef.current) return
        const id = projectIdRef.current
        if (id && typeof ev.data.dataUrl === 'string') {
          rememberProjectSnapshot(id, ev.data.dataUrl)
        }
        return
      }
      if (swapReceive(ev.data) || cenaLiveReceive(ev.data)) return
      const running = readCenaRunningLines(ev.data)
      if (running) {
        // Só o documento do projeto aberto acende blocos (o mesmo cercado dos pedidos do palco).
        if (running.projectId !== projectIdRef.current || !cenaInstalledRef.current) return
        const current = cenaHighlight.getState().cenaRunningLines
        if (
          current.length !== running.linhas.length ||
          current.some((line, index) => line !== running.linhas[index])
        )
          cenaHighlight.setState({ cenaRunningLines: running.linhas })
        return
      }
      const stage = readCenaStageMessage(ev.data)
      if (stage) {
        // A mesma cerca do armazenamento: o documento ANTIGO não mexe no palco do projeto NOVO. E só
        // um projeto da Cena Viva arruma palco (o código de outro projeto não cria dados de palco).
        const projectId = projectIdRef.current
        if (!projectId || stage.projectId !== projectId || !cenaInstalledRef.current) return
        if (stage.request.acao === 'rodar') {
          // O Rodar do palco: daqui em diante as edições voltam a rodar sozinhas (no Explorador,
          // não: a próxima mudança para o jogo).
          rodarDoPalcoRef.current()
          return
        }
        if (stage.request.acao === 'parar') {
          // O Parar do palco: "Parado" no Estúdio, e as edições seguintes abrem paradas.
          cenaHoldRef.current = true
          setCenaHeld(true)
          // O Começo pôs cada um na sua casa: a foto da próxima troca é esta.
          if (explorador) swapAdiantar(true)
          return
        }
        // Sem o editor de blocos aberto (modo Código), arrumar não grava nada no projeto.
        if (!ui.getState().cenaStageEditorOpen) return
        // Arrumar o palco (a casa, o escolhido, a cena do começo) não roda o programa.
        cenaHoldRef.current = true
        setCenaHeld(true)
        ui.setState((state) => ({
          cenaStageRequests: [...state.cenaStageRequests, { projectId, request: stage.request }],
        }))
        return
      }
      if (!isPreviewMessage(ev.data)) return
      // Heartbeat NÃO é log: alimenta o watchdog e não vai para o console.
      if (ev.data.kind === 'heartbeat') {
        lastHeartbeatRef.current = Date.now()
        setPreviewStalled((stalled) => (stalled ? false : stalled))
        return
      }
      pushLog(ev.data)
      if (
        (ev.data.kind === 'runtimeError' || ev.data.kind === 'unhandledRejection') &&
        // O iframe guarda a mesma janela entre um `srcDoc` e outro: o erro que o documento
        // ANTERIOR mandou (num laço de jogo, um por quadro) ainda chega depois da troca e
        // marcaria o jogo novo com a linha velha. Só conta o que nasceu depois da troca.
        ev.data.timestamp >= docStartedAtRef.current
      ) {
        const text = ev.data.parts.join(' ').slice(0, 2_000)
        const at = previewErrorLocation(ev.data)
        // O PRIMEIRO erro manda: num laço de jogo o mesmo erro repete a cada quadro.
        setGameError((current) => current ?? { text, line: at?.line, column: at?.column })
      }
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [
    pushLog,
    scheduleStorageFlush,
    shell,
    ui,
    explorador,
    cenaHighlight,
    swapReceive,
    swapAdiantar,
    cenaLiveReceive,
  ])

  // Descarrega o estado salvo pendente quando a aba/IDE fecha — a última jogada
  // antes de um F5 não pode se perder na janela do throttle. (O unmount/troca de
  // projeto é coberto pela limpeza do efeito de hidratação acima.)
  useEffect(() => {
    const flush = () => processStorageNow()
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [processStorageNow])

  // Rodar / Parar / Atualizar moram FORA da prévia desde o redesenho do clássico (11/2026): na
  // barra de cima (`ProRunControls`) e no cabeçalho do palco (`ClassicStage`). A prévia publica
  // a fase e as ações no `proRun` da instância, como as prévias do Pro. As ações leem os
  // handlers do render mais recente pelo ref (eles fecham sobre o estado do momento).
  const proRun = useProRunApi()
  const observer = execution.editingAccess === 'observer'
  const handlersRef = useRef({ toggle: handleTogglePreviewRunning, refresh: handleRefresh })
  handlersRef.current = { toggle: handleTogglePreviewRunning, refresh: handleRefresh }
  const runningRef = useRef(previewRunning)
  runningRef.current = previewRunning
  const runActions = useMemo<ProRunActions>(
    () => ({
      run: () =>
        runningRef.current ? handlersRef.current.refresh() : handlersRef.current.toggle(),
      stop: () => {
        preparation.cancel()
        setPreparationError(null)
        if (runningRef.current) handlersRef.current.toggle()
      },
      reload: () => handlersRef.current.refresh(),
    }),
    [preparation],
  )
  const gameErrorHint = gameError ? (glossErrorMessage(gameError.text) ?? undefined) : undefined
  const runState = useMemo<ProRunState>(() => {
    if (preparingRun)
      return {
        phase: 'preparing',
        canRun: false,
        canStop: !observer,
        detail: 'Guardando o projeto…',
      }
    if (preparationError)
      return { phase: 'error', canRun: !observer, canStop: !observer, error: preparationError }
    if (!previewRunning || !currentProjectHasRun)
      return { phase: 'idle', canRun: !observer, canStop: false }
    if (extensionRuntimeFailed || courseModelError)
      return {
        phase: 'error',
        canRun: !observer,
        canStop: !observer,
        error: courseModelError ?? undefined,
      }
    if (gameError)
      return {
        phase: 'error',
        canRun: !observer,
        canStop: !observer,
        error: gameError.text,
        errorKind: 'runtime',
        errorHint: gameErrorHint,
        errorAt:
          gameError.line !== undefined
            ? { file: 'script.js', line: gameError.line, column: gameError.column }
            : undefined,
      }
    if (!documentResourcesReady)
      return { phase: 'preparing', step: { index: 1, total: 1 }, canRun: false, canStop: !observer }
    if (cenaHeld) return { phase: 'running', held: true, canRun: !observer, canStop: false }
    return { phase: 'running', canRun: !observer, canStop: !observer }
  }, [
    cenaHeld,
    preparingRun,
    preparationError,
    previewRunning,
    observer,
    extensionRuntimeFailed,
    courseModelError,
    currentProjectHasRun,
    documentResourcesReady,
    gameError,
    gameErrorHint,
  ])
  useEffect(() => {
    proRun.getState().publish(runState, runActions)
  }, [proRun, runState, runActions])
  useEffect(() => () => proRun.getState().publish(null, null), [proRun])

  // Um documento novo é um jogo novo: o erro do anterior (e o sinal no bloco) sai. `doc` carrega
  // o nonce do render, então Rodar, Rodar de novo e cada edição contam.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `doc` é só o GATILHO
  useLayoutEffect(() => {
    // Na mesma passada em que o `srcdoc` novo entra no DOM, antes de o documento novo rodar.
    docStartedAtRef.current = Date.now()
  }, [doc])
  // biome-ignore lint/correctness/useExhaustiveDependencies: `doc` é só o GATILHO
  useEffect(() => {
    setGameError(null)
    // E o bloco aceso do documento anterior apaga (o novo avisa o que rodar).
    if (cenaHighlight.getState().cenaRunningLines.length)
      cenaHighlight.setState({ cenaRunningLines: [] })
  }, [doc])
  useEffect(() => () => cenaHighlight.setState({ cenaRunningLines: [] }), [cenaHighlight])
  // O sinal vermelho no bloco que parou: o editor de blocos acha o bloco pela linha.
  const t = useT()
  const highlight = useHighlightStoreApi()
  useEffect(() => {
    if (!gameError || gameError.line === undefined) {
      if (highlight.getState().runtimeMark?.file === 'script.js')
        highlight.getState().setRuntimeMark(null)
      return
    }
    highlight.getState().setRuntimeMark({
      file: 'script.js',
      line: gameError.line,
      column: gameError.column ?? null,
      message: [t('stage.errorMark'), gameErrorHint].filter(Boolean).join(' '),
    })
  }, [gameError, gameErrorHint, highlight, t])
  useEffect(() => () => highlight.getState().setRuntimeMark(null), [highlight])

  // O documento entrou no iframe: o `load` de um `srcdoc` direto, ou `sz-shell:loaded` da casca.
  const frameLoadedRef = useRef(() => {})
  frameLoadedRef.current = () => {
    if (frameDocumentRef.current === PAUSED_PREVIEW_DOC) recordDocumentAttempt(null)
    loadedGenerationRef.current = frameGenerationRef.current
    setLoadedSrcDoc(frameDocumentRef.current)
    frameGapStepRef.current = 0
    lastHeartbeatRef.current = Date.now()
    setPreviewStalled(false)
    iframeRef.current?.contentWindow?.postMessage({ type: 'sz:audio', muted: execution.muted }, '*')
    // Foca o jogo após um Play/Atualizar explícito, para que as setas do
    // teclado cheguem ao iframe sem o aluno precisar clicar no canvas. Só
    // após ação explícita (a flag não é setada em reload por edição).
    if (focusOnLoadRef.current) {
      focusOnLoadRef.current = false
      iframeRef.current?.focus()
    }
  }

  return (
    <div className="relative flex h-full flex-col bg-sz-bg">
      {frameAbsent ? (
        <div className="h-full w-full flex-1 bg-white" data-sz-preview-gap="" />
      ) : (
        <iframe
          key={frameGeneration}
          ref={iframeRef}
          title="Pré-visualização"
          src={shell ? shell.url : (isolatedUrl ?? undefined)}
          srcDoc={shell || isolatedUrl ? undefined : effectiveDoc}
          aria-busy={previewRunning && currentProjectHasRun && !documentResourcesReady}
          onLoad={(event) => {
            if (event.currentTarget !== iframeRef.current) return
            // Na casca, o `load` é o da página dela; o do jogo chega por `sz-shell:loaded`.
            if (!shell) frameLoadedRef.current()
          }}
          // `allow-pointer-lock` permite que a câmera FPS capture o mouse após um clique.
          // Mantemos o iframe sem `allow-same-origin` para preservar o isolamento do preview.
          // A casca (outro site, página fixa) não leva sandbox: o jogo DENTRO dela leva este mesmo.
          sandbox={shell ? undefined : 'allow-scripts allow-modals allow-pointer-lock'}
          // Libera a Fullscreen API DENTRO do iframe (blocos de "tela cheia"). Sem
          // isso requestFullscreen() é rejeitado silenciosamente. Não afeta o sandbox.
          // Só `allow` (o `allowFullScreen` booleano é redundante e gera warning no console).
          allow={CLASSIC_GAME_FRAME_ALLOW}
          className="h-full w-full flex-1 bg-white"
        />
      )}
      {swap.coberta && docIsLive && !frameAbsent && (
        <canvas
          ref={swap.pintar}
          data-sz-preview-troca=""
          className="pointer-events-none absolute"
        />
      )}
      {doc !== PAUSED_PREVIEW_DOC && requiresRemoteDocument && !isolatedUrl && (
        <p role="status" className="absolute inset-x-0 bottom-0 bg-sz-panel p-3 text-sm text-sz-fg">
          {!originAdapter
            ? 'O ambiente de execução desta sala ainda não está configurado.'
            : remoteDocument?.document === doc && remoteDocument.error
              ? remoteDocument.error
              : 'Preparando o jogo'}
        </p>
      )}
      {previewRunning && !courseModelsReady && extensionRuntimesReady && (
        <AvisoDaPrevia
          urgente={Boolean(courseModelError)}
          titulo={
            courseModelError ? 'Os modelos do jogo não carregaram' : 'Preparando os modelos do jogo'
          }
          texto={courseModelError || undefined}
          acoes={courseModelError ? [tentarDeNovo(() => setRenderNonce((n) => n + 1))] : undefined}
        />
      )}
      {previewRunning && extensionRuntimesLoading && (
        <AvisoDaPrevia titulo="Preparando o jogo" texto="Ele começa sozinho, num instante." />
      )}
      {extensionRuntimeFailed && (
        <AvisoDaPrevia
          urgente
          titulo="Não consegui carregar o motor do jogo"
          texto={
            extensionRuntimeState.error ??
            'O jogo precisa dele para rodar. Os seus blocos continuam aqui.'
          }
          acoes={[tentarDeNovo(() => setRuntimeAttempt((attempt) => attempt + 1))]}
        />
      )}
      {faisca && preparationError && !preparingRun && (
        <AvisoDaPrevia
          urgente
          titulo="Não deu para guardar o jogo"
          texto="Seus blocos continuam aqui. Tente guardar e rodar de novo."
          acoes={[tentarDeNovo(handleRefresh)]}
        />
      )}
      {touchInput && usesKeyboardControls && previewRunning && !previewPaused && (
        <VirtualGamepad onInput={sendVirtualGamepadInput} />
      )}
      {previewPaused && (
        <AvisoDaPrevia
          titulo="O jogo é grande demais para atualizar sozinho"
          texto={`Ele tem ${formatPreviewSize(previewInputChars)}. Atualize quando quiser ver o que mudou.`}
          acoes={[
            {
              rotulo: 'Atualizar agora',
              papel: 'denovo',
              onClick: () => setRenderLargePreviewForInput(previewBudgetInput),
            },
          ]}
        />
      )}
      {previewStalled && !previewPaused && (
        <AvisoDaPrevia
          urgente
          titulo="O jogo parece travado"
          texto={
            faisca || explorador
              ? 'Os seus blocos estão guardados.'
              : 'Pode ser uma repetição que não termina. Os seus blocos estão guardados.'
          }
          acoes={[
            // O mesmo Parar da barra: também cancela um Rodar que ainda está gravando.
            {
              rotulo: 'Parar',
              papel: 'tirar',
              icone: IconeParar,
              onClick: () => runActions.stop(),
            },
            {
              rotulo: 'Continuar esperando',
              papel: 'outro',
              icone: Clock,
              onClick: () => {
                lastHeartbeatRef.current = Date.now()
                setPreviewStalled(false)
              },
            },
          ]}
        />
      )}
    </div>
  )
}

const tentarDeNovo = (onClick: () => void) =>
  ({ rotulo: 'Tentar de novo', papel: 'denovo', onClick }) as const

const PAUSED_PREVIEW_DOC = '<!doctype html><html lang="pt-BR"><body></body></html>'

// Intervalo do throttle de persistência do estado salvo (guardar/ler).
const STORAGE_FLUSH_MS = 500

/** Sem batimento (um por segundo) há mais que isto, o jogo da vez é tratado como preso. */
const UNRESPONSIVE_AFTER_MS = 2500
/** Um documento novo que não carregou neste tempo está esperando um jogo preso. */
const SWAP_STUCK_AFTER_MS = 3000
/**
 * Depois do Parar com o jogo vivo, o documento em branco tem este tempo para entrar no iframe. Com
 * 800 ms, um jogo 3D pesado numa máquina carregada às vezes não soltava a tempo, e a troca deixava
 * um quadro preso; 2 s ainda deixam o Parar bem abaixo dos 5 s do critério da missão.
 */
const STOP_SWAP_AFTER_MS = 2000
/**
 * Sem sinal há mais que isto, o documento de antes conta como calado no pedido do novo: o
 * batimento é de 1 por segundo, e um documento vivo sempre falou dentro desta janela.
 */
const RESCUE_PREVIOUS_SILENT_MS = 1200
/** Quanto a casca em outro site tem para avisar que está pronta antes do recuo ao documento direto. */
const SHELL_READY_TIMEOUT_MS = 4000
/** Intervalos sem iframe na troca de um jogo preso; cada nova tentativa espera mais. */
const FRAME_GAPS_MS = [200, 1200, 3500] as const

/**
 * O documento do iframe enquanto o próximo ainda prepara os recursos: o que já estava (para não
 * piscar em branco), MENOS o que travou o iframe que acabou de ser trocado. Achado E4 da revisão
 * de 20/11: no Rodar de novo com o jogo preso, o iframe novo nasce depois do intervalo de 200 ms;
 * se os recursos do documento novo demoravam mais que isso, o iframe novo recebia o documento
 * preso e travava outra vez. Ali ele fica com a página em branco até o novo ficar pronto.
 */
export function heldPreviewDocument(input: {
  holding: boolean
  held: string
  stuck: string | null
  candidate: string
}): string {
  if (!input.holding) return input.candidate
  return input.held === input.stuck ? PAUSED_PREVIEW_DOC : input.held
}

// Cap de taxa de mensagens vindas do iframe (anti-flood). Janela de 1s e teto
// generoso: heartbeat (1/s) + escritas de jogo em laço cabem; só corta abuso.
const MESSAGE_RATE_WINDOW_MS = 1000
const MESSAGE_RATE_MAX_PER_WINDOW = 240

function formatPreviewSize(chars: number): string {
  if (chars >= 1_000_000) return `${(chars / 1_000_000).toFixed(1)} M caracteres`
  return `${Math.ceil(chars / 1_000)} mil caracteres`
}

// Casa o PRIMEIRO `<title>` (qualquer atributo, qualquer caixa, conteúdo em
// múltiplas linhas) — espelha o que `document.querySelector('title')` pegaria
// (primeiro em ordem de documento). `<title>` é elemento de TEXTO BRUTO no HTML:
// entidades são decodificadas, mas tags internas ficam literais — exatamente o
// que `textContent` devolveria.
// `<title>` ou `<title ...atributos>` (exige limite de tag real após o nome —
// não casa `<titlexyz>`, igual a `querySelector('title')`).
const TITLE_TAG_RE = /<title(?:\s[^>]*)?>([\s\S]*?)<\/title\s*>/i
// Pré-filtro barato e CASE-INSENSITIVE (`<TITLE>` é válido): só dispara o regex
// completo quando a abertura existe — evita rodar o casamento no HTML sem título.
const TITLE_OPEN_RE = /<title[\s>]/i

function decodeHtmlEntities(raw: string): string {
  // Sem entidades não há o que decodificar — evita até tocar no DOM.
  if (!raw.includes('&')) return raw
  if (typeof DOMParser === 'undefined') return raw
  // Decodifica via documento INERTE do DOMParser (sem browsing context): NÃO
  // executa script nem CARREGA subrecursos. Antes era `<textarea>.innerHTML = raw`
  // num nó VIVO do documento do EDITOR — um título forjado como
  // `</textarea><img src=x onerror=...>` quebrava o RCDATA do textarea e o <img>
  // disparava fetch/onerror na origem 1ª-parte do editor. Parsear só o fragmento
  // do título é barato e inerte (um <img> aqui não carrega nada).
  const doc = new DOMParser().parseFromString(`<title>${raw}</title>`, 'text/html')
  return doc.querySelector('title')?.textContent ?? raw
}

/**
 * Lê o conteúdo do `<title>` do HTML sem construir uma árvore de DOM completa.
 * Devolve o título com `trim`, ou `null` quando não há `<title>` (o chamador cai
 * no nome do projeto). Mesma saída de `querySelector('title')?.textContent?.trim()`,
 * porém sem o custo de parsear o documento inteiro só para uma tag. Exportada para
 * teste de paridade.
 */
export function extractDocumentTitle(html: string): string | null {
  // Pré-checagem barata: sem a abertura `<title` nem rodamos o regex completo
  // (caso comum de HTML sem `<title>`, onde o parser antigo montava o documento
  // todo à toa).
  if (!TITLE_OPEN_RE.test(html)) return null
  const match = TITLE_TAG_RE.exec(html)
  if (!match) return null
  const title = decodeHtmlEntities(match[1] ?? '').trim()
  return title ? title : null
}
