'use client'

import { ChevronDown, Inbox } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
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
    | 'workshop_occurrence'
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
  workshop_occurrence: 'Oficina ao vivo',
}
const STATUS: Record<Conversation['workflowStatus'], string> = {
  waiting_teacher: 'Aguardando a equipe',
  waiting_student: 'Respondido',
  resolved: 'Resolvido',
}

function ownerLabel(owner: Conversation['owner']) {
  if (!owner) return 'Equipe desta conversa'
  // A dona institucional hoje é sempre a escola: a ajuda da oficina da turma dela (F2 da P1-14).
  return owner.kind === 'platform' ? 'Equipe Sistema Zero' : 'Escola'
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
  const openRead = useRef<AbortController | null>(null)
  useEffect(() => () => openRead.current?.abort(), [])
  const [notice, setNotice] = useState<string | null>(null)
  // Realizador (12/12/2026): o filtro por filho no alto; `null` mostra todos.
  const [only, setOnly] = useState<string | null>(null)

  async function load(child: HelpChild, page = 0) {
    if (page === 0) setStates((current) => ({ ...current, [child.id]: { status: 'loading' } }))
    else setBusy(true)
    try {
      const [conversations, requests] = await Promise.all([
        apiGet<{ conversations: Conversation[]; hasMore: boolean }>(
          `/api/familia/children/${child.id}/recados${page ? `?page=${page}` : ''}`,
        ),
        apiGet<{ requests: PendingRequest[] }>(
          `/api/familia/children/${child.id}/pedidos-de-ajuda`,
        ),
      ])
      setStates((current) => {
        const previous = current[child.id]
        return {
          ...current,
          [child.id]: {
            status: 'ready',
            conversations:
              page && previous?.status === 'ready'
                ? [
                    ...new Map(
                      [...previous.conversations, ...conversations.conversations].map((row) => [
                        row.id,
                        row,
                      ]),
                    ).values(),
                  ]
                : conversations.conversations,
            hasMore: conversations.hasMore,
            page,
            requests: requests.requests,
          },
        }
      })
    } catch (error) {
      if (page) {
        setNotice(errorText(error))
        return
      }
      setStates((current) => ({
        ...current,
        [child.id]: { status: 'error', message: errorText(error) },
      }))
    } finally {
      if (page) setBusy(false)
    }
  }

  async function openConversation(child: HelpChild, conversation: Conversation, before?: string) {
    openRead.current?.abort()
    const controller = new AbortController()
    openRead.current = controller
    if (!before) setOpen(null)
    setBusy(true)
    setNotice(null)
    try {
      const view = await apiGet<{ messages: Message[]; nextCursor: string | null }>(
        `/api/familia/children/${child.id}/recados/${conversation.id}${before ? `?before=${encodeURIComponent(before)}` : ''}`,
        undefined,
        { signal: controller.signal },
      )
      if (controller.signal.aborted) return
      setOpen((current) => ({
        childId: child.id,
        conversation,
        messages:
          before && current?.childId === child.id && current.conversation.id === conversation.id
            ? [
                ...new Map(
                  [...view.messages, ...current.messages].map((row) => [row.id, row]),
                ).values(),
              ]
            : view.messages,
        nextCursor: view.nextCursor,
      }))
    } catch (error) {
      if (!controller.signal.aborted) setNotice(errorText(error))
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  async function cancel(child: HelpChild, request: PendingRequest) {
    setBusy(true)
    setNotice(null)
    try {
      await apiSend(
        `/api/familia/children/${child.id}/pedidos-de-ajuda/${request.id}/cancelar`,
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
      <div className="flex flex-wrap items-center gap-2">
        {items.length > 1 ? (
          <div role="group" aria-label="Mostrar os recados de" className="flex flex-wrap gap-2">
            {[{ id: null, name: 'Todas as crianças' }, ...items].map((child) => (
              <button
                key={child.id ?? 'todas'}
                type="button"
                aria-pressed={only === child.id}
                onClick={() => setOnly(child.id)}
                className={
                  only === child.id
                    ? 'inline-flex min-h-[2.4rem] items-center rounded-full bg-primary px-4 font-bold text-primary-foreground text-sm'
                    : 'inline-flex min-h-[2.4rem] items-center rounded-full border border-border bg-card px-4 font-bold text-sm'
                }
              >
                {child.name}
              </button>
            ))}
          </div>
        ) : null}
        <Link href="/recados" prefetch={false} className="sz-link ml-auto text-sm">
          Ver os seus recados com a equipe
        </Link>
      </div>
      {notice ? (
        <p role="status" className="text-sm">
          {notice}
        </p>
      ) : null}
      {items
        .filter((child) => only === null || child.id === only)
        .map((child) => {
          const state = states[child.id] ?? { status: 'idle' }
          return (
            <details
              key={child.id}
              open={only === child.id ? true : undefined}
              className="sz-card group px-5"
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
                    <button
                      type="button"
                      className="min-h-11 text-left underline"
                      disabled={busy}
                      onClick={() => void load(child)}
                    >
                      Atualizar conversas e pedidos
                    </button>
                    {state.requests.length > 0 ? (
                      <section aria-label="Pedidos guardados" className="flex flex-col gap-2">
                        <h3 className="font-extrabold">Pedidos de ajuda</h3>
                        {state.requests.some((request) => request.state === 'route_pending') ? (
                          <p className="text-muted-foreground">
                            Esta criança tem vínculo com uma instituição e a escolha de quem atende
                            a ajuda geral ainda não está disponível. O pedido guardado fica só com a
                            família, sem ir para a equipe ou para a instituição.
                          </p>
                        ) : (
                          <p className="text-muted-foreground">
                            Os pedidos abaixo estão sendo enviados para a equipe. A conversa
                            aparecerá após a confirmação.
                          </p>
                        )}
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
                                <p className="mt-1 text-muted-foreground">
                                  Aguardando confirmação. Se o envio ainda estiver em curso,
                                  atualizaremos a lista ao tentar cancelar.
                                </p>
                              ) : null}
                              {request.state === 'route_pending' ||
                              request.state === 'delivering' ? (
                                <button
                                  type="button"
                                  className="mt-2 min-h-11 underline"
                                  disabled={busy}
                                  onClick={() => void cancel(child, request)}
                                >
                                  Cancelar pedido
                                </button>
                              ) : (
                                <p className="mt-1">Enviando para a equipe.</p>
                              )}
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
                                {ORIGIN[conversation.contextType]} ·{' '}
                                {ownerLabel(conversation.owner)} ·{' '}
                                {STATUS[conversation.workflowStatus]} ·{' '}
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
                        className="min-h-11 underline"
                        disabled={busy}
                        onClick={() => void load(child, state.page + 1)}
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
                            onClick={() => {
                              openRead.current?.abort()
                              setBusy(false)
                              setOpen(null)
                            }}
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
                            className="min-h-11 underline"
                            disabled={busy}
                            onClick={() =>
                              void openConversation(
                                child,
                                open.conversation,
                                open.nextCursor ?? undefined,
                              )
                            }
                          >
                            Ver mensagens anteriores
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
