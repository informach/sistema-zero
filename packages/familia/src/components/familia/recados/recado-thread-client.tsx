'use client'

import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { renderMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { PendingLearningOperation } from '@sistemazero/member-shell/lib/pending-learning-operation'
import { refreshTeacherUnread } from '@sistemazero/member-shell/lib/teacher-unread'
import { ExternalLink, Send } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { BackLink } from '@/components/community/page'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import { cursoHref, FAMILIA_ROUTES } from '@/lib/familia-routes'
import { ROTULO_DO_ASSUNTO } from '@/lib/recados'
import type { TeacherThreadView } from '@/lib/types'

const MAX_BODY = 8000

const WHEN = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

/** "sexta, 19:40" (a semana) ou "12/12, 10:12"; o dia de hoje é "hoje, 10:12". */
function quando(iso: string, agora = new Date()): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const dia = (value: Date) => DIA.format(value)
  const hora = HORA.format(date)
  if (dia(date) === dia(agora)) return `hoje, ${hora}`
  const dias = (agora.getTime() - date.getTime()) / 86_400_000
  if (dias > 0 && dias < 6) return `${SEMANA.format(date)}, ${hora}`
  return WHEN.format(date)
}
const DIA = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' })
const HORA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
})
const SEMANA = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long' })

/** A aula da dúvida (o `helpContext` mais recente): "Abrir a aula 2" leva à parte da dúvida. */
function aulaDaConversa(thread: TeacherThreadView | null) {
  const context = thread
    ? [...thread.messages].reverse().find((message) => message.helpContext)?.helpContext
    : null
  if (!context) return null
  return {
    href: `${cursoHref(context.courseSlug, context.lessonId)}#section=${encodeURIComponent(context.sectionId)}`,
    rotulo: thread?.lessonLabel ? `Abrir a ${thread.lessonLabel}` : 'Abrir a aula',
  }
}

/**
 * A conversa da pessoa com a equipe (Mesa da família, lote 6, prancha `Recados.dc.html`): o título
 * com "Curso · aula N" e o assunto, as falas no papel (a sua à direita, no marinho; a da equipe à
 * esquerda, com "Abrir a aula N" na última), e a resposta com "Falar em vez de escrever". A leitura,
 * o envio (mesma operação até confirmar) e a marca de lida são os de sempre.
 */
export function RecadoThreadClient({
  threadId,
  viewerId = null,
  previa = false,
  onLida,
}: {
  threadId: string
  /** Para o "Falar em vez de escrever" (a fala transcrita é da conta que abriu a conversa). */
  viewerId?: string | null
  /**
   * A conversa mostrada sozinha em `/recados` (a mais recente do adulto, no computador). Aparecer
   * não é ler: só marca como lida quando a pessoa mexe nela (clica, escreve, responde). Aberta pelo
   * endereço dela (`/recados/<id>`), marca ao abrir, como sempre.
   */
  previa?: boolean
  /** Avisa a lista que a conversa foi marcada como lida (o "N novos" desce). */
  onLida?: (threadId: string) => void
}) {
  const [thread, setThread] = useState<TeacherThreadView | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'notfound'>('loading')
  const [reply, setReply] = useState('')
  // Realizador (12/12/2026; guia: falar em vez de escrever): a resposta que veio falada.
  const [spoken, setSpoken] = useState(false)
  const [voiceBusy, setVoiceBusy] = useState(false)
  const pendingReply = useRef(new PendingLearningOperation())
  const [sending, setSending] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const messagesRef = useRef<HTMLDivElement | null>(null)
  const scrollOnNextMessages = useRef(true)
  const replyId = useId()
  const helpId = useId()
  const marcada = useRef(false)
  const onLidaRef = useRef(onLida)
  onLidaRef.current = onLida

  function marcarComoLida() {
    if (marcada.current) return
    marcada.current = true
    onLidaRef.current?.(threadId)
    apiSend(`/api/members/teacher-threads/${threadId}/read`, 'POST', {})
      .then(refreshTeacherUnread)
      .catch(() => {})
  }

  // A prévia é fixa para a mesma conversa (o componente leva `key` com o id).
  // biome-ignore lint/correctness/useExhaustiveDependencies: lê de novo só quando muda a conversa
  useEffect(() => {
    let alive = true
    apiGet<TeacherThreadView>(`/api/members/teacher-threads/${threadId}`)
      .then((value) => {
        if (!alive) return
        setThread(value)
        setState('ready')
        if (!previa) marcarComoLida()
      })
      .catch((error: ApiError) => {
        if (!alive) return
        if (error.status === 404) setState('notfound')
        else {
          setError('Não foi possível carregar a conversa. Atualize a página e tente novamente.')
          setState('ready')
        }
      })
    return () => {
      alive = false
    }
  }, [threadId])

  // Rola só a caixa das falas até a última (o `scrollIntoView` rolava a página inteira no celular).
  // biome-ignore lint/correctness/useExhaustiveDependencies: rola ao fim quando chegam turnos
  useEffect(() => {
    const box = messagesRef.current
    if (scrollOnNextMessages.current && box) box.scrollTop = box.scrollHeight
    scrollOnNextMessages.current = true
  }, [thread?.messages.length])

  const loadOlder = async () => {
    if (!thread?.nextCursor || loadingOlder) return
    setLoadingOlder(true)
    scrollOnNextMessages.current = false
    try {
      const older = await apiGet<TeacherThreadView>(
        `/api/members/teacher-threads/${threadId}?before=${encodeURIComponent(thread.nextCursor)}`,
      )
      setThread((current) =>
        current ? { ...older, messages: [...older.messages, ...current.messages] } : older,
      )
    } catch {
      setError('Não foi possível carregar as mensagens anteriores.')
    } finally {
      setLoadingOlder(false)
    }
  }

  const send = async () => {
    const body = reply.trim()
    if (!body || body.length > MAX_BODY || sending || voiceBusy) return
    setSending(true)
    setError(null)
    scrollOnNextMessages.current = true
    const operation = pendingReply.current.capture(`conversation:${threadId}`, { body })
    try {
      const updated = await apiSend<TeacherThreadView>(
        `/api/members/teacher-threads/${threadId}/messages`,
        'POST',
        { id: operation.operationId, body, ...(spoken ? { spoken: true } : {}) },
      )
      pendingReply.current.confirmed(operation.operationId)
      marcarComoLida()
      setThread(updated)
      refreshTeacherUnread()
      setReply('')
      setSpoken(false)
    } catch {
      setError('Não foi possível confirmar o envio. Seu texto foi mantido para tentar novamente.')
    } finally {
      setSending(false)
    }
  }

  if (state === 'notfound') {
    return (
      <div className="flex flex-col gap-4">
        <BackLink href={FAMILIA_ROUTES.recados} label="Recados" className="lg:hidden" />
        <div className="sz-card flex flex-col items-center gap-3 px-6 py-12 text-center">
          <p className="m-0 font-bold">Conversa não encontrada.</p>
          <Link href={FAMILIA_ROUTES.recados} prefetch={false} className="sz-link">
            Ver todos os recados
          </Link>
        </div>
      </div>
    )
  }

  const aula = aulaDaConversa(thread)
  const lastTeam = thread
    ? [...thread.messages].reverse().find((message) => message.authorRole !== 'student')?.id
    : undefined
  // "Desafio do Primeiro Jogo · A Chave do Farol, aula 2" (só o que veio).
  const aulaLida =
    thread?.lessonTitle && thread.lessonLabel
      ? `${thread.lessonTitle}, ${thread.lessonLabel}`
      : (thread?.lessonTitle ?? thread?.lessonLabel)
  const onde = [thread?.courseTitle, aulaLida].filter(Boolean).join(' · ')

  return (
    <div className="flex flex-col gap-4">
      <BackLink href={FAMILIA_ROUTES.recados} label="Recados" className="lg:hidden" />
      {/* Na prévia, qualquer gesto dentro da conversa (clicar, escrever) é abrir de fato. */}
      <section
        aria-labelledby="recado-titulo"
        className="sz-card flex flex-col overflow-hidden p-0"
        onPointerDown={previa ? marcarComoLida : undefined}
        onFocus={previa ? marcarComoLida : undefined}
      >
        <header className="flex flex-wrap items-start justify-between gap-4 border-border border-b px-5 py-4.5 md:px-6">
          <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1">
            <h2 id="recado-titulo" className="sz-h2 break-words">
              {thread?.title ??
                (state === 'loading' ? 'Lendo a conversa…' : 'Conversa com a equipe')}
            </h2>
            {onde ? <span className="text-[0.9rem] text-muted-foreground">{onde}</span> : null}
          </div>
          {thread ? (
            <span className="sz-tag sz-tag-marinho">{ROTULO_DO_ASSUNTO[thread.contextType]}</span>
          ) : null}
          {aula && !lastTeam ? (
            <a href={aula.href} className="sz-btn-outline min-h-11 w-full sm:w-auto">
              {aula.rotulo}
            </a>
          ) : null}
        </header>

        <div
          ref={messagesRef}
          className="flex max-h-[34rem] min-h-[14rem] flex-col gap-3.5 overflow-y-auto bg-(--chao) px-5 py-5 md:px-6"
        >
          {state === 'loading' ? (
            <p role="status" className="m-auto text-muted-foreground">
              Lendo a conversa…
            </p>
          ) : null}
          {thread?.nextCursor ? (
            <button
              type="button"
              onClick={loadOlder}
              disabled={loadingOlder}
              className="sz-btn-quiet min-h-11 self-center"
            >
              {loadingOlder ? 'Lendo…' : 'Carregar mensagens anteriores'}
            </button>
          ) : null}
          {thread?.messages.length === 0 ? (
            <p className="m-auto text-muted-foreground">Ainda não há mensagens nesta conversa.</p>
          ) : null}
          {thread ? (
            <ol className="m-0 flex list-none flex-col gap-3.5 p-0">
              {thread.messages.map((message) => {
                const mine = message.authorRole === 'student'
                const when = quando(message.createdAt)
                return (
                  <li
                    key={message.id}
                    className={cn(
                      'flex max-w-[78%] flex-col gap-1.5 break-words rounded-2xl px-4 py-3.5',
                      mine
                        ? 'self-end bg-(--topo) text-(--texto-claro)'
                        : 'self-start border border-border bg-card',
                    )}
                  >
                    <span
                      className={cn(
                        'font-extrabold text-[0.85rem]',
                        mine ? 'text-(--texto-claro-2)' : 'text-muted-foreground',
                      )}
                    >
                      {mine ? 'Você' : (message.authorName ?? 'Equipe Sistema Zero')}
                      {when ? ` · ${when}` : ''}
                    </span>
                    {mine ? (
                      <p className="m-0 whitespace-pre-wrap">{message.body}</p>
                    ) : (
                      <div className="rich-text-content">{renderMarkdown(message.body)}</div>
                    )}
                    {aula && message.id === lastTeam ? (
                      <a
                        href={aula.href}
                        className="-my-2 inline-flex items-center gap-1.5 self-start py-2 font-bold text-(--link) text-[0.9rem] underline-offset-4 hover:underline"
                      >
                        {aula.rotulo}
                        <ExternalLink aria-hidden className="size-4" />
                      </a>
                    ) : null}
                  </li>
                )
              })}
            </ol>
          ) : null}
        </div>

        <div className="flex flex-col gap-2.5 border-border border-t px-5 py-4.5 md:px-6">
          <label htmlFor={replyId} className="font-extrabold text-[0.9rem]">
            Sua resposta
          </label>
          <textarea
            id={replyId}
            value={reply}
            onChange={(event) => {
              setReply(event.target.value)
              if (!event.target.value.trim()) setSpoken(false)
            }}
            maxLength={MAX_BODY}
            rows={3}
            aria-describedby={helpId}
            placeholder="Escreva uma resposta…"
            className="min-h-[5.75rem] w-full resize-y rounded-[0.75rem] border-[1.5px] border-input bg-card px-3.5 py-3 text-foreground placeholder:text-muted-foreground"
          />
          {error ? (
            <p role="alert" className="m-0 text-[0.9rem] text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* "Falar em vez de escrever": o botão compartilhado com o rótulo da prancha, na forma
                do botão de contorno. */}
            <div className="[&_[role=status]]:text-[0.85rem] [&_button]:min-h-11 [&_button]:rounded-[0.75rem] [&_button]:border-[1.5px] [&_button]:border-(--linha-forte) [&_button]:bg-card [&_button]:px-4 [&_button]:font-bold [&_button]:text-[0.9rem] [&_button]:text-foreground">
              <VoiceInputButton
                viewerId={viewerId}
                context={thread?.title ?? 'Recados'}
                value={reply}
                maxLength={MAX_BODY}
                onChange={setReply}
                onSpoken={() => setSpoken(true)}
                onBusyChange={setVoiceBusy}
                textareaId={replyId}
                disabled={sending}
                label="Falar em vez de escrever"
              />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3">
              <span id={helpId} className="text-[0.85rem] text-muted-foreground">
                Só você e a equipe veem esta conversa.
              </span>
              <button
                type="button"
                onClick={send}
                disabled={!reply.trim() || sending || voiceBusy}
                className="sz-btn min-h-11"
              >
                <Send aria-hidden />
                {sending ? 'Enviando…' : 'Enviar resposta'}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
