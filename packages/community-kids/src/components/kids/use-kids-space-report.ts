'use client'

import { useCallback, useRef, useState } from 'react'
import { apiSend } from '@/lib/api'
import type { AlvoNoHub, EstadoDoEspaco } from './convivio/tipos'

type Alvo = { target: AlvoNoHub; id: string; operationId: string }

/**
 * "Algo me incomodou": o relato vai para a equipe de proteção. O motivo chega pronto da janela, e o
 * "Obrigado por avisar" e a falha aparecem nela mesma. Uma nova tentativa é o MESMO relato
 * (`operationId` e motivo), para a equipe não receber dois.
 */
export function useKidsSpaceReport(): {
  onReport: EstadoDoEspaco['discussion']['onReport']
  report: EstadoDoEspaco['report']
} {
  const [alvo, setAlvo] = useState<Alvo | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [foi, setFoi] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const enviado = useRef<{ operationId: string; reason: string } | null>(null)

  const onReport = useCallback((target: AlvoNoHub, id: string) => {
    enviado.current = null
    setFoi(false)
    setFalhou(false)
    setAlvo({ target, id, operationId: crypto.randomUUID() })
  }, [])

  async function enviar(motivo: string) {
    const reason = motivo.trim()
    if (!alvo || ocupado || !reason) return
    const relato = enviado.current ?? { operationId: alvo.operationId, reason }
    enviado.current = relato
    setOcupado(true)
    setFalhou(false)
    try {
      await apiSend(`/api/hub/${alvo.target}/${encodeURIComponent(alvo.id)}/report`, 'POST', relato)
      setFoi(true)
    } catch {
      setFalhou(true)
    } finally {
      setOcupado(false)
    }
  }

  return {
    onReport,
    report: {
      aberto: alvo !== null,
      travado: enviado.current !== null,
      ocupado,
      foi,
      falhou,
      onFechar: () => {
        if (!ocupado) setAlvo(null)
      },
      onEnviar: (motivo) => void enviar(motivo),
    },
  }
}
