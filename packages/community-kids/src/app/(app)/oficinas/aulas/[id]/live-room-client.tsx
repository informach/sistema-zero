'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { lessonCompletionRequirements } from '@sistemazero/core/learning'
import type { LiveRoomView } from '@sistemazero/core/live'
import { DialogueBlockView } from '@sistemazero/member-shell/components/dialogue-block'
import { AvisoDeFalha, Botao, Selo } from '@sistemazero/member-shell/components/kids'
import {
  type LessonHelpFormView,
  type LessonPlayerContextValue,
  LessonPlayerProvider,
} from '@sistemazero/member-shell/components/lesson-player-context'
import {
  LessonSections,
  useLessonLearning,
} from '@sistemazero/member-shell/components/lesson-sections'
import {
  TELAS_DO_KIDS,
  useRevisaoDaOficina,
} from '@sistemazero/member-shell/components/live/kids/index'
import { LiveClassroom } from '@sistemazero/member-shell/components/live/live-classroom'
import { LiveRoomOptionsProvider } from '@sistemazero/member-shell/components/live/live-room-options'
import {
  LiveLessonClosed,
  LiveLessonSkeleton,
  useLiveLesson,
} from '@sistemazero/member-shell/components/live/use-live-lesson'
import {
  creationSourceFromServer,
  lessonDraftCloudForSource,
} from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import type { LiveLessonSlotProps } from '@sistemazero/member-shell/lib/live/lesson-slot'
import { schoolOriginLessonDraftCloudFor } from '@sistemazero/member-shell/lib/school-lesson-draft-transport'
import { useLessonRefresh } from '@sistemazero/member-shell/lib/use-lesson-refresh'
import videoGateVoice from '@sistemazero/member-shell/lib/zappy-video-gate-voice.json'
import { Check } from 'lucide-react'
import { type ComponentProps, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useFocusMode } from '@/components/kids/focus-mode'
import { KidsLessonBlocks } from '@/components/kids/kids-lesson-blocks'
import { LessonActionEvidence } from '@/components/kids/lesson-action-evidence'
import { KidsMascotAnimated } from '@/components/kids/mascot-animated'
import { AjudaDaAula } from '@/components/kids/moldura/ajuda-da-aula'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { useFaixa } from '@/components/kids/moldura/faixa'
import { RostoDaEquipe } from '@/components/kids/recados/equipe'
import { apiSend } from '@/lib/api'
import { conclusaoRecusada } from '@/lib/lesson-copy'
import { schoolOriginLessonPlayer } from '@/lib/school-origin-lesson'
import type { LessonCompleteResult, LessonDetailView } from '@/lib/types'

interface Viewer {
  viewerId: string | null
  viewerWatermark: string | null
  lessonDraftsEnabled: boolean
  voiceInput: boolean
  /**
   * E-7: o "Preciso de ajuda" só na sessão de estudo da criança (em casa, com a conta da família).
   * No tablet da escola (crachá) o pedido não tem caminho, e no encontro presencial a educadora
   * está na sala: o botão não aparece.
   */
  helpRequests: boolean
  /** A aula lida pela página no servidor (o primeiro quadro já com a aula). */
  initialLesson?: LessonDetailView | null
}

/** Navegação COMPLETA de propósito: a câmera só é liberada pela política da rota da sala. */
function AltoDaSala(props: Pick<ComponentProps<typeof AltoDaPagina>, 'titulo' | 'frase' | 'fala'>) {
  // O alto da página sai ao entrar na chamada, que tem a própria barra.
  const { setLiveOverview } = useFocusMode()
  useLayoutEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)')
    const atualizar = () => setLiveOverview(desktop.matches)
    atualizar()
    desktop.addEventListener('change', atualizar)
    return () => {
      desktop.removeEventListener('change', atualizar)
      setLiveOverview(false)
    }
  }, [setLiveOverview])
  return (
    <AltoDaPagina
      {...props}
      voltar={{ label: 'Voltar para Oficinas', onClick: () => window.location.assign('/oficinas') }}
    />
  )
}

/** A sala da criança: a sala ao vivo do member-shell com a aula do encontro no slot da aula. */
export function LiveRoomClient({
  sessionId,
  initialRoom,
  viewerId,
  viewerWatermark,
  lessonDraftsEnabled,
  voiceInput,
  helpRequests,
  initialLesson,
  faixa: daSessao,
  avatarPhotoUrl = null,
}: {
  sessionId: string
  initialRoom?: LiveRoomView | null
  /** Sem ela, a da moldura e, na falta das duas, a do meio, como nas outras páginas. */
  faixa?: AgeBand | null
  /** O personagem que a turma vê com a câmera desligada. */
  avatarPhotoUrl?: string | null
} & Viewer) {
  // Estável: a sala memoriza a aula pelo slot, e um `renderLesson` novo a refaria inteira.
  const renderLesson = useCallback(
    (slot: LiveLessonSlotProps) => (
      <KidsLiveLesson
        slot={slot}
        viewer={{
          viewerId,
          viewerWatermark,
          lessonDraftsEnabled,
          voiceInput,
          helpRequests,
          initialLesson,
        }}
      />
    ),
    [viewerId, viewerWatermark, lessonDraftsEnabled, voiceInput, helpRequests, initialLesson],
  )
  const daMoldura = useFaixa()
  const faixa = daSessao ?? daMoldura ?? 'construtor'
  const options = useMemo(
    () => ({
      // Só o Inventor manda a pergunta para quem conduz sem a turma ver.
      perguntaParaQuemConduz: faixa === 'inventor',
      telas: TELAS_DO_KIDS,
      kids: { faixa, avatarPhotoUrl, Alto: AltoDaSala, Rosto: RostoDaEquipe },
    }),
    [faixa, avatarPhotoUrl],
  )
  return (
    <LiveRoomOptionsProvider value={options}>
      <div className="kz-oficina px-(--fx-margem)">
        <LiveClassroom
          sessionId={sessionId}
          renderLesson={renderLesson}
          initialRoom={initialRoom}
        />
      </div>
    </LiveRoomOptionsProvider>
  )
}

/**
 * A aula do encontro com o player de aula do Kids (o mesmo contexto da página de fase): a
 * transmissão no lugar do vídeo, as partes conduzidas e o Estúdio no projeto ao vivo.
 */
function KidsLiveLesson({ slot, viewer }: { slot: LiveLessonSlotProps; viewer: Viewer }) {
  const { lesson, error, closed, reload, onSectionChange } = useLiveLesson(
    slot,
    viewer.initialLesson,
  )
  // A vaga ainda não abriu esta aula: espera gentil (abre sozinha), nunca um erro cru.
  if (closed) return <LiveLessonClosed stage={slot.stage} />
  if (error && !lesson) return <AvisoDeFalha>{error}</AvisoDeFalha>
  if (!lesson) return <LiveLessonSkeleton stage={slot.stage} label="Abrindo a aula…" />
  return (
    <KidsLiveLessonPlayer
      key={`${viewer.viewerId}:${lesson.id}`}
      slot={slot}
      lesson={lesson}
      viewer={viewer}
      reload={reload}
      onSectionChange={onSectionChange}
    />
  )
}

function KidsLiveLessonPlayer({
  slot,
  lesson,
  viewer,
  reload,
  onSectionChange,
}: {
  slot: LiveLessonSlotProps
  lesson: LessonDetailView
  viewer: Viewer
  reload(): void
  onSectionChange(posicao: { sectionId: string }): void
}) {
  const revisao = useRevisaoDaOficina()
  const { viewerId, viewerWatermark, voiceInput, lessonDraftsEnabled, helpRequests } = viewer
  // Junta os pedidos e espera a atividade ampliada fechar; aqui atualizar é RELER a aula.
  const refreshLesson = useLessonRefresh(reload)
  const learning = useLessonLearning(lesson, viewerId)
  // C3b: o perfil que a família assumiu da escola guarda no escritor canônico, o mesmo do tablet
  // (os rascunhos de lá abrem aqui). Quem decide é o servidor, na leitura da aula. Revisão do C3b:
  // antes da admissão (`school_origin_preparing`) nenhum escritor guardaria, então não há nuvem.
  const draftSource = lesson.lessonDraftSource
  // Galeria da aula em casa (09/12/2026): o perfil de origem da escola com a fonte em `canonical`
  // usa a galeria de sempre (o servidor diz, na leitura da aula).
  const schoolOriginCreationSource = lesson.creationSource
  const lessonDrafts = useMemo(
    () =>
      lessonDraftsEnabled &&
      viewerId &&
      typeof window !== 'undefined' &&
      draftSource !== 'school_origin_preparing'
        ? draftSource === 'canonical'
          ? schoolOriginLessonDraftCloudFor({ lessonId: lesson.id, viewerId })
          : // Virada, lote V6: `canonical_subject` (o transporte de todo sujeito), `migrating` (a
            // nuvem da pausa) ou nada (a nuvem V1 de sempre, `lessonDraftCloudFor`).
            lessonDraftCloudForSource(creationSourceFromServer(draftSource), {
              lessonId: lesson.id,
              viewerId,
            })
        : null,
    [lessonDraftsEnabled, viewerId, draftSource, lesson.id],
  )
  const requirements = lessonCompletionRequirements({
    ...lesson,
    learningProgress: learning.progress,
  })
  const completeBlocked = requirements.some((r) => !r.complete)
  const [completing, setCompleting] = useState(false)
  const completedRef = useRef(lesson.completed)
  // A mesma régua do gravado: XP, foguinho e missões contam pela conclusão da aula.
  const complete = useCallback(async () => {
    if (completedRef.current) return
    setCompleting(true)
    try {
      const res = await apiSend<LessonCompleteResult>(
        `/api/members/lessons/${encodeURIComponent(lesson.id)}/complete`,
        'POST',
      )
      completedRef.current = true
      const xp = res.gamification?.xpAwarded ?? 0
      toast.success(xp > 0 ? `Aula concluída! +${xp} XP` : 'Aula concluída!')
      refreshLesson()
    } catch (cause) {
      toast.error(conclusaoRecusada(cause))
    } finally {
      setCompleting(false)
    }
  }, [lesson.id, refreshLesson])
  const playerContext = useMemo<LessonPlayerContextValue>(
    () => ({
      lessonId: lesson.id,
      creatorBand: lesson.creatorBand ?? null,
      // O Ouvir das telas de faixa nos blocos do Pinta e do Molda: a voz do Zappy (só o Kids).
      creatorZappyVoice: true,
      courseSlug: slot.lesson.courseSlug,
      showActivityRequirement: false,
      viewerWatermark,
      viewerId,
      voiceInput,
      initialPositionSeconds: lesson.positionSeconds,
      learningProgress: learning.progress,
      onLearningProgress: learning.onProgress,
      refreshAfterLearning: refreshLesson,
      refreshAfterQuiz: refreshLesson,
      refreshAfterStudio: refreshLesson,
      lessonDrafts,
      // C3b: em casa, o perfil assumido da escola envia o desenho do Pinta pelo objeto canônico
      // (revisão do C3b) e a galeria é a da aula (D3); antes da admissão, o editor não abre.
      // Galeria da aula em casa (09/12/2026): com a fonte em `canonical`, a galeria de sempre.
      ...schoolOriginLessonPlayer(draftSource, schoolOriginCreationSource),
      // Virada, lote V6: o seletor da galeria lista do armazenamento que a leitura da aula indicou.
      ...(creationSourceFromServer(draftSource) === 'legacy'
        ? {}
        : { creationSource: creationSourceFromServer(draftSource) }),
      // ⭐ O bloco Estúdio é o projeto AO VIVO (com a ajuda da professora) e publica no Mural.
      liveWorkspace: slot.liveWorkspace ? { ...slot.liveWorkspace, publishToMural: true } : null,
      // A dúvida da criança vai à equipe do encontro (o servidor confere a vaga atual).
      ...(slot.occurrenceId && !slot.teacher && helpRequests
        ? {
            helpRouting: true,
            helpOrigin: { kind: 'workshop_occurrence' as const, occurrenceId: slot.occurrenceId },
          }
        : {}),
      renderHelpForm: (form: LessonHelpFormView) => (
        <AjudaDaAula
          form={form}
          temBlocos={lesson.blocks.some((bloco) => bloco.kind === 'studio')}
        />
      ),
      renderActionEvidence: (result) => <LessonActionEvidence result={result} />,
      videoGateMascot: <KidsMascotAnimated expression="happy" className="size-20 sm:size-24" />,
      videoGateAudioUrl: videoGateVoice.url,
      renderInstruction: (text, pose = 'speaking', speech) => (
        <DialogueBlockView
          content={{ kind: 'dialogue', text, pose }}
          speech={speech}
          mascot={<KidsMascotAnimated expression={pose} className="size-16 sm:size-20" />}
        />
      ),
    }),
    [
      lesson.id,
      lesson.blocks,
      lesson.creatorBand,
      lesson.positionSeconds,
      learning.progress,
      learning.onProgress,
      slot.lesson.courseSlug,
      slot.liveWorkspace,
      slot.occurrenceId,
      slot.teacher,
      viewerWatermark,
      viewerId,
      voiceInput,
      helpRequests,
      refreshLesson,
      lessonDrafts,
      draftSource,
      schoolOriginCreationSource,
    ],
  )
  // O player fornece a marca d'água, mesmo quando só a gravação está visível.
  if (revisao?.resumo) {
    return revisao.resumo === 'gravacao' ? (
      <LessonPlayerProvider value={playerContext}>{slot.stage}</LessonPlayerProvider>
    ) : null
  }
  const completionAction = lesson.completed ? (
    <Selo tipo="feito" icone={Check}>
      Aula concluída
    </Selo>
  ) : (
    <Botao
      papel="terminar"
      disabled={completeBlocked}
      ocupado={completing && 'Guardando'}
      onClick={() => void complete()}
    >
      Concluir aula
    </Botao>
  )
  return (
    <LessonPlayerProvider value={playerContext}>
      <LessonSections
        lesson={lesson}
        kids
        lessonTitle={lesson.title}
        immersive
        stage={slot.stage}
        stageLayout={slot.stageLayout}
        sectionControl={slot.sectionControl}
        completionAction={completionAction}
        completionMessage={
          completeBlocked && !lesson.completed ? 'Termine o que esta aula pede para concluir' : null
        }
        onSectionChange={onSectionChange}
        renderBlocks={(blocks) => <KidsLessonBlocks blocks={blocks} />}
      />
    </LessonPlayerProvider>
  )
}
