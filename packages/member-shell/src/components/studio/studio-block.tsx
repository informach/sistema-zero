'use client'

import { compareContentFingerprints } from '@sistemazero/core/creations'
import { isStudioProArtifact } from '@sistemazero/core/studio'
import { studioProjectContinuityIssue } from '@sistemazero/core/studio/project-continuity'
import {
  STUDIO_RECORDED_VOICE_REFUSAL,
  studioProjectHasRecordedVoice,
} from '@sistemazero/core/studio/recorded-voice'
import {
  STUDIO_UNRELEASED_EXTENSION_REFUSAL,
  studioProjectUsesUnreleasedExtension,
} from '@sistemazero/core/studio/unreleased-extensions'
import { useLessonGameOpen } from '../../lib/lesson-game-open'
import { createProToolchainPreparer, proRuntimeProjectInput } from '../../lib/pro-toolchain'
import { sessionFetch as fetch } from '../../lib/session-fetch'
import { showcaseErrorMessage } from '../../lib/showcase-failure'
import { studentTestRunReporter } from '../../lib/student-test-run-report'
import {
  createStudioPublicationAdapter,
  createStudioShareStatus,
} from '../../lib/studio-publication-adapter'
import { VozDoZappyNoEstudio } from '../creator/studio-zappy-voice'
import { useCreatorPresentationState } from '../creator/use-creator-presentation-state'
import { SchoolWallSend } from './school-wall-send'
import { useLessonRuntime } from './use-lesson-runtime'

import '@sistemazero/studio/styles.css'
import {
  creatorBandArquitetoMais,
  creatorBandDeProjeto,
  creatorBandIsInventor,
} from '@sistemazero/core/creator-tools'
import { creatorBandVisual } from '@sistemazero/core/creator-tools/band-visual'
import { hasRegionalPintaReference } from '@sistemazero/core/studio/pinta-regional-reference'
import type {
  EditableStudioProject as Project,
  StudioHandle,
  StudioPersistence,
  StudioProRuntimeAdapter,
  StudioShareAdapter,
  StudioShareResult,
} from '@sistemazero/studio'
import {
  readLocalProjectForReplacement,
  replaceLocalProject,
  STUDIO_PRO_BUILD_LIMITS,
} from '@sistemazero/studio'
import type { LessonStudioStorageIdentity } from '@sistemazero/studio/lesson-storage'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { useBodyScrollLock } from '@sistemazero/ui/scroll-lock'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCheck,
  CheckCircle2,
  Gamepad2,
  Lightbulb,
  Maximize2,
  Minimize2,
  RotateCcw,
  Send,
  Undo2,
} from 'lucide-react'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type ApiError, apiGet, apiSend } from '../../lib/api'
import { cenaVivaEditorSetup } from '../../lib/cena-viva-band'
import { cn } from '../../lib/cn'
import { dataUrlBase64ToBlob } from '../../lib/data-url'
import { useLearningRequestInstance } from '../../lib/learning-request-instance'
import { useReportActivityExpanded } from '../../lib/lesson-activity-expansion'
import { loadLessonArt } from '../../lib/lesson-art-load'
import {
  type LessonArtSlot,
  lessonArtImageTargetLimits,
  prepareLessonArt,
} from '../../lib/lesson-art-slots'
import type { LessonDraftConflictOutcome, LessonDraftRemote } from '../../lib/lesson-draft-cloud'
import { PendingLearningOperation } from '../../lib/pending-learning-operation'
import { requestPersistentStorage } from '../../lib/persistent-storage'
import { modoInicialDaAula } from '../../lib/studio-initial-mode'
import {
  confirmStudioLessonContext,
  lessonContextScope,
  resolveStudioLessonContext,
  StudioLessonAdmissionError,
  type StudioLessonContext,
  studioLessonContextCache,
} from '../../lib/studio-lesson-context'
import {
  assertStudioLessonSeedCompatibility,
  completeLibraryAssets,
  resolveStudioLessonSeed,
  StudioLessonMaterialError,
  StudioLessonSeedCompatibilityError,
} from '../../lib/studio-lesson-seed'
import { lessonStudioBackupProjectId, lessonStudioProjectId } from '../../lib/studio-project-id'
import { isInitialTemplateProject } from '../../lib/studio-template'
import type {
  ArtSlotsView,
  StudioBlock,
  StudioStateView,
  StudioSubmissionResultView,
} from '../../lib/types'
import { EsperaDaFaixa, NaoAbriuDaFaixa } from '../estados/estados-da-faixa'
import { useLessonCopy } from '../lesson-copy-context'
import {
  LessonDraftStatus,
  useLessonDraftEditor,
  useLessonDraftRetry,
  useLessonDraftState,
} from '../lesson-draft-status'
import { type LessonGameSource, useLessonPlayer } from '../lesson-player-context'
import { ZappyStill } from '../lesson-ui/mascot'
import { EXPANDED_EXIT_ATTR, EXPANDED_EXIT_EDITOR, LessonVideoToggle } from '../lesson-video-float'
import { VoiceInputButton } from '../voice-input/voice-input-button'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import type { LessonStorageRecoveryCopy } from './lesson-storage-recovery'
import {
  diskFingerprint,
  prepareStudioLessonDraft,
  resolveStudioConflict,
  type StudioDraftDeps,
  studioDraftProducer,
  swapOtherVersion,
} from './lesson-studio-draft'
import { SectionProjectCheck } from './section-project-check'

// "Expandir" (overlay de tela cheia) é estado de VISTA efêmero, mas precisa SOBREVIVER a uma
// remontagem do bloco na mesma página (ex.: a revisão do bloco mudou): um useState comum voltaria a
// false e a criança cairia da tela cheia. Guardamos por projeto num Map de MÓDULO (um F5 real limpa
// = volta ao normal). ⚠️ Correção de 11/10/2026: o `router.refresh()` NÃO remonta o bloco (as keys
// do player são estáveis); o que voltava do zero era o Shell do editor, re-semeado pelo efeito de
// semente (ver `sementeRef`). E com um build novo no servidor o refresh vira recarregamento da
// página, que zera o Map: por isso o player ADIA as atualizações enquanto há atividade ampliada
// (`useLessonRefresh`). Só "Reduzir" ou Esc tiram da tela cheia, nunca o envio.
const expandedByProject = new Map<string, boolean>()
const JOGO_FOI = 'A equipe vai ver o que você fez. A resposta chega nos Recados.'

interface Props {
  blockId: string
  blockRevision?: string
  content: StudioBlock
  /** Estado da entrega vindo do GET da aula (já enviou? quando?). */
  studioState: StudioStateView | null
  /**
   * Liga o botão "Compartilhar" (publicar no Mural) na Topbar do editor. O kids passa
   * `enableShare={Boolean(content.showcase?.enabled)}` → o botão aparece SÓ no bloco da ÚLTIMA
   * aula do projeto (a vitrine), substituindo o antigo "Publicar no Mural" da `LessonCelebration`
   * (mesma ação, e o Compartilhar ainda dá descrição editável + link público de jogar). Nas aulas
   * intermediárias fica OFF (a criança não publica antes de terminar). A elegibilidade real é do
   * backend (o publish 409 se o bloco não é vitrine). Default OFF.
   */
  enableShare?: boolean
  /**
   * Chamado quando o projeto é publicado no Mural pelo "Compartilhar" (com os links). O kids usa
   * pra abrir a CELEBRAÇÃO (overlay do Zappy + "Jogar"); o `ShareDialog` fecha sem mostrar a
   * própria tela de sucesso (ver `StudioShareAdapter.onPublished`).
   */
  onShared?: (result: StudioShareResult) => void
  /**
   * Faz o editor PREENCHER a altura do pai (em vez da altura fixa) — usado no "modo
   * criação guiada" do kids (Estúdio à direita, ocupando a coluna inteira ao lado do
   * vídeo). O pai precisa ser um flex column com altura definida.
   */
  fillHeight?: boolean
}

// O Estúdio da sala ao vivo só carrega na sala: as aulas gravadas não pagam por ele.
const LiveBlockWorkspace = dynamic(
  () => import('../live/live-workspace').then((module) => module.LiveBlockWorkspace),
  { ssr: false },
)

const LessonStorageRecovery = dynamic(
  () => import('./lesson-storage-recovery').then((module) => module.LessonStorageRecovery),
  { ssr: false },
)
// Só o Explorador vê as duas versões lado a lado: as outras faixas não pagam por ela.
const DuasVersoesDoExplorador = dynamic(
  () => import('../lesson-ui/duas-versoes-explorador').then((m) => m.DuasVersoesDoExplorador),
  { ssr: false },
)
const PREVIEW_STORAGE = Object.freeze({ namespace: '' })
const RECOVERY_COPIES: readonly LessonStorageRecoveryCopy[] = [
  { version: 'previous', label: 'Baixar recuperação anterior' },
  { version: 'current', label: 'Baixar recuperação atual' },
  { version: 'previous', other: true, label: 'Baixar outra cópia anterior' },
  { version: 'current', other: true, label: 'Baixar outra cópia atual' },
]
interface LessonStorageFailure {
  identity: LessonStudioStorageIdentity
  allowContinueCurrent: boolean
}

interface LessonArtOpening {
  namespace: string
  projectId: string
  signal: AbortSignal
  slots: readonly LessonArtSlot[] | null
}

type StudioModule = typeof import('@sistemazero/studio')
type StudioComponent = StudioModule['StudioLesson']

/**
 * Bloco Estúdio: renderiza o @sistemazero/studio pré-configurado pelo admin (versão
 * LIMITADA — sem gerenciamento de projetos; terminal/IA/export OFF). O rascunho do
 * aluno persiste LOCAL (IndexedDB nativo da lib, chaveado por bloco); "Enviar para o
 * professor" sobe o MESMO JSON do "Exportar projeto" — destrava a conclusão da aula
 * (gate do backend). "Expandir" leva o editor à tela cheia para trabalhar melhor.
 *
 * Carregado SÓ no client (Monaco/Blockly/IndexedDB não existem no SSR): o import
 * dinâmico do editor roda dentro de um effect — o server renderiza só o placeholder.
 */
export function StudioBlockView(props: Props) {
  const player = useLessonPlayer()
  const { estudio } = useLessonCopy()
  // Estável entre renders: o projeto ao vivo é memorizado e só re-renderiza quando a curadoria muda.
  const { level, pythonLevel, allowBlocks, allowCategories, allowedModes, allowLevelReveal } =
    props.content
  const curation = useMemo(
    () => ({ level, pythonLevel, allowBlocks, allowCategories, allowedModes, allowLevelReveal }),
    [level, pythonLevel, allowBlocks, allowCategories, allowedModes, allowLevelReveal],
  )
  // ⭐ Aula de curso AO VIVO na sala (14/10/2026): o bloco é o PROJETO AO VIVO da criança (um
  // projeto só, com a ajuda da professora), sem rascunho local nem "Enviar para a equipe". A
  // curadoria é a do bloco. Fora da sala o contexto não traz `liveWorkspace` e nada muda.
  // A voz do Zappy nas falas fixas do Estúdio (só com o provedor do Kids ligado).
  return (
    <>
      <VozDoZappyNoEstudio />
      {player?.liveWorkspace ? (
        <LiveBlockWorkspace
          workspace={player.liveWorkspace}
          blockId={props.blockId}
          title={estudio.titulo}
          fillHeight={props.fillHeight}
          curation={curation}
        />
      ) : (
        <BoundLessonStudioBlockView {...props} />
      )}
    </>
  )
}

/** Resolve the server's original authoring configuration before touching any local/cloud work. */
function BoundLessonStudioBlockView(props: Props) {
  const player = useLessonPlayer()
  const lessonId = player?.lessonId ?? ''
  const [attempt, setAttempt] = useState(0)
  const scope = `${player?.viewerId ?? ''}:${lessonId}:${props.blockId}:${attempt}`
  const cacheKey = player?.viewerId
    ? lessonContextScope(player.viewerId, lessonId, props.blockId)
    : null
  const ownerId = player?.viewerId
  const localId = lessonStudioProjectId(props.blockId, ownerId)
  const currentContent = useRef(props.content)
  currentContent.current = props.content
  const [state, setState] = useState<{
    scope: string
    configuration?: Partial<StudioBlock> & Pick<StudioBlock, 'initialProject'>
    offline?: boolean
    context?: StudioLessonContext
    storage?: Readonly<{ namespace: string }>
    storageRecovery?: LessonStorageFailure
    error?: string
  } | null>(null)
  useEffect(() => {
    if (!lessonId) return
    let active = true
    const controller = new AbortController()
    let storageFailure: LessonStorageFailure | undefined
    let storagePromise: Promise<Readonly<{ namespace: string }>> | undefined
    const resolveStorage = () =>
      (storagePromise ??= (async () => {
        if (!ownerId) return PREVIEW_STORAGE
        const identity = { ownerId, blockId: props.blockId, signal: controller.signal }
        const module = await import('@sistemazero/studio/lesson-storage')
        try {
          return await module.prepareLessonStudioStorage(identity)
        } catch (error) {
          storageFailure = {
            identity,
            allowContinueCurrent: error instanceof module.LessonStudioStorageConflict,
          }
          throw error
        }
      })())
    void resolveStudioLessonContext({
      key: cacheKey,
      lessonId,
      blockId: props.blockId,
      cache: studioLessonContextCache,
      fetchCurrent: () =>
        apiSend<StudioLessonContext>(
          `/api/members/lessons/${encodeURIComponent(lessonId)}/blocks/${encodeURIComponent(props.blockId)}/studio-context`,
          'POST',
          undefined,
          undefined,
          { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]) },
        ),
      readLocal: async () => {
        const storage = await resolveStorage()
        const mod = await import('@sistemazero/studio')
        try {
          return await mod.loadProjectSnapshotForCloud(localId, storage)
        } catch (error) {
          if (ownerId)
            storageFailure = {
              identity: { ownerId, blockId: props.blockId, signal: controller.signal },
              allowContinueCurrent: false,
            }
          throw error
        }
      },
    })
      .then(async ({ context, offline }) => {
        const storage = await resolveStorage()
        if (!active) return
        const original = context.configuration.initialProject
        const latest = currentContent.current.initialProject
        // Course-library additions remain available to existing projects in the same
        // environment. Never replace the original seed or import another runtime's files.
        const initialProject =
          studioProjectContinuityIssue(original, latest) === null
            ? await completeLibraryAssets(original, latest)
            : original
        const {
          level,
          pythonLevel,
          allowBlocks,
          allowCategories,
          allowedModes,
          allowLevelReveal,
          chain,
        } = context.configuration
        // Undefined is meaningful: an original default must not inherit a newly published
        // chain or curation field when configuration is overlaid on the current lesson.
        if (active)
          setState({
            scope,
            offline,
            context,
            storage,
            configuration: {
              initialProject,
              level,
              allowBlocks,
              allowCategories,
              allowedModes,
              allowLevelReveal,
              pythonLevel,
              chain,
            },
          })
      })
      .catch((error: unknown) => {
        if (active)
          setState({
            scope,
            storageRecovery: storageFailure,
            error:
              (error as { message?: string })?.message ?? 'Não foi possível abrir este projeto.',
          })
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [scope, lessonId, props.blockId, cacheKey, localId, ownerId])
  // Standalone authoring previews have no learner/lesson binding.
  if (!lessonId) return <LessonStudioBlockView {...props} storage={PREVIEW_STORAGE} />
  if (state?.scope === scope && state.configuration && state.storage)
    return (
      <LessonStudioBlockView
        key={scope}
        {...props}
        storage={state.storage}
        resumeOffline={state.offline}
        admission={state.context}
        onAdmissionRetry={() => setAttempt((value) => value + 1)}
        content={{ ...props.content, ...state.configuration }}
      />
    )
  if (state?.scope === scope && state.error)
    return (
      <div className="flex flex-col items-center gap-3 p-6">
        <p role="alert">{state.error}</p>
        <Button
          onClick={() => {
            setState(null)
            setAttempt((value) => value + 1)
          }}
        >
          Tentar novamente
        </Button>
        {state.storageRecovery ? (
          <LessonStorageRecovery
            identity={state.storageRecovery.identity}
            copies={RECOVERY_COPIES}
            allowContinueCurrent={state.storageRecovery.allowContinueCurrent}
            onPrepared={() => setAttempt((value) => value + 1)}
          />
        ) : null}
      </div>
    )
  return (
    <EsperaDaFaixa
      ferramenta="estudio"
      lugar="parte"
      padrao={
        <div role="status" className="flex items-center justify-center gap-2 p-6">
          <Spinner />
          Abrindo seu projeto…
        </div>
      }
    />
  )
}

function LessonStudioBlockView({
  blockId,
  blockRevision,
  content,
  studioState,
  enableShare,
  onShared,
  fillHeight,
  resumeOffline = false,
  admission,
  onAdmissionRetry,
  storage,
}: Props & {
  storage: Readonly<{ namespace: string }>
  resumeOffline?: boolean
  admission?: StudioLessonContext
  onAdmissionRetry?: () => void
}) {
  const player = useLessonPlayer()
  const creatorPresentation = useCreatorPresentationState({
    tool: 'studio',
    band: player?.creatorBand ?? null,
    viewerId: player?.viewerId ?? null,
    endpoint: player?.creatorPreferencesEndpoint,
    readOnly: player?.creatorPreferencesReadOnly ?? false,
  })
  const { estudio, rascunho } = useLessonCopy()
  const lessonId = player?.lessonId ?? ''
  const reportTests = studentTestRunReporter({
    kind: 'lesson',
    band: creatorPresentation.presentation?.band ?? null,
    viewerId: player?.viewerId ?? null,
    lessonId: player?.lessonId ?? null,
    readOnly: Boolean(player?.creatorPreferencesReadOnly || admission?.readOnly),
  })
  // Id estável por bloco E por PERFIL (`viewerId`): irmãos no mesmo navegador não misturam o
  // rascunho. ⚠️ Charset seguro (sem `:`): id inválido vira ULID aleatório → perde tudo no refresh.
  const projectId = lessonStudioProjectId(blockId, player?.viewerId)
  const backupId = lessonStudioBackupProjectId(projectId)
  // O rascunho guardado na CONTA (10/10/2026): só com o app que fala com a nuvem (o Kids), com
  // perfil e numa aula de verdade. Sem ele, o bloco segue só com o rascunho local, como sempre.
  const draftChannel = player?.lessonDrafts?.studio
  const channel =
    draftChannel?.supported && player?.viewerId && player.lessonId ? draftChannel : null
  const draftState = useLessonDraftState(channel, blockId)

  const [StudioLesson, setStudioLesson] = useState<StudioComponent | null>(null)
  const [studioMod, setStudioMod] = useState<StudioModule | null>(null)
  // A "outra versão" guardada neste navegador (o conflito entre dois computadores).
  const [hasOther, setHasOther] = useState(false)
  const [otherOpen, setOtherOpen] = useState(false)
  const [swapping, setSwapping] = useState(false)
  const [otherNote, setOtherNote] = useState<string | null>(null)
  // A conta tinha um trabalho que este aparelho não conhecia e ele abriu por cima (primeiro contato).
  const [contaNote, setContaNote] = useState<string | null>(null)
  // Enquanto a versão da conta sobe para cima, o editor fica parado e nada sobe: um salvamento
  // automático no meio gravaria o trabalho antigo por cima dela (e depois subiria por cima da conta).
  const [trazendoDaConta, setTrazendoDaConta] = useState(false)
  const trazendoRef = useRef(false)
  // "Mudou depois do envio": a impressão do que foi enviado × a do projeto de agora.
  const [sentFingerprint, setSentFingerprint] = useState<string | null>(
    studioState?.contentFingerprint ?? null,
  )
  const [currentFingerprint, setCurrentFingerprint] = useState<string | null>(null)
  const pendingDelivery = useRef(new PendingLearningOperation())
  // A preparação (qual versão abre) roda UMA vez por rascunho, e quem chega depois ESPERA a mesma:
  // um `router.refresh()` no meio dela reexecuta o efeito, e pular a espera abriria o disco antigo.
  const preparing = useRef<{
    projectId: string
    attempt: number
    signal: AbortSignal
    promise: Promise<{ other: boolean; enqueue?: () => void }>
  } | null>(null)
  // O último envio (hora e impressão) entra na decisão de qual versão abrir. Num ref: a decisão
  // roda uma vez por rascunho, e um reenvio não deve recarregar o editor.
  const envioRef = useRef<{ at: number; fingerprint: string | null } | null>(null)
  envioRef.current =
    studioState?.submitted && studioState.submittedAt
      ? {
          at: Date.parse(studioState.submittedAt),
          fingerprint: studioState.contentFingerprint ?? null,
        }
      : null
  // O que a semente lê do bloco, num ref (11/10/2026). O conteúdo chega com identidade NOVA a cada
  // `router.refresh()` da aula, mesmo sem mudar nada: nas dependências do efeito abaixo, toda
  // atualização (Verificar, vídeo a 90%, quiz, envio) re-semeava o editor, e o `StudioCore`
  // desmontava o Shell inteiro (blocos, código e prévia voltavam do zero; o relato foi "recarregou
  // os blocos"). Conteúdo novo DE VERDADE muda a revisão do bloco, e o player remonta pela `key`.
  const sementeRef = useRef({
    initialProject: content.initialProject,
    chain: content.chain,
    submitted: studioState?.submitted ?? false,
    artSlots: content.artSlots?.length ?? 0,
  })
  sementeRef.current = {
    initialProject: content.initialProject,
    chain: content.chain,
    submitted: studioState?.submitted ?? false,
    artSlots: content.artSlots?.length ?? 0,
  }
  // Os desenhos das vagas lidos nesta abertura: o "Recomeçar" e a troca de versão os põem de novo
  // no projeto que reabre (22/11/2026). Sem isso, recomeçar tirava o desenho dos materiais até a
  // próxima abertura, e o "Criar sprite" da criança não achava mais a imagem.
  const lessonArtRef = useRef<LessonArtOpening | null>(null)
  // O desenho de uma vaga de arte não chegou nesta abertura (o jogo abriu sem ele).
  const [artNote, setArtNote] = useState(false)
  const withLessonArt = useCallback(
    async (project: Project, opening: LessonArtOpening | null): Promise<Project> => {
      if (!opening || lessonArtRef.current !== opening || project.id !== opening.projectId)
        throw new DOMException('A abertura do projeto mudou.', 'AbortError')
      opening.signal.throwIfAborted()
      if (!opening.slots) return project
      let tooBig = false
      let modelTooBig = false
      const prepared = await prepareLessonArt(project, opening.slots, {
        namespace: opening.namespace,
        signal: opening.signal,
        onTooBig: (name) => {
          if (opening.slots?.some((slot) => slot.name === name && slot.image?.kind === 'model3d'))
            modelTooBig = true
          else tooBig = true
        },
      })
      if (lessonArtRef.current !== opening)
        throw new DOMException('A abertura do projeto mudou.', 'AbortError')
      opening.signal.throwIfAborted()
      if (prepared.failed || tooBig) setArtNote(true)
      if (modelTooBig) setModelNote('permanent')
      return prepared.project
    },
    [],
  )
  // O modelo 3D de uma vaga (bloco de Molda) não chegou: o recado é outro (29/11/2026).
  // O modelo 3D da vaga não entrou: passageiro (abrir de novo) ou definitivo (enviar outro no Molda).
  const [modelNote, setModelNote] = useState<'temporary' | 'permanent' | null>(null)

  const [seed, setSeed] = useState<Project | null>(null)
  const lessonRuntime = useLessonRuntime({
    project: seed,
    userId: player?.viewerId,
    lessonId,
    blockId,
    baselineId: admission?.id,
    offline: resumeOffline,
  })
  const [seedLoadFailure, setSeedLoadFailure] = useState<{
    projectId: string
    attempt: number
    message?: string
    recovery?: unknown
    storageRecovery?: LessonStorageFailure
  } | null>(null)
  const [seedLoadAttempt, setSeedLoadAttempt] = useState(0)
  const seedLoadFailed =
    seedLoadFailure?.projectId === projectId && seedLoadFailure.attempt === seedLoadAttempt
  const [studioVersion, setStudioVersion] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(studioState?.submitted ?? false)
  const [submittedAt, setSubmittedAt] = useState<string | null>(studioState?.submittedAt ?? null)
  // "O professor já conferiu": some ao reenviar (a versão nova ainda não foi vista).
  const [reviewed, setReviewed] = useState<boolean>(studioState?.reviewed ?? false)
  const [error, setError] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(() => expandedByProject.get(projectId) ?? false)
  // Confirmação antes de enviar: o envio destrava/regrava a entrega no professor —
  // um clique sem querer mandava um projeto vazio (relatado pela usuária).
  const [confirmOpen, setConfirmOpen] = useState(false)
  // O Explorador vê o "Seu jogo foi!" numa janela, com o Ouvir (24/12/2026).
  const explorador = creatorBandVisual(player?.creatorBand) === 'explorador'
  const [enviou, setEnviou] = useState(false)
  // O resumo dos casos de teste no envio (proposta visual do Arquiteto, prancha A3): o último
  // resultado guardado deste projeto. Best-effort: sem resposta, o diálogo fica como sempre.
  const resumoTestes = useResumoDosTestes(
    confirmOpen && creatorPresentation.presentation?.band === 'arquiteto' ? projectId : null,
  )
  // Aviso anti-sobrescrita: reenviar o TEMPLATE por cima de uma entrega feita (editor semeado
  // do projeto inicial num navegador novo + "Reenviar" = perde o jogo entregue). Calculado ao
  // ABRIR o confirm (o projeto vivo só existe no handle) — não bloqueia, só avisa.
  const [templateWarning, setTemplateWarning] = useState(false)
  // Recado OPCIONAL do aluno ao professor, digitado no modal de confirmação.
  const [message, setMessage] = useState('')
  // O recado tem texto que veio da fala (botão "Falar"): a equipe vê o chip "falado".
  const [messageSpoken, setMessageSpoken] = useState(false)
  // A fala ainda vira texto: o "Enviar" espera (senão o recado sai sem ela).
  const [voiceBusy, setVoiceBusy] = useState(false)
  const MESSAGE_MAX = 1000
  // "Trazer o que eu enviei": puxa do servidor o projeto que o aluno enviou e
  // substitui o editor (o editor semeia do rascunho LOCAL — defasa se terminou em
  // outro PC). Confirmação porque SUBSTITUI o que está aberto aqui.
  const [syncOpen, setSyncOpen] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncNote, setSyncNote] = useState<string | null>(null)
  const [restartOpen, setRestartOpen] = useState(false)
  const [restarting, setRestarting] = useState(false)
  const [restartNote, setRestartNote] = useState<string | null>(null)

  const isProLesson = content.initialProject.kind === 'pro'
  // Multiplayer na escola: a aba "Jogar com a turma" no Estúdio da aula do tablet (o combinado da
  // turma ligado). O Pro não abre a sala online.
  const schoolMultiplayer = isProLesson ? undefined : player?.schoolMultiplayer

  const proRuntime = useMemo<StudioProRuntimeAdapter | undefined>(() => {
    if (!isProLesson || !player?.courseSlug || !lessonId) return undefined
    return {
      limits: STUDIO_PRO_BUILD_LIMITS,
      prepareDependencies: createProToolchainPreparer('/api/studio/pro-runtime/build', fetch, {
        courseSlug: player.courseSlug,
        lessonId,
        blockId,
      }),
      async build({ project, signal }) {
        const res = await fetch('/api/studio/pro-runtime/build', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            courseSlug: player.courseSlug,
            lessonId,
            blockId,
            // Assets seguem como materiais; o BFF valida e materializa os bytes.
            project: proRuntimeProjectInput(project),
          }),
          signal,
        })
        const body = (await res.json().catch(() => null)) as {
          artifact?: unknown
          output?: string
          durationMs?: number
          error?: { message?: string; output?: string }
        } | null
        if (!res.ok || !body || !isStudioProArtifact(body.artifact)) {
          const error = new Error(body?.error?.message ?? 'Não foi possível compilar o projeto.') as
            | (Error & { output?: string })
            | Error
          if (body?.error?.output) (error as Error & { output?: string }).output = body.error.output
          throw error
        }
        return { artifact: body.artifact, output: body.output, durationMs: body.durationMs }
      },
    }
  }, [isProLesson, player?.courseSlug, lessonId, blockId])

  const handleRef = useRef<StudioHandle | null>(null)
  // Quem quer saber que o projeto mudou (os Objetivos da parte marcam o resultado "de antes da
  // mudança"). Um conjunto num ref: o `onChange` do Estúdio chega a cada autosave, e um estado
  // aqui re-renderizaria o editor inteiro a cada segundo de trabalho.
  const projectListeners = useRef(new Set<(project: { updatedAt?: number }) => void>())
  const onStudioProjectChange = player?.onStudioProjectChange
  // Proteção do menor: o projeto de agora tem a voz gravada da criança? O "Mandar para o mural da
  // escola" diz por que não vai antes de a criança tentar (o BFF recusa de novo, pelos bytes). Só
  // muda quando a resposta muda: o mesmo booleano não re-renderiza o bloco.
  const [hasRecordedVoice, setHasRecordedVoice] = useState(false)
  const notifyProjectChange = useCallback(
    (project: Project) => {
      for (const listener of projectListeners.current) listener(project)
      onStudioProjectChange?.(blockId, project)
      setHasRecordedVoice(studioProjectHasRecordedVoice(project))
    },
    [onStudioProjectChange, blockId],
  )
  // "Ver meu jogo" na festa do fim da aula: a tela pede o projeto de agora a este editor.
  const registerLessonGame = player?.registerLessonGame
  const jogoDaFestaAberto = useLessonGameOpen()
  const lessonGame = useRef<LessonGameSource>({ read: () => null })
  lessonGame.current = {
    read: () => {
      const project = handleRef.current?.getProject()
      if (!project) return null
      if (project.programmingLanguage === 'python') {
        const environment = lessonRuntime.environment
        return environment ? { project, pythonRuntimeEnvironment: async () => environment } : null
      }
      // O player não lê o material regional (só a prévia do editor tem o leitor da conta).
      if (project.assets?.some(hasRegionalPintaReference)) return null
      if (project.kind !== 'pro') return { project }
      return proRuntime
        ? {
            project,
            // O retrato de agora é o próprio jogo que o diálogo abre.
            proBuild: async (_jogo, signal) => {
              const { artifact } = await proRuntime.build({ project, signal })
              if (!artifact) throw new Error('A compilação não devolveu o jogo.')
              return artifact
            },
          }
        : null
    },
  }
  useEffect(
    () => registerLessonGame?.(blockId, { read: () => lessonGame.current.read() }),
    [registerLessonGame, blockId],
  )
  // O projeto que abriu (o rascunho guardado) já vale antes da primeira mudança.
  useEffect(() => {
    setHasRecordedVoice(studioProjectHasRecordedVoice(seed))
  }, [seed])
  const subscribeProjectChanges = useCallback(
    (listener: (project: { updatedAt?: number }) => void) => {
      projectListeners.current.add(listener)
      return () => {
        projectListeners.current.delete(listener)
      }
    },
    [],
  )

  const draftDeps = useMemo<StudioDraftDeps | null>(
    () =>
      studioMod && channel
        ? {
            studio: studioMod,
            storage,
            channel,
            blockId,
            projectId,
            backupId,
            initialProject: content.initialProject,
          }
        : null,
    [studioMod, channel, blockId, projectId, backupId, content.initialProject, storage],
  )
  // Reabre o editor com o que está no disco (depois de trocar as versões de lugar).
  const reabrirDoDisco = useCallback(async () => {
    if (!studioMod) return
    const opening = lessonArtRef.current
    const project = await resolveStudioLessonSeed({
      local: () => studioMod.createLocalPersistenceAdapter(storage).load(projectId),
      initial: { ...(content.initialProject as Project), id: projectId },
    })
    setSeed(await withLessonArt(project, opening))
    setStudioVersion((version) => version + 1)
  }, [studioMod, projectId, content.initialProject, withLessonArt, storage])
  // O conflito na subida (`resolveStudioConflict`). Num ref porque a fila guarda o callback e ele
  // precisa do editor de agora. No primeiro contato a versão da conta passa para cima: guarda o
  // que está na tela antes e reabre o editor com ela.
  const conflitoRef = useRef<
    (
      deps: StudioDraftDeps,
      remote: LessonDraftRemote,
      firstContact: boolean,
    ) => Promise<LessonDraftConflictOutcome | undefined>
  >(async () => undefined)
  conflitoRef.current = async (deps, remote, firstContact) => {
    if (firstContact) {
      trazendoRef.current = true
      setTrazendoDaConta(true)
    }
    try {
      if (firstContact) await handleRef.current?.save().catch(() => {})
      const desfecho = await resolveStudioConflict(deps, remote, firstContact)
      if (desfecho.kept) setHasOther(true)
      if (desfecho.opened) {
        await reabrirDoDisco()
        setContaNote(rascunho.trouxeDaConta)
      }
      return desfecho.adoptedAt === null
        ? undefined
        : { adopted: { updatedAt: desfecho.adoptedAt } }
    } finally {
      trazendoRef.current = false
      setTrazendoDaConta(false)
    }
  }
  // Estável: só lê o ref, então a fila pode guardar o callback sem prendê-lo a um render velho.
  const aoConflitar = useCallback(
    (deps: StudioDraftDeps) =>
      (remote: LessonDraftRemote, { firstContact }: { firstContact: boolean }) =>
        conflitoRef.current(deps, remote, firstContact),
    [],
  )
  // Sobe o rascunho para a conta (o produtor relê o disco na hora da subida). Num ref porque o
  // adaptador de persistência abaixo é criado UMA vez por editor.
  const subirRascunho = useCallback(() => {
    if (!draftDeps || trazendoRef.current) return
    draftDeps.channel.enqueue(
      blockId,
      studioDraftProducer(draftDeps, setCurrentFingerprint),
      aoConflitar(draftDeps),
    )
  }, [draftDeps, blockId, aoConflitar])
  const subirRef = useRef(subirRascunho)
  subirRef.current = subirRascunho
  // O salvamento LOCAL de sempre, e depois a subida. ⚠️ Espalha o adaptador local inteiro:
  // `scopeIdentity`, `appliesSavesInCallOrder` e o `loadBlocksState` continuam valendo.
  const persistence = useMemo<StudioPersistence>(() => {
    if (!studioMod) return 'local'
    const local = studioMod.createLocalPersistenceAdapter(storage)
    if (!channel) return local
    return {
      ...local,
      save: async (project) => {
        await local.save(project)
        subirRef.current()
      },
    }
  }, [studioMod, channel, storage])

  // Só uma fonte AUSENTE permite tentar a próxima. Uma falha de leitura ou de
  // conversão deve bloquear o editor, sem semear outro projeto por cima do trabalho.
  useEffect(() => {
    let active = true
    let storageFailure: LessonStorageFailure | undefined
    setSeedLoadFailure(null)
    const admissionController = new AbortController()
    const artOpening: LessonArtOpening = {
      namespace: storage.namespace,
      projectId,
      signal: admissionController.signal,
      slots: null,
    }
    lessonArtRef.current = artOpening
    // O rascunho vive no IndexedDB: pede persistência p/ o navegador não despejá-lo
    // (Safari ~7 dias sem visita; pressão de disco). Best-effort, 1× por sessão.
    requestPersistentStorage()
    void (async () => {
      const mod = await import('@sistemazero/studio')
      if (!active) return
      if (player?.viewerId) {
        const identity = { ownerId: player.viewerId, blockId, signal: admissionController.signal }
        const module = await import('@sistemazero/studio/lesson-storage')
        try {
          const checked = await module.prepareLessonStudioStorage(identity)
          if (checked.namespace !== storage.namespace)
            throw new StudioLessonAdmissionError(
              'O perfil do projeto mudou. Reabra a atividade para continuar.',
            )
        } catch (error) {
          storageFailure = {
            identity,
            allowContinueCurrent: error instanceof module.LessonStudioStorageConflict,
          }
          throw error
        }
      }
      if (!active) return
      // Runtime tools share this opening; persistence and queued producers also capture it explicitly.
      mod.setStudioStorageNamespace(storage.namespace)
      setStudioLesson(() => mod.StudioLesson)
      setStudioMod(mod)
      const readSavedProject = async (source: 'studio-submission' | 'studio-carryover') => {
        const result = await apiGet<{ project: unknown | null }>(
          `/api/members/lessons/${encodeURIComponent(lessonId)}/blocks/${encodeURIComponent(blockId)}/${source}`,
        )
        return result?.project ? { ...(result.project as Project), id: projectId } : null
      }
      // Os desenhos das vagas de arte (o Pinta da aula) entram nos materiais a cada abertura,
      // por cima da versão escolhida: redesenhar e reenviar chega aqui na próxima vez. Só para
      // quem é aluno (`viewerId`): a prévia e o ensaio do Admin não têm desenho de criança. A
      // leitura começa JÁ, junto com a escolha da versão (review de 29/10/2026), e fica de fora
      // sem internet: o desenho da abertura anterior já está no projeto guardado.
      const artSlotsNow = sementeRef.current.artSlots
      const artViewerId = player?.viewerId
      const artPromise =
        artSlotsNow && lessonId && artViewerId && !resumeOffline
          ? apiGet<ArtSlotsView>(
              `/api/members/lessons/${encodeURIComponent(lessonId)}/blocks/${encodeURIComponent(blockId)}/art-slots`,
              undefined,
              { signal: admissionController.signal },
            ).then(
              (view) => ({ ok: true as const, view }),
              (error: unknown) => ({ ok: false as const, error }),
            )
          : null
      let enqueuePrepared: (() => void) | undefined
      // A versão da CONTA entra antes de o editor montar (uma vez por rascunho): depois disto a
      // ordem de sempre, com o local primeiro, já abre a versão mais nova.
      if (channel) {
        if (
          preparing.current?.projectId !== projectId ||
          preparing.current.attempt !== seedLoadAttempt ||
          preparing.current.signal.aborted
        ) {
          const deps = {
            studio: mod,
            storage,
            channel,
            blockId,
            projectId,
            backupId,
            initialProject: sementeRef.current.initialProject,
          }
          preparing.current = {
            projectId,
            attempt: seedLoadAttempt,
            signal: admissionController.signal,
            promise: prepareStudioLessonDraft({
              ...deps,
              signal: admissionController.signal,
              offline: resumeOffline,
              requireRemoteCheck: Boolean(admission && !admission.bound && !admission.readOnly),
              submission: envioRef.current,
              readSubmission: () => readSavedProject('studio-submission'),
            }).then((preparo) => {
              const enqueue = preparo.upload
                ? () =>
                    channel.enqueue(
                      blockId,
                      studioDraftProducer(deps, setCurrentFingerprint),
                      aoConflitar(deps),
                    )
                : undefined
              return { ...preparo, enqueue }
            }),
          }
        }
        try {
          const preparo = await preparing.current.promise
          if (!active) return
          enqueuePrepared = preparo.enqueue
          setHasOther(preparo.other)
          setCurrentFingerprint(await diskFingerprint(mod, projectId, storage))
        } catch (error) {
          if (
            error instanceof StudioLessonSeedCompatibilityError ||
            (admission && !admission.bound && !admission.readOnly)
          )
            throw error
          console.warn('[rascunho-da-aula] não deu para trazer a versão da conta', error)
        }
      }
      const semente = sementeRef.current
      let project = await resolveStudioLessonSeed({
        local: async () => {
          const saved = await mod.createLocalPersistenceAdapter(storage).load(projectId)
          if (resumeOffline && !saved)
            throw new Error('O projeto não está mais neste aparelho. Conecte-se para recuperá-lo.')
          return saved
        },
        submitted:
          lessonId && semente.submitted ? () => readSavedProject('studio-submission') : undefined,
        carryover:
          semente.chain && lessonId ? () => readSavedProject('studio-carryover') : undefined,
        initial: { ...(semente.initialProject as Project), id: projectId },
      })
      if (!active) return
      if (artPromise) {
        const readArt = await artPromise
        if (!active) return
        const targetProject = project
        const art = await loadLessonArt(
          async () => {
            if (!readArt.ok) throw readArt.error
            return readArt.view
          },
          undefined,
          {
            viewerId: artViewerId ?? undefined,
            signal: admissionController.signal,
            raster: targetProject.programmingLanguage === 'python' ? 'png' : undefined,
            imageLimits:
              targetProject.programmingLanguage === 'python'
                ? (slot, prepared) => lessonArtImageTargetLimits(targetProject, slot, prepared)
                : undefined,
          },
        )
        if (!active) return
        artOpening.slots = art.slots
        let tooBig = false
        let modelTooBig = false
        const preparedArt = await prepareLessonArt(project, art.slots, {
          namespace: artOpening.namespace,
          onTooBig: (name) => {
            if (art.slots.some((slot) => slot.name === name && slot.image?.kind === 'model3d'))
              modelTooBig = true
            else tooBig = true
          },
          signal: admissionController.signal,
        })
        if (!active) return
        project = preparedArt.project
        setArtNote(art.failed || tooBig || preparedArt.failed)
        setModelNote(modelTooBig ? 'permanent' : (art.failedModel ?? null))
      }
      if (admission && !resumeOffline)
        await confirmStudioLessonContext({
          context: admission,
          accountAvailable: !draftChannel || Boolean(channel),
          project,
          key: player?.viewerId ? lessonContextScope(player.viewerId, lessonId, blockId) : null,
          cache: studioLessonContextCache,
          send: (confirm) =>
            apiSend<StudioLessonContext>(
              `/api/members/lessons/${encodeURIComponent(lessonId)}/blocks/${encodeURIComponent(blockId)}/studio-context`,
              'POST',
              { confirm },
              undefined,
              {
                signal: AbortSignal.any([admissionController.signal, AbortSignal.timeout(15_000)]),
              },
            ),
        })
      if (active) {
        enqueuePrepared?.()
        setSeed(project)
      }
    })().catch((cause: unknown) => {
      if (!active) return
      setSeed(null)
      setSeedLoadFailure({
        projectId,
        attempt: seedLoadAttempt,
        storageRecovery:
          storageFailure ??
          (player?.viewerId
            ? {
                identity: { ownerId: player.viewerId, blockId, signal: admissionController.signal },
                allowContinueCurrent: false,
              }
            : undefined),
        recovery:
          cause instanceof StudioLessonSeedCompatibilityError ? cause.savedProject : undefined,
        message:
          cause instanceof StudioLessonSeedCompatibilityError ||
          cause instanceof StudioLessonMaterialError ||
          cause instanceof StudioLessonAdmissionError
            ? cause.message
            : undefined,
      })
    })
    return () => {
      active = false
      admissionController.abort()
    }
  }, [
    projectId,
    lessonId,
    blockId,
    seedLoadAttempt,
    channel,
    draftChannel,
    backupId,
    aoConflitar,
    resumeOffline,
    admission,
    player?.viewerId,
    storage,
  ])

  // "Expandir" é uma SOBREPOSIÇÃO em tela cheia por CSS (não a Fullscreen API nativa): a
  // API restringe a pintura à subárvore do elemento, então menus/diálogos PORTALADOS no
  // body (três-pontinhos do editor, "Enviar?", toasts) saíam FORA da camada de tela cheia
  // → invisíveis e o clique "não fazia nada". Como overlay fixo (z-50, acima da navbegação
  // z-40), tudo isso fica por cima e o botão "Reduzir" mora no cabeçalho DENTRO do overlay.
  // Esc também fecha, mas só quando NÃO há menu/diálogo aberto (aí o Esc é deles).
  useEffect(() => {
    if (!expanded) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (document.querySelector('[role="menu"],[role="dialog"]')) return
      setExpanded(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [expanded])

  // Espelha o estado atual no Map de módulo: sobrevive a uma remontagem do bloco dentro da mesma
  // página (o initializer acima o restaura). Um recarregamento da página zera o Map. Fonte única
  // p/ toggle, Esc e "Reduzir".
  useEffect(() => {
    expandedByProject.set(projectId, expanded)
  }, [projectId, expanded])

  // (O editor relayouta sozinho ao mudar de tamanho — BlocklyPanel/MonacoTabs têm
  // ResizeObserver no container; não precisa disparar resize manual.)
  const toggleExpanded = useCallback(() => setExpanded((v) => !v), [])

  // Expandido = overlay `fixed`: a barra de rolagem da PÁGINA atrás dele só confunde (rola
  // mas nada se move). Trava o scroll do body enquanto expandido (refcontada com o <Dialog>,
  // p/ fechar o "Enviar?" por cima não destravar cedo e a barra fantasma não voltar).
  useBodyScrollLock(expanded)
  // O vídeo da parte sai de baixo do editor expandido (o flutuante da aula).
  useReportActivityExpanded(expanded)

  const captureInstance = useLearningRequestInstance(
    `${player?.viewerId}:${lessonId}:${blockId}:${blockRevision}`,
    () => setSubmitting(false),
  )

  const submit = useCallback(async () => {
    const isCurrent = captureInstance()
    if (!isCurrent()) return
    const handle = handleRef.current
    if (!handle) return
    setSubmitting(true)
    setError(null)
    try {
      // "Envio em dia": a impressão do que vai é a do DISCO, a mesma régua do rascunho guardado
      // na conta. Salva antes (o autosave é debounced). Se o disco falhar, o envio vai assim
      // mesmo com o que está na tela, sem impressão (o critério deixa passar).
      const saved = await handle.save().then(
        () => true,
        () => false,
      )
      const project = handle.getProject()
      if (!project) return
      const fingerprint =
        saved && studioMod ? await diskFingerprint(studioMod, projectId, storage) : null
      // O rascunho sobe junto, em tentativa: a entrega à equipe nunca depende da nuvem dele.
      if (channel) {
        subirRef.current()
        await channel.flush(4000).catch(() => {})
      }
      // Recado opcional ao professor (trim → omite se vazio).
      const note = message.trim()
      if (!isCurrent()) return
      const command = pendingDelivery.current.capture(
        `${player?.viewerId}:${lessonId}:${blockId}`,
        {
          revision: blockRevision,
          project,
          ...(note ? { message: note } : {}),
          ...(note && messageSpoken ? { messageSpoken: true } : {}),
          ...(fingerprint ? { fingerprint } : {}),
        },
      )
      const res = await apiSend<StudioSubmissionResultView>(
        `/api/members/lessons/${encodeURIComponent(lessonId)}/blocks/${encodeURIComponent(blockId)}/studio-submission`,
        'POST',
        command,
        { 'x-sz-viewer': player?.viewerId ?? '' },
      )
      if (!isCurrent()) return
      pendingDelivery.current.confirmed(command.operationId)
      setSentFingerprint(fingerprint)
      setCurrentFingerprint(fingerprint)
      setSubmitted(true)
      setSubmittedAt(res.submittedAt)
      setReviewed(false) // entrega nova: o carimbo do professor não vale mais
      setMessage('') // recado é por envio: limpa após mandar
      setMessageSpoken(false)
      if (creatorBandVisual(player?.creatorBand) === 'explorador') setEnviou(true)
      // Destrava o "Concluir aula" (gate do backend) → re-render da página.
      player?.refreshAfterStudio?.()
    } catch (err) {
      if (!isCurrent()) return
      const apiErr = err as ApiError
      setError(
        apiErr?.code === 'IMPERSONATION_READONLY'
          ? 'Ative o modo de edição no banner para reenviar esta atividade.'
          : apiErr?.code === 'PAYLOAD_TOO_LARGE'
            ? 'Seu projeto está muito grande para enviar.'
            : 'Não foi possível enviar o projeto. Tente de novo.',
      )
    } finally {
      if (isCurrent()) setSubmitting(false)
    }
  }, [
    captureInstance,
    lessonId,
    blockId,
    blockRevision,
    player,
    message,
    messageSpoken,
    studioMod,
    projectId,
    channel,
    storage,
  ])

  // Abre a confirmação de "Trazer o que eu enviei" (item do menu ⋯ do Estúdio).
  // Estável (o Studio latcha este callback no mount).
  const openSync = useCallback(() => {
    setSyncNote(null)
    setSyncOpen(true)
  }, [])

  // Puxa a entrega do servidor (save na nuvem) e substitui o projeto do editor.
  const doSync = useCallback(async () => {
    setSyncing(true)
    setSyncNote(null)
    try {
      const res = await apiGet<{ project: unknown | null }>(
        `/api/members/lessons/${encodeURIComponent(lessonId)}/blocks/${encodeURIComponent(blockId)}/studio-submission`,
      )
      if (res?.project) {
        assertStudioLessonSeedCompatibility(res.project, content.initialProject, 'submitted')
        // Re-chaveia o id p/ a chave LOCAL deste bloco/perfil → o autosave grava
        // por cima do rascunho antigo (não volta a defasar no próximo open).
        handleRef.current?.replaceProject({ ...(res.project as Project), id: projectId })
        setSyncOpen(false)
      } else {
        setSyncNote(estudio.semEnvio)
      }
    } catch (cause) {
      setSyncNote(
        cause instanceof StudioLessonSeedCompatibilityError
          ? cause.message
          : 'Não consegui sincronizar agora. Tente de novo.',
      )
    } finally {
      setSyncing(false)
    }
  }, [lessonId, blockId, projectId, estudio.semEnvio, content.initialProject])

  const doRestart = useCallback(async () => {
    const opening = lessonArtRef.current
    const handle = handleRef.current
    if (!handle) return
    setRestarting(true)
    setRestartNote(null)
    try {
      // Drena qualquer autosave antigo antes da substituição. A gravação de reposição
      // apaga também partições de blocos/capa que o projeto inicial não possui.
      await handle.save()
      const observed = await readLocalProjectForReplacement(projectId, {
        ...storage,
        signal: opening?.signal,
      })
      // Data de agora: o recomeço é a versão mais nova, também diante de outro computador.
      const initial = await withLessonArt(
        {
          ...(content.initialProject as Project),
          id: projectId,
          updatedAt: Date.now(),
        },
        opening,
      )
      await replaceLocalProject(initial, {
        ...storage,
        expected: observed.baseline,
        signal: opening?.signal,
      })
      opening?.signal.throwIfAborted()
      if (lessonArtRef.current !== opening)
        throw new DOMException('A abertura do projeto mudou.', 'AbortError')
      // Uma nova instância também encerra qualquer leitura tardia dos blocos do
      // rascunho antigo, que usa o mesmo id local do projeto inicial.
      setSeed(initial)
      setStudioVersion((version) => version + 1)
      setRestartOpen(false)
      // O recomeço também vai para a conta (sem isso, outro computador traria o antigo).
      subirRef.current()
    } catch {
      setRestartNote('Não consegui recomeçar agora. Seu projeto continua como estava.')
    } finally {
      setRestarting(false)
    }
  }, [content.initialProject, projectId, withLessonArt, storage])

  // As duas versões guardadas neste navegador, com a hora e a miniatura (Explorador).
  const lerVersoes = useCallback(async () => {
    const ler = async (id: string) => {
      const [resumo, capa] = await Promise.all([
        studioMod?.loadProjectSummaryForCloud(id, storage) ?? null,
        studioMod?.loadProjectThumbForCloud(id, storage).catch(() => null) ?? null,
      ])
      return { quando: resumo?.updatedAt ?? null, capa }
    }
    const [daqui, outra] = await Promise.all([ler(projectId), ler(backupId)])
    return { daqui, outra }
  }, [studioMod, projectId, backupId, storage])

  // Troca o rascunho de agora com a "outra versão" guardada neste navegador.
  const doSwap = useCallback(async () => {
    const handle = handleRef.current
    if (!draftDeps || !studioMod) return
    setSwapping(true)
    setOtherNote(null)
    try {
      await handle?.save()
      const aberta = await swapOtherVersion(draftDeps)
      if (!aberta) {
        setHasOther(false)
        setOtherOpen(false)
        return
      }
      await reabrirDoDisco()
      setContaNote(null)
      setOtherOpen(false)
      subirRef.current()
    } catch {
      setOtherNote(rascunho.outraVersaoFalhou)
    } finally {
      setSwapping(false)
    }
  }, [draftDeps, studioMod, reabrirDoDisco, rascunho.outraVersaoFalhou])

  // O Studio LATCHA o adapter uma vez (memoizado por lessonId/blockId), mas `onShared` pode
  // mudar por render — lê via ref pra manter o adapter estável e ainda chamar o handler ATUAL.
  const onSharedRef = useRef(onShared)
  useEffect(() => {
    onSharedRef.current = onShared
  }, [onShared])
  // Ter ou não ter celebração é fixo por app (o kids sempre passa `onShared` na aula vitrine).
  const temCelebracao = Boolean(onShared)

  // Título/resumo do post pré-definidos pelo admin (vitrine): preenchem o Compartilhar e
  // ECONOMIZAM IA — com resumo, o dialog NÃO chama a IA (abre com este texto, editável). Vazio
  // (ou no Estúdio Completo, que nem passa isso) → a IA gera o rascunho.
  const presetTitle = content.showcase?.title
  const presetDescription = content.showcase?.summary
  // Capa padrão do curso (admin): fallback do print no dialog + preview. O servidor
  // re-resolve a URL de forma autoritativa ao publicar (não confia no cliente).
  const presetCoverUrl = content.showcase?.defaultCoverUrl
  // A leitura dos murais da criança (lote 17): só o player do Kids passa.
  const shareWalls = player?.shareWalls

  // Adapter de COMPARTILHAR (Mural) — só no kids (`enableShare`). O Studio o LATCHA
  // uma vez, então memoizamos por (lessonId, blockId): I/O do servidor vive aqui, a
  // UX no editor. ⚠️ SEM `generateDescription`: na AULA o projeto já é conhecido e o
  // admin define o resumo (`presetDescription`) — a criança só ajusta, sem IA. A IA
  // (gerar resumo) vive SÓ no Estúdio Completo (`studio-full-client`), onde o projeto
  // é livre. `publish` sobe o projeto inteiro + print por multipart e devolve os links.
  // C2b: no tablet da escola a publicação não abre (recusa explícita; o texto vai sob o editor).
  const publicationUnavailable = player?.publicationUnavailable
  const share = useMemo<StudioShareAdapter | undefined>(() => {
    if (!enableShare || !lessonId || publicationUnavailable) return undefined
    return {
      presetTitle,
      titleEditable: false,
      presetDescription,
      presetCoverUrl,
      proVerifiedCover: true,
      publication: createStudioPublicationAdapter(),
      // A aula é um projeto só: compartilhar de novo ATUALIZA o post. O que vai ao Mural é
      // o ENVIO, então "jogo igual" quer dizer: envie a versão nova à equipe primeiro.
      status: createStudioShareStatus(() => ({ kind: 'lesson', lessonId, blockId })),
      unchangedMessage: estudio.compartilharIgual,
      // Os murais da criança (lote 17): só o player do Kids passa a leitura.
      ...(shareWalls ? { walls: shareWalls } : {}),
      async publish({
        project,
        coverDataUrl,
        useAdminCover,
        keepCover,
        title,
        description,
        requestId,
        familyRequest,
        wall,
        authorship,
        origem,
      }) {
        const form = new FormData()
        // A autoria do projeto (Arquiteto): o BFF confere o formato e o hub saneia.
        if (authorship !== undefined) form.set('authorship', JSON.stringify(authorship))
        form.set('lessonId', lessonId)
        // O "De onde veio" do Construtor: dado do post (a lista vazia também vai).
        if (origem) form.set('origem', JSON.stringify(origem))
        if (familyRequest) form.set('familyRequest', '1')
        form.set('blockId', blockId)
        // O mural escolhido (lote 17): ausente = o Mural dos Criadores, o pedido de sempre.
        if (wall) form.set('wall', wall)
        form.set('description', description)
        form.set('title', title)
        form.set('clientIdempotencyKey', requestId ?? crypto.randomUUID())
        form.set(
          'project',
          new File([JSON.stringify(project)], 'project.json', { type: 'application/json' }),
        )
        if (coverDataUrl) {
          // ⚠️ NÃO usar fetch(data:) — a CSP (connect-src) bloqueia → "Failed to fetch".
          const blob = dataUrlBase64ToBlob(coverDataUrl)
          form.set('cover', new File([blob], 'cover', { type: blob.type || 'image/png' }))
        } else if (useAdminCover && !keepCover) {
          // Sem print/upload: o servidor usa a capa padrão do curso (resolve a URL lá).
          form.set('useDefaultCover', '1')
        }
        const res = await fetch('/api/studio/publish', { method: 'POST', body: form })
        const body = (await res.json().catch(() => null)) as {
          awaitingModeration?: boolean
          familyReview?: string
          error?: { code?: string }
          muralUrl?: string
          playUrl?: string
          publicationId?: string
          updated?: boolean
          moved?: boolean
          notice?: unknown
        } | null
        if (res.status === 403 && body?.error?.code === 'MURAL_PEDIDO_DA_ATIVIDADE')
          return { familyReview: 'required' as const }
        if (!res.ok) throw new Error(showcaseErrorMessage(body))
        if (body?.familyReview === 'requested') return { familyReview: 'requested' as const }
        if (familyRequest) throw new Error('Confira seu pedido no Mural.')
        return {
          ...(body?.awaitingModeration === true ? { awaitingModeration: true } : {}),
          muralUrl: body?.muralUrl,
          playUrl: body?.playUrl,
          publicationId: body?.publicationId,
          ...(body?.updated ? { updated: true } : {}),
          ...(body?.moved ? { moved: true } : {}),
          // O aviso da troca sem a atualização do post (lote 17).
          ...(typeof body?.notice === 'string' && body.notice ? { notice: body.notice } : {}),
        }
      },
      // Publicou pela 1ª vez: o kids abre a celebração e o ShareDialog fecha sozinho; o
      // adulto não tem celebração, então o dialog mostra a própria tela com o link. Uma
      // ATUALIZAÇÃO mostra sempre a tela do dialog ("Seu jogo foi atualizado!").
      onPublished: (result) => {
        if (!result.updated) onSharedRef.current?.(result)
      },
      showPublishedScreen: !temCelebracao,
    }
  }, [
    enableShare,
    publicationUnavailable,
    lessonId,
    blockId,
    estudio.compartilharIgual,
    presetTitle,
    presetDescription,
    presetCoverUrl,
    temCelebracao,
    shareWalls,
  ])

  const ready = StudioLesson !== null && seed?.id === projectId && !seedLoadFailed
  // A Cena Viva da faixa (C7b-a): numa aula da Cena Viva, a Faísca abre o editor no jeito dela (só
  // Blocos) e o Explorador vê as palavras ao lado das figuras. Fixado na montagem do editor.
  const cena = cenaVivaEditorSetup(player?.cenaViva, seed)
  // Quem está começando responde a uma pergunta; as outras faixas têm o campo Recado.
  const convite = cena.faisca || explorador ? 'Como foi montar o seu jogo?' : null
  const retryDraft = useLessonDraftRetry(
    channel ? player?.lessonDrafts : undefined,
    lessonId,
    blockId,
  )
  const savingDrafts = useLessonDraftEditor(
    channel ? player?.lessonDrafts : undefined,
    lessonId,
    'studio',
    blockId,
    {
      // Editor fora do ar (carregando ou com falha): não há edição na tela para guardar.
      save: async () => {
        if (!ready || !handleRef.current) return
        await handleRef.current.save()
        subirRef.current()
      },
      // Sem envio, o servidor pede o envio; envio sem impressão passa. Senão, o disco decide, e
      // só se ele acabou de ser salvo (com o salvar falhando, a tela pode estar à frente dele).
      matchesSubmission: async ({ saved }) => {
        if (!submitted || !sentFingerprint) return true
        if (!saved || !studioMod) return false
        const savedFingerprint = await diskFingerprint(studioMod, projectId, storage)
        return Boolean(
          savedFingerprint &&
            compareContentFingerprints(savedFingerprint, sentFingerprint) !== 'different',
        )
      },
    },
  )
  const mudouDepoisDoEnvio = Boolean(
    submitted && compareContentFingerprints(sentFingerprint, currentFingerprint) === 'different',
  )

  return (
    <div
      // Só o avanço da aula para a edição (a comunidade adulta nunca chega aqui).
      inert={savingDrafts || trazendoDaConta || undefined}
      aria-busy={savingDrafts || trazendoDaConta || undefined}
      className={cn(
        'flex flex-col gap-3 rounded-lg border border-border bg-card p-4',
        // Expandido: vira overlay em tela cheia por CSS (cobre a página; navbar = z-40).
        // O cabeçalho com "Reduzir" fica DENTRO do overlay → sempre clicável; menus/
        // diálogos portalados (z-50, depois no DOM) seguem por cima.
        // A lista já tem rolagem própria. Deixe espaço para o palco após a verificação.
        expanded &&
          'fixed inset-0 z-50 overflow-y-auto rounded-none [&_.sz-lesson-objectives-details]:max-h-[clamp(5rem,100dvh-46rem,12rem)]',
        // Modo guiada: o card cresce p/ preencher a coluna (pai = flex column com altura).
        fillHeight && !expanded && 'min-h-0 flex-1',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="sz-display text-base">{estudio.titulo}</h3>
          <LessonDraftStatus
            state={draftState}
            tool="studio"
            onRetry={retryDraft}
            onReload={async () => {
              // A página nova traz o Estúdio novo, que lê a versão da conta; o projeto da tela vai
              // ao disco antes (o autosave é debounced).
              // Com prazo: um IndexedDB travado deixava o botão desligado para sempre.
              await Promise.race([
                handleRef.current?.save().catch(() => {}),
                new Promise((resolve) => setTimeout(resolve, 3_000)),
              ])
              window.location.reload()
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LessonVideoToggle expanded={expanded} size="sm" />
          {hasOther ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setOtherNote(null)
                setOtherOpen(true)
              }}
              disabled={!ready || swapping}
            >
              <ArrowLeftRight className="size-4" />
              {rascunho.outraVersao}
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setRestartNote(null)
              setRestartOpen(true)
            }}
            disabled={!ready || restarting}
          >
            <RotateCcw className="size-4" />
            Recomeçar
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleExpanded}
            disabled={!ready}
            // O vídeo flutuante da aula nunca cobre a saída; num editor ele nasce embaixo (a barra de ferramentas mora logo abaixo daqui).
            {...(expanded ? { [EXPANDED_EXIT_ATTR]: EXPANDED_EXIT_EDITOR } : {})}
          >
            {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            {expanded ? 'Reduzir' : 'Expandir'}
          </Button>
          {content.purpose !== 'experiment' &&
            (!player?.submissionAllowedBlockIds ||
              player.submissionAllowedBlockIds.includes(blockId)) && (
              <Button
                size="sm"
                onClick={() => {
                  setTemplateWarning(
                    submitted &&
                      isInitialTemplateProject(
                        handleRef.current?.getProject(),
                        content.initialProject,
                      ),
                  )
                  setConfirmOpen(true)
                }}
                disabled={submitting || !ready}
              >
                {submitting ? <Spinner /> : <Send className="size-4" />}
                {submitted ? estudio.reenviar : estudio.enviar}
              </Button>
            )}
        </div>
      </div>

      {publicationUnavailable && content.showcase?.enabled ? (
        // C4: no tablet da escola o jogo vai ao mural DA ESCOLA (a professora aprova antes).
        player?.schoolWall && lessonId ? (
          <SchoolWallSend
            lessonId={lessonId}
            blockId={blockId}
            wall={player.schoolWall}
            drafts={player.lessonDrafts ?? null}
            refusal={
              studioProjectUsesUnreleasedExtension(content.initialProject)
                ? STUDIO_UNRELEASED_EXTENSION_REFUSAL
                : hasRecordedVoice
                  ? STUDIO_RECORDED_VOICE_REFUSAL
                  : undefined
            }
          />
        ) : (
          <p className="px-3 text-sm text-muted-foreground">{publicationUnavailable}</p>
        )
      ) : null}
      {lessonRuntime.loading || lessonRuntime.error ? (
        <div
          role="status"
          className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground"
        >
          {lessonRuntime.error ? (
            <span>{lessonRuntime.error}</span>
          ) : (
            <EsperaDaFaixa ferramenta="jogo" lugar="linha" />
          )}
          {lessonRuntime.error ? (
            <Button type="button" variant="outline" size="sm" onClick={lessonRuntime.retry}>
              Tentar novamente
            </Button>
          ) : null}
        </div>
      ) : null}
      <div
        className={cn(
          // Área generosa p/ programar (a página de aula já é largura total; aqui damos
          // mais ALTURA). `isolate`: PRENDE os z-index internos do Blockly (toolbox/flyout
          // têm z-index alto e VAZAVAM por cima do overlay de modais — ex.: o "Enviar ao
          // professor?"); isolando o container, o overlay de modal (z-50) cobre tudo atrás.
          'isolate overflow-hidden rounded-lg border border-border bg-muted',
          // Expandido: o editor cresce e ocupa todo o pai; normal: altura FIXA. ⚠️ Ela
          // era 44/60rem, de quando o editor pegava a LARGURA inteira da aula. Com as
          // seções, ele mora numa coluna de metade da tela, e 960px de altura ali viram
          // um retângulo estreito e comprido (relato da dona, 09/2026). Quem precisa de
          // mais espaço usa o "Expandir", que é tela cheia. Fixo em `rem` de propósito:
          // `vh` dependia da altura da janela e mudava de notebook para notebook.
          expanded
            ? 'min-h-[min(36rem,80dvh)] flex-1'
            : fillHeight
              ? 'min-h-[min(24rem,50dvh)] flex-1'
              : 'h-[36rem] shrink-0 lg:h-[40rem]',
        )}
      >
        {ready ? (
          // StudioLesson já desliga terminal/IA/profissional/export; aqui o
          // aluno corta também as extensões (editor enxuto na aula).
          <StudioLesson
            pedagogicalPresentation={creatorPresentation.presentation}
            presentationControls={creatorPresentation.controls}
            // O resumo dos casos de teste (Arquiteto: o resumo no envio e o "Para retomar").
            {...(reportTests ? { onStudentTestsRun: reportTests } : {})}
            key={studioVersion}
            ref={handleRef}
            initialProject={seed as Project}
            level={content.level}
            allowBlocks={content.allowBlocks}
            allowCategories={content.allowCategories}
            allowedModes={cena.blocksOnly ? ['blocks'] : content.allowedModes}
            // O Inventor que já escreveu código abre a parte na Ponte (prancha P2), quando ela deixa.
            initialMode={modoInicialDaAula({
              ponteAberta: player?.ponteAberta === true,
              soBlocos: cena.blocksOnly,
              pro: isProLesson,
              allowedModes: content.allowedModes,
            })}
            allowLevelReveal={content.allowLevelReveal}
            onChange={notifyProjectChange}
            pythonLevel={content.pythonLevel}
            features={{
              extensions: false,
              professional: isProLesson,
              terminal: false,
              faisca: cena.faisca,
              blockWords: true,
              explorador: cena.explorador,
              construtor: creatorBandDeProjeto(player?.creatorBand),
              inventor: creatorBandIsInventor(player?.creatorBand),
              arquiteto: creatorBandArquitetoMais(player?.creatorBand),
            }}
            proRuntime={proRuntime}
            projectMuted={jogoDaFestaAberto || undefined}
            runtimeEnvironment={lessonRuntime.environment}
            share={share}
            // O gravador das falas da Cena Viva: só com a chave dos pais (o Kids decide no servidor).
            recordedSpeechAllowed={player?.recordedSpeech === true}
            // O "Compartilhar" da aula só habilita DEPOIS de enviar à equipe (publicar exige
            // a entrega; o members também barra com SHOWCASE_NOT_ELIGIBLE). Depois dele,
            // compartilhar de novo ATUALIZA o mesmo post (sem trava de uma vez só).
            shareDisabledReason={share && !submitted ? estudio.compartilharDepois : undefined}
            // Item ⋯ → "Trazer o que eu enviei" (só na aula; abre a confirmação).
            onCloudSync={lessonId ? openSync : undefined}
            persistence={persistence}
            blockUnloadWhenDirty={false}
            {...(schoolMultiplayer
              ? { multiplayerRooms: 'school' as const, multiplayerOnline: schoolMultiplayer }
              : {})}
          />
        ) : seedLoadFailed && !seedLoadFailure?.storageRecovery && !seedLoadFailure?.recovery ? (
          // Sem cópia a recuperar: na Faísca, a peça "não abriu" (estados da Faísca, 16/12/2026).
          <NaoAbriuDaFaixa
            ferramenta="estudio"
            titulo="Seu jogo não abriu"
            detalhe="Ele continua guardado."
            tentarDeNovo={() => {
              if (admission && !admission.bound && onAdmissionRetry) onAdmissionRetry()
              else setSeedLoadAttempt((attempt) => attempt + 1)
            }}
            padrao={
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                <p role="alert" className="text-sm text-muted-foreground">
                  {seedLoadFailure?.message ?? estudio.erroAoAbrir}
                </p>
                <Button
                  variant="outline"
                  onClick={() => {
                    if (admission && !admission.bound && onAdmissionRetry) onAdmissionRetry()
                    else setSeedLoadAttempt((attempt) => attempt + 1)
                  }}
                >
                  Tentar novamente
                </Button>
              </div>
            }
          />
        ) : seedLoadFailed ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <p role="alert" className="text-sm text-muted-foreground">
              {seedLoadFailure?.message ?? estudio.erroAoAbrir}
            </p>
            <Button
              variant="outline"
              onClick={() => {
                if (admission && !admission.bound && onAdmissionRetry) onAdmissionRetry()
                else setSeedLoadAttempt((attempt) => attempt + 1)
              }}
            >
              Tentar novamente
            </Button>
            {seedLoadFailure?.storageRecovery ? (
              <LessonStorageRecovery
                identity={seedLoadFailure.storageRecovery.identity}
                copies={RECOVERY_COPIES}
                allowContinueCurrent={seedLoadFailure.storageRecovery.allowContinueCurrent}
                onPrepared={() => {
                  if (onAdmissionRetry) onAdmissionRetry()
                  else setSeedLoadAttempt((attempt) => attempt + 1)
                }}
              />
            ) : null}
            {seedLoadFailure?.recovery && studioMod ? (
              <Button
                variant="outline"
                onClick={() => {
                  void studioMod
                    .validateCloudProjectSnapshot(seedLoadFailure.recovery)
                    .then(({ project }) => studioMod.downloadProjectAsJSON(project))
                    .catch(() =>
                      setError(
                        'Não foi possível baixar o projeto salvo. O original continua guardado.',
                      ),
                    )
                }}
              >
                Baixar projeto salvo
              </Button>
            ) : null}
          </div>
        ) : (
          <EsperaDaFaixa
            ferramenta="estudio"
            lugar="parte"
            padrao={
              <div className="flex h-full items-center justify-center gap-2 text-sm text-muted-foreground">
                <Spinner /> Carregando o Estúdio...
              </div>
            }
          />
        )}
      </div>

      <SectionProjectCheck
        blockId={blockId}
        handleRef={handleRef}
        subscribeProjectChanges={subscribeProjectChanges}
      />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {artNote ? (
        <p role="status" className="text-sm text-muted-foreground">
          {estudio.desenhoNaoVeio}
        </p>
      ) : null}
      {modelNote ? (
        <p role="status" className="text-sm text-muted-foreground">
          {modelNote === 'permanent' ? estudio.modeloNaoServe : estudio.modeloNaoVeio}
        </p>
      ) : null}

      {submitted ? (
        <div className="space-y-1">
          <p className="inline-flex items-center gap-2 text-sm text-accent dark:text-primary">
            <CheckCircle2 className="size-4" />
            {estudio.enviado(submittedAt ? new Date(submittedAt).toLocaleString('pt-BR') : null)}
          </p>
          {mudouDepoisDoEnvio ? (
            <p className="sz-lesson-draft-outdated text-sm font-medium">{rascunho.mudouProjeto}</p>
          ) : null}
          {contaNote ? <p className="text-sm text-muted-foreground">{contaNote}</p> : null}
          {/* O professor carimbou "já conferi". Não é nota: é ele dizendo que viu. */}
          {reviewed ? (
            <p className="flex items-center gap-2 text-sm text-success">
              <CheckCheck className="size-4" />
              {estudio.conferido}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          {player?.submissionAllowedBlockIds && !player.submissionAllowedBlockIds.includes(blockId)
            ? estudio.continueConstruindo
            : estudio.paraConcluir}
        </p>
      )}

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={submitted ? estudio.confirmarReenviar : estudio.confirmarEnviar}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmOpen(false)}
              disabled={submitting}
            >
              {explorador ? 'Agora não' : 'Cancelar'}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setConfirmOpen(false)
                void submit()
              }}
              disabled={submitting || voiceBusy}
            >
              <Send className="size-4" />
              {submitted ? 'Reenviar' : 'Enviar'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          {submitted ? estudio.vaiReceberDeNovo : estudio.vaiReceber} Você pode continuar editando e
          enviar de novo quando quiser.
        </p>
        {explorador ? (
          // Quem ainda está aprendendo a ler ouve a janela antes de enviar.
          <ZappyOuvirButton
            className="mt-3"
            textos={[
              submitted ? estudio.confirmarReenviar : estudio.confirmarEnviar,
              submitted ? estudio.vaiReceberDeNovo : estudio.vaiReceber,
              'Você pode continuar editando e enviar de novo quando quiser.',
              ...(templateWarning
                ? ['Ele ainda está igual ao começo. Quer mudar uma coisa antes?']
                : []),
            ]}
            rotulo="Ouvir antes de enviar"
          />
        ) : null}
        {templateWarning ? (
          explorador ? (
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-[#fff3c4] px-4 py-3 text-[#5b3a00]">
              <Lightbulb className="size-6 shrink-0" aria-hidden />
              <p className="min-w-0 flex-[1_1_14rem] font-extrabold">
                Ele ainda está igual ao começo. Quer mudar uma coisa antes?
              </p>
              <Button variant="outline" size="sm" onClick={() => setConfirmOpen(false)}>
                <Undo2 className="size-4" />
                Voltar e mudar
              </Button>
            </div>
          ) : (
            <p className="mt-3 text-sm font-medium text-destructive">
              {estudio.avisoProjetoInicial}
            </p>
          )
        ) : null}
        {resumoTestes ? (
          <p role="status" className="mt-3 rounded-lg bg-muted/60 px-3 py-2 text-sm">
            <b>Casos de teste:</b> {resumoTestes.passed} de {resumoTestes.total}{' '}
            {resumoTestes.passed === 1 ? 'passou' : 'passaram'}
            {resumoTestes.firstFailed ? ` · falhou: ${resumoTestes.firstFailed}` : ''}.
          </p>
        ) : null}
        <div className="mt-4 flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <label
              htmlFor="studio-teacher-message"
              className={convite ? 'sz-display text-lg' : 'font-medium text-sm'}
            >
              {convite ?? estudio.recado}{' '}
              <span className="font-normal text-sm text-muted-foreground">(opcional)</span>
            </label>
            {convite && !voiceBusy ? (
              <ZappyOuvirButton compacto textos={[convite]} rotulo="Ouvir a pergunta" />
            ) : null}
          </div>
          <Textarea
            id="studio-teacher-message"
            value={message}
            onChange={(e) => {
              setMessage(e.target.value.slice(0, MESSAGE_MAX))
              if (!e.target.value.trim()) setMessageSpoken(false)
            }}
            maxLength={MESSAGE_MAX}
            rows={3}
            disabled={submitting}
            placeholder={
              convite ? 'Se quiser, conte o que achou da brincadeira.' : estudio.recadoExemplo
            }
          />
          {player?.voiceInput ? (
            <VoiceInputButton
              teamMessage
              viewerId={player.viewerId}
              value={message}
              maxLength={MESSAGE_MAX}
              onChange={setMessage}
              onSpoken={() => setMessageSpoken(true)}
              onBusyChange={setVoiceBusy}
              textareaId="studio-teacher-message"
              destaque={cena.faisca}
              disabled={submitting}
            />
          ) : null}
        </div>
      </Dialog>

      <Dialog
        open={enviou}
        onClose={() => setEnviou(false)}
        title="Seu jogo foi!"
        footer={
          <Button size="sm" onClick={() => setEnviou(false)}>
            <ArrowRight className="size-4" />
            Continuar a aula
          </Button>
        }
      >
        <div className="flex items-center gap-4">
          <ZappyStill expression="celebrating" className="size-20 shrink-0" />
          <p className="min-w-0 flex-1 font-extrabold text-lg">{JOGO_FOI}</p>
          <ZappyOuvirButton compacto textos={['Seu jogo foi!', JOGO_FOI]} className="fx-ouvir" />
        </div>
      </Dialog>

      <Dialog
        open={syncOpen}
        onClose={() => setSyncOpen(false)}
        title="Trazer o que você enviou?"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSyncOpen(false)}
              disabled={syncing}
            >
              Cancelar
            </Button>
            <Button size="sm" onClick={() => void doSync()} disabled={syncing}>
              {syncing ? <Spinner /> : null}
              Trazer
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">{estudio.trazerExplica}</p>
        {syncNote ? <p className="mt-2 text-sm text-destructive">{syncNote}</p> : null}
      </Dialog>

      {explorador && otherOpen ? (
        <DuasVersoesDoExplorador
          titulo="Este jogo mudou em outro computador."
          icone={Gamepad2}
          carregar={lerVersoes}
          trocando={swapping}
          aviso={otherNote}
          onTrocar={() => void doSwap()}
          onFechar={() => setOtherOpen(false)}
        />
      ) : null}
      <Dialog
        open={otherOpen && !explorador}
        onClose={() => setOtherOpen(false)}
        title={rascunho.outraVersaoTitulo}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOtherOpen(false)}
              disabled={swapping}
            >
              Cancelar
            </Button>
            <Button size="sm" onClick={() => void doSwap()} disabled={swapping}>
              {swapping ? <Spinner /> : <ArrowLeftRight className="size-4" />}
              {rascunho.trazer}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">{rascunho.outraVersaoExplica}</p>
        {otherNote ? <p className="mt-2 text-sm text-destructive">{otherNote}</p> : null}
      </Dialog>

      <Dialog
        open={restartOpen}
        onClose={() => setRestartOpen(false)}
        title="Recomeçar do projeto inicial?"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRestartOpen(false)}
              disabled={restarting}
            >
              Cancelar
            </Button>
            <Button size="sm" onClick={() => void doRestart()} disabled={restarting}>
              {restarting ? <Spinner /> : <RotateCcw className="size-4" />}
              Recomeçar
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">{estudio.recomecarExplica}</p>
        {restartNote ? <p className="mt-2 text-sm text-destructive">{restartNote}</p> : null}
      </Dialog>
    </div>
  )
}

/** O último resultado dos casos de teste deste projeto, lido quando o envio abre. */
function useResumoDosTestes(projectId: string | null) {
  const [resumo, setResumo] = useState<{
    total: number
    passed: number
    firstFailed: string | null
  } | null>(null)
  useEffect(() => {
    setResumo(null)
    if (!projectId) return
    let vivo = true
    fetch(`/api/studio/student-test-runs?projeto=${encodeURIComponent(projectId)}`, {
      credentials: 'same-origin',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          body: {
            run?: { total: number; passed: number; firstFailed: string | null } | null
          } | null,
        ) => {
          if (vivo && body?.run) setResumo(body.run)
        },
      )
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [projectId])
  return resumo
}
