'use client'

import { type ComponentType, createContext, type ReactNode, useContext } from 'react'
import { EsperaSimples, type RetomarAulaProps, RetomarAulaSobria } from './cartao-de-espera'

/**
 * Os estados de espera e de falha no jeito da faixa (proposta "Estados da Faísca: carregando,
 * falha e vazio", 16/12/2026). O member-shell não conhece as faixas nem as peças da Faísca (elas
 * moram no Kids): quem hospeda dá as peças por este contexto, e cada uma decide pela faixa da tela
 * se desenha o jeito dela ou o `padrao` que o member-shell já tinha. Sem o contexto (o Família, o
 * Escola, os testes), o `padrao` de sempre.
 */
export type FerramentaDoEstado =
  | 'pinta'
  | 'molda'
  | 'cenarios'
  | 'pensa'
  | 'estudio'
  | 'sonora'
  | 'jogo'

/** Tudo o que a plataforma espera: as ferramentas e os outros momentos (24/12/2026). */
export type MomentoDaEspera =
  | FerramentaDoEstado
  | 'atividade'
  | 'mapa'
  | 'livro'
  | 'personagem'
  | 'quarto'
  | 'oficina'
  | 'pecas'
  | 'confere'

/** A frase de cada espera, sem reticências: a mesma em todas as faixas. */
export const FRASE_DA_ESPERA: Readonly<Record<MomentoDaEspera, string>> = {
  pinta: 'Abrindo o Pinta',
  molda: 'Abrindo o Molda',
  cenarios: 'Abrindo os cenários',
  pensa: 'Abrindo o Pensa',
  estudio: 'Abrindo o Estúdio',
  sonora: 'Abrindo o Sonora',
  jogo: 'Abrindo o jogo',
  atividade: 'Abrindo a atividade',
  mapa: 'Abrindo o mapa',
  livro: 'Abrindo o livro',
  personagem: 'Chamando o seu personagem',
  quarto: 'Arrumando o seu quarto',
  oficina: 'Abrindo o seu encontro',
  pecas: 'Preparando as peças',
  confere: 'Estou conferindo o seu jogo',
}

export type EsperaDaFaixaProps = Readonly<{
  /** De quem é a espera: a cena, a cor e a frase ("Abrindo o Pinta"). */
  ferramenta?: MomentoDaEspera
  /** No lugar da frase do momento. ⚠️ Só texto fixo da plataforma: ela vai ao serviço de voz. */
  frase?: string
  /**
   * Onde a espera aparece: a `tela` (o cartão com a cena), a `parte` (o miolo de um bloco, com a
   * cena mais baixa e sem cartão) ou a `linha` (a frase e os pontinhos, ao lado do que já está ali).
   */
  lugar?: 'tela' | 'parte' | 'linha'
  /** A ferramenta ocupa a rota inteira, com a navegação da galeria. */
  galeria?: boolean
  /** Ao carregar o editor a partir de um projeto já lido. O nome é só visual. */
  projeto?: { nome: string; voltar: () => void }
  /** A capa do jogo, quando a tela já a tem. */
  capa?: string | null
  /** A espera fora do Kids. Sem ela, a frase e os pontinhos. */
  padrao?: ReactNode
}>

export type NaoAbriuDaFaixaProps = Readonly<{
  /** Quando a falha da Faísca ocupa uma janela, fechar volta ao ponto de partida. */
  aoFecharJanela?: () => void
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
  /** A retomada da aula. Opcional: sem ela, o cartão sóbrio (o Família e a Escola). */
  Retomar?: ComponentType<RetomarAulaProps>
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

/** A espera de um editor, de um jogo ou de um pedaço da tela: a peça da faixa ou o `padrao`. */
export function EsperaDaFaixa(props: EsperaDaFaixaProps) {
  const estados = useContext(Contexto)
  if (estados) return <estados.Espera {...props} />
  // `null` é escolha de quem chama (nada fora do Kids); sem dizer nada, a frase e os pontinhos.
  if (props.padrao !== undefined) return props.padrao
  return <EsperaSimples frase={props.frase ?? FRASE_DA_ESPERA[props.ferramenta ?? 'jogo']} />
}

/** A aula lendo de onde a pessoa parou (e a falha): a peça da faixa ou o cartão sóbrio. */
export function RetomarAula(props: RetomarAulaProps) {
  const estados = useContext(Contexto)
  return estados?.Retomar ? <estados.Retomar {...props} /> : <RetomarAulaSobria {...props} />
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
