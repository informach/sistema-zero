'use client'

import { lessonCompletionRequirements } from '@sistemazero/core/learning'
import { DialogueBlockView } from '@sistemazero/member-shell/components/dialogue-block'
import {
  useLearningDocumentScope,
  useSelectedLearningProfile,
} from '@sistemazero/member-shell/components/learning-document-provider'
import {
  type LessonPlayerContextValue,
  LessonPlayerProvider,
} from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonProgressBar } from '@sistemazero/member-shell/components/lesson-progress-bar'
import { LessonResume } from '@sistemazero/member-shell/components/lesson-resume'
import {
  LessonSections,
  useLessonLearning,
} from '@sistemazero/member-shell/components/lesson-sections'
import { LessonActionEvidence } from '@sistemazero/member-shell/components/lesson-ui/action-evidence'
import { CreatorBackButton } from '@sistemazero/member-shell/components/lesson-ui/back-button'
import { CreatorLessonBlocks } from '@sistemazero/member-shell/components/lesson-ui/blocks'
import { LessonCelebration } from '@sistemazero/member-shell/components/lesson-ui/celebration'
import { createAdultLessonDraftScope } from '@sistemazero/member-shell/lib/adult-lesson-draft-scope'
import { creationSourceFromServer } from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import { upToDateWorkspaceIds } from '@sistemazero/member-shell/lib/lesson-draft-cloud'
import type { KidsLessonDraftCloud } from '@sistemazero/member-shell/lib/lesson-draft-transport'
import type {
  CourseProgressView,
  GamificationDelta,
  LessonCompleteResult,
} from '@sistemazero/member-shell/lib/types'
import { useLearningRouter as useRouter } from '@sistemazero/member-shell/lib/use-learning-router'
import { useLessonRefresh } from '@sistemazero/member-shell/lib/use-lesson-refresh'
import videoGateVoice from '@sistemazero/member-shell/lib/zappy-video-gate-voice.json'
import { EdgePanelHandle } from '@sistemazero/ui/edge-panel-handle'
import { Spinner } from '@sistemazero/ui/spinner'
import { CheckCircle2, X } from 'lucide-react'
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import type { RatingViewer } from '@/components/community/course-rating-flow'
import { useAdultGamification } from '@/components/community/gamification-provider'
import { LessonOutlineContent } from '@/components/community/lesson-outline-content'
import { ProximoPasso, TextoMaiorButton } from '@/components/familia/learn/proximo-passo'
import { type ApiError, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import type { CourseDetailView, LessonDetailView } from '@/lib/types'

interface Props {
  course: CourseDetailView
  lesson: LessonDetailView
  /**
   * Próxima aula na ORDEM, ignorando a trava — destino do avanço APÓS concluir
   * (concluir a atual destrava a próxima). `null` só na última aula do curso.
   */
  nextLessonHref: string | null
  /** Rótulo do watermark do player de vídeo (adulto = e-mail do aluno). */
  viewerWatermark: string | null
  /** Id da sessão (conta) — isola o rascunho LOCAL do Estúdio por usuário. */
  viewerId: string | null
  viewerSessionId: string | null
  lessonDraftsEnabled: boolean
  creationSharingEnabled: boolean
  /** Identidade exibida no agradecimento do rating (avatar + nome). */
  viewer: RatingViewer
  /** Página de vendas do curso (salesPageUrl ?? FUNNEL_URL) — modal Compartilhar. */
  shareUrl: string | null
}

export function LessonPlayer(props: Props) {
  const { viewerId, viewerSessionId, lessonDraftsEnabled } = props
  const documentScope = useLearningDocumentScope()
  const selectedProfileId = useSelectedLearningProfile(viewerId, 'adult')
  if (selectedProfileId && documentScope?.sessionId !== viewerSessionId)
    throw new TypeError('A sessão do histórico mudou. Abra esta aula novamente.')
  const lessonId = props.lesson.id
  // Virada, lote V6: a fonte que a leitura da aula disse (o servidor decide).
  const draftSource = creationSourceFromServer(props.lesson.lessonDraftSource)
  const owner = JSON.stringify([
    viewerId,
    viewerSessionId,
    selectedProfileId,
    lessonId,
    draftSource,
  ])
  const enabled = Boolean(lessonDraftsEnabled && viewerId && viewerSessionId)
  const [entry, setEntry] = useState<{
    owner: string
    epoch: string
    scope: ReturnType<typeof createAdultLessonDraftScope>
  } | null>(null)
  useLayoutEffect(() => {
    if (!lessonDraftsEnabled || !viewerId || !viewerSessionId) {
      setEntry(null)
      return
    }
    const scope = createAdultLessonDraftScope({
      viewerId,
      sessionId: viewerSessionId,
      ...(selectedProfileId ? { selectedProfileId } : {}),
      lessonId,
      source: draftSource,
    })
    setEntry({
      owner,
      epoch: crypto.randomUUID(),
      scope,
    })
    return () => {
      void scope.close()
    }
  }, [
    lessonDraftsEnabled,
    viewerId,
    viewerSessionId,
    selectedProfileId,
    lessonId,
    draftSource,
    owner,
  ])
  // Não montar o editor sem sua fila para depois trocar a persistência que ele já semeou.
  if (enabled && (!entry || entry.owner !== owner)) return <Spinner />
  return (
    <LessonResume key={enabled ? entry?.epoch : owner} lesson={props.lesson} viewerId={viewerId}>
      {(lesson) => (
        <ResumedLessonPlayer
          {...props}
          lesson={lesson}
          lessonDrafts={enabled ? entry?.scope.cloud : undefined}
        />
      )}
    </LessonResume>
  )
}

function ResumedLessonPlayer({
  course,
  lesson,
  nextLessonHref,
  viewerWatermark,
  viewerId,
  lessonDrafts,
  creationSharingEnabled,
  viewer,
  shareUrl,
}: Props & { lessonDrafts?: KidsLessonDraftCloud }) {
  const router = useRouter()
  const gamification = useAdultGamification()
  // Junta os pedidos e espera a atividade ampliada fechar (ver `use-lesson-refresh`).
  const refreshLesson = useLessonRefresh(() => router.refresh())
  const learning = useLessonLearning(lesson, viewerId)
  const requirements = lessonCompletionRequirements({
    ...lesson,
    learningProgress: learning.progress,
  })
  const missing = (reason: string) => requirements.some((r) => !r.complete && r.reason === reason)
  const blockedByLearning =
    missing('LEARNING_GATE_INCOMPLETE') || missing('SECTION_GATE_INCOMPLETE')
  const blockedByPinta = missing('PINTA_GATE_NOT_SUBMITTED')
  const blockedByPensa = missing('PENSA_GATE_NOT_SUBMITTED')
  const blockedByMolda = missing('MOLDA_GATE_NOT_SUBMITTED')

  const [celebration, setCelebration] = useState<{
    progress: CourseProgressView
    progressAfter: CourseProgressView
    publicationPending: boolean
    gamification: GamificationDelta | null
  } | null>(null)
  const [completing, setCompleting] = useState(false)
  const [outlineOpen, setOutlineOpen] = useState(false)
  const [sectionPosition, setSectionPosition] = useState<{ index: number; total: number } | null>(
    () => {
      const sections = lesson.sections ?? []
      if (sections.length === 0) return null
      const savedIndex = sections.findIndex(
        (section) => section.id === lesson.learningProgress?.sectionId,
      )
      return { index: savedIndex >= 0 ? savedIndex : 0, total: sections.length }
    },
  )
  const courseHref = `/cursos/${encodeURIComponent(course.slug)}`

  const blockedByQuiz = missing('QUIZ_GATE_NOT_PASSED')
  const blockedByStudio = missing('STUDIO_GATE_NOT_SUBMITTED')
  const blockedByComingSoon = missing('LESSON_COMING_SOON')

  const completeBlocked = requirements.some((r) => !r.complete)

  const completedRef = useRef(lesson.completed)
  const actionLifetime = useRef<symbol | null>(null)
  useLayoutEffect(() => {
    const lifetime = Symbol()
    actionLifetime.current = lifetime
    return () => {
      if (actionLifetime.current === lifetime) actionLifetime.current = null
    }
  }, [])
  const complete = useCallback(async () => {
    const lifetime = actionLifetime.current
    if (!lifetime || completedRef.current) return
    const current = () => actionLifetime.current === lifetime
    setCompleting(true)
    try {
      const sendCompletion = () =>
        apiSend<LessonCompleteResult>(
          `/api/members/lessons/${encodeURIComponent(lesson.id)}/complete`,
          'POST',
          undefined,
          { 'x-sz-viewer': viewerId ?? '' },
        )
      const sections = lesson.sections ?? []
      const result = lessonDrafts
        ? await lessonDrafts.withSavedDrafts(lesson.id, sendCompletion, {
            confirm: upToDateWorkspaceIds(sections, sectionPosition?.index ?? 0, sections.length),
          })
        : await sendCompletion()
      if (!current()) return
      gamification?.reward(result.gamification)
      completedRef.current = true
      setCelebration({
        progress: course.progress,
        progressAfter: result,
        // Lote FC1: igual para todos os cursos (a régua do `#publicar` do detalhe): o curso com o
        // projeto do Mural, concluído agora e ainda sem publicação.
        publicationPending:
          result.percent === 100 &&
          course.milestones?.showcased === false &&
          Boolean(course.showcaseLessonId),
        gamification: result.gamification ?? null,
      })
    } catch (error) {
      if (!current()) return
      const apiError = error as ApiError
      toast.error(apiError.message || 'Não foi possível concluir a aula. Tente novamente.')
    } finally {
      if (current()) setCompleting(false)
    }
  }, [
    lesson.id,
    viewerId,
    lesson.sections,
    lessonDrafts,
    sectionPosition?.index,
    course.progress,
    course.milestones?.showcased,
    course.showcaseLessonId,
    gamification,
  ])

  const playerContext = useMemo<LessonPlayerContextValue>(
    () => ({
      lessonId: lesson.id,
      creatorBand: 'realizador',
      // A aula do adulto no Realizador (redesenho de 12/12/2026): sem a figura do Zappy, que é do
      // tema infantil. O texto da fala continua, num balão sem mascote.
      showActivityRequirement: false,
      renderActionEvidence: (result) => <LessonActionEvidence result={result} />,
      videoGateAudioUrl: videoGateVoice.url,
      renderInstruction: (text, pose = 'speaking', speech) => (
        <DialogueBlockView content={{ kind: 'dialogue', text, pose }} speech={speech} />
      ),
      courseSlug: course.slug,
      viewerWatermark,
      viewerId,
      lessonDrafts,
      // Virada, lote V6: o seletor da galeria lista do armazenamento que a leitura da aula indicou.
      ...(creationSourceFromServer(lesson.lessonDraftSource) === 'legacy'
        ? {}
        : { creationSource: creationSourceFromServer(lesson.lessonDraftSource) }),
      initialPositionSeconds: lesson.positionSeconds,
      learningProgress: learning.progress,
      onLearningProgress: learning.onProgress,
      refreshAfterLearning: refreshLesson,
      refreshAfterQuiz: refreshLesson,
      refreshAfterStudio: refreshLesson,
    }),
    [
      lesson.id,
      lesson.lessonDraftSource,
      lesson.positionSeconds,
      learning.progress,
      learning.onProgress,
      course.slug,
      viewerWatermark,
      viewerId,
      lessonDrafts,
      refreshLesson,
    ],
  )

  const completionAction = lesson.completed ? (
    <span className="inline-flex items-center gap-2 font-extrabold text-[0.9375rem]">
      <CheckCircle2 className="size-5 text-(--success-foreground)" aria-hidden />
      Aula concluída
    </span>
  ) : (
    <button
      type="button"
      className="sz-btn-gradient h-12 gap-2 px-7 text-base disabled:cursor-not-allowed disabled:opacity-55"
      onClick={() => complete()}
      disabled={completing || completeBlocked}
    >
      {completing ? <Spinner /> : <CheckCircle2 className="size-5" aria-hidden />}
      Concluir aula
    </button>
  )
  // Em TEXTO: vira um item da faixa "o que falta para seguir" do rodapé (`LessonSectionStatus`),
  // só quando a parte não tem itens próprios (aula legada, equipe).
  const completionMessage = lesson.completed
    ? null
    : blockedByLearning
      ? 'Termine as atividades desta aula para concluir'
      : blockedByPinta
        ? 'Envie seu desenho ao professor para concluir a aula'
        : blockedByPensa
          ? 'Envie seu quadro de ideias para concluir a aula'
          : blockedByMolda
            ? 'Envie seu modelo 3D para concluir a aula'
            : blockedByComingSoon
              ? 'Esta aula ainda está sendo preparada'
              : blockedByQuiz
                ? 'Passe no quiz da aula para concluir'
                : blockedByStudio
                  ? 'Envie seu projeto do Estúdio para concluir a aula'
                  : null

  return (
    <LessonPlayerProvider value={playerContext}>
      {/* `sz-aula-adulto`: gancho do fundo alternativo da aula (a régua do Pen), aplicado no
          invólucro do app pelo `globals.css` sem mexer no layout. */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-0">
        {/* Conteúdo principal */}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <div className="mx-auto flex w-full max-w-[860px] items-center gap-3 md:gap-4">
            <CreatorBackButton href={courseHref} label={`Voltar ao curso ${course.title}`} />
            <div className="min-w-0 flex-1">
              <LessonProgressBar
                progress={lesson.sectionProgress}
                position={sectionPosition}
                activities={blockedByComingSoon ? [] : requirements}
                compact
              />
            </div>
            <div className="hidden items-center gap-2 md:flex">
              <TextoMaiorButton />
            </div>
          </div>
          {/* Realizador (12/12/2026): pausar com o próximo passo anotado, para retomar depois. */}
          {lesson.completed ? null : (
            <div className="mx-auto flex w-full max-w-[860px] justify-end">
              <ProximoPasso
                courseSlug={course.slug}
                lessonId={lesson.id}
                viewerId={viewerId}
                variant="parar"
              />
            </div>
          )}
          <LessonSections
            kids
            key={`${viewerId}:${lesson.id}`}
            lesson={lesson}
            lessonTitle={lesson.title}
            immersive
            onSectionChange={setSectionPosition}
            completionAction={completionAction}
            completionMessage={completionMessage}
            renderBlocks={(blocks) => (
              <CreatorLessonBlocks blocks={blocks} enableStudioShare={creationSharingEnabled} />
            )}
          />
          {lesson.completed ? (
            <ProximoPasso
              courseSlug={course.slug}
              lessonId={lesson.id}
              viewerId={viewerId}
              variant="fim"
            />
          ) : null}
        </div>

        {/* A alça usa a mesma largura responsiva da gaveta e permanece visível fechada. */}
        <EdgePanelHandle
          side="right"
          open={outlineOpen}
          openOffset="var(--lesson-outline-width)"
          label={outlineOpen ? 'Esconder lista de aulas' : 'Mostrar lista de aulas'}
          controlsId="kids-lesson-outline"
          onToggle={() => setOutlineOpen((open) => !open)}
          className="z-[62] border-border bg-card text-foreground lg:z-[42]"
        />
        {/* Lista de aulas sob demanda: gaveta no celular, lateral contínua no desktop. */}
        <button
          type="button"
          onClick={() => setOutlineOpen(false)}
          aria-label="Fechar lista de aulas"
          aria-hidden={!outlineOpen}
          inert={!outlineOpen}
          className={cn(
            'fixed inset-0 z-[60] bg-foreground/25 transition-opacity duration-300 motion-reduce:transition-none lg:hidden',
            outlineOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
          )}
        />
        <aside
          id="kids-lesson-outline"
          aria-hidden={!outlineOpen}
          inert={!outlineOpen}
          className={cn(
            'fixed inset-y-0 right-0 z-[61] flex w-(--lesson-outline-width) flex-col overflow-hidden border-border border-l bg-card transition-transform duration-300 ease-in-out motion-reduce:transition-none lg:z-40',
            !outlineOpen ? 'pointer-events-none translate-x-full' : 'translate-x-0',
          )}
        >
          <button
            type="button"
            onClick={() => setOutlineOpen(false)}
            aria-label="Fechar lista de aulas"
            className="ml-auto flex size-11 items-center justify-center lg:hidden"
          >
            <X className="size-5" aria-hidden />
          </button>
          <LessonOutlineContent
            course={course}
            courseHref={courseHref}
            currentLessonId={lesson.id}
            shareUrl={shareUrl}
            viewer={viewer}
          />
        </aside>
      </div>
      {celebration ? (
        <LessonCelebration
          progressBefore={celebration.progress}
          progressAfter={celebration.progressAfter}
          publicationPending={celebration.publicationPending}
          gamification={celebration.gamification}
          nextHref={nextLessonHref}
          courseHref={courseHref}
          onClose={() => {
            setCelebration(null)
            router.refresh()
          }}
        />
      ) : null}
    </LessonPlayerProvider>
  )
}
