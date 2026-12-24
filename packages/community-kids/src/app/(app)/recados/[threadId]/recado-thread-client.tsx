'use client'

import { EsqueletoDeLinhas } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import { TeacherLessonLink } from '@sistemazero/member-shell/components/teacher-lesson-link'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { renderMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { PendingLearningOperation } from '@sistemazero/member-shell/lib/pending-learning-operation'
import { refreshTeacherUnread } from '@sistemazero/member-shell/lib/teacher-unread'
import { voiceRecordingSupported } from '@sistemazero/member-shell/lib/voice/use-voice-recorder'
import { Mail, Send } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { KidsRecado } from '@/components/kids/kids-recado'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import type { BandVisual } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import type { TeacherThreadContext, TeacherThreadView } from '@/lib/types'

const CONTEXT_LABEL: Record<TeacherThreadContext, string> = {
  lesson_section: 'Dúvida na aula',
  studio_submission: 'Seu projeto',
  mural_publication: 'Seu jogo no Mural',
  general: 'Recado',
  pinta_recovery: 'Ajuda do Pinta',
  workshop_occurrence: 'Oficina ao vivo',
}

/**
 * Conversa com o professor: carrega + marca lida (server), mostra os turnos (professor
 * à esquerda, "Você" à direita) e deixa o aluno responder. O recado do PROFESSOR é
 * markdown rico (negrito/listas/print/código — autor confiável, `renderMarkdown`); a
 * resposta do ALUNO é PLAIN (React escapa — sem markdown/HTML de UGC infantil).
 */
export function RecadoThreadClient({
  threadId,
  viewerId = null,
  voiceEnabled = false,
  visual = null,
}: {
  threadId: string
  viewerId?: string | null
  /** A criança pode falar em vez de escrever (ligado pelos pais, 14/10/2026). */
  voiceEnabled?: boolean
  /** A faixa da proposta visual (redesenho por faixa, 11/12/2026). */
  visual?: BandVisual | null
}) {
  // Na Faísca e no Explorador a mensagem da equipe tem o Ouvir, e as letras são maiores.
  const pequeno = visual === 'faisca' || visual === 'explorador'
  const [thread, setThread] = useState<TeacherThreadView | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'notfound'>('loading')
  const [reply, setReply] = useState('')
  const pendingReply = useRef(new PendingLearningOperation())
  // A resposta tem texto que veio da fala: a equipe vê o chip "falado".
  const [replySpoken, setReplySpoken] = useState(false)
  // A fala ainda vira texto: o "Enviar" espera (senão a limpeza do envio apagava o que chegasse).
  const [voiceBusy, setVoiceBusy] = useState(false)
  // "fale" no convite só quando este navegador grava (o botão some sem gravador).
  const [podeGravar, setPodeGravar] = useState(false)
  useEffect(() => setPodeGravar(voiceEnabled && voiceRecordingSupported()), [voiceEnabled])
  const [sending, setSending] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement | null>(null)
  const scrollOnNextMessages = useRef(true)

  useEffect(() => {
    let alive = true
    apiGet<TeacherThreadView>(`/api/members/teacher-threads/${threadId}`)
      .then((t) => {
        if (!alive) return
        setThread(t)
        setState('ready')
        // Marca lida (zera o não-lido do aluno) — best-effort, não bloqueia a leitura.
        apiSend(`/api/members/teacher-threads/${threadId}/read`, 'POST')
          .then(refreshTeacherUnread)
          .catch(() => {})
      })
      .catch((e: ApiError) => {
        if (!alive) return
        if (e?.status === 404) setState('notfound')
        else {
          setError('Não consegui abrir esse recado. Atualize a página e tente de novo.')
          setState('ready')
        }
      })
    return () => {
      alive = false
    }
  }, [threadId])

  // biome-ignore lint/correctness/useExhaustiveDependencies: rola ao fim quando chegam turnos
  useEffect(() => {
    if (scrollOnNextMessages.current) endRef.current?.scrollIntoView({ block: 'end' })
    scrollOnNextMessages.current = true
  }, [thread?.messages.length])

  const send = async () => {
    const body = reply.trim()
    if (!body || sending || voiceBusy) return
    setSending(true)
    scrollOnNextMessages.current = true
    const operation = pendingReply.current.capture(`conversation:${threadId}`, {
      body,
      spoken: replySpoken,
    })
    try {
      const updated = await apiSend<TeacherThreadView>(
        `/api/members/teacher-threads/${threadId}/messages`,
        'POST',
        { id: operation.operationId, body, spoken: replySpoken },
      )
      pendingReply.current.confirmed(operation.operationId)
      setThread(updated)
      refreshTeacherUnread()
      setReply('')
      setReplySpoken(false)
    } catch {
      setError('Não consegui confirmar o envio agora. Seu texto ficou aqui para tentar de novo.')
    } finally {
      setSending(false)
    }
  }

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
      setError('Não consegui carregar as mensagens anteriores.')
    } finally {
      setLoadingOlder(false)
    }
  }

  const voltar = { href: '/recados', label: 'Voltar aos recados' }

  if (state === 'notfound') {
    // O molde das telas de recado (`KidsRecado`): o título É o recado, e a volta é UMA só.
    // Antes o cabeçalho trazia a seta e o vazio repetia o MESMO link logo abaixo, com uma
    // frase de consolo que não existia antes do redesenho (full review de 11/09/2026).
    return (
      <KidsRecado
        chip="Recado"
        chipIcon={Mail}
        title="Recado não encontrado"
        actions={
          <Link
            href="/recados"
            prefetch={false}
            className="sz-btn-gradient h-[3.125rem] px-6 text-base"
          >
            Voltar aos recados
          </Link>
        }
      />
    )
  }

  const topo = visual ? (
    <div className="flex flex-col gap-4">
      <Link
        href="/recados"
        prefetch={false}
        className="fx-botao fx-botao--branco w-fit min-h-12 px-5 text-lg"
      >
        ‹ Recados
      </Link>
      <div className="flex flex-wrap items-center gap-4">
        <span
          aria-hidden
          className={cn(
            'fx-ladrilho shrink-0',
            visual === 'explorador' && 'fx-ladrilho--ex',
            visual === 'construtor' && 'fx-ladrilho--co',
            visual === 'inventor' && 'fx-ladrilho--in',
          )}
          style={{ ['--fx-cor' as string]: '#2a3656' }}
        >
          <Mail className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-black text-(--sz-ink-muted) text-sm uppercase tracking-[0.06em]">
            {thread ? CONTEXT_LABEL[thread.contextType] : 'Recado'}
          </p>
          <h1 className={cn('sz-display', visual === 'faisca' ? 'text-4xl' : 'text-3xl')}>
            {thread?.title ?? 'Conversa com a equipe'}
          </h1>
        </div>
      </div>
    </div>
  ) : null
  return (
    <>
      {visual ? null : (
        <KidsBand tone="creme">
          <KidsPageHeader
            back={voltar}
            eyebrow={thread ? CONTEXT_LABEL[thread.contextType] : 'Recado'}
            eyebrowIcon={Mail}
            title={thread?.title ?? 'Conversa com a equipe'}
          />
        </KidsBand>
      )}
      <KidsBand
        tone={visual ? 'creme' : 'ceu'}
        innerClassName={visual ? 'flex flex-col gap-6' : undefined}
      >
        {topo}
        <TeacherLessonLink thread={thread} />
        <div className={visual ? 'fx-carta p-4 md:p-6' : 'kids-carta rounded-[1.75rem] p-4 md:p-6'}>
          <div className="max-h-[60vh] overflow-y-auto pr-1">
            {error ? (
              <p role="alert" className="mb-3 font-semibold text-destructive text-sm">
                {error}
              </p>
            ) : null}
            {state === 'loading' ? (
              <EsqueletoDeLinhas frase="Abrindo a conversa" quantas={2} />
            ) : thread && thread.messages.length > 0 ? (
              <ul className="flex flex-col gap-3">
                {thread.nextCursor ? (
                  <li className="self-center">
                    <button
                      type="button"
                      onClick={loadOlder}
                      disabled={loadingOlder}
                      className="sz-btn-gradient sz-btn-contorno h-10 text-sm disabled:opacity-50"
                    >
                      {loadingOlder ? 'Carregando…' : 'Ver mensagens anteriores'}
                    </button>
                  </li>
                ) : null}
                {thread.messages.map((m) => {
                  const mine = m.authorRole === 'student'
                  return (
                    <li key={m.id} className={`max-w-[85%] ${mine ? 'self-end' : 'self-start'}`}>
                      <div
                        className={cn(
                          'rounded-[1.25rem] px-4 py-3',
                          pequeno ? 'text-lg' : 'text-[0.9375rem]',
                          mine ? 'kids-marca rounded-br-md' : 'rounded-bl-md bg-background',
                        )}
                      >
                        <p className="mb-1 font-bold text-xs">
                          {mine ? 'Você' : m.authorName || 'Equipe'}
                        </p>
                        {mine ? (
                          <p className="whitespace-pre-wrap break-words">{m.body}</p>
                        ) : (
                          // Recado do professor formatado (negrito/listas/print/código).
                          // Corpo e entrelinha por estilo INLINE: a `.lesson-prose` fica fora
                          // de camada (17px/1.8, a escala da aula) e venceria a utilitária;
                          // na bolha o recado tem o mesmo corpo da resposta da criança.
                          <div
                            className="lesson-prose break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_img]:max-h-72 [&_img]:rounded-lg"
                            style={{
                              fontSize: pequeno ? '1.125rem' : '0.9375rem',
                              lineHeight: 1.6,
                            }}
                          >
                            {renderMarkdown(m.body)}
                          </div>
                        )}
                        {pequeno && !mine ? (
                          <ZappyOuvirButton
                            textos={[m.body.replace(/[*_#>`[\]()!]/g, ' ')]}
                            rotulo="Ouvir o recado"
                            // O recado é texto de uma pessoa: nunca vai ao ElevenLabs.
                            textoLivre
                            className="fx-ouvir mt-2 px-4"
                          />
                        ) : null}
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="py-8 text-center text-muted-foreground text-sm">Sem mensagens.</p>
            )}
            <div ref={endRef} />
          </div>

          {/* A caixa de resposta é a pílula creme com o botão redondo azul: o campo do
              Clube na tela-modelo. O anel de foco fica na PÍLULA inteira. */}
          <div className="mt-4 flex items-end gap-2 rounded-[1.5rem] bg-(--band-creme) p-2 pl-4 focus-within:ring-2 focus-within:ring-ring">
            <label htmlFor="teacher-reply" className="sr-only">
              Resposta para a equipe
            </label>
            <textarea
              id="teacher-reply"
              name="reply"
              value={reply}
              onChange={(e) => {
                setReply(e.target.value)
                if (!e.target.value.trim()) setReplySpoken(false)
              }}
              placeholder={podeGravar ? 'Escreva ou fale uma resposta…' : 'Escreva uma resposta…'}
              maxLength={1000}
              rows={2}
              className="flex-1 resize-none bg-transparent py-2 text-[0.9375rem] outline-none placeholder:text-muted-foreground"
            />
            <button
              type="button"
              onClick={send}
              disabled={!reply.trim() || sending || voiceBusy}
              aria-label="Enviar resposta"
              className="kids-marca inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-105 disabled:opacity-40"
            >
              <Send className="size-5" />
            </button>
          </div>
          {voiceEnabled ? (
            <VoiceInputButton
              teamMessage
              className="mt-2"
              viewerId={viewerId}
              value={reply}
              maxLength={1000}
              onChange={setReply}
              onSpoken={() => setReplySpoken(true)}
              onBusyChange={setVoiceBusy}
              textareaId="teacher-reply"
              disabled={sending}
            />
          ) : null}
        </div>
      </KidsBand>
    </>
  )
}
