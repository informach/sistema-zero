'use client'

import { simLogica, simPlay } from '@sistemazero/core/activity-games/simulador'
import type { ActivityInteractionState } from '@sistemazero/core/activity-interactions'
import { type ComponentProps, lazy } from 'react'
import { rodadaDePratica } from '../simulador/pratica-direta'
import type { ActivityInteractionFields } from './activity-interaction-fields'

const OtherFields = lazy(async () => {
  const [{ ActivityInteractionFields }, { createActivityInteractionState }] = await Promise.all([
    import('./activity-interaction-fields'),
    import('@sistemazero/core/activity-interactions'),
  ])
  return {
    default: (props: DemoProps) => (
      <ActivityInteractionFields
        {...props}
        state={props.state ?? createActivityInteractionState(props.interaction)}
      />
    ),
  }
})
type DemoProps = Omit<Props, 'state'> & { state?: ActivityInteractionState }

type Props = ComponentProps<typeof ActivityInteractionFields>

/** A prévia não precisa baixar o catálogo inteiro de jogos para mostrar uma prática direta. */
export function DemoInteractionFields(props: DemoProps) {
  const { interaction, onChange, disabled, id } = props
  const state = props.state
  if (
    !interaction.figure &&
    interaction.kind === 'faisca_game' &&
    interaction.config.mechanic === 'simulador' &&
    (!state || (state.kind === 'faisca_game' && state.play.mechanic === 'simulador'))
  ) {
    const practice = rodadaDePratica({
      id,
      config: interaction.config,
      play:
        state?.play.mechanic === 'simulador'
          ? state.play
          : simPlay.parse(simLogica.initialPlay(interaction.config)),
      disabled,
      onPlay: (play) =>
        onChange({
          kind: 'faisca_game',
          ...(interaction.config.card ? { choice: null, tested: false } : {}),
          ...state,
          play,
        }),
      onSay: () => undefined,
    })
    if (practice) return <div className="flex min-w-0 flex-col gap-4">{practice}</div>
  }
  return <OtherFields {...props} />
}
