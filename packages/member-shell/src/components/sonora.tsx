'use client'

import type { Arranjo } from '@sistemazero/core/activity-games/sonora'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { useEffect, useState } from 'react'
import type { ExploradorGameProps } from './activity-library/games/explorador/tipos'
import type { Conta } from './sonora/conta'
import { Editor } from './sonora/editor'

/** Não ler a galeria local antes da hidratação. */
export function SonoraLivre({
  faixa,
  perfil,
  conta,
  musica,
}: {
  faixa: AgeBand
  perfil: string
  conta?: Conta
  /** A música escolhida em Criar: abre direto nela. */
  musica?: string
}) {
  const [pronto, mostrar] = useState(false)
  useEffect(() => mostrar(true), [])
  return pronto ? (
    <div className="sonora-limites h-full min-h-0 overflow-auto">
      <Editor
        key={`${perfil}:${faixa}`}
        band={faixa}
        perfil={perfil}
        conta={conta}
        musica={musica}
        missao={null}
        bloqueado={false}
        onArranjo={null}
      />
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
        conta={undefined}
        musica={undefined}
        missao={play}
        bloqueado={disabled}
        onArranjo={(arranjo: Arranjo) => onPlay({ ...play, arranjo })}
      />
    </div>
  )
}
