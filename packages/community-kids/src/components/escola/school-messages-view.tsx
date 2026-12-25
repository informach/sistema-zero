'use client'

import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import type {
  SchoolMessageView,
  SchoolStudentActivityView,
  SchoolThreadView,
} from '@sistemazero/core/institutions'
import { Info } from 'lucide-react'
import Link from 'next/link'
import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { cn } from '@/lib/cn'
import { nicknameInitial, schoolMessageWhen, schoolTabletErrorText } from '@/lib/school-tablet'
import {
  schoolDraft,
  subscribeSchoolWork,
  trackSchoolWork,
  writeSchoolDraft,
} from '@/lib/school-tablet-work'
import { useSchoolApi } from './school-session'

const CARD = 'flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm'

/** O rascunho de cada conversa (por atividade) e o recado mandado nela, na lista do "Sair". */
const draftKey = (activityId: string) => `recado:${activityId}`
const sentKey = (activityId: string) => `recado-enviado:${activityId}`
const workLabel = (activity: SchoolStudentActivityView) =>
  `Recado sobre ${activityLearnerTitle(activity.content.title)}`

/** A linha de cima de cada recado: quem escreveu e quando (o chamado diz que chamou). */
function byline(message: SchoolMessageView, now: Date): string {
  const when = schoolMessageWhen(message.createdAt, now)
  if (message.author === 'aluno')
    return message.kind === 'ajuda' ? `Você chamou a professora · ${when}` : `Você · ${when}`
  return `${message.authorName ? `Professora ${message.authorName}` : 'Professora'} · ${when}`
}

/**
 * Lote K (K4): os recados com a professora no tablet. Uma conversa por atividade da escola (só elas
 * aparecem no tablet). Abrir a conversa marca os recados da professora como lidos; o recado do
 * aluno vai para a conversa da atividade, e a família lê no Família. O texto escrito e não mandado
 * entra na conferência do "Sair" (K6).
 *
 * Revisão do K: um rascunho por conversa, guardado na memória da página
 * (`lib/school-tablet-work.ts`): trocar de conversa não leva o texto para a outra atividade, e ir
 * ao "Sair" e voltar encontra o texto. A lista do "Sair" acompanha cada rascunho (apagado ou
 * mandado, o item sai), e a conversa que chega atrasada não aparece no lugar da que está aberta.
 */
export function SchoolMessagesView({
  activities,
  selectedId,
  now = new Date(),
}: {
  activities: SchoolStudentActivityView[] | null
  selectedId: string | null
  now?: Date
}) {
  const { call } = useSchoolApi()
  const list = activities ?? []
  const [current, setCurrent] = useState(
    list.find((activity) => activity.id === selectedId)?.id ?? list[0]?.id ?? null,
  )
  const [thread, setThread] = useState<SchoolMessageView[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [sending, setSending] = useState<ReadonlySet<string>>(() => new Set())
  const [error, setError] = useState<{ activityId: string; text: string } | null>(null)
  const activity = list.find((item) => item.id === current) ?? null
  const draft = useSyncExternalStore(
    subscribeSchoolWork,
    () => (current ? schoolDraft(draftKey(current)) : ''),
    () => '',
  )
  /** A conversa à mostra: o recado mandado só entra na lista dela. */
  const shown = useRef(current)

  useEffect(() => {
    shown.current = current
    if (!current) return
    // A resposta de uma conversa que já foi trocada (ou de uma tela que saiu) não entra aqui.
    let alive = true
    setThread(null)
    setFailed(false)
    void call<SchoolThreadView>(`/api/escola/atividades/${current}/recados`).then((result) => {
      if (!alive) return
      if (result.status === 200 && Array.isArray(result.body?.messages))
        setThread([...result.body.messages].reverse())
      else setFailed(true)
    })
    return () => {
      alive = false
    }
  }, [call, current])

  function write(text: string) {
    if (activity) writeSchoolDraft(draftKey(activity.id), workLabel(activity), text)
  }

  async function send(event: FormEvent) {
    event.preventDefault()
    if (!activity || sending.has(activity.id)) return
    const id = activity.id
    const label = workLabel(activity)
    const body = schoolDraft(draftKey(id))
    if (!body.trim()) return
    setSending((before) => new Set(before).add(id))
    setError(null)
    trackSchoolWork(draftKey(id), label, 'saving')
    const result = await call<SchoolMessageView>(`/api/escola/atividades/${id}/recados`, {
      method: 'POST',
      body: { body },
    })
    setSending((before) => {
      const next = new Set(before)
      next.delete(id)
      return next
    })
    if (result.status === 201 && result.body?.id) {
      const sent = result.body
      if (shown.current === id) setThread((before) => [...(before ?? []), sent])
      writeSchoolDraft(draftKey(id), label, '')
      trackSchoolWork(sentKey(id), label, 'sent')
      return
    }
    trackSchoolWork(draftKey(id), label, 'failed')
    setError({ activityId: id, text: schoolTabletErrorText(result.status, result.code) })
  }

  const isSending = current !== null && sending.has(current)
  const errorText = error && error.activityId === current ? error.text : null

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="sz-display text-[clamp(2rem,4vw,2.75rem)]">Recados</h1>
        <p className="text-muted-foreground text-xl">
          Conversas com a sua professora sobre as atividades da escola.
        </p>
      </div>
      {activities === null ? (
        <p role="status" className="rounded-2xl bg-(--band-creme) px-4 py-3 font-bold">
          Os recados não carregaram agora.
        </p>
      ) : list.length === 0 ? (
        <div className={CARD}>
          <p className="font-bold text-lg">Nenhuma conversa ainda</p>
          <p className="text-muted-foreground">
            Quando a professora pedir uma atividade, a conversa sobre ela aparece aqui.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
          <nav aria-label="Conversas da escola" className={`${CARD} gap-1 p-3`}>
            <p className="px-2.5 py-1.5 font-bold text-muted-foreground text-sm uppercase">
              Da escola
            </p>
            {list.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={item.id === current ? 'true' : undefined}
                onClick={() => setCurrent(item.id)}
                className={cn(
                  'flex min-h-14 items-center gap-3 rounded-2xl p-3 text-left',
                  item.id === current ? 'bg-(--band-menta)' : 'hover:bg-(--band-ceu)',
                )}
              >
                <span
                  aria-hidden
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-(--band-menta) font-bold"
                >
                  {nicknameInitial(item.teacherName ?? 'P')}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-bold">
                    {activityLearnerTitle(item.content.title)}
                  </span>
                  <span className="block truncate text-muted-foreground text-sm">
                    {`${item.teacherName ? `Professora ${item.teacherName}` : 'Professora'}${item.unreadMessages > 0 ? ' · nova resposta' : ''}`}
                  </span>
                </span>
              </button>
            ))}
          </nav>
          <div className="flex flex-col gap-4">
            {activity ? (
              <section className={CARD} aria-labelledby="k4-conversa">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="rounded-full bg-(--band-menta) px-3 py-1 font-bold text-sm">
                      Da escola
                    </span>
                    <h2 id="k4-conversa" className="sz-display mt-2 text-2xl">
                      {activityLearnerTitle(activity.content.title)}
                    </h2>
                  </div>
                  <Link
                    href={`/escola/atividades/${activity.id}`}
                    prefetch={false}
                    className="inline-flex min-h-11 items-center rounded-2xl border-2 border-border px-4 font-bold"
                  >
                    Abrir a atividade
                  </Link>
                </div>
                {failed ? (
                  <p className="text-muted-foreground">Os recados não carregaram agora.</p>
                ) : thread === null ? (
                  <p role="status" aria-busy="true" className="text-muted-foreground">
                    Carregando os recados
                  </p>
                ) : thread.length === 0 ? (
                  <p className="text-muted-foreground">
                    Nenhum recado ainda. Escreva para a professora quando quiser.
                  </p>
                ) : (
                  <ol className="flex flex-col gap-3">
                    {thread.map((message) => (
                      <li
                        key={message.id}
                        data-from={message.author}
                        data-kind={message.kind}
                        className={cn(
                          'max-w-[34rem] rounded-2xl px-4 py-3',
                          message.author === 'aluno'
                            ? 'self-end bg-(--band-amarelo)'
                            : 'self-start bg-(--band-menta)',
                        )}
                      >
                        <p className="font-bold text-xs">{byline(message, now)}</p>
                        <p className="whitespace-pre-line">{message.body}</p>
                      </li>
                    ))}
                  </ol>
                )}
                <form className="flex flex-col gap-3" onSubmit={(event) => void send(event)}>
                  <label htmlFor="k4-recado" className="font-bold">
                    Escreva para a professora
                  </label>
                  <textarea
                    id="k4-recado"
                    rows={3}
                    maxLength={2000}
                    value={draft}
                    readOnly={isSending}
                    onChange={(event) => write(event.target.value)}
                    className="rounded-2xl border-2 border-border bg-card p-3 text-lg"
                  />
                  {errorText ? (
                    <p role="alert" className="font-bold">
                      {errorText}
                    </p>
                  ) : null}
                  <button
                    type="submit"
                    disabled={isSending || !draft.trim()}
                    className="kids-marca inline-flex min-h-12 items-center justify-center self-end rounded-2xl px-6 font-bold disabled:opacity-60"
                  >
                    {isSending ? 'Enviando' : 'Enviar'}
                  </button>
                </form>
              </section>
            ) : null}
            <p className="flex items-start gap-2 rounded-2xl bg-card px-4 py-3 text-sm">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              Quem cuida de você em casa também pode ler estes recados.
            </p>
          </div>
        </div>
      )}
    </>
  )
}
