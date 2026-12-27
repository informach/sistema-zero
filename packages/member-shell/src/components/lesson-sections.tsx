'use client'

import { isSchoolTabletLessonEditor } from '@sistemazero/core/institutions'
import {
  isGalleryBlock,
  isInteractiveBlock,
  isLegacyMaterialLesson,
  type LearningBlockProgress,
  type LessonLearningProgress,
  type LessonObjectiveView,
  legacyLessonSections,
  lessonCompletionRequirements,
  lessonObjectiveView,
  mergeVideoCoverage,
  publicInteractiveBlock,
  readVideoCoverage,
  type SectionPendingItem,
  type SectionProgressView,
  type SectionProjectCheck,
  VIDEO_WATCH_THRESHOLD,
  videoCoverageAnswers,
  videoWatchedFraction,
} from '@sistemazero/core/learning'
import type { LiveSectionControl } from '@sistemazero/core/live'
import { Button } from '@sistemazero/ui/button'
import { desde, usePecasDoKids } from '@sistemazero/ui/kids'
import { Check, ExternalLink, List, Lock } from 'lucide-react'
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import { apiSend } from '../lib/api'
import { cn } from '../lib/cn'
import { useAnyActivityExpanded } from '../lib/lesson-activity-expansion'
import { LessonDraftSaveError, upToDateWorkspaceIds } from '../lib/lesson-draft-cloud'
import { lessonGalleryWorks } from '../lib/lesson-gallery-works'
import {
  ehEditorDeSecao,
  ehPreviaDeLivro,
  KIDS_LESSON_CONTENT_SIZE,
  partirSecao,
  resolveLessonSplit,
  SPLIT_DEFAULT_SIZE,
  SPLIT_HANDLE_WIDTH_PX,
  type SplitBlock,
} from '../lib/lesson-split'
import { LIVE_FOLLOW_SECTION_EVENT } from '../lib/live/journey'
import { contaPorAcertos, pendenciasEmAcertos } from '../lib/meta-do-quiz'
import { passosDaParte } from '../lib/passos-da-parte'
import { sessionFetch as fetch } from '../lib/session-fetch'
import type { LessonBlockView, LessonDetailView, MaterialsBlock } from '../lib/types'
import {
  isPlayableVideo,
  type LocalWatched,
  liveVideoPendingItems,
  videoGateFor,
} from '../lib/video-gate'
import { MaterialsBookPreview } from './ebook/materials-book-preview'
import { useLessonCopy } from './lesson-copy-context'
import { LessonGalleryDelivery } from './lesson-gallery-delivery'
import { LessonGalleryWorks } from './lesson-gallery-works'
import { InteractiveLessonBlock } from './lesson-interactive'
import {
  LessonPlayerProvider,
  type LessonVideoControls,
  useLessonPlayer,
} from './lesson-player-context'
import { useLessonPreview } from './lesson-preview-context'
import {
  AvisoDoEstudioOffline,
  BotaoAnterior,
  BotaoDeAjuda,
  BotaoProxima,
} from './lesson-section-nav'
import { LessonSectionStatus, textoDoItem } from './lesson-section-status'
import {
  LessonVideoFloatContext,
  LessonVideoFrame,
  LessonVideoToggleContext,
  type VideoFloatMode,
  type VideoFloatSlot,
  type VideoToggle,
} from './lesson-video-float'
import { LessonVideoGate, LessonVideoGateDone } from './lesson-video-gate'
import { LIVE_SECTION_COPY } from './live/live-section-copy'
import { VoiceInputButton } from './voice-input/voice-input-button'
import { ZappyOuvirButton } from './zappy-ouvir-button'

/**
 * A ligação entre os vídeos da parte e o `LessonSectionsContent` (vídeo flutuante e aviso "assista
 * primeiro"). Interna: o `BlockScope` amarra o id do bloco e entrega aos players o
 * `onVideoPlayingChange`/`registerVideoControls` do `LessonPlayerContext`.
 */
type LessonVideoBus = {
  setPlaying: (blockId: string, playing: boolean) => void
  setControls: (blockId: string, controls: LessonVideoControls | null) => void
  /** O quanto o player mediu (a tranca e a pílula de progresso, antes de o servidor confirmar). */
  setWatched: (blockId: string, revision: string, fraction: number) => void
  /** Onde o vídeo está agora: a pergunta da parte leva o minuto em que a dúvida apareceu. */
  setTime: (blockId: string, seconds: number) => void
  slotFor: (blockId: string) => VideoFloatSlot
}
const LessonVideoBusContext = createContext<LessonVideoBus | null>(null)

function dialogueText(content: unknown): string | null {
  return content !== null &&
    typeof content === 'object' &&
    'kind' in content &&
    content.kind === 'dialogue' &&
    'text' in content &&
    typeof content.text === 'string'
    ? content.text
    : null
}

export function useLessonLearning(lesson: LessonDetailView, viewerId: string | null) {
  const scope = `${viewerId}:${lesson.id}`
  const activeScope = useRef(scope)
  activeScope.current = scope
  const [updates, setUpdates] = useState<{
    scope: string
    values: Record<string, LearningBlockProgress>
  }>({ scope, values: {} })
  const progress = useMemo<LessonLearningProgress>(() => {
    const map = new Map((lesson.learningProgress?.blocks ?? []).map((p) => [p.blockId, p]))
    for (const p of Object.values(updates.scope === scope ? updates.values : {})) {
      const saved = map.get(p.blockId)
      if (
        (!saved || saved.updatedAt <= p.updatedAt) &&
        lesson.blocks.some((b) => b.id === p.blockId && b.blockRevision === p.revision)
      )
        map.set(p.blockId, p)
    }
    return { sectionId: lesson.learningProgress?.sectionId ?? null, blocks: [...map.values()] }
  }, [lesson.blocks, lesson.learningProgress, updates, scope])
  const onProgress = useCallback(
    (value: LearningBlockProgress) =>
      setUpdates((all) =>
        activeScope.current === scope
          ? {
              scope,
              values: { ...(all.scope === scope ? all.values : {}), [value.blockId]: value },
            }
          : all,
      ),
    [scope],
  )
  return { progress, onProgress }
}

/** Scopes video resume to this block and disables the old whole-lesson video auto-completion. */
function BlockScope({
  block,
  lesson,
  children,
}: {
  block: LessonBlockView
  lesson: LessonDetailView
  children: ReactNode
}) {
  const parent = useLessonPlayer()
  const bus = useContext(LessonVideoBusContext)
  const videoBus = block.kind === 'video' ? bus : null
  const saved = parent?.learningProgress?.blocks.find(
    (p) => p.blockId === block.id && p.revision === block.blockRevision,
  )
  const initial =
    saved?.positionSeconds ??
    (lesson.blocks.find((b) => b.kind === 'video')?.id === block.id ? lesson.positionSeconds : null)
  const seconds = useRef(initial ?? 0)
  const savedSeconds = useRef(initial ?? 0)
  const coverage = useRef(readVideoCoverage(saved?.answers ?? {}))
  const savedCoverage = useRef(JSON.stringify(saved?.answers ?? {}))
  const confirmedWatched = useRef(
    videoWatchedFraction(saved?.answers ?? {}) >= VIDEO_WATCH_THRESHOLD,
  )
  const [saveError, setSaveError] = useState(false)
  const required = parent?.videoWatchRequiredBlockIds?.includes(block.id) ?? false
  const savedAt = useRef(0)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const callback = useRef(parent?.onLearningProgress)
  callback.current = parent?.onLearningProgress
  const refresh = useRef(parent?.refreshAfterLearning)
  refresh.current = parent?.refreshAfterLearning
  const save = useCallback(
    (position: number) => {
      const rounded = Math.max(0, Math.floor(position))
      const answers = coverage.current ? videoCoverageAnswers(coverage.current) : {}
      const serialized = JSON.stringify(answers)
      if (
        block.kind !== 'video' ||
        !block.blockRevision ||
        (rounded === savedSeconds.current && serialized === savedCoverage.current)
      )
        return
      savedAt.current = Date.now()
      savedSeconds.current = rounded
      savedCoverage.current = serialized
      const body = {
        revision: block.blockRevision,
        answers,
        hintsUsed: 0,
        positionSeconds: rounded,
      }
      queue.current = queue.current.then(async () => {
        try {
          const response = await fetch(
            `/api/members/lessons/${encodeURIComponent(lesson.id)}/blocks/${encodeURIComponent(block.id)}/learning-progress`,
            {
              method: 'POST',
              headers: {
                'content-type': 'application/json',
                'x-sz-viewer': parent?.viewerId ?? '',
              },
              body: JSON.stringify(body),
              keepalive: true,
            },
          )
          if (!response.ok) throw new Error('Não foi possível salvar o vídeo.')
          const value: LearningBlockProgress = await response.json()
          callback.current?.(value)
          setSaveError(false)
          const reached = videoWatchedFraction(value.answers) >= VIDEO_WATCH_THRESHOLD
          if (required && reached && !confirmedWatched.current) refresh.current?.()
          confirmedWatched.current = reached
        } catch {
          savedSeconds.current = -1
          setSaveError(true)
        }
      })
    },
    [block.id, block.kind, block.blockRevision, lesson.id, parent?.viewerId, required],
  )
  useEffect(() => {
    const flush = () => save(seconds.current)
    const hide = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', hide)
      flush()
    }
  }, [save])
  if (!parent) return children
  const videoSlot = videoBus?.slotFor(block.id)
  return (
    <LessonPlayerProvider
      value={{
        ...parent,
        initialPositionSeconds: initial,
        materialAccessed:
          saved?.answers.materialAccess === 'opened' ||
          saved?.answers.materialAccess === 'downloaded',
        onMaterialAccess: parent.materialRequiredBlockIds?.includes(block.id)
          ? async (method) => {
              const value = await apiSend<LearningBlockProgress>(
                `/api/members/lessons/${encodeURIComponent(lesson.id)}/blocks/${encodeURIComponent(block.id)}/learning-progress`,
                'POST',
                {
                  revision: block.blockRevision,
                  answers: { materialAccess: method },
                  hintsUsed: 0,
                  positionSeconds: null,
                },
                { 'x-sz-viewer': parent.viewerId ?? '' },
              )
              callback.current?.(value)
              refresh.current?.()
            }
          : undefined,
        onVideoProgress: (position) => {
          parent.onLearnerActivity?.()
          seconds.current = position
          videoBus?.setTime(block.id, position)
          if (Date.now() - savedAt.current >= 10000) save(position)
        },
        onVideoFlush: (position) => {
          parent.onLearnerActivity?.()
          seconds.current = position
          videoBus?.setTime(block.id, position)
          save(position)
        },
        onVideoCoverage: (value) => {
          const before = coverage.current
            ? videoWatchedFraction(videoCoverageAnswers(coverage.current))
            : 0
          coverage.current = mergeVideoCoverage(
            ...(coverage.current ? [coverage.current] : []),
            value,
          )
          const fraction = videoWatchedFraction(videoCoverageAnswers(coverage.current))
          if (block.blockRevision) videoBus?.setWatched(block.id, block.blockRevision, fraction)
          if (
            (before < VIDEO_WATCH_THRESHOLD && fraction >= VIDEO_WATCH_THRESHOLD) ||
            Date.now() - savedAt.current >= 10000
          )
            save(seconds.current)
        },
        onVideoPlayingChange:
          videoBus || parent.onLearnerActivity
            ? (playing) => {
                if (playing) parent.onLearnerActivity?.()
                videoBus?.setPlaying(block.id, playing)
              }
            : undefined,
        // Libera os controles do jogo no fim. Pausar mantém o quadro de referência visível.
        onVideoEnded: videoSlot?.mode === 'floating' ? videoSlot.onMinimize : undefined,
        registerVideoControls: videoBus
          ? (controls) => videoBus.setControls(block.id, controls)
          : undefined,
      }}
    >
      {videoSlot ? (
        <LessonVideoFloatContext.Provider value={videoSlot}>
          {children}
        </LessonVideoFloatContext.Provider>
      ) : (
        children
      )}
      {/* O que falta para seguir (inclusive o vídeo) mora na faixa do rodapé da aula, na voz
          da criança. A linha "N% assistido · veja 95% para continuar" que ficava aqui repetia a
          faixa sem formatação e saiu a pedido dela (02/10/2026). O aviso de falha fica: ele
          pede uma ação que só existe aqui. */}
      {saveError && block.kind === 'video' && (
        <p role="alert" className="text-sm">
          Não foi possível salvar seu progresso.{' '}
          <button
            type="button"
            className="min-h-11 underline"
            onClick={() => save(seconds.current)}
          >
            Tentar de novo
          </button>
        </p>
      )}
    </LessonPlayerProvider>
  )
}

/** A pausa antes de repetir, uma vez, o registro da troca de parte que a rede derrubou. */
const NOVA_TENTATIVA_MS = 500

/** Chave do layout guardado. Mudou o `defaultSize` dos painéis? SUBA a versão. */
const SPLIT_LAYOUT_KEY = 'sz:lesson-split:v4'
const KIDS_SPLIT_LAYOUT_KEY = 'sz:kids:lesson-split:v5'

/** Measure on attachment, including content mounted after a deferred child. The
 * observer follows sidebar and viewport changes; SSR starts in the compact mode. */
function useLessonContentWidth(sectionId: string | undefined) {
  const [width, setWidth] = useState(0)
  const [handleWidth, setHandleWidth] = useState(SPLIT_HANDLE_WIDTH_PX)
  const remeasure = useRef<(() => void) | null>(null)
  const container = useCallback((element: HTMLDivElement | null) => {
    if (!element) return
    const measure = () => {
      setWidth(element.getBoundingClientRect().width)
      const handle = element.querySelector<HTMLElement>('[data-panel-resize-handle-id]')
      if (handle)
        setHandleWidth(Number.parseFloat(getComputedStyle(handle).width) || SPLIT_HANDLE_WIDTH_PX)
    }
    measure()
    remeasure.current = measure
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => {
      remeasure.current = null
      observer.disconnect()
    }
  }, [])
  // A parte com atividade é mais larga que a de texto, e o observador só avisa no quadro seguinte:
  // a parte nascia numa coluna só e se dividia à vista (uma piscada). Medida aqui, antes de pintar.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a troca de parte é o gatilho
  useLayoutEffect(() => remeasure.current?.(), [sectionId])
  return { container, width, handleWidth }
}

export interface LessonSectionsProps {
  lesson: LessonDetailView
  renderBlocks: (blocks: LessonBlockView[]) => ReactNode
  kids?: boolean
  /** Ver `LessonSectionsContent`: presente, o cabeçalho vira o `<h1>` da página. */
  lessonTitle?: string
  /**
   * Onde a criança está no percurso. Chamado na montagem e a cada troca de seção. O `sectionId`
   * (14/10/2026) é o que a sala ao vivo relata à professora.
   */
  onSectionChange?: (posicao: { index: number; total: number; sectionId: string }) => void
  /** Player de aula: chrome mínimo e navegação contínua; a prévia do admin não usa. */
  immersive?: boolean
  completionAction?: ReactNode
  completionMessage?: ReactNode
  /** Plano ou investigação junto das instruções, sem remontar o editor ao trocar de parte. */
  orientacaoDoProjeto?: ReactNode
  /** Apresentação da resposta usa a mesma ação real de avanço/conclusão, com suas travas. */
  renderFeedback?: (forwardAction: ReactNode) => ReactNode
  /**
   * Sala AO VIVO (14/10/2026): a transmissão (ou a gravação), FIXA no alto da coluna da esquerda e,
   * empilhado, fixa no alto da parte. Com uma atividade ampliada ela vira o flutuante (o mesmo do
   * vídeo da aula). Ausente: nada muda.
   */
  stage?: ReactNode
  stageLayout?: 'video' | 'compact'
  /**
   * Partes conduzidas pela professora: a navegação vai só entre as ABERTAS (voltar pode, pular para
   * a frente não) e mudar `currentId` leva a tela junto, com o aviso "A turma está na parte N".
   * Ausente ou `null`: a navegação de sempre.
   */
  sectionControl?: LiveSectionControl | null
}

export function LessonSections(props: LessonSectionsProps) {
  const player = useLessonPlayer()
  return <LessonSectionsContent key={`${player?.viewerId}:${props.lesson.id}`} {...props} />
}

function LessonSectionsContent({
  lesson,
  renderBlocks,
  kids = false,
  lessonTitle,
  onSectionChange,
  immersive = false,
  completionAction,
  completionMessage,
  renderFeedback,
  orientacaoDoProjeto,
  stage,
  stageLayout = 'video',
  sectionControl = null,
}: LessonSectionsProps) {
  const player = useLessonPlayer()
  const copy = useLessonCopy()
  const rehearsal = useLessonPreview()
  const preview = player === null
  /**
   * ⚠️⚠️ O rodapé FIXO diz à página quanto ele mede (`--sz-lesson-nav-height`, no `<html>`): com a
   * faixa "o que falta para seguir" ele cresceu (uma ou duas linhas, o "+N" aberto) e uma reserva
   * fixa de padding deixava o fim do último cartão para sempre sob o rodapé (review do lote 2).
   * Cada app reserva `calc(var(--sz-lesson-nav-height) + …)` no `<main>` da aula.
   */
  const rodapeRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const rodape = rodapeRef.current
    if (!immersive || !rodape || typeof ResizeObserver === 'undefined') return
    const raiz = document.documentElement
    const publicar = () =>
      raiz.style.setProperty(
        '--sz-lesson-nav-height',
        `${Math.ceil(rodape.getBoundingClientRect().height)}px`,
      )
    publicar()
    const observador = new ResizeObserver(publicar)
    // A rotação pode alterar apenas o preenchimento, sem mudar o conteúdo.
    observador.observe(rodape, { box: 'border-box' })
    return () => {
      observador.disconnect()
      raiz.style.removeProperty('--sz-lesson-nav-height')
    }
  }, [immersive])
  const sections = useMemo(
    () =>
      lesson.sections?.length &&
      !(lesson.legacyLayout && lesson.sections.length === 1 && !lesson.sections[0]?.completion)
        ? lesson.sections
        : legacyLessonSections(lesson.id, lesson.title, lesson.blocks),
    [lesson.id, lesson.title, lesson.sections, lesson.blocks, lesson.legacyLayout],
  )
  const [confirmedProgress, setConfirmedProgress] = useState<{
    source: LessonDetailView['sectionProgress']
    value: SectionProgressView
  } | null>(null)
  // A resposta já foi persistida pelo servidor. Uma nova leitura de props volta a ser
  // autoritativa; o recibo não atravessa perfil/aula (key do contêiner) nem revisão.
  const state =
    confirmedProgress !== null &&
    confirmedProgress.source === lesson.sectionProgress &&
    confirmedProgress.value.revision === lesson.sectionProgress?.revision
      ? confirmedProgress.value
      : lesson.sectionProgress
  // A equipe não tem progresso de aluno; os objetivos publicados continuam tendo
  // uma revisão autoritativa e podem ser conferidos como ensaio.
  const projectCheckRevision = state?.revision ?? lesson.structureRevision
  const currentProgressOwner = useRef({
    source: lesson.sectionProgress,
    revision: projectCheckRevision,
    sections,
    notify: player?.onSectionProgress,
  })
  useLayoutEffect(() => {
    currentProgressOwner.current = {
      source: lesson.sectionProgress,
      revision: projectCheckRevision,
      sections,
      notify: player?.onSectionProgress,
    }
  }, [lesson.sectionProgress, projectCheckRevision, sections, player?.onSectionProgress])
  // ⭐ Sala ao vivo (14/10/2026): quem abre as partes é a professora. Com o controle presente, a
  // trava é SÓ "a professora ainda não abriu" (a progressão por conclusão não vale no encontro);
  // sem ele, a régua de sempre.
  const controlled = sectionControl
  const locked = (id: string) =>
    controlled
      ? !controlled.openedIds.includes(id)
      : (!preview || rehearsal !== null) &&
        state?.sections.some((s) => s.id === id && s.status === 'locked') === true
  const controlledFallback = controlled
    ? (sections.find((s) => s.id === controlled.currentId)?.id ??
      sections.find((s) => controlled.openedIds.includes(s.id))?.id)
    : undefined
  const savedSection = lesson.learningProgress?.sectionId
  const linkedSection = useRef('')
  const [selected, setSelected] = useState(() =>
    controlled
      ? (controlledFallback ?? sections[0]?.id)
      : (sections.find((s) => s.id === savedSection && !locked(s.id))?.id ??
        state?.sections.find((s) => s.status === 'available')?.id ??
        sections[0]?.id),
  )
  const index = Math.max(
    0,
    sections.findIndex(
      (s) =>
        s.id ===
        (locked(selected ?? '')
          ? controlled
            ? controlledFallback
            : state?.sections.find((p) => p.status === 'available')?.id
          : selected),
    ),
  )
  const section = sections[index]
  // As trocas imediatas: a parte na tela, a última que o servidor confirmou e a que falta mandar.
  const parteNaTela = useRef(selected)
  const parteConfirmada = useRef(selected)
  const trocaPendente = useRef<string | null>(null)
  const enviandoTrocas = useRef<Promise<void> | null>(null)
  useEffect(() => {
    const hash = window.location.hash
    if (!hash.startsWith('#section=') || linkedSection.current === hash) return
    linkedSection.current = hash
    const target = hash.slice('#section='.length)
    if (
      sections.some((s) => s.id === target) &&
      ((preview && !rehearsal) ||
        !state?.sections.some((s) => s.id === target && s.status === 'locked'))
    ) {
      // Uma troca recusada depois disto volta para cá, e não para a parte da abertura.
      parteNaTela.current = target
      parteConfirmada.current = target
      setSelected(target)
    }
  }, [sections, state, preview, rehearsal])
  const [visited, setVisited] = useState<Set<string>>(
    () =>
      new Set(
        section
          ? [...section.blockIds, ...(section.workspaceBlockId ? [section.workspaceBlockId] : [])]
          : [],
      ),
  )
  const [error, setError] = useState('')
  // Nem todo erro de navegação é repetível: ver o 409 no `catch` do `navigate`.
  const [retryable, setRetryable] = useState(true)
  const [helpOpen, setHelpOpen] = useState(false)
  const helpPanel = useRef<HTMLFormElement>(null)
  useEffect(() => {
    const form = helpPanel.current
    if (!helpOpen || player?.creatorBand !== 'faisca' || !form) return
    // O microfone só entra depois que o navegador confirma o suporte. O texto
    // transcrito também aumenta a altura. Manter os controles à vista sem abrir o teclado.
    const mostrar = () => form.scrollIntoView({ block: 'nearest' })
    mostrar()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(mostrar)
    observer.observe(form)
    return () => observer.disconnect()
  }, [helpOpen, player?.creatorBand])
  const [help, setHelp] = useState('')
  const [helpStatus, setHelpStatus] = useState('')
  const [helpThreadId, setHelpThreadId] = useState<string | null>(null)
  // O pedido desenhado pelo app (`renderHelpForm`): o que aconteceu com o último envio.
  const [helpSent, setHelpSent] = useState<{ pending: boolean; threadId: string | null } | null>(
    null,
  )
  const [helpFailed, setHelpFailed] = useState(false)
  // O pedido tem texto que veio da fala (o botão "Falar"): a equipe vê o chip "falado".
  const [helpSpoken, setHelpSpoken] = useState(false)
  // A fala ainda vira texto: o "Enviar" espera (senão a limpeza do envio apagava o que chegasse).
  const [helpVoiceBusy, setHelpVoiceBusy] = useState(false)
  const helpRequest = useRef<{
    body: string
    sectionId: string
    id: string
    /** O minuto do vídeo da parte quando a pessoa enviou pela primeira vez (Lote 10). */
    videoSecond: number | null
  } | null>(null)
  const [sending, setSending] = useState(false)
  const requirements = lessonCompletionRequirements({
    ...lesson,
    learningProgress: player?.learningProgress ?? lesson.learningProgress,
  })
  const pending = requirements.filter((r) => !r.complete)
  const [destination, setDestination] = useState<string | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const indexMenu = useRef<HTMLDetailsElement>(null)
  const requirementsMenu = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    if (!destination) return
    const element =
      destination === 'heading'
        ? heading.current
        : document.getElementById(`lesson-block-${destination}`)
    element?.focus()
    element?.scrollIntoView({
      block: destination === 'heading' ? 'start' : 'center',
      behavior: 'instant',
    })
    setDestination(null)
  }, [destination])
  const navigationBusy = useRef(false)
  const lastNavigation = useRef<{ sectionId: string; blockId?: string } | null>(null)
  // Só a troca que espera a conta trava os botões (e diz o que está guardando).
  const [navigating, setNavigating] = useState<'jogo' | 'trabalho' | null>(null)
  const pecasDoKids = usePecasDoKids()
  // ⚠️ ANTES do return antecipado abaixo: hook chamado depois de um `return` roda
  // condicionalmente e desalinha a ordem dos hooks entre renders.
  const { container, width: contentWidth, handleWidth } = useLessonContentWidth(section?.id)
  const registrouAbertura = useRef(false)
  // Abrir a aula REGISTRA a parte em que a criança entrou. A navegação só grava em
  // TRANSIÇÃO, então quem abre e fica na primeira seção nunca criava linha — e é o
  // `updated_at` dela que alimenta o "continuar de onde parou" do card do curso.
  // Silencioso de propósito: isto é telemetria de retomada, e falhar aqui não pode
  // virar erro na cara da criança (a navegação de verdade, essa sim, avisa).
  // biome-ignore lint/correctness/useExhaustiveDependencies: montagem, uma vez só
  useEffect(() => {
    if (registrouAbertura.current || preview || !selected) return
    // A aula em preparação só exibe avisos. A seção provisória não aceita navegação
    // e não deve substituir a última parte estudada na retomada do curso.
    if (lesson.blocks.some((block) => block.kind === 'coming_soon')) return
    registrouAbertura.current = true
    void apiSend(
      `/api/members/lessons/${encodeURIComponent(lesson.id)}/navigation`,
      'POST',
      { sectionId: selected, opening: true },
      { 'x-sz-viewer': player?.viewerId ?? '' },
      { keepalive: true },
    ).catch(() => {})
  }, [])
  // A barra do topo mora FORA daqui (no player de cada app) e o índice é estado
  // DAQUI, que muda no CLIENTE ao avançar de seção — o `learningProgress.sectionId`
  // do servidor só se mexe num refresh, então a barra congelaria na seção de entrada.
  // ⚠️ O índice é DERIVADO (ele muda também quando a parte escolhida vem `locked` e
  // quando o servidor devolve um `sectionProgress` novo), por isso o aviso mora num
  // efeito e não dentro do `navigate()`, que perderia esses dois caminhos.
  // ⚠️ O callback vai num REF: quem passar uma função INLINE trocaria a identidade a
  // cada render do pai e, com ela nas deps, o efeito reentraria em laço (pai
  // setState → render → efeito → setState…). Nas deps ficam só os dois números.
  const avisarSecao = useRef(onSectionChange)
  avisarSecao.current = onSectionChange
  const totalSecoes = sections.length
  const secaoAtualId = section?.id ?? ''
  useEffect(() => {
    if (totalSecoes > 0)
      avisarSecao.current?.({ index, total: totalSecoes, sectionId: secaoAtualId })
  }, [index, totalSecoes, secaoAtualId])
  // ⭐ A professora abriu outra parte: a tela vai junto, com o aviso "A turma está na parte N".
  // Só a MUDANÇA do `currentId` leva a criança: quem voltou para rever uma parte fica nela até a
  // professora abrir a próxima. A troca é LOCAL e imediata (a navegação registrada no servidor vai
  // em tentativa, em silêncio): o encontro não espera a rede para mostrar a parte da turma.
  const parteDaTurma = controlled?.currentId ?? null
  const ultimaParteSeguida = useRef(parteDaTurma)
  const [avisoDaTurma, setAvisoDaTurma] = useState<{ numero: number; vez: number } | null>(null)
  // A tela vai para uma parte aberta: a navegação registrada vai em tentativa, a troca é local.
  const levarParaParte = useRef((_alvoId: string, _comAviso: boolean) => {})
  levarParaParte.current = (alvoId, comAviso) => {
    const alvo = sections.findIndex((s) => s.id === alvoId)
    const proxima = sections[alvo]
    if (!proxima) return
    if (!preview)
      void apiSend(
        `/api/members/lessons/${encodeURIComponent(lesson.id)}/navigation`,
        'POST',
        { sectionId: proxima.id },
        { 'x-sz-viewer': player?.viewerId ?? '' },
        { keepalive: true },
      ).catch(() => {})
    trocaPendente.current = null
    parteNaTela.current = proxima.id
    parteConfirmada.current = proxima.id
    setSelected(proxima.id)
    setHelpOpen(false)
    setVisited(
      (old) =>
        new Set([
          ...old,
          ...proxima.blockIds,
          ...(proxima.workspaceBlockId ? [proxima.workspaceBlockId] : []),
        ]),
    )
    setDestination('heading')
    if (comAviso) setAvisoDaTurma((antes) => ({ numero: alvo + 1, vez: (antes?.vez ?? 0) + 1 }))
  }
  // O gatilho é só a parte da turma mudar (o resto mora no ref).
  useEffect(() => {
    if (!parteDaTurma || parteDaTurma === ultimaParteSeguida.current) return
    ultimaParteSeguida.current = parteDaTurma
    levarParaParte.current(parteDaTurma, true)
  }, [parteDaTurma])
  // "Ir junto" (sala ao vivo, 23/10/2026): quem voltou para rever pede para seguir a turma. É o
  // mesmo movimento da troca acima, sem o aviso (foi a própria criança quem pediu). Chega por um
  // evento de janela para a aula memorizada não ganhar uma propriedade que mude a cada consulta.
  useEffect(() => {
    const seguir = (event: Event) => {
      const alvo = (event as CustomEvent<{ sectionId?: string }>).detail?.sectionId
      if (alvo && controlled?.openedIds.includes(alvo)) levarParaParte.current(alvo, false)
    }
    window.addEventListener(LIVE_FOLLOW_SECTION_EVENT, seguir)
    return () => window.removeEventListener(LIVE_FOLLOW_SECTION_EVENT, seguir)
  }, [controlled])
  useEffect(() => {
    if (!avisoDaTurma) return
    const timer = setTimeout(() => setAvisoDaTurma(null), 6000)
    return () => clearTimeout(timer)
  }, [avisoDaTurma])
  // ⭐⭐ O VÍDEO FLUTUANTE (03/10/2026). Com uma atividade ampliada, o vídeo da parte sai de
  // baixo dela: tocando, flutua por cima; parado, fica escondido, e o interruptor "Vídeo" da
  // barra da atividade o liga (`LessonVideoToggleContext`). Os players avisam "tocando/parado"
  // e entregam o play pelo `LessonVideoBusContext`.
  const anyExpanded = useAnyActivityExpanded()
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null)
  const videoControls = useRef(new Map<string, LessonVideoControls>())
  const [floatChoice, setFloatChoice] = useState<VideoFloatMode>(null)
  // O PRIMEIRO vídeo da parte COM player é o que acompanha a atividade (`isPlayableVideo`, a
  // mesma régua da tranca).
  const floatVideoId =
    section?.blockIds.find((id) => lesson.blocks.some((b) => b.id === id && isPlayableVideo(b))) ??
    null
  const playingNow = useRef(playingVideoId)
  playingNow.current = playingVideoId
  // Só a TRANSIÇÃO de ampliar decide: o vídeo que estava tocando flutua, o parado fica escondido.
  useEffect(() => {
    setFloatChoice(
      anyExpanded && floatVideoId
        ? playingNow.current === floatVideoId
          ? 'floating'
          : 'hidden'
        : null,
    )
  }, [anyExpanded, floatVideoId])
  // ⚠️ DERIVADO no render (full review de 03/10/2026): fechar a tela ampliada devolve o vídeo e
  // esconde o painel do conteúdo no MESMO render, sem um quadro de layout trocado embaixo da
  // devolução do foco. Sem player (prévia e ensaio do admin) nada flutua.
  // A sala ao vivo tem a TRANSMISSÃO no lugar do vídeo da parte: é ela que flutua (abaixo).
  const hasStage = stage !== undefined && stage !== null
  const compactStage = stageLayout === 'compact'
  const floatingStage = hasStage && !compactStage
  const floatMode: VideoFloatMode =
    player && anyExpanded && floatVideoId && !hasStage ? floatChoice : null
  // ⭐ A transmissão flutua sempre que uma atividade amplia (ela é ao vivo: não há "parada"); o
  // "Minimizar" e o interruptor a escondem e mostram. Vale também na prévia da professora (Admin),
  // que não tem player.
  const [stageChoice, setStageChoice] = useState<VideoFloatMode>(null)
  useEffect(() => {
    setStageChoice(floatingStage && anyExpanded ? 'floating' : null)
  }, [floatingStage, anyExpanded])
  const stageMode: VideoFloatMode = floatingStage && anyExpanded ? stageChoice : null
  const setVideoPlaying = useCallback((blockId: string, playing: boolean) => {
    setPlayingVideoId((current) => (playing ? blockId : current === blockId ? null : current))
  }, [])
  const setVideoControls = useCallback((blockId: string, controls: LessonVideoControls | null) => {
    if (controls) videoControls.current.set(blockId, controls)
    else videoControls.current.delete(blockId)
  }, [])
  // O quanto foi visto, medido pelo player. Só re-renderiza a aula a cada 5 pontos ou ao cruzar
  // os 95%: o player mede várias vezes por segundo.
  const [localWatched, setLocalWatched] = useState<LocalWatched>({})
  const setVideoWatched = useCallback((blockId: string, revision: string, fraction: number) => {
    setLocalWatched((all) => {
      const before = all[blockId]
      const was = before?.revision === revision ? before.fraction : 0
      const crossed = was < VIDEO_WATCH_THRESHOLD && fraction >= VIDEO_WATCH_THRESHOLD
      if (fraction <= was || (fraction - was < 0.05 && !crossed)) return all
      return { ...all, [blockId]: { revision, fraction } }
    })
  }, [])
  // Onde cada vídeo está (sem re-renderizar a aula): a pergunta da parte lê o mais recente.
  const videoTimes = useRef(new Map<string, { seconds: number; at: number }>())
  const setVideoTime = useCallback((blockId: string, seconds: number) => {
    if (Number.isFinite(seconds) && seconds >= 0)
      videoTimes.current.set(blockId, { seconds, at: Date.now() })
  }, [])
  const viewerId = player?.viewerId ?? null
  const videoBus = useMemo<LessonVideoBus>(
    () => ({
      setPlaying: setVideoPlaying,
      setControls: setVideoControls,
      setWatched: setVideoWatched,
      setTime: setVideoTime,
      slotFor: (blockId) => ({
        mode: blockId === floatVideoId ? floatMode : null,
        viewerId,
        onMinimize: () => setFloatChoice('hidden'),
      }),
    }),
    [
      setVideoPlaying,
      setVideoControls,
      setVideoWatched,
      setVideoTime,
      floatVideoId,
      floatMode,
      viewerId,
    ],
  )
  // O interruptor da barra da atividade ampliada. Ligar abre o vídeo e dá play (o que a pílula
  // fazia); desligar o esconde, e ele segue tocando embaixo, como o Minimizar.
  // Com as partes conduzidas é o encontro; sem elas, a gravação ocupa o lugar da transmissão.
  const aoVivo = sectionControl !== null
  const stageSlot = useMemo<VideoFloatSlot>(
    () => ({
      mode: stageMode,
      viewerId,
      label: aoVivo ? LIVE_SECTION_COPY.aoVivo : LIVE_SECTION_COPY.gravacao,
      onMinimize: () => setStageChoice('hidden'),
    }),
    [stageMode, viewerId, aoVivo],
  )
  const videoToggle = useMemo<VideoToggle | null>(
    () =>
      stageMode
        ? {
            on: stageMode === 'floating',
            label: aoVivo ? LIVE_SECTION_COPY.transmissao : LIVE_SECTION_COPY.gravacao,
            toggle: () => setStageChoice((mode) => (mode === 'floating' ? 'hidden' : 'floating')),
          }
        : floatMode && floatVideoId
          ? {
              on: floatMode === 'floating',
              toggle: () => {
                if (floatMode === 'floating') {
                  setFloatChoice('hidden')
                  return
                }
                setFloatChoice('floating')
                videoControls.current.get(floatVideoId)?.play()
              },
            }
          : null,
    [stageMode, floatMode, floatVideoId, aoVivo],
  )
  if (!section) return null
  const blockById = new Map(lesson.blocks.map((b) => [b.id, b]))
  // `gallery` é contexto da AULA (o mesmo Estúdio é bancada numa seção e entrega noutra), por
  // isso ele é calculado aqui e a régua só o consome.
  const paraSplit = (b: LessonBlockView): SplitBlock => ({
    id: b.id,
    kind: b.kind,
    content: b.content,
    gallery: isGalleryBlock(b.content),
  })
  // ⚠️ Os EDITORES são da aula inteira, não da parte: eles ficam montados o tempo todo (ver o
  // comentário no `Panel` da direita). As CENAS não entram aqui de propósito — cada uma tem
  // controlador próprio, rascunho em IndexedDB e uma batida de gravação de 1s, e mantê-las
  // vivas fora da parte pagaria esse custo pela aula inteira.
  const editores = lesson.blocks.filter((b) => ehEditorDeSecao(paraSplit(b)))
  const activeIds = new Set([
    ...section.blockIds,
    ...(section.workspaceBlockId ? [section.workspaceBlockId] : []),
  ])
  // A ordem de iteração de um Set é a de INSERÇÃO, então os blocos saem na ordem da parte.
  const ativos = [...activeIds]
    .map((id) => blockById.get(id))
    .filter((b): b is LessonBlockView => b !== undefined)
  // A régua mora em `lib/lesson-split` (pura, testada): ela decide quem mora em cada coluna,
  // se há o que dividir, se o lado a lado vale a pena NESTA largura e até onde cada painel
  // encolhe. A divisória só é interativa onde ela APARECE — ver o comentário no handle.
  const partida = partirSecao({
    blocks: ativos.map(paraSplit),
    // A ação da plataforma e o atalho da ferramenta moram no painel da ESQUERDA: uma parte
    // com eles tem conteúdo dos dois lados mesmo sem um bloco de texto. A transmissão também.
    extraContent: Boolean(
      section.completion?.platformAction || section.externalTool || floatingStage,
    ),
  })
  // ⭐ Na sala ao vivo a coluna da esquerda é da TRANSMISSÃO, em todas as partes: uma parte sem
  // atividade leva o conteúdo dela para a direita, e a transmissão não muda de lugar nem de tamanho
  // quando a professora abre a parte seguinte (pedido dela: nada de pulo ao trocar de parte).
  const semFerramenta = floatingStage && partida.toolIds.length === 0
  const contentIds = semFerramenta ? [] : partida.contentIds
  const toolIds = semFerramenta ? partida.contentIds : partida.toolIds
  const podeDividir =
    floatingStage || orientacaoDoProjeto ? toolIds.length > 0 : partida.podeDividir
  const { arrastavel, contentMinimum, toolMinimum } = resolveLessonSplit({
    contentWidth,
    handleWidth,
    hasWorkspace: podeDividir,
  })
  const editorIds = new Set(editores.map((b) => b.id))
  const cenasAtivas = toolIds.filter((id) => !editorIds.has(id))
  // Só a parte ativa controla o aviso, mesmo quando o editor continua montado entre partes.
  const videoGate = videoGateFor({
    blocks: ativos.map((b) => ({ ...paraSplit(b), blockRevision: b.blockRevision })),
    learningProgress: player?.learningProgress ?? lesson.learningProgress,
    localWatched,
    enabled: lesson.videoBeforeActivity === true && player !== null,
    sectionCompleted:
      lesson.completed ||
      state?.sections.some((s) => s.id === section.id && s.status === 'completed') === true,
  })
  // "Ver o vídeo" do aviso: leva o foco ao vídeo e tenta dar play (o
  // navegador pode recusar; aí a criança aperta).
  const watchVideo = (videoBlockId: string) => {
    setDestination(videoBlockId)
    videoControls.current.get(videoBlockId)?.play()
  }
  // A tela vai para a parte. Vale para a ida e para a volta de uma troca que o servidor recusou.
  function mostrarParte(next: (typeof sections)[number], blockId?: string) {
    parteNaTela.current = next.id
    setSelected(next.id)
    setHelpOpen(false)
    setHelp('')
    setHelpSpoken(false)
    setHelpStatus('')
    setHelpThreadId(null)
    setVisited(
      (old) =>
        new Set([
          ...old,
          ...next.blockIds,
          ...(next.workspaceBlockId ? [next.workspaceBlockId] : []),
        ]),
    )
    if (indexMenu.current) indexMenu.current.open = false
    if (requirementsMenu.current) requirementsMenu.current.open = false
    setDestination(blockId && blockId !== next.id ? blockId : 'heading')
  }
  function registrarParte(sectionId: string, confirm: readonly string[]) {
    const send = () =>
      apiSend(
        `/api/members/lessons/${encodeURIComponent(lesson.id)}/navigation`,
        'POST',
        { sectionId },
        { 'x-sz-viewer': player?.viewerId ?? '' },
        // `keepalive`: trocar de seção e fechar a aba é comum, e sem isso o
        // navegador cancela o pedido no unload.
        { keepalive: true },
      )
    return player?.lessonDrafts
      ? player.lessonDrafts.withSavedDrafts(
          lesson.id,
          send,
          confirm.length > 0 ? { confirm } : { background: true },
        )
      : send()
  }
  function avisarErroDaTroca(e: unknown) {
    // Trocar de perfil no meio da aula devolve 409 VIEWER_CHANGED: aqui repetir
    // NUNCA funciona, então quem fala é o servidor e o botão some. Sem isto a
    // criança lê "tente novamente" para um erro que só passa reabrindo a aula.
    if (e instanceof LessonDraftSaveError) {
      setError(e.viewerChanged ? copy.secoes.perfilMudou : e.message)
      // Página desatualizada: repetir daria o mesmo erro; o "Atualizar" do editor resolve.
      setRetryable(!e.viewerChanged && !e.outdated)
    } else if ((e as { code?: string } | null)?.code === 'VIEWER_CHANGED') {
      setError((e as { message?: string }).message ?? copy.secoes.perfilMudou)
      setRetryable(false)
    } else if ((e as { code?: string } | null)?.code === 'SECTION_LOCKED') {
      // A parte de agora ainda pede algo (o projeto mudou depois do envio, por exemplo): a
      // leitura nova traz o motivo para a faixa do rodapé.
      setError(copy.secoes.confiraAntes)
      setRetryable(false)
      player?.refreshAfterLearning?.()
    } else {
      setError(copy.secoes.erroAoAbrir)
      setRetryable(true)
    }
  }
  /**
   * Manda ao servidor as partes que a tela já abriu, uma por vez. Com vários toques seguidos só a
   * última importa: o servidor fecha as anteriores ao registrá-la. Recusada, a tela volta para a
   * última parte confirmada, com o aviso (a menos que a pessoa já tenha saído da recusada).
   */
  async function enviarTrocas() {
    while (trocaPendente.current) {
      const sectionId = trocaPendente.current
      trocaPendente.current = null
      try {
        await registrarParte(sectionId, []).catch(async (e: unknown) => {
          // Recusa do servidor (4xx) não muda repetindo. Rede ou servidor fora por um instante:
          // tenta mais uma vez, calado, antes de tirar a pessoa da parte.
          const status = (e as { status?: number } | null)?.status ?? 0
          if ((status >= 400 && status < 500) || trocaPendente.current) throw e
          await new Promise((resolve) => setTimeout(resolve, NOVA_TENTATIVA_MS))
          if (trocaPendente.current) throw e
          await registrarParte(sectionId, [])
        })
        parteConfirmada.current = sectionId
      } catch (e) {
        // Com uma ida esperando a conta (`navigationBusy`), quem decide é ela, que é mais nova.
        if (trocaPendente.current || navigationBusy.current || parteNaTela.current !== sectionId)
          continue
        const anterior = sections.find((s) => s.id === parteConfirmada.current)
        if (anterior) mostrarParte(anterior)
        avisarErroDaTroca(e)
      }
    }
  }
  /**
   * ⭐ Trocar de parte é IMEDIATO (24/12/2026): o botão só abre quando o servidor já liberou a
   * parte, então a tela troca no toque e o registro vai atrás. A única espera é a da parte com
   * "envio em dia" que esta ida fecha: a edição dela precisa chegar à conta antes do pedido
   * (inclusive o que ainda está no debounce do editor). Voltar não fecha parte nenhuma.
   */
  async function navigate(target: number, blockId?: string) {
    const next = sections[target]
    if (!next || locked(next.id) || navigationBusy.current) return
    lastNavigation.current = { sectionId: next.id, blockId }
    setError('')
    const confirm = preview
      ? []
      : player?.lessonDrafts
        ? upToDateWorkspaceIds(
            sections,
            sections.findIndex((s) => s.id === section?.id),
            target,
          )
        : []
    if (confirm.length === 0) {
      mostrarParte(next, blockId)
      if (preview) return
      trocaPendente.current = next.id
      if (enviandoTrocas.current) return
      const envio = enviarTrocas().finally(() => {
        enviandoTrocas.current = null
      })
      enviandoTrocas.current = envio
      return
    }
    navigationBusy.current = true
    setNavigating(confirm.some((id) => blockById.get(id)?.kind === 'studio') ? 'jogo' : 'trabalho')
    try {
      // A troca de antes ainda pode estar a caminho: esta é a mais nova e chega por último.
      if (enviandoTrocas.current) await enviandoTrocas.current
      await registrarParte(next.id, confirm)
      parteConfirmada.current = next.id
      mostrarParte(next, blockId)
    } catch (e) {
      // A troca de antes foi recusada durante a espera: a tela não fica numa parte sem registro.
      if (parteNaTela.current !== parteConfirmada.current) {
        const anterior = sections.find((s) => s.id === parteConfirmada.current)
        if (anterior) mostrarParte(anterior)
      }
      avisarErroDaTroca(e)
    } finally {
      navigationBusy.current = false
      setNavigating(null)
    }
  }
  async function sendHelp(texto = help) {
    const body = texto.trim()
    if (!section || !body || sending || helpVoiceBusy) return
    if (helpRequest.current?.body !== body || helpRequest.current?.sectionId !== section.id) {
      // O minuto entra junto com o id do pedido: tentar de novo manda o MESMO minuto (o servidor
      // compara o pedido inteiro na repetição).
      const times = section.blockIds
        .map((id) => videoTimes.current.get(id))
        .filter((time): time is { seconds: number; at: number } => time !== undefined)
        .sort((a, b) => b.at - a.at)
      helpRequest.current = {
        body,
        sectionId: section.id,
        id: crypto.randomUUID(),
        videoSecond: times[0] ? Math.min(86400, Math.floor(times[0].seconds)) : null,
      }
    }
    setSending(true)
    setHelpFailed(false)
    try {
      let threadId: string | null
      let pending = false
      if (player?.helpRouting) {
        // P1-14: o servidor decide quem responde a partir da aula e da parte conferidas.
        const result = await apiSend<
          | { state: 'delivered'; conversationId: string }
          | { state: 'route_pending' }
          | { state: 'canceled' }
        >(
          '/api/members/help-requests',
          'POST',
          {
            operationId: helpRequest.current.id,
            purpose: 'activity_help',
            origin: player.helpOrigin ?? {
              kind: 'lesson_section',
              lessonId: lesson.id,
              sectionId: section.id,
            },
            body,
            ...(helpSpoken ? { spoken: true } : {}),
          },
          { 'x-sz-viewer': player.viewerId ?? '' },
        )
        threadId = result.state === 'delivered' ? result.conversationId : null
        pending = result.state === 'route_pending'
        if (pending)
          setHelpStatus(
            'Sua pergunta ficou guardada e ainda não foi enviada para ninguém. Um adulto da sua família consegue ver. Ela aparece nos seus recados.',
          )
      } else {
        // O minuto do vídeo desta parte que a pessoa viu por último (a triagem agrupa por ele).
        const videoSecond = helpRequest.current.videoSecond
        const result = await apiSend<{ threadId: string }>(
          `/api/members/lessons/${encodeURIComponent(lesson.id)}/section-help`,
          'POST',
          {
            sectionId: section.id,
            body,
            requestId: helpRequest.current.id,
            ...(helpSpoken ? { spoken: true } : {}),
            ...(videoSecond !== null ? { videoSecond } : {}),
          },
          { 'x-sz-viewer': player?.viewerId ?? '' },
        )
        threadId = result.threadId
      }
      setHelp('')
      setHelpSpoken(false)
      if (!pending)
        setHelpStatus(
          `Pedido enviado. A resposta aparecerá ${player?.helpThread?.label ?? 'nos seus recados'}.`,
        )
      setHelpThreadId(threadId)
      helpRequest.current = null
      if (player?.renderHelpForm) setHelpSent({ pending, threadId })
      else setHelpOpen(false)
    } catch {
      setHelpFailed(true)
      setHelpStatus('Não foi possível enviar. Seu texto continua aqui para tentar novamente.')
    } finally {
      setSending(false)
    }
  }
  const render = (block: LessonBlockView) => {
    const requirement = requirements.find((r) => r.blockId === block.id)
    return (
      <div
        key={`${block.id}:${block.blockRevision ?? ''}`}
        id={`lesson-block-${block.id}`}
        tabIndex={-1}
        // `sz-lesson-block`: gancho ESTÁVEL do tema do kids (cada bloco vira um cartão
        // lá). Sem regra aqui: os dois hosts carregam o tema canônico da aula.
        className="sz-lesson-block space-y-2 scroll-mt-6 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {player?.showActivityRequirement !== false && requirement && (
          // `sz-lesson-requirement` + `data-done`: ganchos do tema do kids (a concluída
          // vira verde com o ✓ lá). O texto é o mesmo nos dois apps.
          <p
            className="sz-lesson-requirement text-sm font-medium text-muted-foreground"
            data-done={requirement.complete || undefined}
          >
            {requirement.complete ? 'Atividade concluída' : 'Atividade obrigatória'}
          </p>
        )}
        <BlockScope block={block} lesson={lesson}>
          {isGalleryBlock(block.content) && player?.deliveryUnavailable?.gallery ? (
            <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
              {player.deliveryUnavailable.gallery}
            </p>
          ) : player?.editorUnavailable && isSchoolTabletLessonEditor(block) ? (
            <p
              className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground"
              data-editor-unavailable
            >
              {player.editorUnavailable}
            </p>
          ) : isGalleryBlock(block.content) && player?.lessonGallery ? (
            // D3: na escola (tablet e casa do perfil que veio dela), os trabalhos desta aula.
            <LessonGalleryWorks
              block={block}
              tool={block.content.kind}
              config={block.content.gallery}
              works={lessonGalleryWorks(lesson, block.content.kind)}
            />
          ) : isGalleryBlock(block.content) ? (
            <LessonGalleryDelivery
              block={block}
              tool={block.content.kind}
              config={block.content.gallery}
            />
          ) : block.kind === 'interactive' && preview && !isInteractiveBlock(block.content) ? (
            <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
              Complete a descoberta interativa para experimentar a prévia.
            </p>
          ) : block.kind === 'interactive' && preview && isInteractiveBlock(block.content) ? (
            /**
             * ⚠️⚠️ Na prévia o bloco é desenhado pela PROJEÇÃO PÚBLICA, a mesma do members, e o
             * rascunho vai junto por `previewContent` — é ele que liga o avaliador local.
             *
             * O conteúdo de autoria deixou de ser o que a criança recebe em 15/09/2026: a previsão
             * e a pergunta da cena chegam pelos RESOLVEDORES, e não pelos campos crus do bloco.
             * Desenhando o rascunho, a prévia mostrava ao professor uma tela sem as duas E o ensaio
             * ficava intransponível — o avaliador é o de PRODUÇÃO e cobrava a resposta de uma
             * pergunta que a tela não tinha desenhado.
             */
            <InteractiveLessonBlock
              block={{ ...block, content: publicInteractiveBlock(block.content) }}
              previewContent={block.content}
            />
          ) : block.kind === 'interactive' ? (
            <InteractiveLessonBlock
              block={block}
              waitForVideo={
                videoGate.locked &&
                videoGate.watchedFraction === 0 &&
                playingVideoId !== videoGate.videoBlockId &&
                cenasAtivas.includes(block.id)
              }
            />
          ) : (
            renderBlocks([block])
          )}
        </BlockScope>
      </div>
    )
  }
  // O índice visível é usado apenas fora do player imersivo (ensaio do admin).
  // No player real, os controles anterior/próxima conduzem pelas seções.
  // `h1` na página de aula (o player não renderiza mais o dele), `h2` no ensaio do
  // admin, onde o título da aula já está em volta.
  const Heading = lessonTitle ? 'h1' : 'h2'
  // `shrink-0` nos DOIS apps: o índice divide a linha com o título em qualquer um
  // desde 18/09/2026, e sem ele o botão era espremido no adulto (o `kids &&` que
  // estava aqui sobrou de quando só a criança tinha o índice no cabeçalho).
  const indiceDaAula = (
    <details ref={indexMenu} className="relative shrink-0">
      {/* ⚠️ No estreito fica só o ícone. O texto comia ~108px da MESMA linha do
          título, e medido nos 392 pares reais de aula × seção isso custava 5,3
          linhas de cabeçalho num celular de 390px; sem ele (e sem o cartão) são
          3,2. O nome acessível não muda: quem lê a tela continua ouvindo o
          `copy.secoes.indice` ("Índice da aula" no adulto, "Partes da aula" no Kids). */}
      <summary
        aria-label={copy.secoes.indice}
        className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
      >
        <List className="size-4" />
        <span className="sr-only sm:not-sr-only">{copy.secoes.indice}</span>
      </summary>
      <nav
        aria-label={copy.secoes.lista}
        className="absolute right-0 z-30 mt-2 max-h-96 w-72 max-w-[85vw] overflow-y-auto rounded-xl border border-border bg-card p-2 shadow-lg"
      >
        {sections.map((s, i) => (
          <button
            key={s.id}
            type="button"
            disabled={navigating !== null || locked(s.id)}
            aria-current={s.id === section.id ? 'step' : undefined}
            onClick={() => navigate(i)}
            className={cn(
              'flex min-h-12 w-full gap-3 rounded-lg px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-ring',
              s.id === section.id ? 'bg-primary/10 text-primary' : 'hover:bg-muted',
            )}
          >
            <span className="tabular-nums">
              {locked(s.id) ? (
                <Lock className="size-4" aria-label="Bloqueada" />
              ) : state?.sections.find((p) => p.id === s.id)?.status === 'completed' ? (
                <Check className="size-4" aria-label="Concluída" />
              ) : (
                `${i + 1}.`
              )}
            </span>
            <span>
              {s.title}
              {locked(s.id) ? (
                <span className="mt-1 block text-xs text-muted-foreground">
                  {controlled
                    ? LIVE_SECTION_COPY.esperaAProfessora
                    : 'Abre após concluir a anterior'}
                </span>
              ) : (
                pending.some((r) => r.sectionId === s.id) && (
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {copy.secoes.pendente}
                  </span>
                )
              )}
            </span>
          </button>
        ))}
      </nav>
    </details>
  )
  const ajudaFaisca = player?.creatorBand === 'faisca'
  const perguntaAjuda = ajudaFaisca ? 'Onde você precisa de ajuda?' : copy.secoes.duvida
  const appHelpForm = player?.renderHelpForm
  const helpForm = !helpOpen ? null : appHelpForm ? (
    appHelpForm({
      text: help,
      setText: (next) => {
        setHelp(next)
        if (!next.trim()) setHelpSpoken(false)
      },
      markSpoken: () => setHelpSpoken(true),
      send: (body) => void sendHelp(body),
      close: () => {
        setHelpOpen(false)
        setHelpSent(null)
        setHelpFailed(false)
      },
      sending,
      failed: helpFailed,
      result: helpSent
        ? {
            pending: helpSent.pending,
            href: helpSent.threadId
              ? (player?.helpThread?.href(helpSent.threadId) ??
                `/recados/${encodeURIComponent(helpSent.threadId)}`)
              : null,
          }
        : null,
      part: index + 1,
      parts: sections.length,
      voice: player?.voiceInput === true,
      viewerId: player?.viewerId ?? null,
      context: `${lesson.title} · ${section.title}`,
    })
  ) : (
    <form
      ref={helpPanel}
      className={cn('space-y-3 rounded-xl border border-border bg-card p-4', immersive && 'mb-4')}
      onSubmit={(e) => {
        e.preventDefault()
        void sendHelp()
      }}
    >
      <div className="flex items-center gap-2">
        <label
          htmlFor={`section-help-${lesson.id}`}
          className={ajudaFaisca ? 'sz-display text-lg' : 'block font-medium'}
        >
          {perguntaAjuda}
        </label>
        {ajudaFaisca && !helpVoiceBusy ? (
          <ZappyOuvirButton compacto textos={[perguntaAjuda]} rotulo="Ouvir a pergunta" />
        ) : null}
      </div>
      <textarea
        id={`section-help-${lesson.id}`}
        value={help}
        onChange={(e) => {
          setHelp(e.target.value)
          if (!e.target.value.trim()) setHelpSpoken(false)
        }}
        maxLength={8000}
        rows={3}
        className="w-full rounded-lg border border-border bg-background p-3"
      />
      {player?.voiceInput ? (
        <VoiceInputButton
          teamMessage
          viewerId={player.viewerId}
          context={section ? `${lesson.title} · ${section.title}` : lesson.title}
          value={help}
          maxLength={8000}
          onChange={setHelp}
          onSpoken={() => setHelpSpoken(true)}
          onBusyChange={setHelpVoiceBusy}
          textareaId={`section-help-${lesson.id}`}
          destaque={ajudaFaisca}
          disabled={sending}
        />
      ) : null}
      <Button type="submit" disabled={sending || helpVoiceBusy || !help.trim()}>
        {sending ? 'Enviando…' : copy.secoes.enviarAjuda}
      </Button>
    </form>
  )
  const helpNotice =
    helpStatus && !appHelpForm ? (
      <p role="status" className="text-sm">
        {helpStatus}
        {helpThreadId && (
          <a
            className="ml-2 underline"
            href={
              player?.helpThread?.href(helpThreadId) ??
              `/recados/${encodeURIComponent(helpThreadId)}`
            }
          >
            Ver conversa
          </a>
        )}
      </p>
    ) : null
  const navigationError = error ? (
    <p role="alert" className="text-sm text-destructive">
      {error}{' '}
      {retryable && (
        <button
          type="button"
          className="underline"
          onClick={() => {
            const retry = lastNavigation.current
            if (retry)
              void navigate(
                sections.findIndex((s) => s.id === retry.sectionId),
                retry.blockId,
              )
          }}
        >
          Tentar de novo
        </button>
      )}
    </p>
  ) : null
  const previousButton = (
    <BotaoAnterior
      parado={index === 0 || navigating !== null}
      onClick={() => navigate(index - 1)}
    />
  )
  // Na sala ao vivo o pedido de ajuda é o da barra da chamada (a professora vê na hora): dois
  // botões de ajuda na mesma tela confundiam. O app sem Recados (`helpRequests: false`, o Escola)
  // não oferece o pedido: a resposta não teria onde aparecer.
  const offersHelp = !preview && !controlled && player?.helpRequests !== false
  const helpButton = offersHelp ? (
    <BotaoDeAjuda
      faixa={player?.creatorBand}
      aberta={helpOpen}
      onClick={() => setHelpOpen((open) => !open)}
    />
  ) : null
  /**
   * A faixa do rodapé: os itens tipados da parte ATUAL (`pendingItems`, do members), o estado
   * "pronto" quando ela fechou e, sem itens (aula legada, conta de equipe), a razão de o "Concluir
   * aula" estar travado que o player passa em `completionMessage`. No ensaio (`preview`) as
   * mensagens de autoria saem inteiras.
   */
  /**
   * ⚠️ A barra "O que falta para concluir" (adulto e ensaio) lia a `action` do
   * `SECTION_GATE_INCOMPLETE`, que junta as frases CRUAS de `pending`: a mensagem de autoria chegava
   * ao aluno adulto por ali (full review de 30/09). Os itens tipados passam pela troca da faixa.
   */
  const acaoDoRequisito = (r: { sectionId: string | null; action: string; reason: string }) => {
    if (r.reason !== 'SECTION_GATE_INCOMPLETE') return r.action
    const itens = state?.sections.find((s) => s.id === r.sectionId)?.pendingItems
    return itens?.length
      ? itens.map((item) => textoDoItem(item, preview, copy)).join(' · ')
      : r.action
  }
  const secaoAtual = state?.sections.find((s) => s.id === section.id)
  const secaoAtualPronta = secaoAtual?.status === 'completed'
  const esperaAProfessoraAgora =
    controlled !== null && index < sections.length - 1 && locked(sections[index + 1]?.id ?? '')
  const pendencias = liveVideoPendingItems({
    items: secaoAtual?.pendingItems ?? [],
    videos: lesson.blocks.filter(
      (b) => b.kind === 'video' && section.completion?.blockIds.includes(b.id) === true,
    ),
    learningProgress: player?.learningProgress ?? lesson.learningProgress,
    localWatched,
  })
  const semPorcentagem = contaPorAcertos(player?.creatorBand)
  const naFaixa = <T extends SectionPendingItem>(itens: readonly T[]) =>
    semPorcentagem
      ? pendenciasEmAcertos(
          itens,
          lesson.blocks.filter((b) => section.blockIds.includes(b.id)),
        )
      : itens
  // Aula CONCLUÍDA: toda seção está fechada e o botão já diz "Aula concluída"; a faixa verde em
  // cada parte seria ruído (review do lote 2, B3).
  // Esperando a professora abrir a próxima parte, o "Pode seguir!" contradiria o botão travado:
  // quem explica é o "A professora abre já já" ao lado dele.
  const primeirasFaixas = player?.creatorBand === 'faisca' || player?.creatorBand === 'explorador'
  const statusDaSecao =
    lesson.completed || (esperaAProfessoraAgora && secaoAtualPronta) ? null : (
      <LessonSectionStatus
        items={naFaixa(pendencias)}
        passos={passosDaParte({
          steps: naFaixa(secaoAtual?.steps ?? []),
          blocks: lesson.blocks,
          learningProgress: player?.learningProgress ?? lesson.learningProgress,
          localWatched,
        })}
        comConta={!semPorcentagem}
        completed={secaoAtual?.status === 'completed'}
        fallback={index === sections.length - 1 ? completionMessage : undefined}
        preview={preview}
        className={immersive ? 'mx-auto w-full max-w-7xl' : undefined}
        ouvir={primeirasFaixas && player?.creatorZappyVoice === true}
        ultima={index === sections.length - 1}
      />
    )
  // No Kids, o que falta divide a linha com os botões.
  const statusNaLinha = immersive && pecasDoKids
  // A transmissão continua com a mesma divisão da sala ao vivo.
  const colunasKids = statusNaLinha && !floatingStage
  const chaveDaDivisao = colunasKids ? KIDS_SPLIT_LAYOUT_KEY : SPLIT_LAYOUT_KEY
  const tamanhoDaOrientacao = colunasKids ? KIDS_LESSON_CONTENT_SIZE : SPLIT_DEFAULT_SIZE
  // A próxima parte ainda não foi aberta pela professora: o botão fica travado E diz por quê.
  const esperaAProfessora = esperaAProfessoraAgora
  const esperaId = `${lesson.id}-espera-professora`
  const faixaDoEstudio =
    statusNaLinha && player?.creatorBand !== 'faisca' ? player?.creatorBand : null
  const blocosDoEstudio = ativos.filter((bloco) => bloco.kind === 'studio').map((bloco) => bloco.id)
  const nextButton = (
    <BotaoProxima
      rotulo={copy.secoes.proxima}
      guardando={
        navigating === null
          ? null
          : navigating === 'jogo' && !(faixaDoEstudio && desde(faixaDoEstudio, 'arquiteto'))
            ? copy.secoes.guardandoJogo
            : copy.secoes.guardandoTrabalho
      }
      parado={
        index === sections.length - 1 ||
        navigating !== null ||
        locked(sections[index + 1]?.id ?? '')
      }
      descritoPor={esperaAProfessora ? esperaId : undefined}
      onClick={() => navigate(index + 1)}
    />
  )
  const avisoDeEspera = esperaAProfessora ? (
    <span id={esperaId} className="sz-lesson-live-wait text-sm font-semibold text-muted-foreground">
      {LIVE_SECTION_COPY.esperaAProfessora}
    </span>
  ) : null
  const forwardAction =
    index === sections.length - 1 && completionAction ? completionAction : nextButton
  return (
    <LessonPlayerProvider
      value={
        player
          ? {
              ...player,
              onSectionProgress: (progress) => {
                // A mesma verificação pode atravessar uma leitura nova da aula. A
                // confirmação pertence às props atuais, não à closure antes da espera.
                const owner = currentProgressOwner.current
                if (
                  progress.revision !== owner.revision ||
                  progress.sections.length !== owner.sections.length ||
                  !owner.sections.every((item, index) => progress.sections[index]?.id === item.id)
                )
                  return
                setConfirmedProgress({ source: owner.source, value: progress })
                owner.notify?.(progress)
              },
              videoWatchRequiredBlockIds: sections
                .filter(
                  (s) =>
                    !lesson.completed &&
                    !state?.sections.some(
                      (progress) => progress.id === s.id && progress.status === 'completed',
                    ),
                )
                .flatMap(
                  (s) =>
                    s.completion?.blockIds.filter((id) =>
                      lesson.blocks.some((block) => block.id === id && block.kind === 'video'),
                    ) ?? [],
                ),
              materialRequiredItems: lesson.completed
                ? []
                : sections
                    .filter(
                      (s) =>
                        !state?.sections.some(
                          (progress) => progress.id === s.id && progress.status === 'completed',
                        ),
                    )
                    .flatMap((s) => s.completion?.materialItems ?? []),
              materialRequiredBlockIds: lesson.completed
                ? []
                : lesson.legacyLayout && isLegacyMaterialLesson(lesson.blocks)
                  ? lesson.blocks.filter((b) => b.kind === 'ebook').map((b) => b.id)
                  : sections
                      .filter(
                        (s) =>
                          !state?.sections.some(
                            (progress) => progress.id === s.id && progress.status === 'completed',
                          ),
                      )
                      .flatMap((s) => s.completion?.blockIds ?? [])
                      .filter((id) => lesson.blocks.some((b) => b.id === id && b.kind === 'ebook')),
              sectionProjectCheck:
                section.completion?.projectChecks?.length &&
                section.workspaceBlockId &&
                projectCheckRevision
                  ? {
                      sectionId: section.id,
                      revision: projectCheckRevision,
                      blockId: section.workspaceBlockId,
                      // A prévia do Admin e as aulas sem estrutura trazem a regra inteira; a criança
                      // só recebe a vista (a do members já vem assim). Nunca a regra na tela.
                      objectives: section.completion.projectChecks.map(
                        (check: LessonObjectiveView | SectionProjectCheck) =>
                          'rule' in check ? lessonObjectiveView(check) : check,
                      ),
                      savedResults: state?.sections.find((progress) => progress.id === section.id)
                        ?.objectives,
                    }
                  : undefined,
              submissionAllowedBlockIds: state
                ? sections.filter((s) => !locked(s.id)).flatMap((s) => s.blockIds)
                : undefined,
            }
          : null
      }
    >
      {/* ⚠️ O que a SEÇÃO já disse, para o bloco não repetir: o título do cabeçalho e se já há
          um balão de fala num bloco próprio. Sem isto a Aula 1 do Corre Dino mostrava o mesmo
          título duas vezes e dois Zappys na mesma tela. */}
      <LessonVideoBusContext.Provider value={player ? videoBus : null}>
        <LessonVideoToggleContext.Provider value={videoToggle}>
          <LessonSectionProvider
            value={{
              titulo: section?.title ?? '',
              temDialogo: (section?.blockIds ?? []).some((bid) =>
                Boolean(dialogueText(blockById.get(bid)?.content)),
              ),
            }}
          >
            <div
              ref={container}
              data-layout={immersive ? (podeDividir ? 'wide' : 'reading') : undefined}
              className={cn(
                'space-y-5',
                kids && 'sz-lesson-sections',
                immersive && 'sz-lesson-immersive relative mx-auto w-full',
                immersive && !podeDividir && 'max-w-[860px]',
              )}
            >
              {/* A barra de requisitos permanece no ensaio do admin. Nos dois players
              imersivos, o progresso do topo e o motivo junto à conclusão bastam. */}
              {!kids && !immersive && (
                <div className="sz-lesson-toolbar flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 sm:px-5">
                  <details ref={requirementsMenu} className="relative">
                    <summary className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
                      O que falta para concluir · {pending.length}
                    </summary>
                    <div className="absolute left-0 z-30 mt-2 max-h-96 w-80 max-w-[85vw] overflow-y-auto rounded-xl border border-border bg-card p-3 shadow-lg">
                      {requirements.length === 0 ? (
                        <p className="p-2 text-sm text-muted-foreground">
                          {copy.secoes.semRequisitos}
                        </p>
                      ) : (
                        requirements.map((r) => (
                          <button
                            key={r.blockId}
                            type="button"
                            disabled={
                              navigating !== null || Boolean(r.sectionId && locked(r.sectionId))
                            }
                            className="flex min-h-12 w-full flex-col gap-1 rounded-lg p-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                            onClick={() => {
                              const target = sections.findIndex((s) => s.id === r.sectionId)
                              if (target >= 0) navigate(target, r.blockId)
                            }}
                          >
                            <span className="text-sm font-medium">
                              {r.complete ? '✓ ' : ''}
                              {r.title}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {r.complete ? 'Concluído' : acaoDoRequisito(r)}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </details>
                </div>
              )}
              {/* ⚠️ Era um grid `0.8fr/1.2fr`. Foi ELE que derrubou a largura do vídeo de
            ~900-1290px para ~350-505px, e o Vimeo escolhe a rendition pelo tamanho
            renderizado do iframe — daí o "vídeo ruim em tela cheia" que a dona
            reportou. Agora a criança decide onde fica a divisória.
            ⚠️ E o quanto ela decide é a régua de `lib/lesson-split`: o lado a lado
            só liga com coluna confortável, e o piso da ferramenta (380px) existe
            para o VÍDEO poder crescer — o editor não precisa dele (ele vira abas
            por dentro abaixo de 1024px, ou seja já virava com o piso antigo). */}
              {/* No player real, o cabeçalho continua como H1 acessível e alvo do foco
              ao avançar, mas não ocupa espaço visual. No ensaio do admin, segue
              visível como H2 com o índice ao lado. */}
              <header
                className={cn(
                  'sz-lesson-section-head flex items-start justify-between gap-3 px-1',
                  immersive && 'sr-only',
                )}
              >
                <Heading
                  ref={heading}
                  tabIndex={-1}
                  className={cn(
                    // `[overflow-wrap:anywhere]`: com `min-w-0` o heading perde o piso de
                    // min-content, e uma palavra maior que a coluna pintava POR BAIXO do
                    // índice ("acontecimentos" a 24px mede ~185px contra 150px de coluna).
                    'min-w-0 flex-1 scroll-mt-6 text-2xl font-semibold tracking-tight outline-none sm:text-3xl [overflow-wrap:anywhere]',
                    kids && 'sz-display',
                  )}
                >
                  {lessonTitle && lessonTitle !== section.title ? (
                    // A aula é o contexto e a parte é a novidade: ela é que puxa o olho.
                    // ⚠️ `lessonTitle !== section.title` não é zelo: numa aula LEGADA o
                    // nome da parte É o título da aula (`legacyLessonSections`), e o
                    // cabeçalho saía "Certificado do curso · Certificado do curso" —
                    // justamente nas aulas de certificado e nas "em breve".
                    <span className="font-normal text-muted-foreground text-lg sm:text-xl">
                      {lessonTitle}
                      {/* O ponto é só visual. Para quem ouve, a vírgula é o que separa
                      os dois nomes: sem ela o leitor de tela emenda as palavras
                      ("Dino" + "Um lugar" = "DinoUm"), porque o nó `aria-hidden`
                      sai inteiro do nome acessível e não sobra nem o espaço. */}
                      <span aria-hidden> · </span>
                      <span className="sr-only">, </span>
                    </span>
                  ) : null}
                  {section.title}
                </Heading>
                {!immersive && indiceDaAula}
              </header>
              {controlled ? (
                // O aviso de que a tela foi junto com a turma. Sempre montado (região viva), com o
                // texto só enquanto vale: o leitor de tela anuncia a troca.
                <p
                  role="status"
                  aria-live="polite"
                  className={cn(
                    'sz-lesson-live-notice pointer-events-none fixed top-4 left-1/2 z-[86] -translate-x-1/2 rounded-full bg-primary px-4 py-2 text-center font-semibold text-primary-foreground shadow-lg',
                    !avisoDaTurma && 'sr-only',
                  )}
                >
                  {avisoDaTurma ? LIVE_SECTION_COPY.turmaNaParte(avisoDaTurma.numero) : ''}
                </p>
              ) : null}
              <PanelGroup
                direction="horizontal"
                // Por PERFIL, não por aula: a criança ajusta a divisória uma vez e ela vale
                // para as próximas. Na prévia do admin (`preview`) não persiste nada.
                // A chave é versionada porque a lib guarda o layout por
                // (autoSaveId, ids dos Panel) e o que está guardado VENCE o `defaultSize` —
                // e ele é gravado na MONTAGEM, sem ninguém arrastar (o estado nasce `[]`, o
                // primeiro layout já difere e cai no autosave). Ou seja: o padrão anterior
                // está no localStorage de todo mundo que abriu uma aula. Mudou o padrão?
                // Suba só a versão do ambiente que mudou. A aula do Kids tem sua própria chave.
                autoSaveId={player?.viewerId ? `${chaveDaDivisao}:${player.viewerId}` : null}
                className={cn(
                  // A lib injeta `display:flex; height:100%; overflow:hidden` INLINE. A página
                  // de aula é fluxo de documento (quem rola é a janela) e os painéis têm popover
                  // e `sticky` dentro, então os três precisam ser desfeitos.
                  'h-auto! items-start overflow-visible!',
                  arrastavel ? 'flex!' : 'block!',
                )}
              >
                <Panel
                  id="lesson-content"
                  order={1}
                  defaultSize={tamanhoDaOrientacao}
                  minSize={contentMinimum}
                  maxSize={100 - toolMinimum}
                  className={cn(
                    'min-w-0 space-y-6 overflow-visible!',
                    // ⭐ Com a transmissão: lado a lado, a coluna estica até a altura da linha para
                    // ela ficar fixa enquanto a criança rola a atividade; empilhado, o painel some
                    // da caixa (`contents`) e a transmissão gruda no alto da PARTE inteira, por
                    // cima do conteúdo e da atividade.
                    hasStage && (arrastavel ? 'self-stretch' : 'contents!'),
                  )}
                >
                  {hasStage ? (
                    <div
                      // `sz-lesson-stage`: gancho do tema (invariante 8). Fixa (sticky) ao lado da
                      // atividade e no celular; numa parte só de leitura no computador ela cobriria
                      // o texto, então fica no fluxo e com a altura contida pela janela. Nunca
                      // sticky enquanto flutua: com z-index ela viraria um contexto de
                      // empilhamento e prenderia o flutuante embaixo da atividade ampliada.
                      className={cn(
                        compactStage
                          ? 'sz-lesson-stage mx-auto w-full'
                          : 'sz-lesson-stage mx-auto w-full max-w-[max(18rem,calc((100dvh-24rem)*16/9))]',
                        !compactStage &&
                          stageMode === null &&
                          (arrastavel || contentWidth < 768) &&
                          'sticky top-[var(--sz-lesson-stage-top,0.5rem)] z-20',
                      )}
                    >
                      <LessonVideoFloatContext.Provider value={stageSlot}>
                        {compactStage ? stage : <LessonVideoFrame>{stage}</LessonVideoFrame>}
                      </LessonVideoFloatContext.Provider>
                    </div>
                  ) : null}
                  {(() => {
                    const conteudo = (
                      <>
                        {contentIds
                          .map((id) => blockById.get(id))
                          .filter((b): b is LessonBlockView => Boolean(b))
                          .map(render)}
                        {orientacaoDoProjeto}
                        {section.completion?.platformAction && (
                          <SectionPlatformAction
                            key={`${player?.viewerId}:${section.id}`}
                            action={section.completion.platformAction}
                            sectionId={section.id}
                            revision={state?.revision ?? lesson.structureRevision ?? null}
                            preview={preview}
                            completed={
                              state?.sections.find((s) => s.id === section.id)?.status ===
                              'completed'
                            }
                          />
                        )}
                        {section.externalTool && (
                          <a
                            href={`/${section.externalTool}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex min-h-14 items-center justify-between gap-4 rounded-xl border border-primary/25 bg-primary/5 px-5 py-4 font-medium text-primary"
                          >
                            Abrir {section.externalTool === 'pinta' ? 'meu Pinta' : 'meu Estúdio'}
                            <ExternalLink className="size-5" />
                            <span className="sr-only">em outra aba</span>
                          </a>
                        )}
                      </>
                    )
                    // Sem a transmissão a árvore é a de sempre (os apps juntam cabeçalho e bloco
                    // pelo seletor de irmão). Com ela, a orientação mantém o mesmo invólucro
                    // para a transmissão continuar montada ao trocar a largura ou a parte.
                    return hasStage ? (
                      <div className="sz-lesson-stage-content space-y-6">{conteudo}</div>
                    ) : (
                      conteudo
                    )
                  })()}
                </Panel>
                {/* SEMPRE montado, como os dois Panel: tirar e pôr um filho do PanelGroup
              reordena a árvore e REMONTA o editor da direita (Blockly caro, rascunho
              re-semeado). Só as classes mudam.
              ⚠️ Mas montado E escondido não basta: a lib registra a área de arrasto no
              mount e a acha por `getBoundingClientRect()`, que num `display:none` é
              {0,0,0,0} — e o guarda de "tem elemento por cima" usa comparação estrita,
              então retângulo de área zero nunca é descartado. O resultado era uma zona
              de arrasto FANTASMA no canto (0,0) da tela, com a folga de toque de 20px:
              a criança encostava no canto do tablet, o `pointerdown` morria na captura
              do body e um arrasto invisível gravava lixo na divisória do perfil. Por
              isso `disabled`, que a lib respeita pulando o registro sem desmontar. */}
                <PanelResizeHandle
                  disabled={!arrastavel}
                  // Parada de Tab só onde ela ARRASTA: a lib mantém `tabIndex` 0 mesmo
                  // desabilitada, mas o teclado dela é gateado por `disabled` — seria um
                  // foco que não faz nada.
                  tabIndex={arrastavel ? 0 : -1}
                  // `role="separator"` focável precisa de NOME: a lib põe `aria-controls` e
                  // `aria-valuemin/max/now` por JS, mas nenhum rótulo (o leitor dizia só
                  // "separador, 50"). A parte pode ter Estúdio OU Pinta, então o texto não
                  // nomeia a ferramenta.
                  aria-label={
                    kids
                      ? 'Mudar o tamanho dos dois lados'
                      : 'Ajustar a divisão entre o conteúdo e a ferramenta'
                  }
                  // 24px de traço + 20 de folga de cada lado = alvo bem acima dos 44px da casa.
                  hitAreaMargins={{ coarse: 20, fine: 6 }}
                  className={cn(
                    // `sz-lesson-split-handle`/`-grip`: ganchos ESTÁVEIS do tema (invariante
                    // 8). Sem regra aqui — cada app veste no CSS dele.
                    'sz-lesson-split-handle group/split relative hidden w-6 shrink-0 cursor-col-resize rounded-full',
                    // ⚠️⚠️ `self-stretch`: o PanelGroup é `items-start`, então filho sem
                    // altura PRÓPRIA mede zero no eixo cruzado — e o traço daqui é
                    // `inset-y-0` DENTRO dele. A divisória tinha 24x0: invisível, e
                    // agarrável só numa tira no alto da coluna (a lib acha a zona de
                    // arrasto por `getBoundingClientRect()` + a folga). Era por isso que
                    // "não tinha resize".
                    'self-stretch',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    // `flex` + centro: CENTRA a pega que o tema desenhar, sem o app ter de
                    // repetir o limiar de largura num `@media` próprio.
                    arrastavel && 'flex! items-center justify-center',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="sz-lesson-split-grip pointer-events-none absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 rounded-full bg-border transition-colors group-hover/split:bg-primary group-data-[resize-handle-state=drag]/split:bg-primary"
                  />
                </PanelResizeHandle>
                <Panel
                  id="lesson-tool"
                  order={2}
                  defaultSize={100 - tamanhoDaOrientacao}
                  minSize={toolMinimum}
                  maxSize={100 - contentMinimum}
                  className={cn(
                    'overflow-visible!',
                    !arrastavel && podeDividir && 'mt-6!',
                    // ⚠️ `toolIds.length > 0` e não `podeDividir`: a parte cujo ÚNICO bloco é a
                    // ferramenta não divide, e nem por isso ela pode sumir — ela ocupa a largura
                    // toda (o `PanelGroup` vira `block!` quando não arrasta).
                    toolIds.length > 0 ? 'min-w-0 space-y-6' : 'hidden!',
                  )}
                >
                  {/* ⚠️ O aviso "assista ao vídeo primeiro" embrulha SEMPRE o painel (desligado, só
                  passa os filhos): ligar e desligar o invólucro remontaria os editores. */}
                  <LessonVideoGate
                    gate={videoGate}
                    kids={kids}
                    mascot={player?.videoGateMascot}
                    audioUrl={player?.videoGateAudioUrl}
                    comConta={!semPorcentagem}
                    sectionId={section.id}
                    onWatch={watchVideo}
                  >
                    {/* ⚠️⚠️ Os editores são da AULA, não da parte (por decisão explícita lá em
                  cima: remontar o Blockly é caro e re-semeia o rascunho). Quem fica montado
                  atravessando as partes não pode herdar o título nem o "já tem Zappy" da parte
                  em que a criança está agora — o contexto aqui é o VAZIO, e o bloco desenha
                  como sempre. */}
                    <LessonSectionProvider value={null}>
                      {editores.map((block) => (
                        <div
                          key={block.id}
                          style={{ display: activeIds.has(block.id) ? undefined : 'none' }}
                        >
                          {(visited.has(block.id) || activeIds.has(block.id)) && render(block)}
                        </div>
                      ))}
                    </LessonSectionProvider>
                    {/* A cena monta e desmonta com a parte — ao contrário do editor, ela é barata de
                montar e cara de manter viva (controlador, rascunho local e gravação de 1s).
                ⚠️ EMPILHADO (coluna estreita) a bancada cai para o FIM da parte, como sempre foi
                com o Estúdio: trocar a cena de painel conforme a largura a REMONTARIA, e como a
                medição começa em zero isso aconteceria na abertura de toda aula larga. A ordem
                autoral sobrevive porque o padrão de autoria já põe a cena por último ("vídeo
                curto, missão do Zappy e cena manipulável", em `section-templates`). */}
                    {cenasAtivas
                      .map((id) => blockById.get(id))
                      .filter((b): b is LessonBlockView => Boolean(b))
                      .map((block) =>
                        ehPreviaDeLivro(paraSplit(block)) ? (
                          <MaterialsBookPreview
                            key={block.id}
                            content={block.content as MaterialsBlock}
                          />
                        ) : (
                          render(block)
                        ),
                      )}
                  </LessonVideoGate>
                </Panel>
              </PanelGroup>
              {/* ⭐⭐ "O que falta para seguir" (30/09/2026): os `<p>` soltos do que faltava viraram UMA
            faixa com ícone e estado, ao lado do botão que ela explica. No modo imersivo ela mora
            DENTRO do rodapé fixo, acima dos botões; no ensaio do admin, logo acima do cartão. */}
              {!immersive && statusDaSecao}
              {/* O "Pronto!" da tranca que abriu: fora dos painéis (ver o componente). */}
              <LessonVideoGateDone gate={videoGate} sectionId={section.id} kids={kids} />
              {/* `sz-lesson-nav`: gancho ESTÁVEL, mesmo espírito do `sz-lesson-toolbar`.
            Sem ele o kids teria de mirar por estrutura ("a div com border-t"). */}
              <div
                ref={rodapeRef}
                className={cn(
                  'sz-lesson-nav border-t border-border',
                  immersive
                    ? 'sz-lesson-nav-immersive'
                    : 'flex flex-wrap items-center justify-between gap-3 pt-5',
                )}
              >
                {faixaDoEstudio &&
                player?.lessonDrafts?.studio?.supported &&
                blocosDoEstudio.length > 0 ? (
                  <AvisoDoEstudioOffline
                    faixa={faixaDoEstudio}
                    canal={player.lessonDrafts.studio}
                    blocos={blocosDoEstudio}
                  />
                ) : null}
                {immersive && helpForm}
                {immersive && (helpNotice || navigationError) ? (
                  <div className="mx-auto w-full max-w-7xl space-y-1 pb-2">
                    {helpNotice}
                    {navigationError}
                  </div>
                ) : null}
                {immersive && !statusNaLinha ? statusDaSecao : null}
                {immersive ? (
                  <div className="sz-lesson-nav-inner mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {previousButton}
                      {statusNaLinha && statusDaSecao ? (
                        statusDaSecao
                      ) : (
                        <span
                          className={cn(
                            'hidden max-w-64 truncate sm:block',
                            pecasDoKids ? 'kz-apoio' : 'text-sm text-muted-foreground',
                          )}
                        >
                          {section.title}
                        </span>
                      )}
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                      {avisoDeEspera}
                      {helpButton}
                      {forwardAction}
                    </div>
                  </div>
                ) : (
                  <>
                    {previousButton}
                    {helpButton}
                    {avisoDeEspera}
                    {nextButton}
                  </>
                )}
              </div>
              {!immersive && helpForm}
              {!immersive && helpNotice}
              {!immersive && navigationError}
            </div>
          </LessonSectionProvider>
        </LessonVideoToggleContext.Provider>
      </LessonVideoBusContext.Provider>
      {renderFeedback?.(forwardAction)}
    </LessonPlayerProvider>
  )
}

import { LessonSectionProvider } from './lesson-section-context'
import { SectionPlatformAction } from './section-platform-action'
