'use client'

import { lessonCompletionRequirements } from '@sistemazero/core/learning'
import { DialogueBlockView } from '@sistemazero/member-shell/components/dialogue-block'
import {
  type LessonGame,
  type LessonGameSource,
  type LessonHelpFormView,
  type LessonPlayerContextValue,
  LessonPlayerProvider,
  type ProjectCheckOutcome,
} from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonResume, type RereadLesson } from '@sistemazero/member-shell/components/lesson-resume'
import {
  LessonSections,
  useLessonLearning,
} from '@sistemazero/member-shell/components/lesson-sections'
import { LessonOutlineContent } from '@sistemazero/member-shell/components/lesson-ui/outline'
import { badgeInfo, isStreakBadge } from '@sistemazero/member-shell/lib/badge-info'
import {
  creationSourceFromServer,
  lessonDraftCloudForSource,
} from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import type { StudioCenaVivaMode } from '@sistemazero/member-shell/lib/cena-viva-band'
import { upToDateWorkspaceIds } from '@sistemazero/member-shell/lib/lesson-draft-cloud'
import { schoolOriginLessonDraftCloudFor } from '@sistemazero/member-shell/lib/school-lesson-draft-transport'
import { createStudioShareWalls } from '@sistemazero/member-shell/lib/studio-publication-adapter'
import { useLessonRefresh, useLessonReread } from '@sistemazero/member-shell/lib/use-lesson-refresh'
import videoGateVoice from '@sistemazero/member-shell/lib/zappy-video-gate-voice.json'
import { Spinner } from '@sistemazero/ui/spinner'
import { CheckCircle2, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import {
  ArquitetoAulaConcluida,
  ArquitetoAulaTopo,
} from '@/components/kids/arquiteto/arquiteto-aula'
import { KidsBackButton } from '@/components/kids/back-button'
import {
  ConstrutorAprendi,
  ConstrutorListaDeCasos,
  ConstrutorPlano,
  ConstrutorPrevisao,
  ConstrutorRespostaFaixa,
  casosQueBatem,
  chaveDaPrevisao,
} from '@/components/kids/construtor/construtor-aula'
import type { RatingViewer } from '@/components/kids/course-rating-flow'
import {
  ExploradorAulaConcluida,
  ExploradorAulaTopo,
  ExploradorConte,
  ExploradorPlano,
  planoDaParte,
} from '@/components/kids/explorador/explorador-aula'
import {
  estrelasDestaAula,
  FaiscaAulaConcluida,
  FaiscaAulaTopo,
  FaiscaRespostaFaixa,
  partesFeitas,
} from '@/components/kids/faisca/faisca-aula'
import { useFocusMode } from '@/components/kids/focus-mode'
import {
  InventorAprendi,
  InventorInvestigacao,
  investigacaoDaAula,
} from '@/components/kids/inventor/inventor-aula'
import { KidsLessonBlocks } from '@/components/kids/kids-lesson-blocks'
import { KidsLessonProgress } from '@/components/kids/kids-lesson-progress'
import { LessonActionEvidence } from '@/components/kids/lesson-action-evidence'
import { LessonCelebration } from '@/components/kids/lesson-celebration'
import { useLessonCompletionRefresh } from '@/components/kids/lesson-completion-refresh'
import { KidsMascotAnimated, prefetchZappyAnimation } from '@/components/kids/mascot-animated'
import { AjudaDaAula } from '@/components/kids/moldura/ajuda-da-aula'
import { FaixaDaAula } from '@/components/kids/moldura/faixa'
import type { DepoisDaAula } from '@/components/kids/moldura/festas-depois-da-aula'
import { useRegistrosDaAula } from '@/components/kids/texto-da-crianca'
import { apiGet, apiSend } from '@/lib/api'
import { bandTheme, bandVisual, jeitoDeProjeto, jeitoPequeno } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import { chaveDoDiario, lerDiario } from '@/lib/diario-de-testes'
import { kidsLessonCompletionMessage } from '@/lib/lesson-completion-message'
import { conclusaoRecusada } from '@/lib/lesson-copy'
import type { PosicaoNaAula } from '@/lib/lesson-progress'
import { schoolOriginLessonPlayer } from '@/lib/school-origin-lesson'
import type {
  CourseDetailView,
  CourseProgressView,
  GamificationDelta,
  GamificationMeView,
  LessonCompleteResult,
  LessonDetailView,
} from '@/lib/types'

interface Props {
  creatorBand?: LessonPlayerContextValue['creatorBand']
  /** O Inventor que já escreveu código: o Estúdio da aula abre na Ponte (prancha P2). */
  ponteAberta?: boolean
  /** O saldo de moedas Zappy (a barra de cima do Explorador); `null` esconde. */
  moedas?: number | null
  course: CourseDetailView
  lesson: LessonDetailView
  /**
   * Próxima aula na ORDEM, ignorando a trava — destino do botão "Próxima aula" da
   * COMEMORAÇÃO (ao concluir, a aula atual já destravou a próxima). `null` na última.
   */
  nextLessonHref: string | null
  /** Os pais esconderam a sequência de dias (Famílias e Escolas, lote 3): a comemoração não mostra o fogo. */
  streakHidden?: boolean
  /** O ranking está à mostra (a chave dos pais): a festa do Arquiteto mostra a posição na liga. */
  rankingShown?: boolean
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
  messageVoice?: boolean
  voiceInput?: boolean
  /** O gravador das falas da Cena Viva no Estúdio da aula (a chave dos pais, 07/12/2026). */
  recordedSpeech?: boolean
  /** A Cena Viva da faixa no Estúdio da aula (Faísca e Explorador, C7b-a). */
  cenaViva?: StudioCenaVivaMode
}

/**
 * Os murais em que a criança publica (lote 17): o Compartilhar do bloco Estúdio mostra "Onde
 * publicar" com dois ou mais. Uma leitura por abertura do diálogo; a função é estável.
 */
const SHARE_WALLS = createStudioShareWalls()

export function LessonPlayer(props: Props) {
  return (
    // A retomada fala na faixa da aula, como os blocos dela.
    <FaixaDaAula band={props.creatorBand ?? null}>
      <LessonResume
        lesson={props.lesson}
        viewerId={props.viewerId}
        voltar={`/cursos/${encodeURIComponent(props.course.slug)}`}
        capa={props.course.coverImageUrl}
      >
        {(lesson, reread) => <ResumedLessonPlayer {...props} lesson={lesson} reread={reread} />}
      </LessonResume>
    </FaixaDaAula>
  )
}

function ResumedLessonPlayer({
  course,
  lesson,
  nextLessonHref,
  streakHidden = false,
  rankingShown = false,
  viewerWatermark,
  viewerId,
  ratingViewer,
  shareUrl,
  lessonDraftsEnabled = false,
  voiceInput = false,
  messageVoice = voiceInput,
  recordedSpeech = false,
  cenaViva,
  creatorBand,
  ponteAberta = false,
  moedas = null,
  reread,
}: Props & { reread: RereadLesson }) {
  const router = useRouter()
  const { lessonCompleted, celebrationClosed } = useLessonCompletionRefresh()
  // As duas juntam os pedidos e esperam a atividade ampliada fechar (ver `use-lesson-refresh`). No
  // meio da aula só a AULA é relida: refazer a página a cada resposta fazia a tela piscar.
  const refreshPage = useLessonRefresh(() => router.refresh())
  const [saldo, setSaldo] = useState(moedas)
  useEffect(() => setSaldo(moedas), [moedas])
  const refreshLesson = useLessonReread(reread, refreshPage, () => {
    // XP, moedas e ferramentas do layout ficam para quando a criança sair da aula (ou fechar a festa).
    lessonCompleted()
    if (moedas === null) return
    void apiGet<GamificationMeView>('/api/members/gamification/me')
      .then((view) => {
        if (view.coins && !view.coins.unlimited) setSaldo(view.coins.balance)
      })
      .catch(() => {})
  })
  // "Ver meu jogo" na festa: os blocos Estúdio da aula dizem o jogo de agora.
  const jogos = useRef(new Map<string, LessonGameSource>())
  const registerLessonGame = useCallback((blockId: string, game: LessonGameSource) => {
    jogos.current.set(blockId, game)
    return () => {
      if (jogos.current.get(blockId) === game) jogos.current.delete(blockId)
    }
  }, [])
  const learning = useLessonLearning(lesson, viewerId)
  // Uma nuvem por perfil e por aba (ver `lessonDraftCloudFor`): sobrevive à troca de fase e ao
  // StrictMode. No servidor não há nuvem (e o bloco não desenha nada sem ela).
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

  const { outlineCollapsed, toggleOutline } = useFocusMode()
  // Onde a criança está no percurso. Quem sabe é o `LessonSections` (o índice muda no
  // CLIENTE ao avançar de seção); a barra do topo mora aqui, acima dele.
  const [secao, setSecao] = useState<PosicaoNaAula | null>(null)
  const [resposta, setResposta] = useState<ProjectCheckOutcome | null>(null)
  // Bail-out por VALOR: o player avisa com um objeto NOVO a cada vez, e devolver o
  // anterior quando os números não mudaram faz o React abortar o re-render. É a 2ª
  // rede contra o laço (a 1ª é o callback viver num ref lá dentro).
  const aoTrocarSecao = useCallback((p: PosicaoNaAula) => {
    setSecao((antes) => (antes && antes.index === p.index && antes.total === p.total ? antes : p))
    setResposta(null)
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
    jogo: LessonGame | null
  } | null>(null)
  const courseHref = `/cursos/${encodeURIComponent(course.slug)}`
  // A aula da Faísca e a do Explorador (propostas visuais de 11/12/2026, pranchas P5 a P7): barra de
  // cima própria, a faixa de resposta de cada verificação do projeto e a festa do fim. O Explorador
  // tem ainda o plano da parte à vista e conta as previsões certas.
  const visual = bandVisual(creatorBand)
  const faisca = visual === 'faisca'
  const explorador = visual === 'explorador'
  const arquiteto = bandTheme(creatorBand) === 'arquiteto'
  // O Construtor (prancha P5 a P7 da proposta dele): o plano em A fazer/Fazendo/Feito, a previsão
  // antes de rodar, a lista de casos depois de cada verificação e o "o que aprendi" no fim.
  const construtor = jeitoDeProjeto(visual)
  // O Inventor (pranchas P5 a P7 da proposta dele): a investigação em quatro passos no lugar do
  // plano e da previsão, a faixa que fala da hipótese e o fim com os testes do diário.
  const inventor = visual === 'inventor'
  // O que a criança contou nesta aula (a previsão de cada parte, o "aprendi" e a reflexão), lido da
  // conta ao abrir (11/12/2026). O Inventor também: o "aprendi" em três partes vai para a conta.
  const registrosDaAula = useRegistrosDaAula(lesson.id, viewerId, explorador || construtor)
  const [previsoes, setPrevisoes] = useState<Record<string, boolean>>({})
  // Vale a primeira resposta de cada pergunta (a previsão), não a que vem depois de ver o teste.
  const aoPrever = useCallback(
    ({ questionId, correct }: { questionId: string; correct: boolean }) => {
      setPrevisoes((antes) => (questionId in antes ? antes : { ...antes, [questionId]: correct }))
    },
    [],
  )
  const [ultimaCumprida, setUltimaCumprida] = useState<ProjectCheckOutcome | null>(null)
  // A última verificação fica na lista de casos do Construtor mesmo depois de a faixa fechar.
  const [ultimaVerificacao, setUltimaVerificacao] = useState<ProjectCheckOutcome | null>(null)
  // O Inventor só testa depois de uma mudança (prancha P5): o Estúdio avisa cada mudança do
  // projeto e a investigação zera a marca ao guardar a hipótese. O mesmo valor não re-renderiza.
  const [mudouOProjeto, setMudouOProjeto] = useState(false)
  const aoMudarOProjeto = useCallback(() => setMudouOProjeto(true), [])
  const aoMarcarMudanca = useCallback(() => setMudouOProjeto(false), [])
  const aoVerificar = useCallback((outcome: ProjectCheckOutcome) => {
    setResposta(outcome)
    setUltimaVerificacao(outcome)
    if (outcome.passed) setUltimaCumprida(outcome)
  }, [])

  const helpOpener = useRef<(() => void) | null>(null)
  // A barra do Explorador: um pedaço por parte. A de agora é a que está na tela, mesmo já feita.
  const partesDaBarra = useMemo(() => {
    const agora = (secao ?? posicaoInicial)?.index ?? 0
    return (lesson.sections ?? []).map((parte, index) =>
      index === agora
        ? ('agora' as const)
        : lesson.sectionProgress?.sections.find((p) => p.id === parte.id)?.status === 'completed'
          ? ('feito' as const)
          : ('depois' as const),
    )
  }, [lesson.sections, lesson.sectionProgress, secao, posicaoInicial])

  // Numeração global da aula nos círculos da mini-trilha.
  const flatLessons = useMemo(() => course.modules.flatMap((m) => m.lessons), [course.modules])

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
        // Lote FC1: igual para todos os cursos (a régua do `#publicar` do detalhe): o curso com o
        // projeto do Mural, concluído agora e ainda sem publicação.
        publicationPending:
          res.percent === 100 &&
          course.milestones?.showcased === false &&
          Boolean(course.showcaseLessonId),
        gamification: res?.gamification ?? null,
        jogo: jogoDaAula(lesson, jogos.current),
      })
      // A celebração usa a resposta. O layout guarda a atualização até ela fechar ou a rota
      // mudar: navegar sozinho não rebusca o menu com XP, moedas e ferramentas conquistadas.
    } catch (error) {
      toast.error(conclusaoRecusada(error))
    } finally {
      setCompleting(false)
    }
  }, [
    lesson,
    secao?.index,
    course.progress,
    course.milestones?.showcased,
    course.showcaseLessonId,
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
      voiceInput: messageVoice,
      recordedSpeech,
      cenaViva,
      creatorBand,
      // O Ouvir das telas de faixa nos blocos do Pinta e do Molda: a voz do Zappy (só o Kids).
      creatorZappyVoice: true,
      ...(ponteAberta ? { ponteAberta } : {}),
      ...(inventor ? { onStudioProjectChange: aoMudarOProjeto } : {}),
      // O Arquiteto também ouve a verificação: o "O que você fez" da festa vem dela.
      ...(visual || arquiteto ? { onProjectCheckResult: aoVerificar } : {}),
      ...(explorador || construtor ? { onPredictionResult: aoPrever } : {}),
      shareWalls: SHARE_WALLS,
      // P1-14: a ajuda da criança passa pelo roteamento.
      helpRouting: true,
      renderHelpForm: (form: LessonHelpFormView) => (
        <AjudaDaAula
          form={form}
          temBlocos={lesson.blocks.some((bloco) => bloco.kind === 'studio')}
        />
      ),
      // No Explorador quem abre a ajuda é o botão amarelo do alto.
      ...(explorador ? { helpOpener } : {}),
      initialPositionSeconds: lesson.positionSeconds,
      learningProgress: learning.progress,
      onLearningProgress: learning.onProgress,
      refreshAfterLearning: refreshLesson,
      refreshAfterQuiz: refreshLesson,
      refreshAfterStudio: refreshLesson,
      refreshPage,
      registerLessonGame,
      lessonDrafts,
      // C3b: em casa, o perfil assumido da escola envia o desenho do Pinta pelo objeto canônico
      // (revisão do C3b) e a galeria é a da aula (D3); antes da admissão, o editor não abre.
      // Galeria da aula em casa (09/12/2026): com a fonte em `canonical`, a galeria de sempre,
      // listando do canônico (`creationSource` vem daqui; o valor `canonical` da escola não muda
      // a fonte abaixo).
      ...schoolOriginLessonPlayer(draftSource, schoolOriginCreationSource),
      // Virada, lote V6: o seletor da galeria lista do armazenamento que a leitura da aula indicou.
      ...(creationSourceFromServer(draftSource) === 'legacy'
        ? {}
        : { creationSource: creationSourceFromServer(draftSource) }),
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
      course.title,
      viewerWatermark,
      viewerId,
      messageVoice,
      recordedSpeech,
      cenaViva,
      creatorBand,
      ponteAberta,
      inventor,
      aoMudarOProjeto,
      visual,
      explorador,
      arquiteto,
      construtor,
      aoVerificar,
      aoPrever,
      refreshLesson,
      refreshPage,
      registerLessonGame,
      lessonDrafts,
      draftSource,
      schoolOriginCreationSource,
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
  // O plano da parte de agora (Explorador): os objetivos obrigatórios, marcados pelo guardado e pela
  // verificação feita nesta tela.
  const parteAtual = (lesson.sections ?? [])[(secao ?? posicaoInicial)?.index ?? 0]
  const planoAtual =
    explorador || construtor
      ? planoDaParte({
          objetivos: parteAtual?.completion?.projectChecks ?? [],
          guardados: lesson.sectionProgress?.sections.find((p) => p.id === parteAtual?.id)
            ?.objectives,
          resposta,
        })
      : []
  const chavePrevisao = construtor ? chaveDaPrevisao(viewerId, lesson.id, parteAtual?.id) : null
  // A previsão da parte guardada na conta; sem ela, a que ficou no aparelho numa falha.
  const previsaoNaConta = parteAtual?.id
    ? registrosDaAula.textoDe('previsao', parteAtual.id.toLowerCase())
    : ''
  // A previsão volta na lista de casos quando a verificação chega.
  const previsaoGuardada = useMemo(() => {
    if (!chavePrevisao || !ultimaVerificacao) return ''
    try {
      return window.localStorage.getItem(chavePrevisao) || previsaoNaConta
    } catch {
      return previsaoNaConta
    }
  }, [chavePrevisao, ultimaVerificacao, previsaoNaConta])
  // Trocar de parte começa a lista de casos de novo.
  const parteAtualId = parteAtual?.id
  // biome-ignore lint/correctness/useExhaustiveDependencies: só a troca de parte limpa a lista
  useEffect(() => setUltimaVerificacao(null), [parteAtualId])
  // O recado do rodapé (o que falta para concluir), na voz da criança.
  const completionMessage = kidsLessonCompletionMessage(requirements, {
    completed: lesson.completed,
    nextLessonLocked,
  })

  // O que vem entre o "Continuar" e o próximo lugar. A Faísca tem o fim de aula dela.
  const depois: DepoisDaAula | null = celebration
    ? {
        // Só as que têm apresentação; a de dias seguidos some quando os pais a esconderam. Do
        // Inventor em diante as conquistas novas ficam no perfil, sem janela.
        conquistas:
          explorador || visual === 'construtor'
            ? (celebration.gamification?.badgesUnlocked ?? [])
                .map((badge) => badge.slug)
                .filter(
                  (slug) => badgeInfo(slug) !== null && !(streakHidden && isStreakBadge(slug)),
                )
            : [],
        curso:
          celebration.progressAfter.percent === 100 &&
          celebration.progress.percent < 100 &&
          !celebration.publicationPending
            ? {
                titulo: course.title,
                entrega: course.deliverable ?? null,
                capa: course.coverImageUrl,
                certificado: course.hasCertificate === true,
              }
            : null,
      }
    : null

  return (
    <LessonPlayerProvider value={playerContext}>
      {/* A espera e a falha dos blocos de criar na faixa da aula (estados da Faísca, 16/12/2026). */}
      <FaixaDaAula band={creatorBand ?? null}>
        <div
          className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-0"
          // A faixa da proposta visual pinta as peças comuns da aula (`app/faixa-aula.css`).
          data-sz-faixa={visual ?? undefined}
        >
          {/* Conteúdo principal */}
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            {/* Navegação mínima da aula: retorno, progresso real e controles dos menus.
              O progresso do curso continua na trilha e na lista de aulas. */}
            <div className="mx-auto flex w-full max-w-[860px] items-center gap-3 md:gap-4">
              {/* "Voltar ao CURSO", não "à trilha": desde que a página do curso ganhou
                a própria setinha (que vai à trilha do NÍVEL), a mesma palavra levaria
                a dois lugares em telas seguidas. */}
              {arquiteto ? (
                <ArquitetoAulaTopo
                  cursoHref={courseHref}
                  cursoNome={course.title}
                  aula={lesson.title}
                  parte={
                    parteAtual && (lesson.sections?.length ?? 0) > 1
                      ? {
                          numero: ((secao ?? posicaoInicial)?.index ?? 0) + 1,
                          total: lesson.sections?.length ?? 1,
                          titulo: parteAtual.title,
                        }
                      : null
                  }
                  percentual={partesFeitas(lesson.sectionProgress, secao ?? posicaoInicial)}
                />
              ) : explorador || construtor ? (
                <ExploradorAulaTopo
                  cursoHref={courseHref}
                  cursoNome={course.title}
                  percentual={partesFeitas(lesson.sectionProgress, secao ?? posicaoInicial)}
                  moedas={saldo}
                  aulaNome={construtor ? lesson.title : undefined}
                  partes={explorador ? partesDaBarra : undefined}
                  aoPedirAjuda={() => {
                    if (!helpOpener.current) return false
                    helpOpener.current()
                    return true
                  }}
                />
              ) : faisca ? (
                <FaiscaAulaTopo
                  cursoHref={courseHref}
                  cursoNome={course.title}
                  percentual={partesFeitas(lesson.sectionProgress, secao ?? posicaoInicial)}
                  estrelas={estrelasDestaAula({
                    progress: lesson.sectionProgress,
                    resposta: ultimaCumprida,
                    concluida: lesson.completed,
                  })}
                />
              ) : (
                <>
                  <KidsBackButton href={courseHref} label={`Voltar ao curso ${course.title}`} />
                  <KidsLessonProgress
                    progress={lesson.sectionProgress}
                    posicao={secao ?? posicaoInicial}
                    // Aula "em breve" não tem atividade: o members serve SÓ o recado, e o
                    // único requisito pendente é o próprio bloco. Medi-lo faria a barra
                    // dizer "0 de 1 atividade" para algo que a criança não pode fazer.
                    atividades={blockedByComingSoon ? [] : requirements}
                  />
                </>
              )}
            </div>

            {explorador ? <ExploradorPlano passos={planoAtual} /> : null}
            {inventor ? (
              <InventorInvestigacao
                viewerId={viewerId}
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                lessonHref={`${courseHref}/aulas/${encodeURIComponent(lesson.id)}`}
                parte={parteAtual ? { id: parteAtual.id, title: parteAtual.title } : null}
                verificacao={ultimaVerificacao}
                voz={voiceInput}
                mudou={mudouOProjeto}
                aoMarcarMudanca={aoMarcarMudanca}
              />
            ) : construtor ? (
              <>
                <ConstrutorPlano passos={planoAtual} />
                {planoAtual.length ? (
                  <ConstrutorPrevisao
                    key={chavePrevisao ?? 'sem-parte'}
                    chave={chavePrevisao}
                    lessonId={lesson.id}
                    sectionId={parteAtual?.id}
                    inicial={previsaoNaConta}
                    aoGuardar={registrosDaAula.guardado}
                    viewerId={viewerId}
                    contexto={`${lesson.title} · ${parteAtual?.title ?? ''}`}
                    voz={voiceInput}
                  />
                ) : null}
                {ultimaVerificacao ? (
                  <ConstrutorListaDeCasos
                    resposta={ultimaVerificacao}
                    previsao={previsaoGuardada}
                  />
                ) : null}
              </>
            ) : null}
            <LessonSections
              key={`${viewerId}:${lesson.id}`}
              lesson={lesson}
              kids
              lessonTitle={lesson.title}
              immersive
              completionAction={completionAction}
              completionMessage={completionMessage}
              onSectionChange={aoTrocarSecao}
              renderFeedback={(forwardAction) =>
                resposta && !celebration && construtor ? (
                  <ConstrutorRespostaFaixa
                    key={`${resposta.passed}:${resposta.objectives.map((o) => `${o.label}${o.passed}`).join('|')}`}
                    resposta={resposta}
                    onFechar={() => setResposta(null)}
                    continuationAction={forwardAction}
                    inventor={inventor}
                  />
                ) : jeitoPequeno(visual) && resposta && !celebration ? (
                  <FaiscaRespostaFaixa
                    key={`${resposta.passed}:${resposta.objectives.map((o) => `${o.label}${o.passed}`).join('|')}`}
                    resposta={resposta}
                    onFechar={() => setResposta(null)}
                    continuationAction={forwardAction}
                  />
                ) : null
              }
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

        {celebration && arquiteto ? (
          <ArquitetoAulaConcluida
            depois={depois}
            aula={lesson.title}
            curso={course.title}
            ganhos={celebration.gamification}
            mostrarDias={!streakHidden}
            mostrarLiga={rankingShown}
            jogo={celebration.jogo}
            feitos={(ultimaCumprida?.objectives ?? [])
              .filter((objetivo) => objetivo.passed)
              .map((objetivo) => objetivo.label)}
            publicacaoPendente={celebration.publicationPending}
            proximaHref={nextLessonHref}
            cursoHref={courseHref}
            onFechar={() => {
              setCelebration(null)
              celebrationClosed()
            }}
          />
        ) : celebration && (explorador || construtor) ? (
          <ExploradorAulaConcluida
            ouvir={explorador}
            depois={depois}
            ganhos={celebration.gamification}
            jogo={celebration.jogo}
            casos={construtor && ultimaCumprida ? casosQueBatem(ultimaCumprida) : null}
            sequencia={construtor && !streakHidden}
            investigacao={inventor ? investigacaoDaAulaNoAparelho(viewerId, lesson.id) : null}
            conte={
              inventor ? (
                <InventorAprendi
                  viewerId={viewerId}
                  lessonId={lesson.id}
                  contexto={lesson.title}
                  voz={voiceInput}
                  textoDe={registrosDaAula.textoDe}
                  aoGuardar={registrosDaAula.guardado}
                />
              ) : construtor ? (
                <ConstrutorAprendi
                  chave={viewerId ? `sz:aprendi:${viewerId}:${lesson.id}` : null}
                  lessonId={lesson.id}
                  inicial={registrosDaAula.textoDe('aprendi', null)}
                  aoGuardar={registrosDaAula.guardado}
                  viewerId={viewerId}
                  contexto={lesson.title}
                  voz={voiceInput}
                />
              ) : (
                <ExploradorConte
                  lessonId={lesson.id}
                  inicial={registrosDaAula.textoDe('reflexao', null)}
                  aoGuardar={registrosDaAula.guardado}
                  viewerId={viewerId}
                  contexto={lesson.title}
                  voz={voiceInput}
                />
              )
            }
            previsoes={
              Object.keys(previsoes).length
                ? {
                    certas: Object.values(previsoes).filter(Boolean).length,
                    total: Object.keys(previsoes).length,
                  }
                : null
            }
            publicacaoPendente={celebration.publicationPending}
            proximaHref={nextLessonHref}
            cursoHref={courseHref}
            onFechar={() => {
              setCelebration(null)
              celebrationClosed()
            }}
          />
        ) : celebration && faisca ? (
          <FaiscaAulaConcluida
            feitos={(ultimaCumprida?.objectives ?? [])
              .filter((objetivo) => objetivo.passed)
              .map((objetivo) => objetivo.label)}
            proximaHref={nextLessonHref}
            cursoHref={courseHref}
            jogo={celebration.jogo}
            publicacaoPendente={celebration.publicationPending}
            onFechar={() => {
              setCelebration(null)
              celebrationClosed()
            }}
          />
        ) : celebration ? (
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
      </FaixaDaAula>
    </LessonPlayerProvider>
  )
}

/**
 * O jogo que a festa mostra: o do último bloco Estúdio da aula, na ordem das partes. Aula sem
 * Estúdio (Matemática, por exemplo) não tem.
 */
function jogoDaAula(
  lesson: LessonDetailView,
  jogos: ReadonlyMap<string, LessonGameSource>,
): LessonGame | null {
  const ordem = (lesson.sections ?? []).flatMap((parte) => [
    ...parte.blockIds,
    ...(parte.workspaceBlockId ? [parte.workspaceBlockId] : []),
  ])
  for (const id of ordem.length ? ordem.reverse() : [...jogos.keys()].reverse()) {
    const jogo = jogos.get(id)?.read()
    if (jogo) return jogo
  }
  return null
}

/** Os testes da aula no diário deste aparelho (as placas do fim do Inventor). */
function investigacaoDaAulaNoAparelho(viewerId: string | null, lessonId: string) {
  try {
    return investigacaoDaAula(lerDiario(window.localStorage, chaveDoDiario(viewerId)), lessonId)
  } catch {
    return null
  }
}
