'use client'

import { type ComponentType, createContext, type ReactNode, useContext } from 'react'

/**
 * Os estados de espera e de falha no jeito da faixa (proposta "Estados da Faísca: carregando,
 * falha e vazio", 16/12/2026). O member-shell não conhece as faixas nem as peças da Faísca (elas
 * moram no Kids): quem hospeda dá as peças por este contexto, e cada uma decide pela faixa da tela
 * se desenha o jeito dela ou o `padrao` que o member-shell já tinha. Sem o contexto (o Família, o
 * Escola, os testes), o `padrao` de sempre.
 */
export type FerramentaDoEstado = 'pinta' | 'molda' | 'cenarios' | 'pensa' | 'estudio' | 'jogo'

export type EsperaDaFaixaProps = Readonly<{
  /** De quem é a espera: a figura, a cor e a frase ("Abrindo o Pinta"). */
  ferramenta?: FerramentaDoEstado
  /** A espera de sempre, para as outras faixas. */
  padrao: ReactNode
  /** O Zappy falando no lugar da figura da ferramenta (a aula e os jogos). */
  zappy?: boolean
}>

export type NaoAbriuDaFaixaProps = Readonly<{
  ferramenta?: FerramentaDoEstado
  /** A frase grande. Sem ela, a da ferramenta ("O Pinta não abriu"). */
  titulo?: string
  /** O que continua guardado. Sem ela, a da ferramenta. */
  detalhe?: string
  tentarDeNovo: () => void
  padrao: ReactNode
}>

/**
 * O selo de salvar do bloco da aula (parte 2 dos estados, 16/12/2026). `estado` já resolve o que a
 * pílula de sempre diria: guardando, guardado, guardado neste aparelho (sem internet ou na pausa da
 * virada), não guardou e a página que precisa atualizar.
 */
export type EstadoDoSelo = 'guardando' | 'guardado' | 'aqui' | 'nao-guardou' | 'atualizar'

export type SeloDeSalvarDaFaixaProps = Readonly<{
  estado: EstadoDoSelo
  /** De quem é o trabalho: a frase do que continua na tela ("O desenho está aqui na tela."). */
  ferramenta?: 'studio' | 'pinta' | 'molda' | 'pensa'
  /** Guardar de novo (`nao-guardou`). Sem ele, a peça não oferece o botão. */
  tentarDeNovo?: () => Promise<void> | void
  /** Atualizar a página (`atualizar`), o mesmo da pílula de sempre. */
  atualizar?: () => Promise<void> | void
  padrao: ReactNode
}>

export type EstadosDaFaixa = Readonly<{
  Espera: ComponentType<EsperaDaFaixaProps>
  NaoAbriu: ComponentType<NaoAbriuDaFaixaProps>
  /** Opcional: sem ele, a pílula de sempre em todas as faixas. */
  Selo?: ComponentType<SeloDeSalvarDaFaixaProps>
}>

const Contexto = createContext<EstadosDaFaixa | null>(null)

export function EstadosDaFaixaProvider({
  estados,
  children,
}: {
  estados: EstadosDaFaixa
  children: ReactNode
}) {
  return <Contexto.Provider value={estados}>{children}</Contexto.Provider>
}

/** A espera de um editor ou de um jogo: a peça da faixa ou o `padrao`. */
export function EsperaDaFaixa(props: EsperaDaFaixaProps) {
  const estados = useContext(Contexto)
  return estados ? <estados.Espera {...props} /> : props.padrao
}

/** Um editor ou um pedaço de aula que não abriu: a peça da faixa ou o `padrao`. */
export function NaoAbriuDaFaixa(props: NaoAbriuDaFaixaProps) {
  const estados = useContext(Contexto)
  return estados ? <estados.NaoAbriu {...props} /> : props.padrao
}

/** O selo de salvar do bloco da aula: a peça da faixa ou o `padrao` (a pílula de sempre). */
export function SeloDeSalvarDaFaixa(props: SeloDeSalvarDaFaixaProps) {
  const estados = useContext(Contexto)
  return estados?.Selo ? <estados.Selo {...props} /> : props.padrao
}
