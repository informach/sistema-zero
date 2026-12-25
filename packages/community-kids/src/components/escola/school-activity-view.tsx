'use client'

import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import type {
  SchoolStudentActivityView,
  SchoolStudentAttemptView,
} from '@sistemazero/core/institutions'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { SCHOOL_LESSON_LOCKED_TEXT, schoolDueDay, schoolTabletErrorText } from '@/lib/school-tablet'
import { useSchoolApi } from './school-session'

const CARD = 'flex flex-col gap-3 rounded-3xl border border-border bg-card p-6 shadow-sm'
const BUTTON =
  'kids-marca inline-flex min-h-14 items-center justify-center self-start rounded-2xl px-6 font-bold text-lg disabled:opacity-60'

/** A aula da Jornada da atividade, como o tablet lê (as partes e se conclui aqui). */
export interface SchoolActivityLesson {
  parts: { id: string; title: string }[]
  completed: boolean
  /** `false`: a aula pede o que o tablet ainda não alcança (C2) e termina com a professora. */
  completionAvailable: boolean
  /**
   * Revisão final: a aula tem um jogo que pode ir ao mural da escola (`schoolLessonSendsToWall`, a
   * régua do botão do bloco do Estúdio). Só então o K3 diz quem vê pelo mural.
   */
  sendsToWall: boolean
}

type CallState =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'done'; text: string }
  | { kind: 'error'; text: string }

/**
 * Lote K (K3): a atividade da escola no tablet. O que a professora pediu (a instrução de agora; abrir
 * guarda a versão vista), as partes da aula da Jornada e o "Continuar a aula", ou a atividade da
 * biblioteca com o "Começar", e o "Chamar a professora" (um recado marcado na conversa desta
 * atividade, que a professora vê no app Escola).
 */
export function SchoolActivityView({
  activity: initial,
  lesson,
  lessonFailed = false,
  lessonLocked = false,
}: {
  activity: SchoolStudentActivityView
  lesson: SchoolActivityLesson | null
  lessonFailed?: boolean
  /** A aula está trancada pela sequência (423): o texto próprio, nunca "não carregou". */
  lessonLocked?: boolean
}) {
  const { call } = useSchoolApi()
  const [activity, setActivity] = useState(initial)
  const [help, setHelp] = useState<CallState>({ kind: 'idle' })
  const [attempt, setAttempt] = useState<CallState>({ kind: 'idle' })
  const teacher = activity.teacherName ? `Professora ${activity.teacherName}` : 'A sua professora'

  // Abrir guarda a versão da instrução que o aluno viu (e devolve a de agora).
  useEffect(() => {
    let alive = true
    void call<SchoolStudentActivityView>(`/api/escola/atividades/${initial.id}/abrir`, {
      method: 'POST',
    }).then((result) => {
      if (alive && result.status === 200 && result.body?.id === initial.id) setActivity(result.body)
    })
    return () => {
      alive = false
    }
  }, [call, initial.id])

  async function callTeacher() {
    setHelp({ kind: 'busy' })
    const result = await call(`/api/escola/atividades/${activity.id}/ajuda`, {
      method: 'POST',
      body: {},
    })
    if (result.status === 201 || result.status === 200)
      setHelp({
        kind: 'done',
        text:
          result.status === 201
            ? 'Pronto, a professora foi chamada. Ela vem até você ou responde aqui no tablet.'
            : 'A professora já foi chamada. Ela vem até você ou responde aqui no tablet.',
      })
    else setHelp({ kind: 'error', text: schoolTabletErrorText(result.status, result.code) })
  }

  async function start() {
    setAttempt({ kind: 'busy' })
    const result = await call<{ attempt?: SchoolStudentAttemptView }>(
      `/api/escola/atividades/${activity.id}/tentativa`,
      { method: 'POST' },
    )
    if ((result.status === 201 || result.status === 200) && result.body?.attempt)
      setAttempt({
        kind: 'done',
        text:
          result.status === 201
            ? 'Você começou a atividade. Faça com a professora: ela acompanha o que você faz.'
            : 'Esta atividade já está começada. Continue com a professora.',
      })
    else
      setAttempt({
        kind: 'error',
        text:
          result.code === 'SCHOOL_ACTIVITY_UNAVAILABLE'
            ? 'Esta atividade não abre no tablet agora. Chame a professora.'
            : schoolTabletErrorText(result.status, result.code),
      })
  }

  const due = schoolDueDay(activity.dueOn)
  const subtitle = [
    activity.content.parentTitle,
    activity.content.kind === 'jornada_aula' && activity.content.number
      ? `aula ${activity.content.number}`
      : null,
    due ? `até ${due}` : null,
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <>
      <div className="flex flex-col gap-2">
        <Link href="/escola/atividades" prefetch={false} className="self-start font-bold underline">
          Atividades
        </Link>
        <span className="self-start rounded-full bg-(--band-menta) px-3 py-1 font-bold text-sm">
          {`Da escola · ${teacher}`}
        </span>
        <h1 className="sz-display text-[clamp(2rem,4vw,2.75rem)]">
          {activityLearnerTitle(activity.content.title)}
        </h1>
        <p className="text-muted-foreground text-xl">{subtitle}</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <section className={`${CARD} border-(--band-menta) border-2`} aria-labelledby="k3-pediu">
            <h2 id="k3-pediu" className="font-bold text-muted-foreground uppercase">
              O que a professora pediu
            </h2>
            <p className="whitespace-pre-line text-lg">
              {activity.instruction?.text ?? 'A professora não deixou instrução nesta atividade.'}
            </p>
          </section>
          {activity.content.kind === 'jornada_aula' ? (
            <section className={CARD} aria-labelledby="k3-partes">
              <h2 id="k3-partes" className="sz-display text-2xl">
                As partes da aula
              </h2>
              {lessonLocked ? (
                <p className="text-muted-foreground">{SCHOOL_LESSON_LOCKED_TEXT}</p>
              ) : lessonFailed ? (
                <p className="text-muted-foreground">A aula não carregou agora.</p>
              ) : lesson ? (
                <>
                  {lesson.completed ? (
                    <p className="self-start rounded-full bg-(--band-menta) px-3 py-1 font-bold text-sm">
                      Aula concluída
                    </p>
                  ) : null}
                  <ol className="flex flex-col">
                    {lesson.parts.map((part, index) => (
                      <li
                        key={part.id}
                        className="flex items-center gap-3 border-border border-t py-3 first:border-t-0"
                      >
                        <span
                          aria-hidden
                          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-(--band-ceu) font-bold"
                        >
                          {index + 1}
                        </span>
                        <span className="flex-1">{part.title}</span>
                      </li>
                    ))}
                  </ol>
                  {!lesson.completionAvailable ? (
                    <p className="rounded-2xl bg-(--band-creme) px-4 py-3">
                      Essa aula você termina com a professora: algumas partes só abrem com ela.
                    </p>
                  ) : null}
                </>
              ) : null}
              <Link
                href={`/escola/aula/${activity.content.id}?atividade=${activity.id}`}
                prefetch={false}
                className={BUTTON}
              >
                {lesson?.completed ? 'Ver a aula de novo' : 'Continuar a aula'}
              </Link>
            </section>
          ) : (
            <section className={CARD} aria-labelledby="k3-biblioteca">
              <h2 id="k3-biblioteca" className="sz-display text-2xl">
                Atividade da biblioteca
              </h2>
              {attempt.kind === 'done' ? (
                <p role="status" className="rounded-2xl bg-(--band-menta) px-4 py-3 font-bold">
                  {attempt.text}
                </p>
              ) : (
                <>
                  <p className="text-muted-foreground">
                    Comece quando a professora disser. O que você fizer fica guardado para ela ver.
                  </p>
                  <button
                    type="button"
                    className={BUTTON}
                    disabled={attempt.kind === 'busy'}
                    onClick={() => void start()}
                  >
                    {attempt.kind === 'busy' ? 'Começando' : 'Começar a atividade'}
                  </button>
                  {attempt.kind === 'error' ? (
                    <p role="alert" className="font-bold">
                      {attempt.text}
                    </p>
                  ) : null}
                </>
              )}
            </section>
          )}
        </div>
        <div className="flex flex-col gap-6">
          <section className={CARD} aria-labelledby="k3-travou">
            <h2 id="k3-travou" className="sz-display text-2xl">
              Travou?
            </h2>
            <button
              type="button"
              className="inline-flex min-h-14 items-center justify-center rounded-2xl bg-(--sz-kids-amarelo) px-5 font-bold text-(--sz-kids-navy) text-lg disabled:opacity-60"
              disabled={help.kind === 'busy'}
              onClick={() => void callTeacher()}
            >
              {help.kind === 'busy' ? 'Chamando' : 'Chamar a professora'}
            </button>
            {help.kind === 'done' || help.kind === 'error' ? (
              <p role={help.kind === 'error' ? 'alert' : 'status'} className="font-bold">
                {help.text}
              </p>
            ) : (
              <p className="text-muted-foreground text-sm">
                Ela vê o seu chamado e vem até você, ou responde aqui no tablet.
              </p>
            )}
            <Link
              href={`/escola/recados?atividade=${activity.id}`}
              prefetch={false}
              className="font-bold underline"
            >
              {activity.unreadMessages > 0
                ? `Ler os recados (${activity.unreadMessages} novo${activity.unreadMessages > 1 ? 's' : ''})`
                : 'Ver os recados desta atividade'}
            </Link>
          </section>
          <section className={CARD} aria-labelledby="k3-quem-ve">
            <h3 id="k3-quem-ve" className="font-bold text-lg">
              Quem vê este trabalho
            </h3>
            {/* Revisão final: o jogo aprovado aparece para os colegas da escola (o segmento, como o
                "Todos" do mural), e a frase só vem quando a aula tem um jogo que vai ao mural. */}
            <p className="text-sm">
              {`${activity.teacherName ? `A professora ${activity.teacherName}` : 'A sua professora'}.${
                lesson?.sendsToWall
                  ? ' Os colegas da escola só veem o jogo depois que você mandar para o mural da escola e a professora aprovar.'
                  : ''
              }`}
            </p>
          </section>
          {activity.mayContinueAtHome ? (
            <section className={CARD} aria-labelledby="k3-casa">
              <h3 id="k3-casa" className="font-bold text-lg">
                Pode fazer em casa
              </h3>
              <p className="text-sm">
                A professora deixou continuar esta atividade em casa, se alguém da sua família
                deixar.
              </p>
            </section>
          ) : null}
        </div>
      </div>
    </>
  )
}
