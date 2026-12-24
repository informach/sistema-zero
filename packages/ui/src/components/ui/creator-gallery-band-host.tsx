'use client'

import { createContext, type ReactNode, useContext } from 'react'

/**
 * O que o Kids oferece às galerias do Explorador (24/12/2026): o "Ouvir" com a voz do Zappy, o
 * falar (só com a permissão da família) e os caminhos que são da plataforma. Módulo leve de
 * propósito: o member-shell o importa na hora, e as galerias chegam sob demanda.
 */
export interface ExploradorOuvirProps {
  textos: readonly string[]
  rotulo?: string
  /** Texto que a criança escreveu: só a voz do aparelho, nunca o serviço de voz. */
  textoLivre?: boolean
  compacto?: boolean
  className?: string
}

/** Sem o host (playground, testes), tudo funciona sem a parte dele. */
export interface ExploradorHost {
  ouvir?: (props: ExploradorOuvirProps) => ReactNode
  falar?: ((props: { rotulo: string; onTexto: (texto: string) => void }) => ReactNode) | null
  /** "Mostrar no Mural": a página que faz o pedido ao adulto. */
  mural?: { href: string } | null
  /** Os cursos, de onde vêm os blocos que ainda não abriram. */
  cursos?: { href: string } | null
  /** Onde a equipe responde ("Ver a conversa"). */
  recados?: { href: string } | null
  /** O endereço do Pinta, quando a criança abre o Pinta. */
  pinta?: { href: string } | null
}

const HostContext = createContext<ExploradorHost>({})
export const ExploradorHostProvider = HostContext.Provider
export const useExploradorHost = () => useContext(HostContext)
