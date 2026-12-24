'use client'

import { type Dispatch, type SetStateAction, useCallback, useRef } from 'react'
import { toast } from 'sonner'
import { type ApiError, apiSend } from '@/lib/api'
import type { HubCommentView, HubThreadView } from '@/lib/types'
import { toggleReaction } from './space-author'

type Reactions = HubThreadView['reactions']

/**
 * A reação do Mural e do Clube: muda na hora e só desfaz se o servidor recusar. Vale para a
 * publicação aberta, para o cartão da lista ou da prateleira (sem abrir) e para cada resposta.
 *
 * As refs espelham o estado para o `react` ter IDENTIDADE ESTÁVEL: sem isso, um toque re-renderiza a
 * conversa toda (cada resposta re-parseia o markdown). Com ele estável e o `CommentRow` memoizado, só
 * o item tocado re-renderiza. São lidas só em handlers assíncronos, nunca durante o render.
 */
export function useSpaceReactions({
  thread,
  listed,
  comments,
  setThread,
  setShelf,
  patchThread,
  setComments,
}: {
  thread: HubThreadView | null
  /** A lista e a prateleira do tema do mês. */
  listed: readonly HubThreadView[]
  comments: readonly HubCommentView[]
  setThread: Dispatch<SetStateAction<HubThreadView | null>>
  setShelf: Dispatch<SetStateAction<HubThreadView[]>>
  patchThread: (id: string, change: (thread: HubThreadView) => HubThreadView) => void
  setComments: Dispatch<SetStateAction<HubCommentView[]>>
}) {
  const latest = useRef({ thread, listed, comments })
  latest.current = { thread, listed, comments }

  return useCallback(
    async (target: 'threads' | 'comments', id: string, emoji: string, mine: boolean) => {
      const now = latest.current
      const previous = (
        target === 'comments'
          ? now.comments.find((item) => item.id === id)
          : now.thread?.id === id
            ? now.thread
            : now.listed.find((item) => item.id === id)
      )?.reactions
      if (!previous) return
      // O rollback é POR ITEM (id): restaurar a lista inteira descartaria reações simultâneas de
      // OUTROS itens (toques sobrepostos enquanto o primeiro ainda está no ar).
      const change = (next: (reactions: Reactions) => Reactions) => {
        if (target === 'comments') {
          setComments((items) =>
            items.map((item) =>
              item.id === id ? { ...item, reactions: next(item.reactions) } : item,
            ),
          )
          return
        }
        const apply = (item: HubThreadView) => ({ ...item, reactions: next(item.reactions) })
        setThread((open) => (open && open.id === id ? apply(open) : open))
        patchThread(id, apply)
        setShelf((items) => items.map((item) => (item.id === id ? apply(item) : item)))
      }
      change((reactions) => toggleReaction(reactions, emoji, mine))
      const path = `/api/hub/${target}/${encodeURIComponent(id)}/reactions`
      try {
        if (mine) await apiSend(`${path}/${encodeURIComponent(emoji)}`, 'DELETE')
        else await apiSend(path, 'POST', { emoji })
      } catch (err) {
        change(() => previous)
        toast.error((err as ApiError).message ?? 'Não consegui reagir.')
      }
    },
    [setThread, setShelf, patchThread, setComments],
  )
}
