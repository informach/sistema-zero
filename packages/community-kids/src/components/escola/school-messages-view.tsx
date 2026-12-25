'use client'

import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import type {
  SchoolMessageView,
  SchoolStudentActivityView,
  SchoolThreadView,
} from '@sistemazero/core/institutions'
import {
  Botao,
  Cabecalho,
  Campo,
  Escolhas,
  EsperaCurta,
  Lembrete,
  Nota,
  Recado,
} from '@sistemazero/member-shell/components/kids'
import { Info, ListChecks, Mail, MessagesSquare, Send, TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { schoolMessageWhen, schoolTabletErrorText } from '@/lib/school-tablet'
import {
  schoolDraft,
  subscribeSchoolWork,
  trackSchoolWork,
  writeSchoolDraft,
} from '@/lib/school-tablet-work'
import { Fala } from '../kids/convivio/fala'
import { KidsAvatar } from '../kids/kids-avatar'
import { Parte } from '../kids/moldura/parte'
import { useSchoolApi } from './school-session'

/** O rascunho de cada conversa (por atividade) e o recado mandado nela, na lista do "Sair". */
const draftKey = (activityId: string) => `recado:${activityId}`
const sentKey = (activityId: string) => `recado-enviado:${activityId}`
const workLabel = (activity: SchoolStudentActivityView) =>
  `Recado sobre ${activityLearnerTitle(activity.content.title)}`

/** Quem escreveu (o chamado diz que chamou). */
function quemEscreveu(message: SchoolMessageView): string {
  if (message.author === 'aluno')
    return message.kind === 'ajuda' ? 'Você chamou a professora' : 'Você'
  return message.authorName ? `Professora ${message.authorName}` : 'Professora'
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
      <Cabecalho
        titulo="Recados"
        frase="Conversas com a sua professora sobre as atividades da escola."
        ouvir={null}
      />
      {activities === null ? (
        <Recado titulo="Os recados não carregaram agora." ouvir={null}>
          Tente de novo daqui a pouco.
        </Recado>
      ) : list.length === 0 ? (
        <Recado titulo="Nenhuma conversa ainda" pose="happy" ouvir={null}>
          Quando a professora pedir uma atividade, a conversa sobre ela aparece aqui.
        </Recado>
      ) : (
        <div className="grid items-start gap-(--fx-vao) lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
          <nav aria-labelledby="k4-lista">
            <Parte id="k4-lista" titulo="Da escola">
              <Escolhas
                rotulo="Conversas da escola"
                colunas={1}
                emLinha
                opcoes={list.map((item) => ({
                  id: item.id,
                  texto: activityLearnerTitle(item.content.title),
                  frase: `${item.teacherName ? `Professora ${item.teacherName}` : 'Professora'}${item.unreadMessages > 0 ? ' · nova resposta' : ''}`,
                  figura: { icone: item.unreadMessages > 0 ? Mail : MessagesSquare, cor: 'verde' },
                }))}
                escolhidas={current ? [current] : []}
                onEscolher={setCurrent}
              />
            </Parte>
          </nav>
          <div className="flex min-w-0 flex-col gap-(--fx-vao)">
            {activity ? (
              <Parte
                id="k4-conversa"
                titulo={activityLearnerTitle(activity.content.title)}
                lado={
                  <Botao
                    como={Link}
                    papel="outro"
                    icone={ListChecks}
                    href={`/escola/atividades/${activity.id}`}
                    prefetch={false}
                  >
                    Abrir a atividade
                  </Botao>
                }
              >
                {failed ? (
                  <Lembrete icone={TriangleAlert}>Os recados não carregaram agora.</Lembrete>
                ) : thread === null ? (
                  <EsperaCurta>Carregando os recados</EsperaCurta>
                ) : thread.length === 0 ? (
                  <p>Nenhum recado ainda. Escreva para a professora quando quiser.</p>
                ) : (
                  <ol className="flex flex-col gap-[calc(var(--fx-vao)*0.6)]">
                    {thread.map((message) => (
                      <Fala
                        key={message.id}
                        minha={message.author === 'aluno'}
                        rosto={
                          <span aria-hidden>
                            <KidsAvatar name={message.authorName ?? 'Professora'} />
                          </span>
                        }
                        nome={quemEscreveu(message)}
                        quando={schoolMessageWhen(message.createdAt, now)}
                      >
                        <p className="whitespace-pre-line">{message.body}</p>
                      </Fala>
                    ))}
                  </ol>
                )}
                <form
                  className="flex flex-col gap-[calc(var(--fx-vao)*0.5)]"
                  onSubmit={(event) => void send(event)}
                >
                  <Campo
                    rotulo="Escreva para a professora"
                    linhas={3}
                    maxLength={2000}
                    value={draft}
                    readOnly={isSending}
                    onChange={(event) => write(event.target.value)}
                  />
                  {errorText ? (
                    <Lembrete urgente icone={TriangleAlert}>
                      {errorText}
                    </Lembrete>
                  ) : null}
                  <Botao
                    papel="seguir"
                    icone={Send}
                    type="submit"
                    className="self-end"
                    disabled={!draft.trim()}
                    ocupado={isSending && 'Enviando'}
                  >
                    Enviar
                  </Botao>
                </form>
              </Parte>
            ) : null}
            <Nota icone={Info} cor="azul">
              Quem cuida de você em casa também pode ler estes recados.
            </Nota>
          </div>
        </div>
      )}
    </>
  )
}
