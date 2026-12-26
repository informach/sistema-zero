'use client'

import { ArrowLeft } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Espera } from '../avisos'
import { Botao } from '../botao'
import { useChamarAdulto, ZappyDaCasa } from '../contexto'
import type { CorDeFuncao } from '../regua'

const DEMORA_MS = 8000

/**
 * Cobre a tela enquanto uma criação abre ou é copiada, com a figura dela. Depois de 8 segundos entram
 * "Tentar de novo" e uma saída.
 */
export function EsperaCheia({
  titulo,
  cor,
  figura,
  aoTentar,
  aoVoltar,
}: {
  titulo: string
  cor: CorDeFuncao
  figura?: ReactNode
  aoTentar?: () => void
  aoVoltar?: () => void
}) {
  const [demora, setDemora] = useState(false)
  const chamarAdulto = useChamarAdulto()
  useEffect(() => {
    const relogio = setTimeout(() => setDemora(true), DEMORA_MS)
    return () => clearTimeout(relogio)
  }, [])
  if (typeof document === 'undefined') return null
  const demorou = demora && (aoTentar || aoVoltar)
  return createPortal(
    <div className="kz-espera-cheia">
      <Espera
        titulo={demorou ? 'Está demorando um pouco' : titulo}
        zappy={<ZappyDaCasa jeito="thinking" />}
        figura={figura}
        cor={cor}
        acoes={
          demorou ? (
            <>
              {aoTentar ? (
                <Botao papel="denovo" onClick={aoTentar}>
                  Tentar de novo
                </Botao>
              ) : null}
              {aoVoltar ? (
                <Botao papel="outro" icone={ArrowLeft} onClick={aoVoltar}>
                  Voltar
                </Botao>
              ) : (
                chamarAdulto?.({})
              )}
            </>
          ) : undefined
        }
      />
    </div>,
    document.body,
  )
}
