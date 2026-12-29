'use client'

import { useRef, useState } from 'react'
import { Mesa } from './mesa'
import { useSom } from './tempo'

/** Dentro da aula e das bibliotecas: uma música só, que pertence à atividade. */
export function EditorDaAtividade({ band, missao, bloqueado, onArranjo }) {
  const som = useSom()
  const [p, guardar] = useState(() => ({ ...missao.arranjo, band, id: missao.id, nome: 'Sonora' }))
  const atual = useRef(p)
  return (
    <Mesa
      {...som}
      p={p}
      atual={atual}
      faixa={band}
      bloqueado={bloqueado}
      livre={null}
      aoMudar={(obj) => {
        const { id: _id, band: _band, nome: _nome, ...arranjo } = obj
        atual.current = obj
        guardar(obj)
        onArranjo(arranjo)
      }}
    />
  )
}
