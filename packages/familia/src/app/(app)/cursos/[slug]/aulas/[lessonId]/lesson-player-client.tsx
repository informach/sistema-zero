'use client'
import { tools } from '@sistemazero/core/course-tools'
import { isPublicInteractiveBlock, lessonCompletionRequirements } from '@sistemazero/core/learning'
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
import { LessonActionEvidence } from '@sistemazero/member-shell/components/lesson-ui/action-evidence'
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
import { useLessonRefresh, useLessonReread } from '@sistemazero/member-shell/lib/use-lesson-refresh'
import videoGateVoice from '@sistemazero/member-shell/lib/zappy-video-gate-voice.json'
import { Spinner } from '@sistemazero/ui/spinner'
import { CheckCircle2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import type { RatingViewer } from '@/components/community/course-rating-flow'
import { useAdultGamification } from '@/components/community/gamification-provider'
import {
  BarraDaAula,
  GomosDaAula,
  PainelDasAulas,
  TranscricaoDaParte,
  videosDaParte,
} from '@/components/familia/aprender/cursos/aula'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { AnotacaoDaAula } from '@/components/familia/learn/proximo-passo'
import { type ApiError, apiSend } from '@/lib/api'
import { type AnotacoesDaAula, gomosDaAula, temLegenda, textosDaParte } from '@/lib/aprender-cursos'
import { lessonNumbers } from '@/lib/course-outline'
import { cursoHref } from '@/lib/familia-routes'
import type { Read } from '@/lib/home-data'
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
  /**
   * Identidade do agradecimento da avaliação e a página de venda do "Compartilhar". Desde o lote 4
   * da Mesa da família a avaliação mora na página do curso; ficam no contrato do player.
   */
  viewer: RatingViewer
  shareUrl: string | null
  /**
   * As anotações do curso ("Onde parei" e a ideia para casa), lidas pelo servidor (Mesa da
   * família, lote 4). Ausente (as provas antigas): os cartões começam vazios.
   */
  anotacoes?: Read<AnotacoesDaAula>
  /** O curso é um curso para responsáveis (a transcrição pede `?parents=1`). */
  entrada?: ReturnType<typeof import('@/lib/entrada-curso').entradaCurso>
  parents?: boolean
}

export function LessonPlayer(props: Props) {
  const { viewerId, viewerSessionId, lessonDraftsEnabled } = props
  const lessonId = props.lesson.id
  // Virada, lote V6: a fonte que a leitura da aula disse (o servidor decide).
  const draftSource = creationSourceFromServer(props.lesson.lessonDraftSource)
  const owner = `${viewerId}:${viewerSessionId}:${lessonId}:${draftSource}`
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
      lessonId,
      source: draftSource,
    })
    setEntry({
      owner: `${viewerId}:${viewerSessionId}:${lessonId}:${draftSource}`,
      epoch: crypto.randomUUID(),
      scope,
    })
    return () => {
      void scope.close()
    }
  }, [lessonDraftsEnabled, viewerId, viewerSessionId, lessonId, draftSource])
  // Não montar o editor sem sua fila para depois trocar a persistência que ele já semeou.
  if (enabled && (!entry || entry.owner !== owner)) return <Spinner />
  return (
    <LessonResume
      key={enabled ? entry?.epoch : owner}
      lesson={props.lesson}
      viewerId={viewerId}
      voltar={cursoHref(props.course.slug)}
    >
      {(lesson, reread) => (
        <ResumedLessonPlayer
          {...props}
          reread={reread}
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
  anotacoes,
  entrada,
  parents = false,
  reread,
}: Props & { lessonDrafts?: KidsLessonDraftCloud; reread: RereadLesson }) {
  const router = useRouter()
  const gamification = useAdultGamification()
  // As duas juntam os pedidos e esperam a atividade ampliada fechar (ver `use-lesson-refresh`). No
  // meio da aula só a AULA é relida: refazer a página a cada resposta fazia a tela piscar.
  const refreshPage = useLessonRefresh(() => router.refresh())
  const refreshLesson = useLessonReread(reread, refreshPage, () => gamification?.refresh())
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
    progressAfter: LessonCompleteResult
    publicationPending: boolean
    gamification: GamificationDelta | null
  } | null>(null)
  const [completing, setCompleting] = useState(false)
  // O CSS escolhe entre coluna e gaveta. Só um toque pode abrir a gaveta.
  const [outlineOpen, setOutlineOpen] = useState<boolean | null>(null)
  const [desktopList, setDesktopList] = useState<boolean | null>(null)
  useEffect(() => {
    const layout = window.matchMedia?.('(min-width: 1024px)')
    if (!layout) return
    const reset = () => {
      setDesktopList(layout.matches)
      setOutlineOpen(null)
    }
    reset()
    layout.addEventListener('change', reset)
    return () => layout.removeEventListener('change', reset)
  }, [])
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
  const courseHref = cursoHref(course.slug)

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
      refreshPage,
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
      refreshPage,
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

  const parte = sectionPosition?.index ?? 0
  const currentPart = lesson.sections?.[parte]
  const hasTakeaway = lesson.blocks.some(
    ({ id, kind, content }) =>
      (!currentPart || currentPart.blockIds.includes(id)) &&
      kind === 'interactive' &&
      isPublicInteractiveBlock(content) &&
      content.activity.type === 'platform' &&
      takeaways.has(content.activity.readyId),
  )
  const gomos = gomosDaAula(
    lesson.sectionProgress?.sections ??
      (lesson.sections ?? []).map((section) => ({ id: section.id })),
    parte,
  )
  const numeros = lessonNumbers(course.modules)
  const notas: Read<AnotacoesDaAula> = anotacoes ?? {
    state: 'ok',
    value: { ondeParei: null, ideia: null },
  }

  return (
    <LessonPlayerProvider value={playerContext}>
      {/* A aula de foco (Mesa da família, lote 4, prancha Aula): a barra marinho de ponta a ponta
          (a margem negativa desfaz o respiro do `<main>` da aula), os gomos das partes, a
          transcrição, as partes do member-shell e os dois cartões de anotação. ⚠️ A aula usa o tema
          do Kids (`globals.generated.css`): as peças do Família (`sz-card`, `sz-btn*`, `sz-tag`, as
          cores da mesa) só valem dentro de `.sz-community-chrome`, que cada peça nossa leva. */}
      <div className="-mx-4 -mt-6 flex flex-col md:-mx-8 md:-mt-8">
        <BarraDaAula
          course={course}
          lessonTitle={lesson.title}
          numero={numeros.get(lesson.id) ?? null}
          total={course.progress.totalLessons}
          textosParaOuvir={textosDaParte(lesson, parte)}
          listaAberta={outlineOpen ?? desktopList}
          onLista={() =>
            setOutlineOpen(
              document.getElementById('kids-lesson-outline')?.getClientRects().length === 0,
            )
          }
        />
      </div>
      {/* No celular "Parte 2 de 4" e "Ler a transcrição" dividem a linha, para o vídeo aparecer sem rolar. */}
      <div className="sz-community-chrome mx-auto w-full max-w-[860px] max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-y-1.5 max-md:pt-2 max-md:pb-3 md:flex md:flex-col md:gap-5 md:pt-7 md:pb-5">
        <GomosDaAula gomos={gomos} aberta={parte} />
        {temLegenda(lesson, parte) ? (
          <TranscricaoDaParte
            key={`${lesson.id}:${parte}`}
            courseSlug={course.slug}
            lessonId={lesson.id}
            parents={parents}
            blockIds={videosDaParte(lesson, parte)}
          />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-6">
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
        {entrada && (
          <section className="sz-community-chrome sz-card mx-auto grid w-full max-w-[860px] gap-4 p-5 sm:p-7">
            <span className="sz-kicker">Para pensar</span>
            <h2 className="sz-h2">{entrada.question}</h2>
            <details className="group">
              <summary className="sz-btn w-fit cursor-pointer">Explorar a cena</summary>
              <div className="mt-5 grid items-center gap-5 sm:grid-cols-[1fr_2fr]">
                <img src={entrada.picture} alt="" className="max-h-56 w-full object-contain" />
                <div className="grid gap-3">
                  <h3 className="sz-h3">{entrada.title}</h3>
                  <p>{entrada.context}</p>
                  {entrada.choices.map(([option, reflection]) => (
                    <details
                      key={option}
                      className="rounded-xl border border-border p-3 open:bg-(--parte-aprender-suave)"
                    >
                      <summary className="cursor-pointer font-bold">{option}</summary>
                      <p className="mt-2">{reflection}</p>
                    </details>
                  ))}
                  <b>Para levar com você</b>
                  <p>{entrada.take}</p>
                </div>
              </div>
            </details>
            <div className="flex flex-wrap gap-4 text-sm">
              <button type="button" className="sz-link" onClick={() => window.scrollTo(0, 0)}>
                Voltar à aula
              </button>
              <a className="sz-link" href={courseHref}>
                Ver todas as aulas
              </a>
              <a className="sz-link" href={courseHref + '#duvidas'}>
                Enviar uma dúvida sobre a aula
              </a>
              <a className="sz-link" href="/">
                Sair e continuar depois
              </a>
            </div>
          </section>
        )}
        {notas.state === 'ok' ? (
          <div
            className={
              'sz-community-chrome mx-auto grid w-full max-w-[860px] gap-4' +
              (hasTakeaway ? '' : ' md:grid-cols-2')
            }
          >
            <AnotacaoDaAula
              kind="onde-parei"
              courseSlug={course.slug}
              lessonId={lesson.id}
              viewerId={viewerId}
              inicial={notas.value.ondeParei}
              onSaved={() => router.push(courseHref)}
            />
            {!hasTakeaway && (
              <AnotacaoDaAula
                kind="ideia"
                courseSlug={course.slug}
                lessonId={lesson.id}
                viewerId={viewerId}
                inicial={notas.value.ideia}
              />
            )}
          </div>
        ) : (
          <section
            aria-label="Suas anotações"
            className="sz-community-chrome sz-card mx-auto w-full max-w-[860px] p-5"
          >
            {/* A raiz da aula é de 16 px: a frase e o botão sobem para 15 px (a peça de falha usa span). */}
            <NaoDeuParaLer className="[&_a]:text-[0.9375rem] [&_button]:text-[0.9375rem] [&_span]:text-[0.9375rem]">
              As suas anotações deste curso continuam guardadas.
            </NaoDeuParaLer>
          </section>
        )}
      </div>
      <PainelDasAulas
        course={course}
        lessonId={lesson.id}
        numeros={numeros}
        partes={gomos}
        aberto={outlineOpen}
        onFechar={() => setOutlineOpen(false)}
      />
      {celebration ? (
        <LessonCelebration
          gifts={celebration.progressAfter.releasedTools?.flatMap((id) =>
            tools.filter((t) => t.id === id),
          )}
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

const takeaways = new Set([
  'o-que-veio-antes',
  'quanto-ele-aguenta',
  'qual-pedido-cabe',
  'treino-da-hora-dificil',
  'mapa-de-interesses',
  'o-que-entrou-em-acao',
  'tres-jeitos-de-ajudar',
  'assiste-comigo',
  'uma-rodada-do-seu-lado',
  'quem-ta-do-outro-lado',
  'da-pra-concluir-isso',
  'atelie-de-ideias',
  'esconderijo-do-filhote',
])
