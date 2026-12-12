'use client'

import type { LearnerTrackChestView } from '@sistemazero/core/band-tracks'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { Archive } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/cn'
import { ChestClosedFallback, ChestIcon } from '../chest-icon'
import { ChestReward } from '../chest-reward'

/** O que o baú abre: o da etapa (os baús das unidades do curso) ou o do fim da trilha. */
export type TrackChestTarget =
  | { readonly kind: 'etapa'; readonly courseSlug: string; readonly stepName: string }
  | { readonly kind: 'fim'; readonly trackId: string; readonly trackName: string }

type ChestClaim = { xpAwarded?: number; coinsAwarded?: number }

/** "+80 XP e 15 moedas". */
export function chestPrizeLine(chest: Pick<LearnerTrackChestView, 'xp' | 'coins'>): string {
  const moedas = chest.coins === 1 ? '1 moeda' : `${chest.coins} moedas`
  return chest.coins > 0 ? `+${chest.xp} XP e ${moedas}` : `+${chest.xp} XP`
}

/** O endereço do BFF que abre cada baú. */
export function chestClaimPath(target: TrackChestTarget): string {
  return target.kind === 'etapa'
    ? `/api/members/courses/${encodeURIComponent(target.courseSlug)}/chest/claim`
    : `/api/members/band-tracks/${encodeURIComponent(target.trackId)}/chest/claim`
}

/** O nome e a linha do baú em cada estado (no Realizador, sóbrio: "Recompensa"). */
export function chestLabels(
  target: TrackChestTarget,
  chest: LearnerTrackChestView,
  sober: boolean,
): { title: string; line: string } {
  const nome =
    target.kind === 'fim'
      ? sober
        ? 'Recompensa da trilha'
        : 'Baú da trilha'
      : sober
        ? 'Recompensa da etapa'
        : 'Baú da etapa'
  if (chest.state === 'aberto')
    return { title: sober ? `${nome}: recebida` : 'Baú aberto', line: chestPrizeLine(chest) }
  if (chest.state === 'pronto') return { title: nome, line: chestPrizeLine(chest) }
  return {
    title: nome,
    line:
      target.kind === 'fim'
        ? sober
          ? 'Disponível ao concluir a trilha'
          : 'Abre no fim da trilha'
        : sober
          ? 'Disponível ao concluir a etapa'
          : 'Abre quando a etapa terminar',
  }
}

/**
 * O baú na página da trilha (Marco B, B4, pranchas XX-3 e XX-7): depois de cada curso (o baú da
 * etapa, que abre de uma vez os baús das unidades) e no fim da trilha (o baú grande). Fechado,
 * pronto (com o botão "Abrir") ou aberto. Abrir chama o servidor, que confere tudo de novo; o
 * ledger garante um prêmio só (abrir de novo em outra aba devolve zero e não faz festa). No
 * Realizador o diálogo é sóbrio: "Etapa concluída" com XP e moedas, sem mascote nem festa.
 */
export function TrackChest({
  target,
  chest,
  sober = false,
  big = false,
  readOnly = false,
}: {
  target: TrackChestTarget
  chest: LearnerTrackChestView
  /** O Realizador: sem mascote, sem festa. */
  sober?: boolean
  /** O baú do fim da trilha, maior. */
  big?: boolean
  readOnly?: boolean
}) {
  const router = useRouter()
  const [abrindo, setAbrindo] = useState(false)
  const [abertoAgora, setAbertoAgora] = useState(false)
  const [premio, setPremio] = useState<{ xp: number; coins: number } | null>(null)
  const raiz = useRef<HTMLDivElement>(null)
  const estado = abertoAgora ? 'aberto' : chest.state
  const { title, line } = chestLabels(target, { ...chest, state: estado }, sober)

  async function abrir() {
    if (abrindo || estado !== 'pronto' || readOnly) return
    setAbrindo(true)
    try {
      const res = await fetch(chestClaimPath(target), { method: 'POST' })
      const body = res.ok ? ((await res.json().catch(() => null)) as ChestClaim | null) : null
      if (!body) {
        toast.error('Não consegui abrir o baú agora. Tente de novo!')
        return
      }
      setAbertoAgora(true)
      if ((body.xpAwarded ?? 0) > 0 || (body.coinsAwarded ?? 0) > 0)
        setPremio({ xp: body.xpAwarded ?? 0, coins: body.coinsAwarded ?? 0 })
      router.refresh()
    } catch {
      toast.error('Não consegui abrir o baú agora. Tente de novo!')
    } finally {
      setAbrindo(false)
    }
  }

  const fechar = () => {
    setPremio(null)
    raiz.current?.focus()
  }

  return (
    <>
      <div
        ref={raiz}
        tabIndex={-1}
        data-chest-state={estado}
        className={cn('flex items-center gap-3 outline-none', big && 'gap-4')}
      >
        <span
          aria-hidden
          className={cn(
            'grid shrink-0 place-items-center rounded-full bg-white shadow-[0_0_0_2px_var(--sz-line)]',
            big ? 'size-24' : 'size-14',
            estado === 'fechado' && 'opacity-60 [border:2px_dashed_#aebbd0] shadow-none',
            estado === 'pronto' && 'shadow-[0_0_0_6px_rgb(255_192_46/0.35)]',
          )}
        >
          {sober ? (
            <Archive className={big ? 'size-10 text-[#0e7c86]' : 'size-6 text-[#0e7c86]'} />
          ) : estado === 'aberto' ? (
            <ChestIcon open className={big ? 'size-16' : 'size-10'} />
          ) : (
            <ChestClosedFallback className={big ? 'size-16' : 'size-10'} />
          )}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className={cn('font-black leading-tight', big ? 'text-lg' : 'text-base')}>
            {title}
          </span>
          <span className="font-bold text-(--sz-ink-muted) text-sm">{line}</span>
        </span>
        {estado === 'pronto' && !readOnly ? (
          <button
            type="button"
            onClick={() => void abrir()}
            disabled={abrindo}
            aria-label={`Abrir: ${title}, ${line}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-(--sz-yellow) px-4 font-black text-(--sz-ink) shadow-[0_5px_0_#b98100] disabled:cursor-wait"
          >
            {abrindo ? 'Abrindo…' : 'Abrir'}
          </button>
        ) : null}
      </div>
      {premio && sober ? (
        <SoberReward target={target} xp={premio.xp} coins={premio.coins} onClose={fechar} />
      ) : premio ? (
        <ChestReward
          unitNumber={0}
          xp={premio.xp}
          coins={premio.coins}
          onClose={fechar}
          label={target.kind === 'fim' ? 'Baú da trilha aberto' : 'Baú da etapa aberto'}
          message={
            target.kind === 'fim'
              ? `Você terminou a trilha ${target.trackName}. Olha o que estava lá dentro:`
              : `Você terminou ${target.stepName}. Olha o que estava lá dentro:`
          }
        />
      ) : null}
    </>
  )
}

/** O baú aberto no Realizador (prancha RE-7): "Etapa concluída", XP e moedas, sem festa. */
function SoberReward({
  target,
  xp,
  coins,
  onClose,
}: {
  target: TrackChestTarget
  xp: number
  coins: number
  onClose: () => void
}) {
  const cardRef = useModalA11y<HTMLDivElement>({ open: true, onClose })
  const titulo = target.kind === 'fim' ? 'Trilha concluída' : 'Etapa concluída'
  const nome = target.kind === 'fim' ? target.trackName : target.stepName
  return (
    <div
      className="sz-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <div
        ref={cardRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl bg-card p-6 shadow-xl outline-none"
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="grid size-11 place-items-center rounded-xl bg-[#e6f4f5] text-[#0e7c86]"
          >
            <Archive className="size-6" />
          </span>
          <div>
            <h2 className="font-black text-xl">{titulo}</h2>
            <p className="text-(--sz-ink-muted) text-sm">{nome}</p>
          </div>
        </div>
        <p className="mt-4">
          Você recebeu a recompensa desta {target.kind === 'fim' ? 'trilha' : 'etapa'}.
        </p>
        <dl className="mt-3 divide-y divide-border rounded-xl border border-border">
          <div className="flex justify-between px-4 py-3">
            <dt>XP</dt>
            <dd className="font-black">+{xp}</dd>
          </div>
          <div className="flex justify-between px-4 py-3">
            <dt>Moedas</dt>
            <dd className="font-black">+{coins}</dd>
          </div>
        </dl>
        {target.kind === 'etapa' ? (
          <p className="mt-3 text-(--sz-ink-muted) text-sm">
            Soma das recompensas das unidades do curso.
          </p>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#0e7c86] font-black text-white"
        >
          Continuar a trilha
        </button>
      </div>
    </div>
  )
}

/**
 * Os baús de uma trilha numa lista (Marco B, B4): o de cada curso (na ordem das etapas) e o do
 * fim. Usado onde o caminho não tem paradas para eles (o mapa do Arquiteto e a lista do
 * Visionário e do Realizador). Sem baú (o adulto, a leitura antiga), não aparece.
 */
export function TrackChestList({
  track,
  sober = false,
  readOnly = false,
  className,
}: {
  track: {
    id: string
    name: string
    chest?: LearnerTrackChestView
    items: readonly {
      id: string
      title: string
      slug: string | null
      chest?: LearnerTrackChestView | null
    }[]
  }
  sober?: boolean
  readOnly?: boolean
  className?: string
}) {
  const etapas = track.items.filter((item) => item.chest && item.slug)
  if (!track.chest && etapas.length === 0) return null
  return (
    <section aria-labelledby={`baus-${track.id}`} className={cn('flex flex-col gap-3', className)}>
      <h2 id={`baus-${track.id}`} className="sz-display text-xl">
        {sober ? 'Recompensas da trilha' : 'Baús da trilha'}
      </h2>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {etapas.map((item) =>
          item.chest && item.slug ? (
            <li key={item.id}>
              <TrackChest
                target={{ kind: 'etapa', courseSlug: item.slug, stepName: item.title }}
                chest={item.chest}
                sober={sober}
                readOnly={readOnly}
              />
            </li>
          ) : null,
        )}
        {track.chest ? (
          <li>
            <TrackChest
              target={{ kind: 'fim', trackId: track.id, trackName: track.name }}
              chest={track.chest}
              sober={sober}
              big
              readOnly={readOnly}
            />
          </li>
        ) : null}
      </ul>
    </section>
  )
}
