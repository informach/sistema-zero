'use client'

import { createContext, useContext, useLayoutEffect } from 'react'

/**
 * As perguntas que o jogo pôs no balão: a da segunda parte e a do porquê (que vem por último). O
 * `apoio` é a linha menor, embaixo da pergunta: "Volte a F e J.".
 */
export type PedidosDoJogo = Readonly<{
  parte: string | null
  porque: string | null
  apoio: string | null
}>
export const SEM_PEDIDOS: PedidosDoJogo = { parte: null, porque: null, apoio: null }

/**
 * A pergunta que vale agora, quando a rodada tem mais de uma. O jogo diz qual é e o balão do Zappy
 * a deixa fixa na primeira linha, com o pedido já feito em cima (✓). No desenho ela não se repete.
 * `null` = o jogo está fora do palco (sem balão): quem tem pergunta própria a escreve no desenho.
 */
export const PedidoDaVez = createContext<
  ((qual: keyof PedidosDoJogo, pergunta: string | null) => void) | null
>(null)

/** `null` enquanto vale a pergunta da rodada. Devolve `true` quando o balão mostra a pergunta. */
export function usePedidoDaVez(
  pergunta: string | null,
  qual: keyof PedidosDoJogo = 'parte',
): boolean {
  const dizer = useContext(PedidoDaVez)
  useLayoutEffect(() => {
    if (!dizer || pergunta === null) return
    dizer(qual, pergunta)
    return () => dizer(qual, null)
  }, [dizer, qual, pergunta])
  return dizer !== null
}

/**
 * O que a conferência disse é avanço, não engano: concordou com a fala verdadeira da placa ou abriu
 * o porquê (sem cartão errado).
 */
export function avancouNoExplorador(marks: readonly string[], porqueAberto: boolean): boolean {
  return (
    marks.includes('placa-certa') ||
    (porqueAberto && marks.includes('porque') && !marks.some((mark) => /^porque-\d/.test(mark)))
  )
}

/** As marcas que abrem uma parte da rodada: a parte continua aberta quando a criança pede a dica. */
const ABRE_PARTE: ReadonlySet<string> = new Set(['etapa-2', 'porque'])
export const marcasQueAbrem = (marks: readonly string[]) =>
  marks.filter((mark) => ABRE_PARTE.has(mark))
