'use client'

import { type ParentGames, ParentGamesSchema } from '@sistemazero/core/family-identity/parent-games'
import type { HubShowcaseCursorSchema } from '@sistemazero/core/hub-subject-report'
import { GameCardDialog } from '@sistemazero/member-shell/components/creator/game-card-dialog'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { SystemLogo } from '@sistemazero/ui/system-logo'
import { QrCode } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { z } from 'zod'
import { kidsPlayUrl, useKidsOrigin } from '@/components/familia/parents/kids-origin'
import { SECONDARY_ACTION } from './parent-ui'

type Cursor = z.infer<typeof HubShowcaseCursorSchema>
type Game = Exclude<ParentGames, { state: 'unavailable' }>['games'][number]
type Read = {
  profileId: string
  status: 'loading' | 'ready' | 'unavailable' | 'denied'
  games: readonly Game[]
  nextCursor: Cursor | null
  pending: boolean
}
/**
 * Os jogos que a criança publicou na semana. O jogo dela toca no `/jogar` do Sistema Zero Kids (o
 * do Família só toca jogo adulto): o link e o QR do cartão usam a origem do Kids; sem ela, só o
 * nome aparece.
 */
export function GuardianGamesCard({ profileId }: { profileId: string }) {
  const kidsOrigin = useKidsOrigin()
  const [card, setCard] = useState<{ profileId: string; game: Game } | null>(null)
  const [read, setRead] = useState<Read>({
    profileId,
    status: 'loading',
    games: [],
    nextCursor: null,
    pending: false,
  })
  const operation = useRef<AbortController | null>(null)
  const load = useCallback(
    async (after: Cursor | null) => {
      operation.current?.abort()
      const controller = new AbortController()
      operation.current = controller
      setRead((previous) => ({
        profileId,
        status: 'loading',
        games: after && previous.profileId === profileId ? previous.games : [],
        nextCursor: null,
        pending: after && previous.profileId === profileId ? previous.pending : false,
      }))
      try {
        const query = after
          ? `?${new URLSearchParams({ afterAt: after.createdAt, afterId: after.id })}`
          : ''
        const response = await fetch(
          `/api/familia/children/${encodeURIComponent(profileId)}/games${query}`,
          { cache: 'no-store', signal: controller.signal },
        )
        controller.signal.throwIfAborted()
        if ([401, 403, 404].includes(response.status)) {
          setRead({ profileId, status: 'denied', games: [], nextCursor: null, pending: false })
          return
        }
        if (response.status !== 200) throw new Error('Fonte indisponível')
        const body: unknown = await response.json()
        controller.signal.throwIfAborted()
        const page = ParentGamesSchema.parse(body)
        if (page.profileId !== profileId || page.state === 'unavailable')
          throw new Error('Fonte indisponível')
        setRead((previous) => ({
          profileId,
          status: 'ready',
          games:
            after && previous.profileId === profileId
              ? [...previous.games, ...page.games]
              : page.games,
          nextCursor: page.nextCursor,
          pending: page.state === 'classification_pending' || Boolean(after && previous.pending),
        }))
      } catch {
        if (controller.signal.aborted) return
        setRead({ profileId, status: 'unavailable', games: [], nextCursor: null, pending: false })
      }
    },
    [profileId],
  )
  useEffect(() => {
    void load(null)
    return () => operation.current?.abort()
  }, [load])
  const current = read.profileId === profileId ? read : null
  return (
    <section className="sz-card flex flex-col gap-4 p-6" aria-label="Jogos publicados nesta semana">
      <h2 className="sz-display text-xl">Jogos publicados nesta semana</h2>
      {!current || current.status === 'loading' ? (
        <p role="status" className="text-muted-foreground text-sm">
          Carregando jogos…
        </p>
      ) : null}
      {current?.status === 'denied' ? (
        <p role="status" className="text-muted-foreground text-sm">
          Seu vínculo atual não permite consultar estes jogos. Volte à Família para conferir suas
          permissões.
        </p>
      ) : null}
      {current?.status === 'unavailable' ? (
        <p role="status" className="text-muted-foreground text-sm">
          Não foi possível consultar os jogos agora.
        </p>
      ) : null}
      {current?.pending ? (
        <p className="text-muted-foreground text-sm">
          Parte do histórico ainda precisa de conferência. Os jogos confirmados aparecem abaixo.
        </p>
      ) : null}
      {current?.games.length ? (
        <ul className="flex flex-col gap-3">
          {current.games.map((game) => {
            const playUrl = game.playId ? kidsPlayUrl(kidsOrigin, game.playId) : null
            return (
              <li key={game.id} className="flex flex-wrap items-center gap-3">
                {playUrl ? (
                  <a
                    className="font-extrabold underline underline-offset-4"
                    href={playUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {game.title}
                    <span className="sr-only"> (abre o Sistema Zero Kids em outra aba)</span>
                  </a>
                ) : (
                  <span className="font-extrabold">{game.title}</span>
                )}
                {playUrl ? (
                  <button
                    type="button"
                    className={SECONDARY_ACTION}
                    onClick={() => setCard({ profileId, game })}
                  >
                    <QrCode className="size-4" aria-hidden="true" /> Cartão do jogo
                  </button>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : current?.status === 'ready' && !current.pending ? (
        <p className="text-muted-foreground text-sm">Nenhum jogo publicado nesta semana.</p>
      ) : null}
      {current?.status === 'unavailable' ? (
        <button type="button" className={SECONDARY_ACTION} onClick={() => void load(null)}>
          Tentar de novo
        </button>
      ) : null}
      {current?.status === 'ready' && current.nextCursor ? (
        <button
          type="button"
          className={SECONDARY_ACTION}
          onClick={() => void load(current.nextCursor)}
        >
          Ver mais jogos
        </button>
      ) : null}
      {card?.profileId === profileId &&
      card.game.playId &&
      kidsOrigin &&
      current?.status === 'ready' &&
      current.games.some((game) => game.id === card.game.id) ? (
        <GameCardDialog
          title={card.game.title}
          playUrl={kidsPlayUrl(kidsOrigin, card.game.playId) ?? ''}
          onClose={() => setCard(null)}
          brand={<SystemLogo system="familia" surface="claro" />}
        />
      ) : null}
    </section>
  )
}
