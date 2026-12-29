'use client'

import type { ConversationSubmissionTarget } from '@sistemazero/core/conversations'
import { renderMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { PendingLearningOperation } from '@sistemazero/member-shell/lib/pending-learning-operation'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { MessagesSquare, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { refreshProfessorCounts } from '@/components/admin/professor-counts-store'
import { SpokenChip } from '@/components/admin/spoken-chip'
import { RichTextEditor } from '@/components/editor/rich-text-editor'
import { ReplyTemplatesMenu } from '@/components/professor/reply-templates'
import { apiGet, apiSend } from '@/lib/api'
import type { TeacherThreadView } from '@/lib/types'

/** Teto do corpo — espelha o DTO do members (`TeacherThreadReplyBody`, ≤8000). */
const MAX_BODY = 8000

interface Props {
  userId: string
  blockId: string
  studentName: string
}
function messageOf(error: unknown, fallback: string) {
  return error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string'
    ? error.message
    : fallback
}

/**
 * Painel de CONVERSA com o aluno dentro do viewer da Entrega (canal de retorno): abre o
 * histórico por contexto (Entrega) e deixa o professor responder — "seu erro está no
 * bloco X" / "já está resolvido". O aluno vê e responde no app dele (Recados).
 */
export function TeacherThreadPanel({ userId, blockId, studentName }: Props) {
  const [thread, setThread] = useState<TeacherThreadView | null>(null)
  const [target, setTarget] = useState<ConversationSubmissionTarget | null>(null)
  const [loading, setLoading] = useState(true)
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const pending = useRef(new PendingLearningOperation())
  const scope = `${userId}:${blockId}`,
    activeScope = useRef(scope)
  activeScope.current = scope
  // biome-ignore lint/correctness/useExhaustiveDependencies: reload explicitly repeats a failed contextual read.
  useEffect(() => {
    const controller = new AbortController()
    setThread(null)
    setTarget(null)
    setReply('')
    setLoading(true)
    setLoadError(null)
    setSending(false)
    async function load() {
      const selected = await apiGet<ConversationSubmissionTarget>(
        `/api/members/teacher-threads/submission-target?userId=${encodeURIComponent(userId)}&blockId=${encodeURIComponent(blockId)}`,
        { signal: controller.signal },
      )
      const page = await apiGet<{ thread: TeacherThreadView | null }>(
        `/api/members/teacher-threads/by-context?subject=${encodeURIComponent(JSON.stringify(selected.subject))}&contextType=studio_submission&contextRef=${encodeURIComponent(blockId)}`,
        { signal: controller.signal },
      )
      if (controller.signal.aborted) return
      setTarget(selected)
      setThread(page.thread)
    }
    void load()
      .catch((error) => {
        if (!controller.signal.aborted)
          setLoadError(messageOf(error, 'Não conseguimos conferir o contexto desta entrega.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [userId, blockId, reload])
  const send = async () => {
    const body = reply.trim()
    if (!body || sending || loading || loadError || !target) return
    if (body.length > MAX_BODY) {
      toast.error(`O recado passou de ${MAX_BODY} caracteres. Encurte um pouco e envie de novo.`)
      return
    }
    const captured = scope,
      operation = pending.current.capture(`submission:${scope}`, { body })
    setSending(true)
    try {
      const updated = await apiSend<TeacherThreadView>(
        '/api/members/teacher-threads/submission-messages',
        'POST',
        { id: operation.operationId, userId, blockId, body },
      )
      pending.current.confirmed(operation.operationId)
      if (activeScope.current !== captured) return
      setThread(updated)
      setReply('')
      refreshProfessorCounts()
    } catch (error) {
      if (activeScope.current === captured)
        toast.error(
          messageOf(error, 'Não foi possível confirmar o envio. Tente de novo com o mesmo texto.'),
        )
    } finally {
      if (activeScope.current === captured) setSending(false)
    }
  }
  const loadOlder = async () => {
    if (!thread?.nextCursor || loadingOlder || !target) return
    const captured = scope
    setLoadingOlder(true)
    try {
      const page = await apiGet<TeacherThreadView>(
        `/api/members/teacher-threads/${thread.id}?before=${encodeURIComponent(thread.nextCursor)}`,
      )
      if (activeScope.current === captured)
        setThread((current) =>
          current ? { ...page, messages: [...page.messages, ...current.messages] } : page,
        )
    } catch (error) {
      if (activeScope.current === captured)
        toast.error(messageOf(error, 'Não conseguimos carregar os recados anteriores.'))
    } finally {
      if (activeScope.current === captured) setLoadingOlder(false)
    }
  }

  return (
    <Card className="space-y-3 p-3">
      <div className="flex items-center gap-1.5 font-medium text-sm">
        <MessagesSquare className="size-4" /> Recados com {studentName}
      </div>

      {loading ? (
        <p className="text-muted-foreground text-xs">Carregando os recados…</p>
      ) : loadError ? (
        <div className="space-y-2">
          <p role="alert" className="text-destructive text-sm">
            {loadError}
          </p>
          <Button variant="outline" size="sm" onClick={() => setReload((value) => value + 1)}>
            Tentar novamente
          </Button>
        </div>
      ) : thread && thread.messages.length > 0 ? (
        <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
          {thread.nextCursor ? (
            <li className="self-center">
              <Button variant="outline" size="sm" disabled={loadingOlder} onClick={loadOlder}>
                {loadingOlder ? 'Carregando…' : 'Ver recados anteriores'}
              </Button>
            </li>
          ) : null}
          {thread.messages.map((m) => {
            const teacher = m.authorRole === 'teacher'
            return (
              <li key={m.id} className={`max-w-[85%] ${teacher ? 'self-end' : 'self-start'}`}>
                <div
                  className={`rounded-lg px-3 py-2 text-sm ${teacher ? 'bg-primary/10' : 'bg-muted'}`}
                >
                  <p className="mb-0.5 font-medium text-muted-foreground text-xs">
                    {teacher ? (m.authorName ?? 'Você') : studentName}
                    {!teacher && m.spoken ? <SpokenChip /> : null}
                  </p>
                  {teacher ? (
                    // Recado do PROFESSOR = markdown rico (negrito/listas/print/código); o
                    // aluno vê o mesmo formatado no app dele (renderMarkdown, autor confiável).
                    <div className="rich-text-content break-words text-sm [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_img]:max-h-72 [&_img]:rounded">
                      {renderMarkdown(m.body)}
                    </div>
                  ) : (
                    // Recado do ALUNO = texto simples (React escapa — conteúdo de criança).
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground text-xs">
          Ainda não há recados. Escreva um para {studentName}: explique o que ajustar ou avise que
          já está resolvido.
        </p>
      )}

      <div className="space-y-2">
        {/* Editor rico: negrito/listas/citação, código (inline e bloco) e PRINT (botão de
            imagem ou colar Ctrl+V) — para o professor explicar bem à criança. Saída markdown. */}
        <RichTextEditor content={reply} onChange={setReply} compact />
        <div className="flex items-center justify-between gap-2">
          <ReplyTemplatesMenu value={reply} onChange={setReply} />
          <Button
            size="sm"
            onClick={send}
            disabled={!reply.trim() || sending || loading || Boolean(loadError) || target === null}
          >
            <Send className="size-4" /> Enviar
          </Button>
        </div>
      </div>
    </Card>
  )
}
