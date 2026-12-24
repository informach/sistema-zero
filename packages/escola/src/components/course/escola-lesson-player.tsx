'use client'

import { lessonCompletionRequirements } from '@sistemazero/core/learning'
import { DialogueBlockView } from '@sistemazero/member-shell/components/dialogue-block'
import {
  type LessonPlayerContextValue,
  LessonPlayerProvider,
} from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonProgressBar } from '@sistemazero/member-shell/components/lesson-progress-bar'
import { LessonResume, type RereadLesson } from '@sistemazero/member-shell/components/lesson-resume'
import {
  LessonSections,
  useLessonLearning,
} from '@sistemazero/member-shell/components/lesson-sections'
import { LessonActionEvidence } from '@sistemazero/member-shell/components/lesson-ui/action-evidence'
import { CreatorBackButton } from '@sistemazero/member-shell/components/lesson-ui/back-button'
import { CreatorLessonBlocks } from '@sistemazero/member-shell/components/lesson-ui/blocks'
import { LessonCelebration } from '@sistemazero/member-shell/components/lesson-ui/celebration'
import { ZappyAnimated } from '@sistemazero/member-shell/components/lesson-ui/mascot-animated'
import { LessonOutlineContent } from '@sistemazero/member-shell/components/lesson-ui/outline'
import { type ApiError, apiSend } from '@sistemazero/member-shell/lib/api'
import {
  creationSourceFromServer,
  lessonDraftCloudForSource,
} from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import { cn } from '@sistemazero/member-shell/lib/cn'
import { upToDateWorkspaceIds } from '@sistemazero/member-shell/lib/lesson-draft-cloud'
import { StudioPreviewShellProvider } from '@sistemazero/member-shell/lib/studio-preview-shell'
import type {
  CourseDetailView,
  CourseProgressView,
  LessonCompleteResult,
  LessonDetailView,
} from '@sistemazero/member-shell/lib/types'
import { useLessonRefresh, useLessonReread } from '@sistemazero/member-shell/lib/use-lesson-refresh'
import videoGateVoice from '@sistemazero/member-shell/lib/zappy-video-gate-voice.json'
import { EdgePanelHandle } from '@sistemazero/ui/edge-panel-handle'
import { Spinner } from '@sistemazero/ui/spinner'
import { useRouter } from 'next/navigation'
import { useCallback, useMemo, useRef, useState } from 'react'
import { EscolaIcon } from '../escola-icon'

/**
 * A aula no app Escola (A4): a professora estuda com a própria conta, com as MESMAS peças de aula
 * do member-shell que o Família monta (`familia/.../lesson-player-client.tsx`): vídeo com a
 * posição, partes, blocos, quiz, Estúdio, Pinta, Molda, materiais, conclusão e certificado. O
 * progresso é o da conta adulta (o mesmo do Família). Fica de fora o que o Escola não tem: as
 * recompensas da gamificação na tela, o "Preciso de ajuda" (sem Recados), o Compartilhar no Mural
 * (os projetos ficam com a professora) e os links do "Como fazer".
 */
export interface EscolaLessonPlayerProps {
  course: CourseDetailView
  lesson: LessonDetailView
  /** A página do curso dentro da área (`/trilhas/cursos/<slug>` ou `/formacao/cursos/<slug>`). */
  courseHref: string
  /** A próxima aula na ORDEM (concluir a atual destrava a próxima); `null` na última. */
  nextLessonHref: string | null
  /** O e-mail da conta: a marca d'água do vídeo. */
  viewerWatermark: string | null
  /** A conta: isola o rascunho local do Estúdio e do Pinta por pessoa. */
  viewerId: string
  viewerName: string
  lessonDraftsEnabled: boolean
  /** A casca da prévia do Clássico escolhida pelo servidor (`classicShellUrlForHost`). */
  previewShellUrl: string | null
}

export function EscolaLessonPlayer(props: EscolaLessonPlayerProps) {
  return (
    <StudioPreviewShellProvider value={props.previewShellUrl}>
      <LessonResume lesson={props.lesson} viewerId={props.viewerId} voltar={props.courseHref}>
        {(lesson, reread) => <ResumedLessonPlayer {...props} lesson={lesson} reread={reread} />}
      </LessonResume>
    </StudioPreviewShellProvider>
  )
}

function ResumedLessonPlayer({
  course,
  lesson,
  courseHref,
  nextLessonHref,
  viewerWatermark,
  viewerId,
  viewerName,
  lessonDraftsEnabled,
  reread,
}: EscolaLessonPlayerProps & { reread: RereadLesson }) {
  const router = useRouter()
  // No meio da aula só a AULA é relida: refazer a página a cada resposta fazia a tela piscar.
  const refreshPage = useLessonRefresh(() => router.refresh())
  const refreshLesson = useLessonReread(reread, refreshPage)
  const learning = useLessonLearning(lesson, viewerId)
  // Virada, lote V6: a fonte que a leitura da aula disse; sem o campo, a nuvem V1 de sempre.
  const draftSource = lesson.lessonDraftSource
  const lessonDrafts = useMemo(
    () =>
      lessonDraftsEnabled && typeof window !== 'undefined'
        ? lessonDraftCloudForSource(creationSourceFromServer(draftSource), {
            lessonId: lesson.id,
            viewerId,
            audience: 'adult',
          })
        : undefined,
    [lessonDraftsEnabled, viewerId, draftSource, lesson.id],
  )
  const requirements = lessonCompletionRequirements({
    ...lesson,
    learningProgress: learning.progress,
  })
  const missing = (reason: string) => requirements.some((r) => !r.complete && r.reason === reason)
  const blockedByComingSoon = missing('LESSON_COMING_SOON')
  const completeBlocked = requirements.some((r) => !r.complete)

  const [celebration, setCelebration] = useState<{
    progress: CourseProgressView
    progressAfter: CourseProgressView
  } | null>(null)
  const [completing, setCompleting] = useState(false)
  const [completeError, setCompleteError] = useState<string | null>(null)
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

  const completedRef = useRef(lesson.completed)
  const complete = useCallback(async () => {
    if (completedRef.current) return
    setCompleting(true)
    setCompleteError(null)
    try {
      const sendCompletion = () =>
        apiSend<LessonCompleteResult>(
          `/api/members/lessons/${encodeURIComponent(lesson.id)}/complete`,
          'POST',
        )
      const sections = lesson.sections ?? []
      const result = lessonDrafts
        ? await lessonDrafts.withSavedDrafts(lesson.id, sendCompletion, {
            confirm: upToDateWorkspaceIds(sections, sectionPosition?.index ?? 0, sections.length),
          })
        : await sendCompletion()
      completedRef.current = true
      setCelebration({ progress: course.progress, progressAfter: result })
    } catch (error) {
      setCompleteError(
        (error as ApiError).message || 'Não foi possível concluir a aula. Tente de novo.',
      )
    } finally {
      setCompleting(false)
    }
  }, [lesson.id, lesson.sections, lessonDrafts, sectionPosition?.index, course.progress])

  const playerContext = useMemo<LessonPlayerContextValue>(
    () => ({
      lessonId: lesson.id,
      creatorBand: 'realizador',
      dialogueMascot: (pose) => <ZappyAnimated expression={pose} className="size-16 sm:size-24" />,
      showActivityRequirement: false,
      renderActionEvidence: (result) => <LessonActionEvidence result={result} />,
      videoGateMascot: <ZappyAnimated expression="happy" className="size-20 sm:size-24" />,
      videoGateAudioUrl: videoGateVoice.url,
      renderInstruction: (text, pose = 'speaking', speech) => (
        <DialogueBlockView
          content={{ kind: 'dialogue', text, pose }}
          speech={speech}
          mascot={<ZappyAnimated expression={pose} className="size-16 sm:size-20" />}
        />
      ),
      courseSlug: course.slug,
      viewerWatermark,
      viewerId,
      lessonDrafts,
      // Virada, lote V6: o seletor da galeria lista do armazenamento que a leitura da aula indicou.
      ...(creationSourceFromServer(draftSource) === 'legacy'
        ? {}
        : { creationSource: creationSourceFromServer(draftSource) }),
      // O Escola não tem Recados nem o "Como fazer": sem o pedido de ajuda e com os links em texto.
      helpRequests: false,
      helpLinks: false,
      initialPositionSeconds: lesson.positionSeconds,
      learningProgress: learning.progress,
      onLearningProgress: learning.onProgress,
      refreshAfterLearning: refreshLesson,
      refreshAfterQuiz: refreshLesson,
      refreshAfterStudio: refreshLesson,
      refreshPage,
    }),
    [
      lesson.id,
      lesson.positionSeconds,
      learning.progress,
      learning.onProgress,
      course.slug,
      viewerWatermark,
      viewerId,
      lessonDrafts,
      draftSource,
      refreshLesson,
      refreshPage,
    ],
  )

  const completionAction = lesson.completed ? (
    <span className="inline-flex items-center gap-2 font-extrabold text-[0.9375rem]">
      <EscolaIcon name="check" className="size-5 text-(--success-foreground)" />
      Aula concluída
    </span>
  ) : (
    <span className="inline-flex flex-col items-end gap-1.5">
      <button
        type="button"
        className="sz-btn-gradient h-12 gap-2 px-7 text-base disabled:cursor-not-allowed disabled:opacity-55"
        onClick={() => complete()}
        disabled={completing || completeBlocked}
      >
        {completing ? <Spinner /> : <EscolaIcon name="check" className="size-5" />}
        Concluir aula
      </button>
      {completeError ? (
        <span role="alert" className="font-bold text-(--destructive) text-sm">
          {completeError}
        </span>
      ) : null}
    </span>
  )
  // Em TEXTO, na faixa "o que falta para seguir" do rodapé, quando a parte não tem itens próprios.
  const completionMessage = lesson.completed
    ? null
    : missing('LEARNING_GATE_INCOMPLETE') || missing('SECTION_GATE_INCOMPLETE')
      ? 'Termine as atividades desta aula para concluir'
      : missing('PINTA_GATE_NOT_SUBMITTED')
        ? 'Envie seu desenho para concluir a aula'
        : missing('PENSA_GATE_NOT_SUBMITTED')
          ? 'Envie seu quadro de ideias para concluir a aula'
          : missing('MOLDA_GATE_NOT_SUBMITTED')
            ? 'Envie seu modelo 3D para concluir a aula'
            : blockedByComingSoon
              ? 'Esta aula ainda está sendo preparada'
              : missing('QUIZ_GATE_NOT_PASSED')
                ? 'Passe no quiz da aula para concluir'
                : missing('STUDIO_GATE_NOT_SUBMITTED')
                  ? 'Envie seu projeto do Estúdio para concluir a aula'
                  : null

  return (
    <LessonPlayerProvider value={playerContext}>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-0">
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
          </div>
          <LessonSections
            kids
            key={`${viewerId}:${lesson.id}`}
            lesson={lesson}
            lessonTitle={lesson.title}
            immersive
            onSectionChange={setSectionPosition}
            completionAction={completionAction}
            completionMessage={completionMessage}
            // Os projetos ficam com a professora: sem o Compartilhar no Mural.
            renderBlocks={(blocks) => (
              <CreatorLessonBlocks blocks={blocks} enableStudioShare={false} />
            )}
          />
        </div>

        <EdgePanelHandle
          side="right"
          open={outlineOpen}
          openOffset="var(--lesson-outline-width)"
          label={outlineOpen ? 'Esconder lista de aulas' : 'Mostrar lista de aulas'}
          controlsId="kids-lesson-outline"
          onToggle={() => setOutlineOpen((open) => !open)}
          className="z-[62] border-border bg-card text-foreground lg:z-[42]"
        />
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
            <EscolaIcon name="x" className="size-5" />
          </button>
          <LessonOutlineContent
            course={course}
            courseHref={courseHref}
            currentLessonId={lesson.id}
            shareUrl={null}
            viewer={{ name: viewerName, age: null, avatarUrl: null }}
          />
        </aside>
      </div>
      {celebration ? (
        <LessonCelebration
          progressBefore={celebration.progress}
          progressAfter={celebration.progressAfter}
          publicationPending={false}
          gamification={null}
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
