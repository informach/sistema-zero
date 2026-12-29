'use client'

import type { Arranjo } from '@sistemazero/core/activity-games/sonora'
import type { ExploradorGameProps } from './activity-library/games/explorador/tipos'
import { EditorDaAtividade } from './sonora/atividade'

/** A jogada pertence ao momento da aula ou da biblioteca, nunca à galeria livre. */
export default function SonoraNaAtividade({
  config,
  play,
  onPlay,
  disabled,
  mode,
}: ExploradorGameProps<'sonora'>) {
  if (mode === 'still') return <span>Sonora</span>
  return (
    <div inert={disabled} className="w-full min-w-0">
      <EditorDaAtividade
        band={config.band}
        missao={play}
        bloqueado={disabled}
        onArranjo={(arranjo: Arranjo) => onPlay({ ...play, arranjo })}
      />
    </div>
  )
}
