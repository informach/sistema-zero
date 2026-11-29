'use client'

import { lessonCompletionRequirements } from '@sistemazero/core/learning'
import { DialogueBlockView } from '@sistemazero/member-shell/components/dialogue-block'
import {
  type LessonPlayerContextValue,
  LessonPlayerProvider,
} from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonResume } from '@sistemazero/member-shell/components/lesson-resume'
import {
  LessonSections,
  useLessonLearning,
} from '@sistemazero/member-shell/components/lesson-sections'
import { LessonOutlineContent } from '@sistemazero/member-shell/components/lesson-ui/outline'
import { upToDateWorkspaceIds } from '@sistemazero/member-shell/lib/lesson-draft-cloud'
import { createStudioShareWalls } from '@sistemazero/member-shell/lib/studio-publication-adapter'
import { useLessonRefresh } from '@sistemazero/member-shell/lib/use-lesson-refresh'
import videoGateVoice from '@sistemazero/member-shell/lib/zappy-video-gate-voice.json'
import { Spinner } from '@sistemazero/ui/spinner'
import { CheckCircle2, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { PARENT_DOUBTS_LABEL, parentCourseHref, parentDoubtHref } from '@/app/pais/parent-routes'
import { KidsBackButton } from '@/components/kids/back-button'
import type { RatingViewer } from '@/components/kids/course-rating-flow'
import { useFocusMode } from '@/components/kids/focus-mode'
import { KidsLessonBlocks } from '@/components/kids/kids-lesson-blocks'
import { KidsLessonProgress } from '@/components/kids/kids-lesson-progress'
import { LessonActionEvidence } from '@/components/kids/lesson-action-evidence'
import { LessonCelebration } from '@/components/kids/lesson-celebration'
import { useLessonCompletionRefresh } from '@/components/kids/lesson-completion-refresh'
import { KidsMascotAnimated, prefetchZappyAnimation } from '@/components/kids/mascot-animated'
import { apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import { conclusaoRecusada } from '@/lib/lesson-copy'
import { lessonDraftCloudFor } from '@/lib/lesson-draft-cloud'
import type { PosicaoNaAula } from '@/lib/lesson-progress'
import type {
  CourseDetailView,
  CourseProgressView,
  GamificationDelta,
  LessonCompleteResult,
  LessonDetailView,
} from '@/lib/types'

interface Props {
  course: CourseDetailView
  lesson: LessonDetailView
  /**
   * Próxima aula na ORDEM, ignorando a trava — destino do botão "Próxima aula" da
   * COMEMORAÇÃO (ao concluir, a aula atual já destravou a próxima). `null` na última.
   */
  nextLessonHref: string | null
  /** Os pais esconderam a sequência de dias (Famílias e Escolas, lote 3): a comemoração não mostra o fogo. */
  streakHidden?: boolean
  /** Rótulo do watermark do player de vídeo (kids = "Perfil <id8>", sem PII do responsável). */
  viewerWatermark: string | null
  /** Id da sessão (perfil ativo no kids) — isola o rascunho LOCAL do Estúdio por perfil. */
  viewerId: string | null
  /** Aluno exibido no agradecimento da classificação (avatar + nome). */
  ratingViewer: RatingViewer
  /** Página de vendas do curso (Compartilhar) — `null` oculta o botão. */
  shareUrl: string | null
  /** O rascunho do Estúdio/Pinta da aula guardado na conta (10/10/2026). */
  lessonDraftsEnabled?: boolean
  /** A criança pode falar em vez de escrever para a equipe (14/10/2026). */
  voiceInput?: boolean
  /**
   * De que área é a aula. Os cursos para pais (14/11/2026) usam este MESMO player: com `'pais'`,
   * a página do curso é `/pais/cursos/<slug>`, a resposta do "Preciso de ajuda" aparece nas
   * dúvidas da Ajuda dos pais (não nos Recados) e o "Como fazer" vira texto (a biblioteca é da
   * área da criança). Os endereços moram em `app/pais/parent-routes.ts`.
   */
  area?: 'crianca' | 'pais'
}

const PARENT_HELP_THREAD: NonNullable<LessonPlayerContextValue['helpThread']> = {
  href: parentDoubtHref,
  label: PARENT_DOUBTS_LABEL,
}

/**
 * Os murais em que a criança publica (lote 17): o Compartilhar do bloco Estúdio mostra "Onde
 * publicar" com dois ou mais. Uma leitura por abertura do diálogo; a função é estável.
 */
const SHARE_WALLS = createStudioShareWalls()

export function LessonPlayer(props: Props) {
  return (
    <LessonResume lesson={props.lesson} viewerId={props.viewerId}>
      {(lesson) => <ResumedLessonPlayer {...props} lesson={lesson} />}
    </LessonResume>
  )
}

function ResumedLessonPlayer({
  course,
  lesson,
  nextLessonHref,
  streakHidden = false,
  viewerWatermark,
  viewerId,
  ratingViewer,
  shareUrl,
  lessonDraftsEnabled = false,
  voiceInput = false,
  area = 'crianca',
}: Props) {
  const parents = area === 'pais'
  const helpThread = parents ? PARENT_HELP_THREAD : undefined
  const helpLinks = parents ? false : undefined
  const router = useRouter()
  // Junta os pedidos e espera a atividade ampliada fechar (ver `use-lesson-refresh`).
  const refreshLesson = useLessonRefresh(() => router.refresh())
  const { lessonCompleted, celebrationClosed } = useLessonCompletionRefresh()
  const learning = useLessonLearning(lesson, viewerId)
  // Uma nuvem por perfil e por aba (ver `lessonDraftCloudFor`): sobrevive à troca de fase e ao
  // StrictMode. No servidor não há nuvem (e o bloco não desenha nada sem ela).
  const lessonDrafts = useMemo(
    () =>
      lessonDraftsEnabled && viewerId && typeof window !== 'undefined'
        ? lessonDraftCloudFor(viewerId)
        : null,
    [lessonDraftsEnabled, viewerId],
  )

  // A aula termina em festa, e a festa é o Zappy animado. O runtime do Rive são
  // ~676 KB: baixá-los no clique de "Concluir" atrasaria justo o quadro que a
  // criança esperou a aula inteira para ver. Puxamos ocioso, agora que ela acabou
  // de entrar e vai passar minutos aqui. Best-effort — falhar só devolve o WebP.
  useEffect(() => {
    prefetchZappyAnimation()
  }, [])

  const requirements = lessonCompletionRequirements({
    ...lesson,
    learningProgress: learning.progress,
  })
  const missing = (reason: string) => requirements.some((r) => !r.complete && r.reason === reason)
  const blockedByLearning =
    missing('LEARNING_GATE_INCOMPLETE') || missing('SECTION_GATE_INCOMPLETE')
  const blockedByPinta = missing('PINTA_GATE_NOT_SUBMITTED')

  const { outlineCollapsed, toggleOutline } = useFocusMode()
  // Onde a criança está no percurso. Quem sabe é o `LessonSections` (o índice muda no
  // CLIENTE ao avançar de seção); a barra do topo mora aqui, acima dele.
  const [secao, setSecao] = useState<PosicaoNaAula | null>(null)
  // Bail-out por VALOR: o player avisa com um objeto NOVO a cada vez, e devolver o
  // anterior quando os números não mudaram faz o React abortar o re-render. É a 2ª
  // rede contra o laço (a 1ª é o callback viver num ref lá dentro).
  const aoTrocarSecao = useCallback((p: PosicaoNaAula) => {
    setSecao((antes) => (antes && antes.index === p.index && antes.total === p.total ? antes : p))
  }, [])
  // Primeiro quadro: o servidor já resolveu em que seção a criança entra, então a
  // barra nasce certa em vez de piscar em "Seção 1". O aviso do player chega no efeito
  // seguinte e manda dali em diante.
  const posicaoInicial = useMemo<PosicaoNaAula | null>(() => {
    const lista = lesson.sections ?? []
    if (lista.length === 0) return null
    const i = lista.findIndex((s) => s.id === lesson.learningProgress?.sectionId)
    return { index: i >= 0 ? i : 0, total: lista.length }
  }, [lesson.sections, lesson.learningProgress?.sectionId])
  const [completing, setCompleting] = useState(false)
  // Snapshot do progresso ANTES do refresh (a celebração anima antes→depois)
  // + delta de gamificação vindo na RESPOSTA do complete; null = overlay fechado.
  const [celebration, setCelebration] = useState<{
    progress: CourseProgressView
    progressAfter: CourseProgressView
    publicationPending: boolean
    gamification: GamificationDelta | null
  } | null>(null)
  const courseHref = parents
    ? parentCourseHref(course.slug)
    : `/cursos/${encodeURIComponent(course.slug)}`

  // Numeração global da aula nos círculos da mini-trilha.
  const flatLessons = useMemo(() => course.modules.flatMap((m) => m.lessons), [course.modules])

  const blockedByQuiz = missing('QUIZ_GATE_NOT_PASSED')
  const blockedByStudioNotSubmitted = missing('STUDIO_GATE_NOT_SUBMITTED')
  const blockedByComingSoon = missing('LESSON_COMING_SOON')

  const completeBlocked = requirements.some((r) => !r.complete)

  // Com a trava sequencial, uma aula "em breve" prende TODAS as seguintes. O
  // "Próxima" some e a mini-trilha enche de cadeado — sem dizer por quê, a leitura
  // mais natural para uma criança é "eu fiz alguma coisa errada".
  const nextLessonLocked = useMemo(() => {
    const i = flatLessons.findIndex((l) => l.id === lesson.id)
    return i >= 0 && Boolean(flatLessons[i + 1]?.locked)
  }, [flatLessons, lesson.id])

  const completedRef = useRef(lesson.completed)
  const complete = useCallback(async () => {
    if (completedRef.current) return
    setCompleting(true)
    try {
      // Concluir fecha as partes com "envio em dia" da parte de agora até o fim: a edição delas
      // precisa chegar à conta antes do pedido. O resto sobe em tentativa.
      const sendCompletion = () =>
        apiSend<LessonCompleteResult>(
          `/api/members/lessons/${encodeURIComponent(lesson.id)}/complete`,
          'POST',
        )
      const sections = lesson.sections ?? []
      const res = lessonDrafts
        ? await lessonDrafts.withSavedDrafts(lesson.id, sendCompletion, {
            confirm: upToDateWorkspaceIds(sections, secao?.index ?? 0, sections.length),
          })
        : await sendCompletion()
      completedRef.current = true
      lessonCompleted()
      setCelebration({
        progress: course.progress,
        progressAfter: res,
        publicationPending:
          !course.curriculum &&
          typeof course.careerSlot === 'number' &&
          res.percent === 100 &&
          course.milestones?.showcased === false,
        gamification: res?.gamification ?? null,
      })
      // A celebração usa a resposta. O layout guarda a atualização até ela fechar ou a rota
      // mudar: navegar sozinho não rebusca o menu com XP, moedas e ferramentas conquistadas.
    } catch (error) {
      toast.error(conclusaoRecusada(error))
    } finally {
      setCompleting(false)
    }
  }, [
    lesson.id,
    lesson.sections,
    secao?.index,
    course.progress,
    course.careerSlot,
    course.curriculum,
    course.milestones?.showcased,
    lessonDrafts,
    lessonCompleted,
  ])

  const playerContext = useMemo<LessonPlayerContextValue>(
    () => ({
      lessonId: lesson.id,
      courseSlug: course.slug,
      showActivityRequirement: false,
      streakHidden,
      viewerWatermark,
      viewerId,
      voiceInput,
      shareWalls: SHARE_WALLS,
      helpThread,
      helpLinks,
      initialPositionSeconds: lesson.positionSeconds,
      learningProgress: learning.progress,
      onLearningProgress: learning.onProgress,
      refreshAfterLearning: refreshLesson,
      refreshAfterQuiz: refreshLesson,
      refreshAfterStudio: refreshLesson,
      lessonDrafts,
      renderActionEvidence: (result) => <LessonActionEvidence result={result} />,
      // O Zappy do aviso "Primeiro, assista ao vídeo" (curso com a opção ligada). Mudo: é um
      // estado que fica na tela, não um acontecimento.
      videoGateMascot: <KidsMascotAnimated expression="happy" className="size-20 sm:size-24" />,
      videoGateAudioUrl: videoGateVoice.url,
      renderInstruction: (text, pose = 'speaking', speech) => (
        <DialogueBlockView
          content={{ kind: 'dialogue', text, pose }}
          speech={speech}
          mascot={
            /* Mudo pelo mesmo motivo do bloco `dialogue` (ver kids-lesson-blocks):
               instrução de seção é estado, e há uma por seção. */
            <KidsMascotAnimated expression={pose} className="size-16 sm:size-20" />
          }
        />
      ),
    }),
    [
      lesson.id,
      lesson.positionSeconds,
      learning.progress,
      learning.onProgress,
      course.slug,
      viewerWatermark,
      viewerId,
      voiceInput,
      helpThread,
      helpLinks,
      refreshLesson,
      lessonDrafts,
      streakHidden,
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
      onClick={() => complete()}
      disabled={completing || completeBlocked}
      className="sz-btn-gradient h-12 gap-2 px-7 text-base disabled:cursor-not-allowed disabled:opacity-55"
    >
      {completing ? <Spinner /> : <CheckCircle2 className="size-5" aria-hidden />}
      Concluir aula
    </button>
  )
  // Em TEXTO, na voz da criança: vira um item da faixa "o que falta para seguir" do rodapé
  // (`LessonSectionStatus`), só quando a parte não tem itens próprios (aula legada, equipe).
  const completionMessage = lesson.completed
    ? null
    : blockedByLearning
      ? 'Termine as experiências desta aula para concluir'
      : blockedByPinta
        ? 'Envie o seu desenho para concluir a aula'
        : blockedByComingSoon
          ? `Essa aula ainda está sendo preparada${nextLessonLocked ? '. Quando ela ficar pronta, você termina e as próximas abrem' : ''}`
          : blockedByQuiz
            ? 'Passe no quiz da aula para concluir'
            : blockedByStudioNotSubmitted
              ? 'Envie o seu projeto para concluir a aula'
              : null

  return (
    <LessonPlayerProvider value={playerContext}>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-0">
        {/* Conteúdo principal */}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {/* Navegação mínima da aula: retorno, progresso real e controles dos menus.
              O progresso do curso continua na trilha e na lista de aulas. */}
          <div className="mx-auto flex w-full max-w-[860px] items-center gap-3 md:gap-4">
            {/* "Voltar ao CURSO", não "à trilha": desde que a página do curso ganhou
                a própria setinha (que vai à trilha do NÍVEL), a mesma palavra levaria
                a dois lugares em telas seguidas. */}
            <KidsBackButton href={courseHref} label={`Voltar ao curso ${course.title}`} />
            <KidsLessonProgress
              progress={lesson.sectionProgress}
              posicao={secao ?? posicaoInicial}
              // Aula "em breve" não tem atividade: o members serve SÓ o recado, e o
              // único requisito pendente é o próprio bloco. Medi-lo faria a barra
              // dizer "0 de 1 atividade" para algo que a criança não pode fazer.
              atividades={blockedByComingSoon ? [] : requirements}
            />
          </div>

          <LessonSections
            key={`${viewerId}:${lesson.id}`}
            lesson={lesson}
            kids
            lessonTitle={lesson.title}
            immersive
            completionAction={completionAction}
            completionMessage={completionMessage}
            onSectionChange={aoTrocarSecao}
            renderBlocks={(blocks) => <KidsLessonBlocks blocks={blocks} />}
          />
        </div>

        {/* Mini-trilha do curso: no desktop, lateral contínua junto à borda;
            no celular, gaveta sobre a aula. */}
        <button
          type="button"
          onClick={toggleOutline}
          aria-label="Fechar lista de aulas"
          aria-hidden={outlineCollapsed}
          inert={outlineCollapsed}
          className={cn(
            'fixed inset-0 z-[60] bg-foreground/25 transition-opacity duration-300 motion-reduce:transition-none lg:hidden',
            outlineCollapsed ? 'pointer-events-none opacity-0' : 'opacity-100',
          )}
        />
        <aside
          id="kids-lesson-outline"
          aria-hidden={outlineCollapsed || undefined}
          inert={outlineCollapsed}
          className={cn(
            'fixed inset-y-0 right-0 z-[61] flex w-(--lesson-outline-width) flex-col overflow-hidden border-border border-l bg-card transition-transform duration-300 ease-in-out motion-reduce:transition-none lg:z-40',
            outlineCollapsed ? 'pointer-events-none translate-x-full' : 'translate-x-0',
          )}
        >
          <button
            type="button"
            onClick={toggleOutline}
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
            viewer={ratingViewer}
          />
        </aside>
      </div>

      {celebration ? (
        <LessonCelebration
          progressBefore={celebration.progress}
          progressAfter={celebration.progressAfter}
          publicationPending={celebration.publicationPending}
          gamification={celebration.gamification}
          streakHidden={streakHidden}
          // Próxima na ORDEM (ignora a trava): concluir esta aula já liberou a próxima.
          nextHref={nextLessonHref}
          courseHref={courseHref}
          onClose={() => {
            setCelebration(null)
            celebrationClosed()
          }}
        />
      ) : null}
    </LessonPlayerProvider>
  )
}
