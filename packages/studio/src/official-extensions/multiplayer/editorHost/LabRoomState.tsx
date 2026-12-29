/**
 * "O que a sala confirmou" (MP-51): no laboratório da equipe, o estado que a sala local mandou para
 * cada uma das quatro telas, para conferir a partida sem abrir o console: o passo, a vez ou o fim,
 * os valores da sala, o placar das equipes e as metas. Fechado, não desenha nada (as telas mudam a
 * cada passo); aberto, mostra uma linha por tela e publica o mesmo estado em
 * `data-lab-room-state` (JSON), que os e2e dos exemplos de referência leem.
 *
 * Só lê o que a sala já entrega ao painel (`RoomSnapshot`): nada novo atravessa o Worker.
 */
import { type JSX, useState } from 'react'
import { PlayerBadge } from '../simulator/PlayerWindow'
import { simulatorCopy } from '../simulator/panelCopy'
import type { RoomSnapshot } from '../simulator/roomProtocol'
import {
  type LocalActionStatus,
  PLAYER_SLOTS,
  type PlayerSlot,
  type PlayerViewState,
} from '../simulator/types'

const t = simulatorCopy('pt-BR')

type ConfirmedPublicState = NonNullable<PlayerViewState['confirmed']>['publicState']

export interface LabRoomView {
  readonly tick: number
  readonly state: ConfirmedPublicState | null
  /** Os últimos pedidos desta tela e o que a sala respondeu (aceito, recusado e o motivo). */
  readonly actions: readonly {
    readonly action: string
    readonly state: LocalActionStatus['state']
    readonly code: string | null
  }[]
}

/** O estado de cada tela, como o laboratório recebeu da sala (o que os e2e conferem). */
export function labRoomState(snapshot: RoomSnapshot) {
  const views: Partial<Record<PlayerSlot, LabRoomView>> = {}
  for (const slot of PLAYER_SLOTS) {
    const view = snapshot.views[slot]
    if (view)
      views[slot] = {
        tick: view.tick,
        state: view.confirmed?.publicState ?? null,
        actions: view.actions.slice(-3).map(({ action, state, code }) => ({ action, state, code })),
      }
  }
  const { stats } = snapshot
  return {
    tick: stats.tick,
    finished: stats.finished,
    winner: stats.winner,
    failure: stats.failure,
    views,
  }
}

const show = (value: unknown) =>
  typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean'
    ? String(value)
    : JSON.stringify(value)

/** Uma linha para a equipe: passo, vez ou fim, valores, equipes e metas. */
export function labRoomLine(view: LabRoomView): string {
  const { state } = view
  const parts = [t('tick', { n: view.tick })]
  if (!state) return [...parts, t('noState')].join(' · ')
  if (state.finished) parts.push(state.winner ? t('winner', { n: state.winner }) : t('draw'))
  else if (state.currentPlayer !== null) parts.push(t('turnOther', { n: state.currentPlayer }))
  if (state.globals.length)
    parts.push(
      t('lab.room.values', {
        list: state.globals.map((item) => `${item.fieldId} ${show(item.value)}`).join(', '),
      }),
    )
  if (state.teams.length)
    parts.push(
      t('lab.room.teams', {
        list: state.teams.map((item) => `${item.teamId} ${item.score}`).join(', '),
      }),
    )
  if (state.objectives.length)
    parts.push(
      t('lab.room.goals', {
        list: state.objectives
          .map((item) => `${item.objectiveId} ${item.progress}${item.completed ? ' ✓' : ''}`)
          .join(', '),
      }),
    )
  const last = view.actions.at(-1)
  if (last) parts.push(t('lastAction', { action: last.action, state: t(`action.${last.state}`) }))
  return parts.join(' · ')
}

export function LabRoomState({ snapshot }: { snapshot: RoomSnapshot | null }): JSX.Element | null {
  const [open, setOpen] = useState(false)
  // Sem sala (o laboratório parou antes das telas), não há o que mostrar.
  if (!snapshot) return null
  const state = open ? labRoomState(snapshot) : null
  return (
    <details
      className="text-xs"
      data-lab-room=""
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer font-bold">{t('lab.room.title')}</summary>
      {open ? (
        <div className="mt-1 flex flex-col gap-1">
          <p className="m-0 text-sz-fg-soft">{t('lab.room.intro')}</p>
          {state ? (
            <ul
              className="m-0 flex list-none flex-col gap-1 p-0"
              data-lab-room-state={JSON.stringify(state)}
            >
              {PLAYER_SLOTS.map((slot) => {
                const view = state.views[slot]
                return (
                  <li key={slot} className="flex flex-wrap items-center gap-1">
                    <PlayerBadge slot={slot} t={t} />
                    <span>{view ? labRoomLine(view) : t('noState')}</span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="m-0">{t('noState')}</p>
          )}
        </div>
      ) : null}
    </details>
  )
}
