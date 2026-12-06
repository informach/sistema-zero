'use client'

import type {
  SchoolFamilyChildView,
  SchoolFamilyEnrollmentView,
} from '@sistemazero/core/institutions'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useEffect, useState } from 'react'
import {
  activityState,
  activityTitle,
  type ChildSchoolThread,
  enrollmentLine,
  mainEnrollment,
} from '@/lib/child-school'
import { cn } from '@/lib/cn'
import { SchoolAgreements } from './school-agreements'
import { SchoolSeesNote } from './school-sees'

type Threads = ChildSchoolThread[] | null | false

/**
 * A aba Escola da página do filho (lote F, F5 do canvas): a escola e a turma, as atividades que ele
 * recebeu, os recados da professora (só para ler), os combinados com a escola, o que a escola vê e
 * não vê e o que acontece se ele sair da escola. Mostra o que a escola passou, nunca uma nota.
 */
export function ChildSchoolPanel({
  profileId,
  name,
  school,
}: {
  profileId: string
  name: string
  school: SchoolFamilyChildView
}) {
  const enrollment = mainEnrollment(school)
  const [threads, setThreads] = useState<Threads>(null)
  useEffect(() => {
    let alive = true
    fetch(`/api/familia/children/${encodeURIComponent(profileId)}/escola/recados`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`recados ${res.status}`)
        const body = (await res.json()) as { threads?: ChildSchoolThread[] }
        if (alive) setThreads(body.threads ?? false)
      })
      .catch(() => alive && setThreads(false))
    return () => {
      alive = false
    }
  }, [profileId])
  if (!enrollment) return null
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="sz-h2">{name} na escola</h2>
        <p className="text-muted-foreground">{enrollmentLine(enrollment)}</p>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-5">
          {school.enrollments.map((item) => (
            <SchoolActivities
              key={`${item.institutionName}:${item.className}`}
              enrollment={item}
              many={school.enrollments.length > 1}
            />
          ))}
          <SchoolMessages threads={threads} name={name} />
        </div>
        <aside className="flex flex-col gap-5">
          <SchoolAgreements profileId={profileId} name={name} variant="compact" />
          <SchoolSeesNote name={name} />
          <section className="sz-card flex flex-col gap-2 p-5">
            <h3 className="font-extrabold">Se {name} sair da escola</h3>
            <p className="text-muted-foreground text-sm">
              As atividades da escola deixam de aparecer para {name}. Tudo o que {name} criou
              continua na família, e a sua assinatura segue igual.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}

function SchoolActivities({
  enrollment,
  many,
}: {
  enrollment: SchoolFamilyEnrollmentView
  many: boolean
}) {
  const titleId = `atividades-${enrollment.institutionName}-${enrollment.className}`.replace(
    /[^a-z0-9-]/gi,
    '-',
  )
  return (
    <section aria-labelledby={titleId} className="sz-card flex flex-col gap-3 p-5 sm:p-6">
      <h3 id={titleId} className="sz-h3">
        Atividades da escola{many ? ` · ${enrollment.institutionName}` : ''}
      </h3>
      {enrollment.activities.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          A professora ainda não passou nenhuma atividade. Quando passar, ela aparece aqui.
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {enrollment.activities.map((activity) => {
            const state = activityState(activity)
            return (
              <li
                key={activity.activityId}
                className="flex flex-wrap items-start gap-x-4 gap-y-2 border-(--border) border-t py-3 first:border-t-0 first:pt-0"
              >
                <span
                  className={cn(
                    'sz-chip w-28 justify-center',
                    state.tone === 'done' ? 'sz-chip-ok' : 'sz-chip-acao',
                  )}
                >
                  {state.label}
                </span>
                <span className="min-w-0 flex-1 basis-60">
                  <span className="block font-bold">{activityTitle(activity)}</span>
                  <span className="block text-muted-foreground text-sm">{state.detail}</span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

const TIME = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

function SchoolMessages({ threads, name }: { threads: Threads; name: string }) {
  const withMessages = threads ? threads.filter((thread) => thread.messages.length > 0) : []
  return (
    <section aria-labelledby="recados-escola" className="sz-card flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="recados-escola" className="sz-h3">
          Recados da professora
        </h3>
        <span className="sz-chip">Só leitura</span>
      </div>
      {threads === null ? (
        <p className="text-muted-foreground text-sm" aria-busy="true">
          Abrindo os recados…
        </p>
      ) : threads === false ? (
        <p className="text-muted-foreground text-sm">
          Não foi possível abrir os recados agora. Tente de novo daqui a pouco.
        </p>
      ) : withMessages.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          Ainda não há recados entre {name} e a professora.
        </p>
      ) : (
        withMessages.map((thread) => (
          <div key={thread.activityId} className="flex flex-col gap-2.5">
            <p className="font-bold text-muted-foreground text-sm">{thread.activityTitle}</p>
            {/* Os mais antigos primeiro, como uma conversa (a leitura vem dos mais novos). */}
            {[...thread.messages].reverse().map((message) => (
              <div
                key={message.id}
                className={cn(
                  'max-w-[34rem] rounded-2xl px-4 py-3 text-[0.9375rem]',
                  message.author === 'professor'
                    ? 'self-end bg-(--sucesso-tint)'
                    : 'self-start bg-(--aviso-tint)',
                )}
              >
                <p className="font-bold text-xs">
                  {message.authorName ?? (message.author === 'professor' ? 'Professora' : name)}
                  {' · '}
                  {TIME.format(new Date(message.createdAt))}
                  {message.kind === 'ajuda' ? ' · chamou a professora' : ''}
                </p>
                <p className="whitespace-pre-wrap break-words">{message.body}</p>
              </div>
            ))}
          </div>
        ))
      )}
      <p className="text-muted-foreground text-xs">
        Para falar com a escola, use os canais da própria escola. Os recados daqui são entre {name}{' '}
        e a professora.
      </p>
    </section>
  )
}
