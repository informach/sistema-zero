'use client'

import { useEffect, useRef } from 'react'
import { mostrarBalao } from './balao-a-vista'

/** Ao lado do `Balao` do jogo: a cada resposta nova, traz o balão de volta à vista. */
export function RespostaAVista({ texto }: { texto: string | null }) {
  const aqui = useRef<HTMLSpanElement>(null)
  const anterior = useRef(texto)
  useEffect(() => {
    if (texto === anterior.current) return
    anterior.current = texto
    const jogo = aqui.current?.closest('.kz-jogo')
    if (texto && jogo) mostrarBalao(jogo)
  }, [texto])
  return <span ref={aqui} hidden />
}
