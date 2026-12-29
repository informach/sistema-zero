import { Gamepad2 } from 'lucide-react'
import { ChildTone } from '@/components/familia/child-tone'
import type { HomeChild } from '@/lib/home-data'
import { naDia } from '@/lib/inicio'
import { CartaoDoJogo } from './inicio-ilhas'

type Game = { id: string; title: string; playId: string | null; publishedAt: string }

/** O jogo mais recente que a criança publicou; `null` sem a leitura ou sem jogo. */
export function jogoMaisRecente(child: Pick<HomeChild, 'games'>): Game | null {
  const games = child.games?.state === 'ok' ? child.games.value.games : null
  if (!games?.length) return null
  return [...games].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0] ?? null
}

/**
 * "Jogo publicado" ao lado da semana de UMA criança (prancha InicioUmaCrianca): a capa, o título,
 * quando foi publicado, "Jogar" (o jogo da criança toca no Kids), o cartão para imprimir e uma
 * ideia para fazer junto. A prancha diz "Jogo que ele publicou": sem o gênero, o título é neutro.
 * `playUrl` é o endereço absoluto no Kids; sem ele (sem `KIDS_COMMUNITY_URL`), só o nome.
 */
export function JogoPublicado({
  child,
  game,
  playUrl,
  now,
}: {
  child: Pick<HomeChild, 'name' | 'band'>
  game: Game
  playUrl: string | null
  now: Date
}) {
  const quando = naDia(game.publishedAt, now)
  return (
    <ChildTone as="article" band={child.band} className="sz-card flex flex-col gap-3.5 p-5">
      <h3 className="sz-h3">Jogo publicado</h3>
      <div
        aria-hidden
        className="grid min-h-[8.3rem] place-items-center rounded-[14px] bg-(--parte-suave) text-(--parte)"
      >
        <Gamepad2 className="size-12" strokeWidth={1.6} />
      </div>
      <div className="flex flex-col gap-0.5">
        <b className="[overflow-wrap:anywhere]">{game.title}</b>
        <span className="text-[0.85rem] text-muted-foreground">
          Publicado {quando ? `${quando}, ` : ''}no Estúdio. Só a família vê.
        </span>
      </div>
      {playUrl ? (
        <div className="flex flex-wrap items-center gap-2.5">
          <a href={playUrl} target="_blank" rel="noopener noreferrer" className="sz-btn-outline">
            Jogar
            <span className="sr-only"> (abre o Sistema Zero Kids em outra aba)</span>
          </a>
          <CartaoDoJogo title={game.title} playUrl={playUrl} className="sz-btn-quiet" />
        </div>
      ) : null}
      <hr className="h-px border-0 bg-border" />
      <div className="flex flex-col gap-1">
        <span className="sz-kicker text-(--parte)">Para fazer junto</span>
        <p className="text-[0.85rem]">
          Jogue uma partida junto e peça para {child.name} contar como fez o jogo.
        </p>
      </div>
    </ChildTone>
  )
}
