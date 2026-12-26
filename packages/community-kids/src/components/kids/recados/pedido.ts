import { useRef, useState } from 'react'
import { AJUDA_VAZIA, type AjudaEmTresPartes } from '@/lib/ajuda-em-tres-partes'
import type { ApiError } from '@/lib/api'

/** Um pedido de ajuda que o servidor recebeu. */
export interface PedidoDeAjuda {
  id: string
  title: string
  state: 'route_pending' | 'delivering' | 'delivered' | 'canceled'
  body: string | null
  version: number
}
export type RespostaDoPedido =
  | { state: 'delivered'; requestId: string; conversationId: string }
  | { state: 'route_pending'; requestId: string; version: number }
  | { state: 'canceled'; requestId: string }

/** O que o servidor disse quando recusou; a queda dele vira a frase da tela. */
export function motivoDaFalha(causa: unknown, frase: string): string {
  const erro = causa as Partial<ApiError> | null
  return erro && typeof erro.status === 'number' && erro.status < 500 && erro.message
    ? erro.message
    : frase
}

/** A mesma operação em cada nova tentativa do mesmo texto: o servidor não duplica o envio. */
export function useOperacao() {
  const atual = useRef<{ chave: string; texto: string } | null>(null)
  return {
    chave(texto: string) {
      if (atual.current?.texto !== texto) atual.current = { chave: crypto.randomUUID(), texto }
      return atual.current.chave
    },
    pronta() {
      atual.current = null
    },
  }
}

/** O que a pessoa contou no "Preciso de ajuda". */
export interface Rascunho {
  assunto: string | null
  conto: string
  /** O Inventor conta em três partes. */
  partes: AjudaEmTresPartes
  /** Algum pedaço veio da fala: a equipe fica sabendo. */
  falado: boolean
}
const VAZIO: Rascunho = { assunto: null, conto: '', partes: AJUDA_VAZIA, falado: false }

/** Fica com a página, e não com a janela: fechar sem enviar não apaga o que já foi contado. */
export function useRascunhoDoPedido() {
  const [rascunho, setRascunho] = useState(VAZIO)
  const operacao = useOperacao()
  return {
    rascunho,
    mudar: (parte: Partial<Rascunho>) => setRascunho((antes) => ({ ...antes, ...parte })),
    limpar: () => {
      operacao.pronta()
      setRascunho(VAZIO)
    },
    chave: operacao.chave,
  }
}
export type RascunhoDoPedido = ReturnType<typeof useRascunhoDoPedido>
