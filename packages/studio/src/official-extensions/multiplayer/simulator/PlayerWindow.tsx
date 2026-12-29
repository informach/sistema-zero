import type { SimulatorCopyKey } from './panelCopy'
import type { SimulatorControls } from './rulesControls'
import type { PlayerSlot, PlayerViewState } from './types'

type Translate = (key: SimulatorCopyKey, values?: Record<string, string | number>) => string

/**
 * Identidade de cada jogador: número, nome, símbolo e cor da paleta Kids. Nunca só a cor.
 * A tinta de cada fundo segue a régua de contraste dos tokens (`--color-sz-on-joy` no amarelo).
 */
export const PLAYER_LOOK: Readonly<
  Record<PlayerSlot, { symbol: string; fill: string; ink: string }>
> = {
  1: { symbol: '●', fill: 'var(--color-sz-accent)', ink: 'var(--color-sz-bg)' },
  2: { symbol: '▲', fill: 'var(--color-sz-joy)', ink: 'var(--color-sz-on-joy)' },
  3: { symbol: '■', fill: 'var(--color-sz-success)', ink: 'var(--color-sz-bg)' },
  4: { symbol: '◆', fill: 'var(--color-sz-error)', ink: 'var(--color-sz-bg)' },
}

export function PlayerBadge({ slot, t }: { slot: PlayerSlot; t: Translate }) {
  const look = PLAYER_LOOK[slot]
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-extrabold"
      style={{ background: look.fill, color: look.ink }}
    >
      <span aria-hidden="true">{look.symbol}</span>
      {t('player', { n: slot })}
    </span>
  )
}

const MAP_SIZE = 160

/** Mapa esquemático do que a vaga enxerga: posições do render previsto, as suas em destaque. */
function TestMap({
  view,
  controls,
  t,
}: {
  view: PlayerViewState
  controls: SimulatorControls
  t: Translate
}) {
  const entities = view.render?.entities ?? []
  const owners = new Map(
    (view.confirmed?.publicState.entities ?? []).map((entity) => [
      entity.entityId,
      entity.ownerSlot,
    ]),
  )
  const points = entities.map((entity) => ({
    id: entity.entityId,
    x: entity.position[0],
    y: controls.dimension === '3d' ? entity.position[2] : -entity.position[1],
    owner: owners.get(entity.entityId) ?? null,
  }))
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const minX = Math.min(...xs, -1)
  const maxX = Math.max(...xs, 1)
  const minY = Math.min(...ys, -1)
  const maxY = Math.max(...ys, 1)
  const span = Math.max(maxX - minX, maxY - minY) || 1
  const scale = (MAP_SIZE - 24) / span
  const own = points.filter((point) => point.owner === view.slot).length
  return (
    <svg
      role="img"
      aria-label={t('map', { total: points.length, own })}
      viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`}
      className="w-full max-w-[12rem] rounded-xl border-2 border-sz-border bg-sz-bg-soft"
    >
      {points.map((point) => {
        const cx = 12 + (point.x - minX) * scale
        const cy = 12 + (point.y - minY) * scale
        const look = point.owner ? PLAYER_LOOK[point.owner] : null
        return (
          <circle
            key={point.id}
            cx={cx}
            cy={cy}
            r={point.owner === view.slot ? 7 : 4}
            fill={look ? look.fill : 'var(--color-sz-fg-mute)'}
            stroke={point.owner === view.slot ? 'var(--color-sz-fg)' : 'none'}
            strokeWidth={2}
          />
        )
      })}
    </svg>
  )
}

/** O que só esta vaga vê (por exemplo a própria carta), lido do estado privado dela. */
function privateText(view: PlayerViewState, controls: SimulatorControls): string | null {
  const parts: string[] = []
  for (const entity of view.confirmed?.privateState.entities ?? [])
    for (const field of entity.fields) {
      const value = field.value as { kind?: string; id?: number } | number | boolean
      if (typeof value === 'object' && value?.kind === 'choice' && typeof value.id === 'number')
        parts.push(
          controls.choiceLabel(entity.definitionId, field.fieldId, value.id) ?? String(value.id),
        )
    }
  return parts.length ? parts.join(', ') : null
}

export function PlayerWindow({
  slot,
  view,
  controls,
  focused,
  t,
}: {
  slot: PlayerSlot
  view: PlayerViewState | undefined
  controls: SimulatorControls
  focused: boolean
  t: Translate
}) {
  if (!view) return null
  const state = view.confirmed?.publicState
  const mine = privateText(view, controls)
  const last = view.actions.at(-1)
  const status = !state
    ? t('noState')
    : state.finished
      ? state.winner
        ? t('winner', { n: state.winner })
        : t('draw')
      : state.currentPlayer === null
        ? null
        : state.currentPlayer === slot
          ? t('turnYou')
          : t('turnOther', { n: state.currentPlayer })
  return (
    <div
      className="flex flex-col gap-2"
      data-sz-mp-window={slot}
      data-focused={focused ? 'true' : undefined}
    >
      <TestMap view={view} controls={controls} t={t} />
      <span className="text-sm text-sz-fg-soft">{t('tick', { n: view.tick })}</span>
      <div role="status" aria-live="polite" className="flex flex-col gap-0.5 text-sm">
        {view.needsResync ? <span>{t('syncing')}</span> : null}
        {status ? <span className="font-bold">{status}</span> : null}
        {state?.teams[0] ? <span>{t('score', { n: state.teams[0].score })}</span> : null}
        {mine ? (
          <span className="font-bold" data-sz-mp-private={slot}>
            {t('private', { text: mine })}
          </span>
        ) : null}
        {last ? (
          <span className="text-sz-fg-soft">
            {t('lastAction', { action: last.action, state: t(`action.${last.state}`) })}
          </span>
        ) : null}
      </div>
    </div>
  )
}
