'use client'

import { lessonCompletionRequirements } from '@sistemazero/core/learning'
import { DialogueBlockView } from '@sistemazero/member-shell/components/dialogue-block'
import {
  type LessonPlayerContextValue,
  LessonPlayerProvider,
} from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonResume, type RereadLesson } from '@sistemazero/member-shell/components/lesson-resume'
import {
  LessonSections,
  useLessonLearning,
} from '@sistemazero/member-shell/components/lesson-sections'
import { upToDateWorkspaceIds } from '@sistemazero/member-shell/lib/lesson-draft-cloud'
import { createMultiplayerOnlineAdapter } from '@sistemazero/member-shell/lib/multiplayer-online'
import { schoolLessonDraftCloudFor } from '@sistemazero/member-shell/lib/school-lesson-draft-transport'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useLessonRefresh, useLessonReread } from '@sistemazero/member-shell/lib/use-lesson-refresh'
import { Spinner } from '@sistemazero/ui/spinner'
import { CheckCircle2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { KidsLessonBlocks } from '@/components/kids/kids-lesson-blocks'
import { KidsLessonProgress } from '@/components/kids/kids-lesson-progress'
import { KidsMascotAnimated } from '@/components/kids/mascot-animated'
import { apiSend } from '@/lib/api'
import { kidsLessonCompletionMessage } from '@/lib/lesson-completion-message'
import { conclusaoRecusada } from '@/lib/lesson-copy'
import type { PosicaoNaAula } from '@/lib/lesson-progress'
import { schoolTabletErrorText } from '@/lib/school-tablet'
import { registerSchoolFlush, trackSchoolWork } from '@/lib/school-tablet-work'
import { schoolWallSubmitResult } from '@/lib/school-wall'
import type { CourseDetailView, LessonDetailView } from '@/lib/types'
import { useSchoolActivity, useSchoolApi } from './school-session'

/**
 * D3: a galeria da aula escolhe entre os trabalhos DESTA aula guardados no tablet (`lessonGallery`).
 * Com o perfil da família nada da aula fica guardado no tablet, então a galeria mostra este texto no
 * lugar do envio.
 */
const FAMILY_PROFILE_DELIVERY_UNAVAILABLE = {
  gallery:
    'Com o seu perfil da família, os trabalhos desta aula ainda não ficam guardados no tablet. Faça esta entrega em casa ou chame a professora.',
}
/** D3: a galeria da aula no tablet vai pelo caminho de sempre da aula (o BFF do crachá). */
const SCHOOL_LESSON_GALLERY = {}
/**
 * C2b: no tablet nada vai para o Mural dos Criadores nem para a galeria pública. C4: o bloco do
 * Estúdio com vitrine manda o jogo ao mural DA ESCOLA (a professora aprova antes); este texto só
 * aparece quando o mural da escola não está ao alcance (o perfil da família no tablet).
 */
const PUBLICATION_UNAVAILABLE =
  'Com o seu perfil da família, este jogo ainda não vai para o mural da escola pelo tablet.'
/**
 * C3: o aluno entrou com o perfil da família, que ainda não guarda o trabalho da aula no tablet.
 * O editor não abre: nada começa para depois se perder.
 */
const EDITOR_UNAVAILABLE =
  'Com o seu perfil da família, este trabalho ainda não fica guardado no tablet da escola. Faça esta parte em casa ou chame a professora.'

type Done = { kind: 'idle' | 'busy' } | { kind: 'ok' | 'error'; text: string }

/**
 * C2 (Sistema Zero Escola): a aula da Jornada no tablet com o player comum (as mesmas peças do Kids
 * de casa: partes, vídeo, quiz, Estúdio, Pinta, Molda, objetivos e conclusão). A autoridade é a
 * sessão do crachá: o documento do tablet declara o BFF do crachá (`sz-lesson-api`), e o player
 * fala com `/api/escola/membros/*` e com os rascunhos do C1, nunca com a sessão do Kids. O Members
 * decide pela vaga da escola e pela regra real da aula; o que falta continua recusado, com o recado
 * de sempre. Fora do tablet: certificado, mural, ajuda da aula ("Chamar a professora" é o recado da
 * atividade) e Zappy. C2b: o Python do Estúdio e o envio do desenho do Pinta abriram; publicar
 * (Mural dos Criadores, galeria pública, links de jogar) segue fechado. C4: o bloco do Estúdio com
 * vitrine manda o jogo ao mural da escola (`schoolWall`). D3: a galeria da aula escolhe entre os
 * trabalhos desta aula (`lessonGallery`), nunca as criações livres.
 * C3: com o perfil da família (`tabletLessonDrafts: 'family_profile'`), o Estúdio, o Pinta e o
 * Molda da aula mostram o texto no lugar do editor, e a galeria também.
 */
export function SchoolLessonPlayer(props: {
  course: CourseDetailView
  lesson: LessonDetailView
  activityId: string
  /** A sessão do crachá desta página: isola o rascunho local e a nuvem de cada aluno no tablet. */
  sessionId: string
  /**
   * Multiplayer na escola: a turma do aluno com o combinado ligado (a aba "Jogar com a turma" no
   * Estúdio da aula). `null`: sem sala online.
   */
  classroom?: { className: string } | null
}) {
  return (
    <LessonResume
      lesson={props.lesson}
      viewerId={props.sessionId}
      voltar={`/escola/atividades/${props.activityId}`}
    >
      {(lesson, reread) => <ResumedSchoolLessonPlayer {...props} lesson={lesson} reread={reread} />}
    </LessonResume>
  )
}

function ResumedSchoolLessonPlayer({
  course,
  lesson,
  activityId,
  sessionId,
  classroom = null,
  reread,
}: {
  course: CourseDetailView
  lesson: LessonDetailView
  activityId: string
  sessionId: string
  classroom?: { className: string } | null
  reread: RereadLesson
}) {
  const router = useRouter()
  // No meio da aula só a AULA é relida: refazer a página a cada resposta fazia a tela piscar.
  const refreshPage = useLessonRefresh(() => router.refresh())
  const refreshLesson = useLessonReread(reread, refreshPage)
  const learning = useLessonLearning(lesson, sessionId)
  const { markActivity } = useSchoolActivity()
  const { call } = useSchoolApi()
  const workKey = `aula:${lesson.id}`
  const lessonDrafts = useMemo(
    () =>
      typeof window === 'undefined'
        ? null
        : schoolLessonDraftCloudFor({ lessonId: lesson.id, sessionId }),
    [lesson.id, sessionId],
  )
  // O "Sair" sobe o rascunho do editor antes de conferir (a nuvem fica na memória da página). Só
  // entra na lista quando há rascunho que a nuvem ainda não confirmou.
  useEffect(() => {
    if (!lessonDrafts) return
    registerSchoolFlush(
      `rascunho:${lesson.id}`,
      `Rascunho de ${lesson.title}`,
      (limitMs) => lessonDrafts.flushAll(limitMs),
      () => lessonDrafts.unsaved(),
    )
  }, [lessonDrafts, lesson.id, lesson.title])

  const requirements = lessonCompletionRequirements({
    ...lesson,
    learningProgress: learning.progress,
  })
  const completeBlocked = requirements.some((r) => !r.complete)
  const [secao, setSecao] = useState<PosicaoNaAula | null>(null)
  const aoTrocarSecao = useCallback((p: PosicaoNaAula) => {
    setSecao((antes) => (antes && antes.index === p.index && antes.total === p.total ? antes : p))
  }, [])
  const posicaoInicial = useMemo<PosicaoNaAula | null>(() => {
    const lista = lesson.sections ?? []
    if (lista.length === 0) return null
    const i = lista.findIndex((s) => s.id === lesson.learningProgress?.sectionId)
    return { index: i >= 0 ? i : 0, total: lista.length }
  }, [lesson.sections, lesson.learningProgress?.sectionId])
  const [done, setDone] = useState<Done>(
    lesson.completed ? { kind: 'ok', text: 'Você já concluiu esta aula.' } : { kind: 'idle' },
  )
  const [help, setHelp] = useState<string | null>(null)
  const completedRef = useRef(lesson.completed)

  const complete = useCallback(async () => {
    if (completedRef.current) return
    setDone({ kind: 'busy' })
    trackSchoolWork(workKey, lesson.title, 'saving')
    try {
      const sendCompletion = () =>
        apiSend(`/api/members/lessons/${encodeURIComponent(lesson.id)}/complete`, 'POST')
      const sections = lesson.sections ?? []
      if (lessonDrafts)
        await lessonDrafts.withSavedDrafts(lesson.id, sendCompletion, {
          confirm: upToDateWorkspaceIds(sections, secao?.index ?? 0, sections.length),
        })
      else await sendCompletion()
      completedRef.current = true
      trackSchoolWork(workKey, lesson.title, 'saved')
      setDone({ kind: 'ok', text: 'Aula concluída! A professora vê que você terminou.' })
      // Concluída: muda também o curso, então é a página (e já não há atividade para piscar).
      refreshPage()
    } catch (error) {
      trackSchoolWork(workKey, lesson.title, 'failed')
      setDone({ kind: 'error', text: conclusaoRecusada(error) })
    }
  }, [workKey, lesson.id, lesson.title, lesson.sections, lessonDrafts, secao?.index, refreshPage])

  async function callTeacher() {
    const part = (lesson.sections ?? [])[secao?.index ?? posicaoInicial?.index ?? 0]?.title
    const result = await call(`/api/escola/atividades/${activityId}/ajuda`, {
      method: 'POST',
      body: part ? { part } : {},
    })
    setHelp(
      result.status === 201 || result.status === 200
        ? 'A professora foi chamada. Ela vem até você ou responde aqui no tablet.'
        : schoolTabletErrorText(result.status, result.code),
    )
  }

  // C4: mandar o jogo da aula ao mural da escola. O BFF lê a versão confirmada do rascunho do bloco
  // e confere os bytes; o servidor confere de novo e a professora aprova antes de aparecer. Revisão
  // do C4: a frase segue o que o servidor devolveu (o mesmo jogo já no mural ou já esperando).
  const schoolWall = useMemo(
    () => ({
      submit: async (input: { lessonId: string; blockId: string }) =>
        schoolWallSubmitResult(
          await call('/api/escola/mural/enviar', {
            method: 'POST',
            body: { ...input, requestId: crypto.randomUUID() },
          }),
        ),
    }),
    [call],
  )

  // Multiplayer na escola: a sala da turma com o rascunho confirmado do bloco do Estúdio da aula.
  // Com o perfil da família no tablet, nada da aula fica guardado, e a sala não abre.
  const className = classroom?.className ?? null
  const schoolMultiplayer = useMemo(
    () =>
      className !== null && lesson.tabletLessonDrafts !== 'family_profile'
        ? createMultiplayerOnlineAdapter(sessionFetch, {
            base: '/api/escola/salas',
            school: { lessonId: lesson.id, className, viewerId: sessionId },
          })
        : undefined,
    [className, lesson.id, lesson.tabletLessonDrafts, sessionId],
  )

  const playerContext = useMemo<LessonPlayerContextValue>(
    () => ({
      lessonId: lesson.id,
      creatorBand: lesson.creatorBand ?? null,
      // O Ouvir das telas de faixa nos blocos do Pinta e do Molda: a voz do Zappy (só o Kids).
      creatorZappyVoice: true,
      creatorPreferencesEndpoint: '/api/escola/membros/preferences',
      courseSlug: course.slug,
      showActivityRequirement: false,
      streakHidden: true,
      viewerWatermark: null,
      viewerId: sessionId,
      voiceInput: false,
      helpRequests: false,
      helpLinks: false,
      initialPositionSeconds: lesson.positionSeconds,
      learningProgress: learning.progress,
      onLearningProgress: learning.onProgress,
      refreshAfterLearning: refreshLesson,
      refreshAfterQuiz: refreshLesson,
      refreshAfterStudio: refreshLesson,
      refreshPage,
      lessonDrafts,
      onLearnerActivity: markActivity,
      publicationUnavailable: PUBLICATION_UNAVAILABLE,
      ...(lesson.tabletLessonDrafts === 'family_profile'
        ? {
            editorUnavailable: EDITOR_UNAVAILABLE,
            deliveryUnavailable: FAMILY_PROFILE_DELIVERY_UNAVAILABLE,
          }
        : // C4: o jogo da aula vai ao mural da escola; a professora aprova antes. D3: a galeria
          // escolhe entre os trabalhos desta aula pelo BFF do crachá (o caminho de sempre da aula,
          // que o documento do tablet desvia).
          {
            schoolWall,
            lessonGallery: SCHOOL_LESSON_GALLERY,
            ...(schoolMultiplayer ? { schoolMultiplayer } : {}),
          }),
      videoGateMascot: <KidsMascotAnimated expression="happy" className="size-20 sm:size-24" />,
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
      lesson.positionSeconds,
      course.slug,
      sessionId,
      learning.progress,
      learning.onProgress,
      refreshLesson,
      refreshPage,
      lessonDrafts,
      markActivity,
      lesson.tabletLessonDrafts,
      lesson.creatorBand,
      schoolWall,
      schoolMultiplayer,
    ],
  )

  const completionAction =
    done.kind === 'ok' ? (
      <span className="inline-flex items-center gap-2 font-extrabold text-[0.9375rem]">
        <CheckCircle2 className="size-5 text-(--success-foreground)" aria-hidden />
        Aula concluída
      </span>
    ) : (
      <button
        type="button"
        onClick={() => void complete()}
        disabled={done.kind === 'busy' || completeBlocked}
        className="sz-btn-gradient h-12 gap-2 px-7 text-base disabled:cursor-not-allowed disabled:opacity-55"
      >
        {done.kind === 'busy' ? <Spinner /> : <CheckCircle2 className="size-5" aria-hidden />}
        Concluir aula
      </button>
    )
  const completionMessage =
    done.kind === 'ok' || done.kind === 'error'
      ? done.text
      : kidsLessonCompletionMessage(requirements, { completed: false, nextLessonLocked: false })

  return (
    <LessonPlayerProvider value={playerContext}>
      <div className="flex flex-col gap-6">
        <div className="mx-auto flex w-full max-w-[860px] flex-wrap items-center gap-3 md:gap-4">
          <Link
            href={`/escola/atividades/${activityId}`}
            prefetch={false}
            className="font-bold underline"
          >
            Voltar para a atividade
          </Link>
          <KidsLessonProgress
            progress={lesson.sectionProgress}
            posicao={secao ?? posicaoInicial}
            atividades={requirements}
          />
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-2xl border-2 border-border px-4 font-bold"
            onClick={() => void callTeacher()}
          >
            Chamar a professora
          </button>
        </div>
        {help ? (
          <p role="status" className="mx-auto w-full max-w-[860px] font-bold">
            {help}
          </p>
        ) : null}
        <LessonSections
          key={`${sessionId}:${lesson.id}`}
          lesson={lesson}
          kids
          lessonTitle={lesson.title}
          immersive
          completionAction={completionAction}
          completionMessage={completionMessage}
          onSectionChange={aoTrocarSecao}
          renderBlocks={(blocks) => <KidsLessonBlocks blocks={blocks} enableStudioShare={false} />}
        />
      </div>
    </LessonPlayerProvider>
  )
}
