'use client'

import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { BotaoComFigura, usePecasDoKids } from '@sistemazero/ui/kids'
import { Spinner } from '@sistemazero/ui/spinner'
import { StarRating, type StarRatingValue } from '@sistemazero/ui/star-rating'
import { Textarea } from '@sistemazero/ui/textarea'
import { Link2, Share2, Star } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { apiSend } from '../../lib/api'
import { copiar } from '../../lib/copiar'
import { courseRatingErrorText } from '../../lib/course-view'
import { useLearningRequestInstance } from '../../lib/learning-request-instance'
import type {
  CourseFeedbackAnswer,
  CourseFeedbackAnswers,
  CourseFeedbackQuestionKey,
  CourseRatingView,
} from '../../lib/types'
import {
  AvaliarCurso,
  fraseDaNota,
  PERGUNTAS_DO_CURSO,
  RESPOSTAS_DO_CURSO,
  type RespostaDaAvaliacao,
} from './avaliar-curso'
import { ZappyStill } from './mascot'
import { ZappyAnimated } from './mascot-animated'

/**
 * Dados de quem está aprendendo, exibidos no agradecimento.
 * O host Kids fornece somente o perfil, nunca os dados do responsável.
 */
export interface RatingViewer {
  /** Nome de quem está aprendendo. No Kids, somente o nome do perfil. */
  name: string | null
  /** Idade em anos (da data de nascimento do perfil); `null` = não mostra idade. */
  age: number | null
  avatarUrl: string | null
}

interface Props {
  courseSlug: string
  classificationPending?: boolean
  /** Classificação já feita (servidor) — não-nula esconde o link. */
  initialRating: CourseRatingView | null
  /** URL da página de vendas (compartilhar) — `null` esconde o botão Compartilhar. */
  shareUrl: string | null
  viewer: RatingViewer
  /** O nome e a capa do curso, na avaliação do Kids. */
  courseTitle?: string
  courseCover?: string | null
}

type Step = 1 | 2 | 3 | 4 | 5

const TITLES: Record<Step, string> = {
  1: 'O que você achou deste curso?',
  2: 'Por que você deu essas estrelas?',
  3: 'Conte mais pra gente (se quiser).',
  4: 'Valeu por ajudar a gente!',
  5: 'Compartilhar este curso',
}

/**
 * "Avalie este curso" e a avaliação em passos. No Kids ela é a `AvaliarCurso`, com as peças do
 * design system e o jeito de cada faixa; no Família e na Escola, a janela da casa: estrelas (meia
 * estrela), justificativa, perguntas opcionais, agradecimento e compartilhar. CADA passo guarda o
 * estado ACUMULADO (fechar no meio não perde nada); com a nota guardada, o botão some.
 */
function CourseRatingForTarget({
  courseSlug,
  initialRating,
  shareUrl,
  viewer,
  classificationPending = false,
  courseTitle = 'Este curso',
  courseCover = null,
}: Props) {
  const router = useRouter()
  const noKids = usePecasDoKids()
  const [hasRated, setHasRated] = useState(initialRating != null)
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>(1)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [answers, setAnswers] = useState<CourseFeedbackAnswers>({})
  const [saving, setSaving] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  const [sessionChanged, setSessionChanged] = useState(false)
  const capture = useLearningRequestInstance(courseSlug, () => {
    setOpen(false)
    setSaving(false)
    setSessionChanged(true)
  })

  /** Sempre envia o estado ACUMULADO (overrides cobrem o setState assíncrono). */
  async function persist(overrides?: RespostaDaAvaliacao): Promise<boolean> {
    if (sessionChanged) return false
    const isCurrent = capture()
    const r = overrides?.rating ?? rating
    const a = overrides?.answers ?? answers
    setSaving(true)
    setFalha(null)
    try {
      await apiSend(`/api/members/courses/${encodeURIComponent(courseSlug)}/rating`, 'PUT', {
        rating: r,
        comment: (overrides?.comment ?? comment).trim() || null,
        feedbackAnswers: Object.keys(a).length > 0 ? a : null,
      })
      return isCurrent()
    } catch (error) {
      if (!isCurrent()) return false
      // No Kids o motivo aparece dentro da janela, que fica por cima do aviso do canto.
      if (noKids) setFalha(courseRatingErrorText(error))
      else toast.error(courseRatingErrorText(error))
      return false
    } finally {
      if (isCurrent()) setSaving(false)
    }
  }

  /** Passo 1: clicar numa nota já persiste (a partir daqui, "já classificou"). */
  async function selectRating(value: StarRatingValue) {
    setRating(value)
    if (await persist({ rating: value })) {
      setHasRated(true)
      setStep(2)
    }
  }

  /** Um passo do Kids: guarda e lembra o que a criança respondeu. */
  async function guardar(resposta: RespostaDaAvaliacao): Promise<boolean> {
    if (!(await persist(resposta))) return false
    if (resposta.rating !== undefined) {
      setRating(resposta.rating)
      setHasRated(true)
    }
    if (resposta.comment !== undefined) setComment(resposta.comment)
    if (resposta.answers !== undefined) setAnswers(resposta.answers)
    return true
  }

  async function saveComment() {
    if (await persist()) setStep(3)
  }

  async function saveFeedback() {
    if (await persist({ answers })) setStep(4)
  }

  function toggleAnswer(key: CourseFeedbackQuestionKey, value: CourseFeedbackAnswer) {
    setAnswers((prev) => {
      const next = { ...prev }
      if (next[key] === value) delete next[key]
      else next[key] = value
      return next
    })
  }

  function close() {
    setOpen(false)
    // Tudo já foi salvo passo a passo; o refresh sincroniza o myRating do servidor.
    if (hasRated) router.refresh()
  }

  async function copyShareUrl() {
    if (!shareUrl) return
    const ok = await copiar(shareUrl)
    if (ok) toast.success('Link copiado!', { icon: <Link2 aria-hidden /> })
    else toast.error('Não foi possível copiar o link.')
  }

  const back: Partial<Record<Step, () => void>> = {
    2: () => setStep(1),
    3: () => setStep(2),
    4: () => setStep(3),
    5: () => setStep(4),
  }

  const footer =
    step === 2 ? (
      <Button onClick={saveComment} disabled={saving}>
        {saving ? <Spinner /> : null}
        Salvar e continuar
      </Button>
    ) : step === 3 ? (
      <>
        <Button variant="ghost" onClick={() => setStep(4)} disabled={saving}>
          Pular
        </Button>
        <Button onClick={saveFeedback} disabled={saving}>
          {saving ? <Spinner /> : null}
          Salvar e continuar
        </Button>
      </>
    ) : step === 4 ? (
      <Button onClick={close}>Salvar e sair</Button>
    ) : undefined

  if (sessionChanged)
    return (
      <p role="status" className="mt-3 text-sm text-muted-foreground">
        A sessão mudou. Atualize a página para avaliar o curso.
      </p>
    )
  if (classificationPending)
    return (
      <p role="status" className="mt-3 text-sm text-muted-foreground">
        Seu histórico de avaliações está em conferência. Uma nova opinião ficará disponível depois
        da regularização.
      </p>
    )

  if (noKids)
    return (
      <>
        {hasRated ? null : (
          <BotaoComFigura icone={Star} cor="amarelo" onClick={() => setOpen(true)}>
            Avalie este curso
          </BotaoComFigura>
        )}
        {open ? (
          <AvaliarCurso
            curso={courseTitle}
            capa={courseCover}
            nota={rating}
            comentario={comment}
            respostas={answers}
            guardando={saving}
            falha={falha}
            quem={viewer}
            link={shareUrl}
            guardar={guardar}
            onFechar={close}
          />
        ) : null}
      </>
    )

  return (
    <>
      {!hasRated ? (
        <button
          type="button"
          onClick={() => {
            setStep(1)
            setOpen(true)
          }}
          // A pílula AMARELA de largura toda do índice da aula (telas-modelo de 11/09/2026).
          // O amarelo é cor de fundo e não segue o tema; a tinta escura dá 8,73:1 nele. O
          // 3D do Brilliant (`.kids-3d--sol`) põe embaixo um amarelo mais fundo.
          className="kids-3d kids-3d--sol mt-3 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-(--sz-kids-amarelo) px-4 py-2 font-extrabold text-(--sz-kids-tinta) text-xs uppercase tracking-[0.12em] hover:brightness-95 any-pointer-coarse:min-h-11"
        >
          <Star className="size-3.5" aria-hidden />
          Avalie este curso
        </button>
      ) : null}

      <Dialog
        open={open}
        onClose={close}
        title={TITLES[step]}
        titleAlign="center"
        onBack={back[step]}
        footer={footer}
      >
        {step === 1 ? (
          <div className="flex flex-col items-center gap-4 py-4">
            <ZappyStill expression="thinking" className="size-14" />
            <p className="font-semibold text-sm">Toque nas estrelas para avaliar</p>
            <StarRating value={rating} onChange={selectRating} size="lg" />
            {saving ? <Spinner /> : null}
          </div>
        ) : null}

        {step === 2 ? (
          <div className="flex flex-col items-center gap-4">
            <p className="sz-display text-base">{fraseDaNota(rating)}</p>
            <StarRating value={rating} onChange={(v) => setRating(v)} />
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Conta pra gente como foi este curso!"
              rows={5}
              maxLength={5000}
              className="w-full"
            />
          </div>
        ) : null}

        {step === 3 ? (
          <div className="flex flex-col gap-4">
            {PERGUNTAS_DO_CURSO.map((q) => (
              <div key={q.key} className="flex flex-col gap-2">
                <p className="font-medium text-sm">{q.label}</p>
                <div className="flex gap-2">
                  {RESPOSTAS_DO_CURSO.map((o) => (
                    <Button
                      key={o.value}
                      size="sm"
                      variant={answers[q.key] === o.value ? 'default' : 'outline'}
                      onClick={() => toggleAnswer(q.key, o.value)}
                    >
                      {o.label}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {step === 4 ? (
          <div className="flex flex-col gap-5">
            <div className="flex justify-center">
              <ZappyAnimated expression="celebrating" className="size-16" />
            </div>
            <div className="flex items-start gap-3 border-border border-y py-4">
              <UserAvatar
                avatarUrl={viewer.avatarUrl}
                firstName={viewer.name}
                lastName={null}
                email={null}
                size="lg"
              />
              <div className="flex min-w-0 flex-col gap-1">
                <p className="font-medium text-sm">
                  {viewer.name ?? 'Criador'}
                  {viewer.age != null
                    ? ` • ${viewer.age} ${viewer.age === 1 ? 'ano' : 'anos'}`
                    : ''}
                </p>
                <StarRating value={rating} size="sm" />
                {comment.trim() ? (
                  <p className="text-muted-foreground text-sm">{comment.trim()}</p>
                ) : null}
              </div>
            </div>
            {shareUrl ? (
              <div className="flex justify-center">
                <Button variant="outline" onClick={() => setStep(5)}>
                  Compartilhar
                  <Share2 className="size-4" />
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {step === 5 ? (
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={shareUrl ?? ''}
              className="flex-1"
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Link da página do curso"
            />
            <Button onClick={copyShareUrl}>Copiar</Button>
          </div>
        ) : null}
      </Dialog>
    </>
  )
}

/** Cada curso tem seu próprio formulário; uma resposta antiga não avança o próximo alvo. */
export function CourseRatingFlow(props: Props) {
  return <CourseRatingForTarget key={props.courseSlug} {...props} />
}
