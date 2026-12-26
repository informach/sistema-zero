'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PremioDoBau } from '../moldura/janelas-do-bau'
import { useReducedMotion } from '../room/use-reduced-motion'
import { useAbrirBau } from './use-abrir-bau'

/**
 * Abrir um baú, do toque ao prêmio: pede ao servidor, espera a tampa abrir (`concluir`, chamado pela
 * arte) e só então mostra o prêmio.
 */
export function useBau(endereco: string) {
  const router = useRouter()
  const semMovimento = useReducedMotion()
  const recebido = useRef<PremioDoBau | null>(null)
  const [abrindo, setAbrindo] = useState(false)
  const [aberto, setAberto] = useState(false)
  const [premio, setPremio] = useState<PremioDoBau | null>(null)

  const concluir = useCallback(() => {
    const ganhou = recebido.current
    if (!ganhou) return
    recebido.current = null
    setAbrindo(false)
    setAberto(true)
    // Zero: outra aba já tinha aberto. O baú fica aberto, sem festa, porque nada entrou agora.
    if (ganhou.xp > 0 || ganhou.coins > 0) setPremio(ganhou)
    // O XP muda o foguinho, o nível e a liga no alto da página.
    router.refresh()
  }, [router])

  const pedido = useAbrirBau(endereco, (ganhou) => {
    recebido.current = ganhou
    if (semMovimento) concluir()
    else setAbrindo(true)
  })

  // "Menos movimento" ligado no meio da abertura: o fim da animação não chegaria mais.
  useEffect(() => {
    if (abrindo && semMovimento) concluir()
  }, [abrindo, semMovimento, concluir])

  const pedindo = pedido.estado === 'pedindo' || pedido.estado === 'demorando'
  return {
    /** Foi aberto agora, nesta tela. */
    aberto,
    abrindo,
    ocupado: pedindo || abrindo,
    demorando: pedido.estado === 'demorando',
    falhou: pedido.estado === 'falhou',
    premio,
    abrir: () => void pedido.abrir(),
    concluir,
    guardarPremio: () => setPremio(null),
    esquecerFalha: pedido.esquecerFalha,
  }
}
