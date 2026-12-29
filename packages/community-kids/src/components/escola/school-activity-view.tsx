'use client'

import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import type {
  SchoolStudentActivityView,
  SchoolStudentAttemptView,
} from '@sistemazero/core/institutions'
import {
  Botao,
  Cabecalho,
  Cartao,
  Lembrete,
  Linha,
  Lista,
  Numero,
  Selo,
  Voltar,
} from '@sistemazero/member-shell/components/kids'
import { Check, Eye, House, Lock, Mail, Play, RotateCw, TriangleAlert, Users } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { SCHOOL_LESSON_LOCKED_TEXT, schoolDueDay, schoolTabletErrorText } from '@/lib/school-tablet'
import { Parte } from '../kids/moldura/parte'
import { useSchoolApi } from './school-session'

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
      <Cabecalho
        voltar={
          <Voltar
            como={Link}
            href="/escola/atividades"
            prefetch={false}
            rotulo="Voltar para as atividades"
          />
        }
        titulo={activityLearnerTitle(activity.content.title)}
        frase={subtitle}
        ouvir={null}
      />
      <div className="grid gap-(--fx-vao) lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-(--fx-vao)">
          <Cartao>
            <Parte
              id="k3-pediu"
              titulo="O que a professora pediu"
              lado={<Selo>{`Da escola · ${teacher}`}</Selo>}
            >
              <p className="whitespace-pre-line">
                {activity.instruction?.text ?? 'A professora não deixou instrução nesta atividade.'}
              </p>
            </Parte>
          </Cartao>
          {activity.content.kind === 'jornada_aula' ? (
            <Cartao>
              <Parte
                id="k3-partes"
                titulo="As partes da aula"
                lado={lesson?.completed ? <Selo tipo="feito">Aula concluída</Selo> : null}
              >
                {lessonLocked ? (
                  <Lembrete icone={Lock}>{SCHOOL_LESSON_LOCKED_TEXT}</Lembrete>
                ) : lessonFailed ? (
                  <Lembrete icone={TriangleAlert}>A aula não carregou agora.</Lembrete>
                ) : lesson ? (
                  <>
                    <ol className="kz-lista kz-lista--juntas">
                      {lesson.parts.map((part, index) => (
                        <li key={part.id} className="kz-item">
                          <Numero numero={index + 1} suave />
                          <span className="kz-item__texto">{part.title}</span>
                        </li>
                      ))}
                    </ol>
                    {!lesson.completionAvailable ? (
                      <Lembrete icone={Users}>
                        Essa aula você termina com a professora: algumas partes só abrem com ela.
                      </Lembrete>
                    ) : null}
                  </>
                ) : null}
                <Botao
                  como={Link}
                  papel="seguir"
                  icone={lesson?.completed ? RotateCw : Play}
                  grande
                  className="self-start"
                  href={`/escola/aula/${activity.content.id}?atividade=${activity.id}`}
                  prefetch={false}
                >
                  {lesson?.completed ? 'Ver a aula de novo' : 'Continuar a aula'}
                </Botao>
              </Parte>
            </Cartao>
          ) : (
            <Cartao>
              <Parte id="k3-biblioteca" titulo="Atividade da biblioteca">
                {attempt.kind === 'done' ? (
                  <Lembrete tom="feito" icone={Check}>
                    {attempt.text}
                  </Lembrete>
                ) : (
                  <>
                    <p>
                      Comece quando a professora disser. O que você fizer fica guardado para ela
                      ver.
                    </p>
                    <Botao
                      papel="seguir"
                      icone={Play}
                      grande
                      className="self-start"
                      ocupado={attempt.kind === 'busy' && 'Começando'}
                      onClick={() => void start()}
                    >
                      Começar a atividade
                    </Botao>
                    {attempt.kind === 'error' ? (
                      <Lembrete urgente icone={TriangleAlert}>
                        {attempt.text}
                      </Lembrete>
                    ) : null}
                  </>
                )}
              </Parte>
            </Cartao>
          )}
        </div>
        <div className="flex flex-col gap-(--fx-vao)">
          <Cartao>
            <Parte id="k3-travou" titulo="Travou?">
              <Botao
                papel="adulto"
                cheio
                ocupado={help.kind === 'busy' && 'Chamando'}
                onClick={() => void callTeacher()}
              >
                Chamar a professora
              </Botao>
              {help.kind === 'done' ? (
                <Lembrete tom="feito" icone={Check}>
                  {help.text}
                </Lembrete>
              ) : help.kind === 'error' ? (
                <Lembrete urgente icone={TriangleAlert}>
                  {help.text}
                </Lembrete>
              ) : (
                <p>Ela vê o seu chamado e vem até você, ou responde aqui no tablet.</p>
              )}
              <Botao
                como={Link}
                papel="outro"
                icone={Mail}
                cheio
                href={`/escola/recados?atividade=${activity.id}`}
                prefetch={false}
              >
                {activity.unreadMessages > 0
                  ? `Ler os recados (${activity.unreadMessages} novo${activity.unreadMessages > 1 ? 's' : ''})`
                  : 'Ver os recados desta atividade'}
              </Botao>
            </Parte>
          </Cartao>
          <Lista>
            {/* Revisão final: o jogo aprovado aparece para os colegas da escola (o segmento, como o
                "Todos" do mural), e a frase só vem quando a aula tem um jogo que vai ao mural. */}
            <Linha
              icone={Eye}
              cor="azul"
              nome="Quem vê este trabalho"
              frase={`${activity.teacherName ? `A professora ${activity.teacherName}` : 'A sua professora'}.${
                lesson?.sendsToWall
                  ? ' Os colegas da escola só veem o jogo depois que você mandar para o mural da escola e a professora aprovar.'
                  : ''
              }`}
            />
            {activity.mayContinueAtHome ? (
              <Linha
                icone={House}
                cor="laranja"
                nome="Pode fazer em casa"
                frase="A professora deixou continuar esta atividade em casa, se alguém da sua família deixar."
              />
            ) : null}
          </Lista>
        </div>
      </div>
    </>
  )
}
