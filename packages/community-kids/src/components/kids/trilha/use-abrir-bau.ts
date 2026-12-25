'use client'

import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useCallback, useEffect, useRef, useState } from 'react'

/** A espera curta não pisca: a janela "Abrindo o baú" só aparece depois disto. */
const ESPERA_CURTA_MS = 400

export interface PremioRecebido {
  readonly xp: number
  readonly coins: number
}

/**
 * Pede ao servidor para abrir um baú. Quem decide é ele: confere tudo de novo e o registro garante um
 * prêmio só (abrir de novo em outra aba devolve zero, e zero não faz festa). Serve ao baú da unidade
 * da trilha e ao do módulo do curso.
 */
export function useAbrirBau(endereco: string, aoAbrir: (premio: PremioRecebido) => void) {
  const [estado, setEstado] = useState<'parado' | 'pedindo' | 'demorando' | 'falhou'>('parado')
  const pedindo = useRef(false)
  const avisar = useRef(aoAbrir)
  avisar.current = aoAbrir
  const vivo = useRef(true)
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
    }
  }, [])

  const abrir = useCallback(async () => {
    if (pedindo.current) return
    pedindo.current = true
    setEstado('pedindo')
    const demora = setTimeout(() => setEstado('demorando'), ESPERA_CURTA_MS)
    try {
      const resposta = await fetch(endereco, { method: 'POST' })
      // Um 200 com corpo ilegível não diz o que a pessoa ganhou: conta como falha.
      const corpo = resposta.ok
        ? ((await resposta.json().catch(() => null)) as {
            xpAwarded?: number
            coinsAwarded?: number
          } | null)
        : null
      if (!vivo.current) return
      setEstado(corpo ? 'parado' : 'falhou')
      if (corpo) avisar.current({ xp: corpo.xpAwarded ?? 0, coins: corpo.coinsAwarded ?? 0 })
    } catch {
      if (vivo.current) setEstado('falhou')
    } finally {
      clearTimeout(demora)
      pedindo.current = false
    }
  }, [endereco])

  return { estado, abrir, esquecerFalha: () => setEstado('parado') }
}
