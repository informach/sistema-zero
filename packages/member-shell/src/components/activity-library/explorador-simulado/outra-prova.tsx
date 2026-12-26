'use client'

import { useEffect, useRef, useState } from 'react'
import { ActivityRequestError } from '../activity-player-api'
import type { OutraProva } from '../outra-prova'

/** Um botão que a casca desenha com as peças dela. */
export type AcaoDaProva = Readonly<{ rotulo: string; onClick: () => void; disabled?: boolean }>

/** Se dá para fazer mais uma prova (`null`: não dá) e o que o botão diz e faz. */
export type AcharOutraProva = () => Promise<OutraProva | null>

/**
 * O "Fazer de novo" ou "Fazer outra prova" do resultado. A busca sai uma vez, com a prova já
 * entregue. Se não dá para começar (ou sem rede para saber), o botão não aparece e o resultado
 * segue igual.
 */
export function useOutraProva(entregue: boolean, achar?: AcharOutraProva) {
  const [outra, setOutra] = useState<OutraProva | null>(null)
  const [abrindo, setAbrindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const pediu = useRef(false)
  const montado = useRef(true)
  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
    }
  }, [])
  useEffect(() => {
    if (!entregue || !achar || pediu.current) return
    pediu.current = true
    achar().then(
      (achada) => {
        if (montado.current) setOutra(achada)
      },
      () => {},
    )
  }, [entregue, achar])

  async function fazer() {
    if (!outra || abrindo) return
    setAbrindo(true)
    setErro(null)
    try {
      // Abriu: o botão fica preso até a tela da outra prova chegar.
      await outra.abrir()
    } catch (cause) {
      if (!montado.current) return
      setAbrindo(false)
      setErro(
        cause instanceof ActivityRequestError
          ? cause.message
          : 'Não deu para abrir a prova agora. Tente de novo.',
      )
    }
  }
  const acao: AcaoDaProva | null = outra
    ? {
        rotulo: abrindo ? 'Abrindo…' : outra.rotulo,
        onClick: () => void fazer(),
        disabled: abrindo,
      }
    : null
  return { acao, erro }
}
