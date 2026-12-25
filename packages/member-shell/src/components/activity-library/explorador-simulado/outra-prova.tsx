'use client'

import { useEffect, useRef, useState } from 'react'
import { ActivityRequestError } from '../activity-player-api'

/** Um botão que a casca desenha com as peças dela. */
export type AcaoDaProva = Readonly<{ rotulo: string; onClick: () => void; disabled?: boolean }>

/** Se há outra prova para fazer (`null`: não há) e o que o botão faz para abri-la. */
export type AcharOutraProva = () => Promise<(() => Promise<void>) | null>

/**
 * O "Fazer outra prova" do resultado. A busca sai uma vez, com a prova já entregue. Sem outra prova
 * (ou sem rede para saber), o botão não aparece e o resultado segue igual.
 */
export function useOutraProva(entregue: boolean, achar?: AcharOutraProva) {
  const [abrir, setAbrir] = useState<(() => Promise<void>) | null>(null)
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
      (acao) => {
        if (montado.current) setAbrir(() => acao)
      },
      () => {},
    )
  }, [entregue, achar])

  async function fazer() {
    if (!abrir || abrindo) return
    setAbrindo(true)
    setErro(null)
    try {
      // Abriu: o botão fica preso até a tela da outra prova chegar.
      await abrir()
    } catch (cause) {
      if (!montado.current) return
      setAbrindo(false)
      setErro(
        cause instanceof ActivityRequestError
          ? cause.message
          : 'Não deu para abrir a outra prova agora. Tente de novo.',
      )
    }
  }
  const acao: AcaoDaProva | null = abrir
    ? {
        rotulo: abrindo ? 'Abrindo…' : 'Fazer outra prova',
        onClick: () => void fazer(),
        disabled: abrindo,
      }
    : null
  return { acao, erro }
}
