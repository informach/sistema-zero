'use client'

import {
  type ActivityInteractionState,
  createActivityInteractionState,
} from '@sistemazero/core/activity-interactions'
import { type ComponentProps, lazy, Suspense } from 'react'
import { rodadaDePratica } from '../simulador/pratica-direta'
import type { ActivityInteractionFields } from './activity-interaction-fields'

const OtherFields = lazy(async () => ({
  default: (await import('./activity-interaction-fields')).ActivityInteractionFields,
}))

type Props = ComponentProps<typeof ActivityInteractionFields>

/** A prévia não precisa baixar o catálogo inteiro de jogos para mostrar uma prática direta. */
export function DemoInteractionFields(
  props: Omit<Props, 'state'> & { state?: ActivityInteractionState },
) {
  const { interaction, onChange, disabled, id } = props
  const state = props.state ?? createActivityInteractionState(interaction)
  if (
    !interaction.figure &&
    interaction.kind === 'faisca_game' &&
    interaction.config.mechanic === 'simulador' &&
    state.kind === 'faisca_game' &&
    state.play.mechanic === 'simulador'
  ) {
    const practice = rodadaDePratica({
      id,
      config: interaction.config,
      play: state.play,
      disabled,
      onPlay: (play) => onChange({ ...state, play }),
      onSay: () => undefined,
    })
    if (practice) return <div className="flex min-w-0 flex-col gap-4">{practice}</div>
  }
  return (
    <Suspense fallback={<p role="status">Abrindo a atividade...</p>}>
      <OtherFields {...props} state={state} />
    </Suspense>
  )
}
