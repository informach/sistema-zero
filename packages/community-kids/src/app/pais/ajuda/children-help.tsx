'use client'

import { ChevronDown, Inbox } from 'lucide-react'
import { useState } from 'react'
import { type ApiError, apiGet, apiSend } from '@/lib/api'

export type HelpChild = { id: string; name: string }
type Conversation = {
  id: string
  title: string | null
  contextType:
    | 'studio_submission'
    | 'mural_publication'
    | 'general'
    | 'lesson_section'
    | 'pinta_recovery'
  owner: { kind: 'platform' } | { kind: 'institution'; institutionId: string } | null
  workflowStatus: 'waiting_teacher' | 'waiting_student' | 'resolved'
  lastMessageAt: string
}
type Message = {
  id: string
  authorRole: 'teacher' | 'student'
  authorName: string | null
  body: string
  createdAt: string
}
type PendingRequest = {
  id: string
  title: string
  state: 'route_pending' | 'delivering' | 'delivered' | 'canceled'
  body: string | null
  version: number
}
type ChildState =
  | { status: 'idle' | 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      conversations: Conversation[]
      hasMore: boolean
      page: number
      requests: PendingRequest[]
    }

const ORIGIN: Record<Conversation['contextType'], string> = {
  lesson_section: 'Dúvida na aula',
  general: 'Preciso de ajuda',
  studio_submission: 'Projeto enviado',
  mural_publication: 'Jogo no Mural',
  pinta_recovery: 'Ajuda do Pinta',
}
const STATUS: Record<Conversation['workflowStatus'], string> = {
  waiting_teacher: 'Aguardando a equipe',
  waiting_student: 'Respondido',
  resolved: 'Resolvido',
}

function ownerLabel(owner: Conversation['owner']) {
  if (!owner) return 'Equipe Sistema Zero (antes do novo atendimento)'
  return owner.kind === 'platform' ? 'Equipe Sistema Zero' : 'Instituição do vínculo'
}
function dayLabel(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'short',
    timeZone: 'America/Sao_Paulo',
  })
}
function errorText(error: unknown) {
  const known = error as Partial<ApiError> | null
  if (known?.status === 403 || known?.status === 404)
    return 'Sua conta não tem permissão para acompanhar as conversas desta criança.'
  return 'Não conseguimos carregar agora. Tente de novo.'
}

/**
 * Recados dos filhos com a equipe (P1-14): o responsável autorizado lê a conversa pedagógica,
 * vê de onde veio e quem atende. Só leitura. Pedidos guardados (vínculo sem escolha de destino)
 * aparecem com a explicação e podem ser cancelados. Relatos protegidos nunca aparecem aqui.
 */
export function ChildrenHelp({ items }: { items: HelpChild[] }) {
  const [states, setStates] = useState<Record<string, ChildState>>({})
  const [open, setOpen] = useState<{
    childId: string
    conversation: Conversation
    messages: Message[]
    nextCursor: string | null
  } | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  async function load(child: HelpChild) {
    setStates((current) => ({ ...current, [child.id]: { status: 'loading' } }))
    try {
      const [conversations, requests] = await Promise.all([
        apiGet<{ conversations: Conversation[]; hasMore: boolean }>(
          `/api/parents/children/${child.id}/recados`,
        ),
        apiGet<{ requests: PendingRequest[] }>(
          `/api/parents/children/${child.id}/pedidos-de-ajuda`,
        ),
      ])
      setStates((current) => ({
        ...current,
        [child.id]: {
          status: 'ready',
          conversations: conversations.conversations,
          hasMore: conversations.hasMore,
          page: 0,
          requests: requests.requests,
        },
      }))
    } catch (error) {
      setStates((current) => ({
        ...current,
        [child.id]: { status: 'error', message: errorText(error) },
      }))
    }
  }

  async function openConversation(child: HelpChild, conversation: Conversation) {
    setBusy(true)
    setNotice(null)
    try {
      const view = await apiGet<{ messages: Message[]; nextCursor: string | null }>(
        `/api/parents/children/${child.id}/recados/${conversation.id}`,
      )
      setOpen({
        childId: child.id,
        conversation,
        messages: view.messages,
        nextCursor: view.nextCursor,
      })
    } catch (error) {
      setNotice(errorText(error))
    } finally {
      setBusy(false)
    }
  }

  /** Conversas além das 50 primeiras, na mesma ordem (mais recente primeiro). */
  async function moreConversations(child: HelpChild) {
    const current = states[child.id]
    if (current?.status !== 'ready' || !current.hasMore) return
    setBusy(true)
    setNotice(null)
    try {
      const page = current.page + 1
      const next = await apiGet<{ conversations: Conversation[]; hasMore: boolean }>(
        `/api/parents/children/${child.id}/recados?page=${page}`,
      )
      setStates((all) => {
        const state = all[child.id]
        if (state?.status !== 'ready') return all
        const seen = new Set(state.conversations.map((item) => item.id))
        return {
          ...all,
          [child.id]: {
            ...state,
            page,
            hasMore: next.hasMore,
            conversations: [
              ...state.conversations,
              ...next.conversations.filter((item) => !seen.has(item.id)),
            ],
          },
        }
      })
    } catch (error) {
      setNotice(errorText(error))
    } finally {
      setBusy(false)
    }
  }

  /** Mensagens anteriores da conversa aberta (a pergunta original pode estar lá). */
  async function olderMessages(child: HelpChild) {
    if (!open?.nextCursor || open.childId !== child.id) return
    setBusy(true)
    setNotice(null)
    try {
      const view = await apiGet<{ messages: Message[]; nextCursor: string | null }>(
        `/api/parents/children/${child.id}/recados/${open.conversation.id}?before=${encodeURIComponent(open.nextCursor)}`,
      )
      setOpen((current) =>
        current && current.conversation.id === open.conversation.id
          ? {
              ...current,
              nextCursor: view.nextCursor,
              messages: [
                ...view.messages.filter(
                  (message) => !current.messages.some((item) => item.id === message.id),
                ),
                ...current.messages,
              ],
            }
          : current,
      )
    } catch (error) {
      setNotice(errorText(error))
    } finally {
      setBusy(false)
    }
  }

  async function cancel(child: HelpChild, request: PendingRequest) {
    setBusy(true)
    setNotice(null)
    try {
      await apiSend(
        `/api/parents/children/${child.id}/pedidos-de-ajuda/${request.id}/cancelar`,
        'POST',
        {
          expectedVersion: request.version,
        },
      )
      setNotice('Pedido cancelado.')
      await load(child)
    } catch (error) {
      setNotice(
        (error as Partial<ApiError> | null)?.status === 409
          ? 'O pedido mudou enquanto você olhava. Atualizamos a lista.'
          : errorText(error),
      )
      await load(child)
    } finally {
      setBusy(false)
    }
  }

  if (items.length === 0)
    return (
      <p className="text-muted-foreground text-sm">
        Quando houver um perfil de criança na família, as conversas dela com a equipe aparecem aqui.
      </p>
    )

  return (
    <div className="flex flex-col gap-3">
      {notice ? (
        <p role="status" className="text-sm">
          {notice}
        </p>
      ) : null}
      {items.map((child) => {
        const state = states[child.id] ?? { status: 'idle' }
        return (
          <details
            key={child.id}
            className="kids-carta group px-5"
            onToggle={(event) => {
              if ((event.currentTarget as HTMLDetailsElement).open && state.status === 'idle')
                void load(child)
            }}
          >
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">
              {child.name}
              <ChevronDown
                className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="flex flex-col gap-3 pb-5 text-sm">
              {state.status === 'loading' || state.status === 'idle' ? (
                <p className="text-muted-foreground" aria-live="polite">
                  Carregando…
                </p>
              ) : null}
              {state.status === 'error' ? (
                <p role="alert" className="text-destructive">
                  {state.message}{' '}
                  <button type="button" className="underline" onClick={() => void load(child)}>
                    Tentar de novo
                  </button>
                </p>
              ) : null}
              {state.status === 'ready' ? (
                <>
                  {state.requests.length > 0 ? (
                    <section aria-label="Pedidos guardados" className="flex flex-col gap-2">
                      <h3 className="font-extrabold">Pedidos guardados</h3>
                      <p className="text-muted-foreground">
                        Esta criança tem vínculo com uma instituição e a escolha de quem atende a
                        ajuda geral ainda não está disponível. O pedido fica guardado só com a
                        família, sem ir para a equipe ou para a instituição.
                      </p>
                      <ul className="flex flex-col gap-2">
                        {state.requests.map((request) => (
                          <li key={request.id} className="rounded-xl border border-border p-3">
                            <p className="font-bold">{request.title}</p>
                            {request.body ? (
                              <p className="mt-1 whitespace-pre-wrap break-words text-muted-foreground">
                                {request.body}
                              </p>
                            ) : null}
                            {request.state === 'delivering' ? (
                              <p className="mt-1">
                                Enviando para a equipe. Se não for enviado, você pode cancelar.
                              </p>
                            ) : null}
                            <button
                              type="button"
                              className="mt-2 min-h-11 underline"
                              disabled={busy}
                              onClick={() => void cancel(child, request)}
                            >
                              Cancelar pedido
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                  {state.conversations.length === 0 ? (
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Inbox className="size-4" aria-hidden="true" /> Nenhuma conversa ainda.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {state.conversations.map((conversation) => (
                        <li key={conversation.id}>
                          <button
                            type="button"
                            className="flex w-full flex-col items-start gap-0.5 rounded-xl border border-border p-3 text-left hover:ring-2 hover:ring-primary"
                            disabled={busy}
                            onClick={() => void openConversation(child, conversation)}
                          >
                            <span className="font-bold">
                              {conversation.title ?? ORIGIN[conversation.contextType]}
                            </span>
                            <span className="text-muted-foreground">
                              {ORIGIN[conversation.contextType]} · {ownerLabel(conversation.owner)}{' '}
                              · {STATUS[conversation.workflowStatus]} ·{' '}
                              {dayLabel(conversation.lastMessageAt)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {state.hasMore ? (
                    <button
                      type="button"
                      className="min-h-11 self-start underline"
                      disabled={busy}
                      onClick={() => void moreConversations(child)}
                    >
                      Ver mais conversas
                    </button>
                  ) : null}
                  {open?.childId === child.id ? (
                    <section
                      aria-label={`Conversa: ${open.conversation.title ?? ORIGIN[open.conversation.contextType]}`}
                      className="flex flex-col gap-2 rounded-xl border border-border p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-extrabold">
                          {open.conversation.title ?? ORIGIN[open.conversation.contextType]}
                        </h3>
                        <button
                          type="button"
                          className="min-h-11 underline"
                          onClick={() => setOpen(null)}
                        >
                          Fechar
                        </button>
                      </div>
                      <p className="text-muted-foreground">
                        Participam: {child.name} e {ownerLabel(open.conversation.owner)}. Você
                        acompanha sem aparecer na conversa.
                      </p>
                      {open.nextCursor ? (
                        <button
                          type="button"
                          className="min-h-11 self-start underline"
                          disabled={busy}
                          onClick={() => void olderMessages(child)}
                        >
                          Mensagens anteriores
                        </button>
                      ) : null}
                      <ol className="flex flex-col gap-2">
                        {open.messages.map((message) => (
                          <li key={message.id} className="rounded-lg bg-muted/40 p-2">
                            <p className="font-bold">
                              {message.authorRole === 'student'
                                ? child.name
                                : (message.authorName ?? 'Equipe')}
                            </p>
                            <p className="whitespace-pre-wrap break-words">{message.body}</p>
                          </li>
                        ))}
                      </ol>
                    </section>
                  ) : null}
                </>
              ) : null}
            </div>
          </details>
        )
      })}
    </div>
  )
}
