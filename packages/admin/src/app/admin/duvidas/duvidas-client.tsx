'use client'

import {
  LESSON_QUESTION_DECISION_LABELS,
  LESSON_QUESTION_DECISIONS,
  LESSON_QUESTION_PAGE_DEFAULT,
  type LessonQuestionCursor,
  type LessonQuestionDecision,
  type LessonQuestionDetail,
  type LessonQuestionGroupView,
  type LessonQuestionLesson,
} from '@sistemazero/core/lesson-questions'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { EmptyState, LoadError } from '@/components/admin/empty-state'
import { CaixaTabs } from '@/components/admin/section-tabs'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { beforeAfter, decimal, groupWindow, questionMinute } from '@/lib/lesson-questions'
import { PLATFORM_LABELS } from '@/lib/platform'

type Load<T> = { state: 'loading' } | { state: 'error' } | { state: 'ready'; data: T }
type Publico = 'tudo' | 'kids' | 'adult'

function message(error: unknown): string {
  return (error as ApiError | null)?.message ?? 'Algo deu errado.'
}

function day(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR')
}

/**
 * Caixa › Dúvidas das aulas (proposta de melhoria do admin, Lote 10). A equipe junta as perguntas
 * parecidas de uma aula, pelo minuto do vídeo e pelo assunto que ela escreve (sem IA), e decide:
 * explicação coletiva, corrigir a aula ou sem mudança. A resposta a cada pessoa continua em
 * Recados; aqui não há resposta individual.
 */
export function DuvidasClient({
  initialLessonId,
  teaching = false,
}: {
  initialLessonId: string | null
  /** O professor (Lote 16): sem as abas da Caixa e sem Recados, que são da equipe. */
  teaching?: boolean
}) {
  const [publico, setPublico] = useState<Publico>('tudo')
  const [lessons, setLessons] = useState<Load<LessonQuestionLesson[]>>({ state: 'loading' })
  const [lessonsTick, setLessonsTick] = useState(0)
  const [lessonId, setLessonId] = useState<string | null>(initialLessonId)

  // biome-ignore lint/correctness/useExhaustiveDependencies: lessonsTick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLessons({ state: 'loading' })
    apiGet<{ lessons: LessonQuestionLesson[] }>(
      `/api/lesson-questions/lessons${publico === 'tudo' ? '' : `?publico=${publico}`}`,
      { signal: controller.signal },
    )
      .then((data) => setLessons({ state: 'ready', data: data.lessons }))
      .catch(() => {
        if (!controller.signal.aborted) setLessons({ state: 'error' })
      })
    return () => controller.abort()
  }, [publico, lessonsTick])

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Dúvidas das aulas"
        description="Junte as perguntas parecidas de cada aula pelo minuto do vídeo e pelo assunto, e decida: explicação coletiva, corrigir a aula ou sem mudança. A resposta a cada pessoa continua em Recados."
      />
      {teaching ? null : <CaixaTabs />}
      <Field label="Público" htmlFor="duvidas-publico">
        <Select
          id="duvidas-publico"
          value={publico}
          onChange={(e) => setPublico(e.target.value as Publico)}
        >
          <option value="tudo">Tudo</option>
          <option value="adult">{PLATFORM_LABELS.adult}</option>
          <option value="kids">{PLATFORM_LABELS.kids}</option>
        </Select>
      </Field>
      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <section aria-labelledby="duvidas-aulas" className="space-y-2">
          <h2 id="duvidas-aulas" className="text-sm font-semibold">
            Aulas com perguntas (últimos 180 dias)
          </h2>
          {lessons.state === 'loading' ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner /> Carregando…
            </div>
          ) : lessons.state === 'error' ? (
            <LoadError what="as aulas com perguntas" onRetry={() => setLessonsTick((v) => v + 1)} />
          ) : lessons.data.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma pergunta nas aulas no período.</p>
          ) : (
            <ul className="space-y-1">
              {lessons.data.map((lesson) => (
                <li key={lesson.lessonId}>
                  <button
                    type="button"
                    aria-current={lesson.lessonId === lessonId ? 'true' : undefined}
                    onClick={() => setLessonId(lesson.lessonId)}
                    className="w-full rounded-md border border-border p-2 text-left text-sm hover:border-primary aria-[current=true]:border-primary aria-[current=true]:bg-muted"
                  >
                    <span className="block font-medium">{lesson.lessonTitle}</span>
                    <span className="block text-xs text-muted-foreground">
                      {lesson.courseTitle} · {PLATFORM_LABELS[lesson.audience]}
                    </span>
                    <span className="block text-xs">
                      {lesson.open > 0
                        ? `${lesson.open} sem grupo de ${lesson.total}`
                        : `Todas as ${lesson.total} agrupadas`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        {lessonId ? (
          <LessonPanel
            teaching={teaching}
            key={lessonId}
            lessonId={lessonId}
            onChanged={() => setLessonsTick((v) => v + 1)}
          />
        ) : (
          <EmptyState
            title="Escolha uma aula"
            description="As aulas com mais perguntas sem grupo aparecem primeiro."
          />
        )}
      </div>
    </div>
  )
}

function LessonPanel({
  lessonId,
  onChanged,
  teaching = false,
}: {
  lessonId: string
  onChanged: () => void
  teaching?: boolean
}) {
  const [load, setLoad] = useState<Load<LessonQuestionDetail>>({ state: 'loading' })
  const [tick, setTick] = useState(0)
  const [after, setAfter] = useState<LessonQuestionCursor | null>(null)
  const [previous, setPrevious] = useState<(LessonQuestionCursor | null)[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [subject, setSubject] = useState('')
  const [target, setTarget] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // biome-ignore lint/correctness/useExhaustiveDependencies: tick recarrega
  useEffect(() => {
    const controller = new AbortController()
    setLoad({ state: 'loading' })
    const query = new URLSearchParams({
      limit: String(LESSON_QUESTION_PAGE_DEFAULT),
      ...(after ? { after: JSON.stringify(after) } : {}),
    })
    apiGet<LessonQuestionDetail>(`/api/lesson-questions/lessons/${lessonId}?${query}`, {
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) setLoad({ state: 'ready', data })
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoad({ state: 'error' })
      })
    return () => controller.abort()
  }, [lessonId, tick, after])

  const reload = useCallback(() => {
    setSelected([])
    setTick((v) => v + 1)
    onChanged()
  }, [onChanged])

  const run = async <T,>(work: () => Promise<T>, done: string | ((result: T) => string)) => {
    setBusy(true)
    setError(null)
    try {
      const result = await work()
      toast.success(typeof done === 'string' ? done : done(result))
      reload()
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  if (load.state === 'loading')
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner /> Carregando as perguntas…
      </div>
    )
  if (load.state === 'error')
    return <LoadError what="as perguntas desta aula" onRetry={() => setTick((v) => v + 1)} />

  const { lesson, questions, groups, nextCursor } = load.data
  const subjectOf = new Map(groups.map((group) => [group.id, group.subject]))
  const openGroups = groups.filter((group) => group.decision === null)
  const toggle = (id: string, on: boolean) =>
    setSelected((current) => (on ? [...current, id] : current.filter((item) => item !== id)))

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-lg font-semibold">{lesson.lessonTitle}</h2>
        <p className="text-sm text-muted-foreground">
          {lesson.courseTitle} · {lesson.total} {lesson.total === 1 ? 'pergunta' : 'perguntas'} ·{' '}
          {lesson.open} sem grupo
        </p>
        {lesson.audience === 'kids' ? (
          <p role="note" className="mt-1 text-xs text-muted-foreground">
            No Kids, a pergunta da criança ainda não leva o minuto do vídeo: as perguntas aparecem
            como "sem minuto" e a contagem do grupo vale para a aula inteira.
          </p>
        ) : null}
      </header>
      <section aria-labelledby="duvidas-perguntas" className="space-y-3">
        <h3 id="duvidas-perguntas" className="text-sm font-semibold">
          Perguntas, pela ordem do vídeo
        </h3>
        {questions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma pergunta nesta página no período.</p>
        ) : (
          <ul className="space-y-2">
            {questions.map((question) => {
              const inputId = `pergunta-${question.messageId}`
              return (
                <li
                  key={question.messageId}
                  className="flex gap-3 rounded-md border border-border p-3 text-sm"
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    className="mt-1 size-4"
                    aria-label={`Escolher a pergunta de ${questionMinute(question)}`}
                    disabled={question.groupId !== null || busy}
                    checked={selected.includes(question.messageId)}
                    onChange={(e) => toggle(question.messageId, e.target.checked)}
                  />
                  <div className="flex-1 space-y-1">
                    <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {questionMinute(question)}
                      </span>
                      {question.sectionTitle ? <span>{question.sectionTitle}</span> : null}
                      <span>{day(question.createdAt)}</span>
                      <Badge variant={question.answered ? 'success' : 'warning'}>
                        {question.answered ? 'Respondida' : 'Sem resposta'}
                      </Badge>
                      {question.groupId ? (
                        <Badge variant="outline">
                          No grupo: {subjectOf.get(question.groupId) ?? 'outro grupo'}
                        </Badge>
                      ) : null}
                    </p>
                    <p className="whitespace-pre-wrap">{question.body}</p>
                    {teaching ? null : (
                      <Link
                        href={`/admin/professor/recados?abrir=${encodeURIComponent(question.conversationId)}`}
                        className="text-xs text-primary underline"
                      >
                        Responder em Recados
                      </Link>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        <nav aria-label="Páginas de perguntas" className="flex items-center gap-3">
          <Button
            variant="outline"
            disabled={busy || previous.length === 0}
            onClick={() => {
              const prior = previous.at(-1)
              if (prior === undefined) return
              setAfter(prior)
              setPrevious((pages) => pages.slice(0, -1))
              setSelected([])
            }}
          >
            Perguntas anteriores
          </Button>
          <span className="text-xs text-muted-foreground">Página {previous.length + 1}</span>
          <Button
            variant="outline"
            disabled={busy || nextCursor === null}
            onClick={() => {
              if (!nextCursor) return
              setPrevious((pages) => [...pages, after])
              setAfter(nextCursor)
              setSelected([])
            }}
          >
            Próximas perguntas
          </Button>
        </nav>
        <Card className="space-y-3 p-4">
          <p className="text-sm">
            {selected.length === 0
              ? 'Marque as perguntas parecidas para agrupar.'
              : `${selected.length} ${selected.length === 1 ? 'pergunta marcada' : 'perguntas marcadas'}.`}
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Assunto do grupo" htmlFor="duvidas-assunto">
              <Input
                id="duvidas-assunto"
                value={subject}
                placeholder="Por que o laço repete"
                onChange={(e) => setSubject(e.target.value)}
              />
            </Field>
            <Button
              disabled={busy || selected.length === 0 || subject.trim().length < 3}
              onClick={() =>
                run(
                  () =>
                    apiSend('/api/lesson-questions/groups', 'POST', {
                      lessonId,
                      subject: subject.trim(),
                      messageIds: selected,
                    }).then(() => setSubject('')),
                  'Grupo criado.',
                )
              }
            >
              Agrupar
            </Button>
            {openGroups.length > 0 ? (
              <>
                <Field label="Ou pôr num grupo aberto" htmlFor="duvidas-grupo">
                  <Select
                    id="duvidas-grupo"
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                  >
                    <option value="">Escolha</option>
                    {openGroups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.subject}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Button
                  variant="outline"
                  disabled={busy || selected.length === 0 || !target}
                  onClick={() => {
                    const group = openGroups.find((item) => item.id === target)
                    if (!group) return
                    run(
                      () =>
                        apiSend(`/api/lesson-questions/groups/${group.id}`, 'PATCH', {
                          version: group.version,
                          addMessageIds: selected,
                        }),
                      'Perguntas postas no grupo.',
                    )
                  }}
                >
                  Pôr no grupo
                </Button>
              </>
            ) : null}
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </Card>
      </section>
      <section aria-labelledby="duvidas-grupos" className="space-y-3">
        <h3 id="duvidas-grupos" className="text-sm font-semibold">
          Grupos desta aula
        </h3>
        {groups.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum grupo ainda.</p>
        ) : (
          <ul className="space-y-3">
            {groups.map((group) => (
              <li key={group.id}>
                <GroupCard group={group} busy={busy} run={run} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function GroupCard({
  group,
  busy,
  run,
}: {
  group: LessonQuestionGroupView
  busy: boolean
  run: <T>(work: () => Promise<T>, done: string | ((result: T) => string)) => Promise<void>
}) {
  const trend = beforeAfter(group)
  const decide = (decision: LessonQuestionDecision) =>
    run(
      () =>
        apiSend<LessonQuestionGroupView>(
          `/api/lesson-questions/groups/${group.id}/decision`,
          'POST',
          { version: group.version, decision },
        ),
      // O servidor grava a decisão mesmo se o item não sair: o aviso diz o que aconteceu.
      (result) =>
        decision === 'sem_mudanca'
          ? 'Decisão registrada.'
          : result.editorialItemId
            ? 'Decisão registrada e item criado na Publicação.'
            : 'Decisão registrada, mas o item na Publicação não saiu. Tente criar de novo.',
    )
  return (
    <Card className="space-y-3 p-4">
      <div>
        <p className="font-semibold">{group.subject}</p>
        <p className="text-sm text-muted-foreground">
          {group.questionCount} {group.questionCount === 1 ? 'pergunta' : 'perguntas'} ·{' '}
          {groupWindow(group)}
        </p>
      </div>
      {group.decision === null ? (
        <div className="flex flex-wrap gap-2">
          {LESSON_QUESTION_DECISIONS.map((decision) => (
            <Button
              key={decision}
              size="sm"
              variant={decision === 'sem_mudanca' ? 'outline' : 'default'}
              disabled={busy}
              onClick={() => decide(decision)}
            >
              {LESSON_QUESTION_DECISION_LABELS[decision]}
            </Button>
          ))}
        </div>
      ) : (
        <div className="space-y-2 text-sm">
          <p>
            {LESSON_QUESTION_DECISION_LABELS[group.decision]}
            {group.decidedBy && group.decidedAt
              ? `, decidido por ${group.decidedBy.name} em ${day(group.decidedAt)}.`
              : '.'}
          </p>
          {group.decision !== 'sem_mudanca' && group.editorialItemId ? (
            <Link href="/admin/publicacao" className="text-primary underline">
              {group.publishedAt
                ? `Publicado em ${day(group.publishedAt)}. Abrir a Publicação`
                : 'Abrir o item na Publicação'}
            </Link>
          ) : group.decision !== 'sem_mudanca' ? (
            <div className="flex flex-wrap items-center gap-2">
              <span role="alert" className="text-destructive">
                O item na Publicação não foi criado.
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  run(
                    () => apiSend(`/api/lesson-questions/groups/${group.id}/item`, 'POST', {}),
                    'Item criado na Publicação.',
                  )
                }
              >
                Criar o item na Publicação
              </Button>
            </div>
          ) : null}
        </div>
      )}
      <details className="text-sm">
        <summary className="cursor-pointer">
          Perguntas por semana nesta parte do vídeo
          {trend.before !== null ? ` · antes: ${decimal(trend.before)} por semana` : ''}
          {trend.after !== null ? ` · depois: ${decimal(trend.after)} por semana` : ''}
        </summary>
        <table className="mt-2 w-full max-w-sm text-left text-xs">
          <thead>
            <tr>
              <th className="py-1 font-medium">Semana de</th>
              <th className="py-1 font-medium">Perguntas</th>
            </tr>
          </thead>
          <tbody>
            {group.weekly.map((week) => (
              <tr key={week.weekStart}>
                <td className="py-0.5">
                  {week.weekStart.split('-').reverse().slice(0, 2).join('/')}
                </td>
                <td className="py-0.5">{week.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </Card>
  )
}
