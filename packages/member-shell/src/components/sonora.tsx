'use client'

import type { Arranjo } from '@sistemazero/core/activity-games/sonora'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { useEffect, useState } from 'react'
import type { ExploradorGameProps } from './activity-library/games/explorador/tipos'
import { Editor } from './sonora/editor'

/** Não ler a galeria local antes da hidratação. */
export function SonoraLivre({ faixa, perfil }: { faixa: AgeBand; perfil: string }) {
  const [pronto, mostrar] = useState(false)
  useEffect(() => mostrar(true), [])
  return pronto ? (
    <div className="sonora-limites h-full min-h-0 overflow-auto">
      <Editor band={faixa} perfil={perfil} missao={null} bloqueado={false} onArranjo={null} />
    </div>
  ) : (
    <p role="status">Carregando o Sonora…</p>
  )
}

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
    <div inert={disabled} className="sonora-limites w-full min-w-0">
      <Editor
        band={config.band}
        perfil={null}
        missao={play}
        bloqueado={disabled}
        onArranjo={(arranjo: Arranjo) => onPlay({ ...play, arranjo })}
      />
    </div>
  )
}
