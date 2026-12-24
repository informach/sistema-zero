import type { PedidoMural } from '@sistemazero/core/mural/pedidos'
import type { CreationSource } from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import type { CriacaoParaMostrar } from '@/lib/mural-criacoes'

/** O que a página entrega ao Mural e ao Clube do Explorador (24/12/2026). */
export interface ConvivioComum {
  /** A família ligou o falar em vez de escrever. */
  voz: boolean
  /** O que o endereço pede para abrir: um jogo (`?jogo=`) ou uma publicação (`?thread=`). */
  abrir: Readonly<{ jogo?: string; thread?: string }>
}

/** O que só o Mural lê: as criações, os pedidos ao adulto e o caminho para o Clube. */
export interface ConvivioExplorador extends ConvivioComum {
  /** Os jogos do Estúdio guardados na conta (nome e miniatura). */
  criacoes: readonly CriacaoParaMostrar[]
  /** Os pedidos recentes; `null` = não deu para ler agora. */
  pedidos: readonly PedidoMural[] | null
  /** Os pedidos já enviados que a equipe ainda confere (o jogo não aparece no Mural). */
  comAEquipe: readonly string[]
  /** Onde as criações moram (o "Pôr no Mural" baixa o jogo de lá). */
  fonte: CreationSource
  /** O apelido público da criança. */
  autor: string | null
  /** A conta tem o Clube (o caminho para ele aparece no Mural). */
  clube: boolean
}

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i

/** Só ids de verdade saem do endereço. */
export function abrirDoEndereco(params: {
  jogo?: string | string[]
  thread?: string | string[]
}): ConvivioExplorador['abrir'] {
  const id = (valor: string | string[] | undefined) =>
    typeof valor === 'string' && UUID.test(valor) ? valor : undefined
  const jogo = id(params.jogo)
  const thread = id(params.thread)
  return { ...(jogo ? { jogo } : {}), ...(thread ? { thread } : {}) }
}

/** A figura de um recado: a capa do jogo do Mural ou do curso, e o jogo para abrir, se houver. */
export interface FiguraDoRecado {
  capa: string | null
  jogar: string | null
}
