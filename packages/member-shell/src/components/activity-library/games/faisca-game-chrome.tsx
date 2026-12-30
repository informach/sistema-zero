'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import {
  cenaDecisao,
  type FaiscaGameConfigOf,
  type FaiscaGamePlayOf,
} from '@sistemazero/core/activity-games'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { desde, FamiliaDaCasa, usePecasDoKids } from '@sistemazero/ui/kids'
import {
  type ApoioDoJogo,
  BarraDoJogo,
  type LugarDoPalco,
  ParaOAdulto,
  Rodadas,
} from '@sistemazero/ui/kids/jogo'
import { ArrowLeft, ArrowRight, DoorOpen, Eye, Map as Mapa, Play, Star } from 'lucide-react'
import type { ReactNode } from 'react'
import { Botao, Estrelas, Janela, useChamarAdulto, Voltar } from '../../kids'
import { falaDaRodada } from './faisca-fala'
import type { TelaDoPlayer } from './tela-do-jogo'

/**
 * O que o Kids dá à tela de um jogo das bibliotecas: a placa, a saída, o texto do adulto e o fim. O
 * player cuida das rodadas, da pausa e da conclusão.
 */
export type FaiscaGameChrome = Readonly<{
  /** Na Faísca as novidades da rodada chegam em janela; nas outras faixas, no balão. */
  faixa: AgeBand | null
  placa: ReactNode
  /**
   * O desafio final da Faísca: as partes são histórias, com número em vez de estrela. O acerto fica
   * no balão e a "Próxima história", no pé, sem janela no meio.
   */
  desafio?: boolean
  /** O desenho atrás das peças. */
  lugar?: LugarDoPalco
  /** O nome do voltar ("Voltar ao mapa"). */
  exitLabel: string
  onExit: () => void
  /** "Para o adulto", com o andamento das rodadas. */
  adult: (progress: Readonly<{ done: number; total: number }>) => ReactNode
  /** O "Ver como" de uma rodada. */
  exemplo?: TelaDoPlayer['exemplo']
  /**
   * A tela de fim, com a tentativa concluída. `playAgain` recomeça do zero e volta direto à
   * rodada 1 (uma tentativa nova, sem passar pela abertura).
   */
  finish: (
    view: ActivityPlayerView,
    actions: Readonly<{
      acabouDeJogar: boolean
      playAgain: () => void
      busy: boolean
      error: string | null
    }>,
  ) => ReactNode
}>

/** A barra do jogo aberto: sair, a placa, as estrelas das rodadas e "Para o adulto". */
export function BarraDaPartida({
  game,
  rodadas,
  agora,
  abrir,
  desligada,
  onSair,
  onAdulto,
  apoio,
}: Readonly<{
  game: FaiscaGameChrome
  /** Uma por rodada: já ganhou a estrela? */
  rodadas: readonly boolean[]
  agora: number
  abrir: (rodada: number) => void
  /** Com uma jogada por conferir, a rodada não troca. */
  desligada: boolean
  onSair: () => void
  onAdulto: () => void
  apoio?: ApoioDoJogo
}>) {
  return (
    <BarraDoJogo
      voltar={<Voltar como="button" rotulo={game.exitLabel} onClick={onSair} />}
      placa={game.placa}
      rodadas={
        <Rodadas
          feitas={rodadas}
          agora={agora}
          historias={game.desafio}
          abrir={(rodada) => ({ onClick: () => abrir(rodada), disabled: desligada })}
        />
      }
      apoio={apoio}
    >
      <ParaOAdulto onClick={onAdulto} />
    </BarraDoJogo>
  )
}

/** O botão que leva adiante, no pé e na janela da rodada ganha. */
export const nomeDoAdiante = (ultima: boolean, desafio = false) =>
  desafio
    ? ultima
      ? 'Terminar'
      : 'Próxima história'
    : ultima
      ? 'Ver as estrelas'
      : 'Próxima rodada'

/** Na Faísca, cada rodada ganha para um instante: a estrela, o que o Zappy disse e o próximo passo. */
export function RodadaGanha({
  decisao,
  feitas,
  total,
  ocupado,
  fala,
  onProxima,
  onFechar,
}: Readonly<{
  /** Nas decisões, a rodada lembra a pergunta, a ideia de antes e a resposta. */
  decisao?: { config: FaiscaGameConfigOf<'decisoes'>; play: FaiscaGamePlayOf<'decisoes'> }
  feitas: number
  total: number
  ocupado: boolean
  /** O que o Zappy disse no acerto ("Isso! Três e mais dois: cinco sapos."). */
  fala?: string | null
  onProxima: () => void
  onFechar: () => void
}>) {
  const ultima = feitas === total
  const titulo = ultima ? 'Você ganhou a última estrela!' : 'Você ganhou uma estrela!'
  const frase = falaDaRodada(fala?.trim() ?? '')
  const resposta = decisao?.play.answer ?? null
  const conta = decisao && resposta !== null ? { ...cenaDecisao(decisao.config), resposta } : null
  const ideia = decisao?.play.prediction ?? null
  const convite = 'Como você descobriu? Pode mostrar com o dedo.'
  return (
    <Janela
      semX
      pose="celebrating"
      titulo={titulo}
      frase={frase || undefined}
      ouvir={[titulo, ...(frase ? [frase] : []), ...(conta ? [convite] : [])]}
      onFechar={onFechar}
      acoes={
        <>
          <Botao
            papel="seguir"
            icone={ultima ? Star : ArrowRight}
            iconeNoFim={!ultima}
            ocupado={ocupado && 'Guardando'}
            onClick={onProxima}
          >
            {nomeDoAdiante(ultima)}
          </Botao>
          {conta ? (
            <Botao papel="outro" icone={Eye} disabled={ocupado} onClick={onFechar}>
              Ver minha jogada
            </Botao>
          ) : null}
        </>
      }
    >
      <Estrelas acesas={feitas} total={total} lado="var(--fx-toque-g)" />
      {conta ? (
        <>
          <p>
            {conta.question} <b>{conta.options[conta.resposta]}</b>
          </p>
          {ideia !== null ? (
            <p className="kz-apoio">Sua ideia era: {conta.options[ideia]}</p>
          ) : null}
          <p>{convite}</p>
        </>
      ) : null}
    </Janela>
  )
}

/** O Voltar no meio do jogo: ele fica guardado. */
export function SairDoJogo({
  frase,
  ocupado,
  onFicar,
  onSair,
}: Readonly<{ frase: string; ocupado: boolean; onFicar: () => void; onSair: () => void }>) {
  return (
    <Janela
      pose="thinking"
      titulo="Quer parar agora?"
      frase={frase}
      ouvir={['Quer parar agora?', frase]}
      presa={ocupado}
      onFechar={onFicar}
      acoes={(fechar) => (
        <>
          <Botao papel="seguir" icone={Play} disabled={ocupado} onClick={fechar}>
            Continuar jogando
          </Botao>
          <Botao papel="outro" icone={DoorOpen} ocupado={ocupado && 'Guardando'} onClick={onSair}>
            Parar
          </Botao>
        </>
      )}
    />
  )
}

/* A mesma ficha acompanha a abertura, as rodadas e o fim da partida. */
export function AdultoDoJogo({
  children,
  onFechar,
  faixa,
}: Readonly<{ children: ReactNode; onFechar: () => void; faixa: AgeBand | null }>) {
  const central = usePecasDoKids() && faixa === 'faisca'
  return (
    <Janela
      largura={central ? 'larga' : 'gaveta'}
      simbolo={<FamiliaDaCasa cena="rosto-helena" />}
      titulo="Para o adulto"
      ouvir={null}
      onFechar={onFechar}
      acoes={(fechar) => (
        <Botao papel="outro" icone={ArrowLeft} onClick={fechar}>
          Voltar ao jogo
        </Botao>
      )}
    >
      {children}
    </Janela>
  )
}

/** Só oferece ficar aqui quando a rodada ainda tem um rascunho local recuperável. */
export function ConflitoDoJogo({
  faixa,
  ocupado,
  onSeguir,
  onFicar,
}: Readonly<{
  faixa: AgeBand | null | undefined
  ocupado: boolean
  onSeguir: () => void
  onFicar?: () => void
}>) {
  const titulo =
    faixa && desde(faixa, 'arquiteto')
      ? 'Este jogo avançou em outro aparelho'
      : 'Você jogou em outro lugar'
  const frase =
    faixa === 'faisca'
      ? 'Vamos seguir de onde parou lá?'
      : 'O que você fez lá está guardado. Vamos seguir de lá?'
  return (
    <Janela
      semX
      soPede
      pose="happy"
      titulo={titulo}
      frase={frase}
      ouvir={[`${titulo}.`, frase]}
      onFechar={() => {}}
      acoes={
        <>
          <Botao
            papel="seguir"
            icone={ArrowRight}
            ocupado={ocupado && 'Abrindo'}
            onClick={onSeguir}
          >
            Seguir de lá
          </Botao>
          {faixa === 'faisca' && onFicar ? (
            <Botao papel="outro" disabled={ocupado} onClick={onFicar}>
              Ficar aqui
            </Botao>
          ) : null}
        </>
      }
    />
  )
}

type Aviso = Readonly<{
  titulo: string
  frase: string
  pose?: 'thinking' | 'sleeping' | 'happy'
  /** A versão nova e a pausa não têm X: há uma decisão a tomar. */
  semX?: boolean
}>

const AVISOS = {
  descansando: {
    titulo: 'O jogo está descansando',
    frase: 'O que você já fez está guardado.',
    pose: 'sleeping',
    semX: true,
  },
  novidade: {
    titulo: 'Este jogo ganhou novidade!',
    frase: 'Termine este. O novo espera no mapa.',
    pose: 'happy',
    semX: true,
  },
  semInternet: {
    titulo: 'A internet sumiu',
    frase: 'Sua resposta está guardada aqui.',
  },
  naoGuardou: {
    titulo: 'Ainda não guardei a estrela',
    frase: 'Ela não some. Vamos tentar de novo?',
  },
} as const satisfies Record<string, Aviso>

/** Um aviso do jogo em janela, com as frases de sempre. As ações são de quem chama. */
export function AvisoDoJogo({
  qual,
  acoes,
  onFechar,
}: Readonly<{ qual: keyof typeof AVISOS; acoes: ReactNode; onFechar?: () => void }>) {
  const { titulo, frase, pose = 'thinking', semX = false }: Aviso = AVISOS[qual]
  return (
    <Janela
      pose={pose}
      titulo={titulo}
      frase={frase}
      ouvir={[`${titulo}.`, frase]}
      semX={semX}
      soPede={semX}
      onFechar={() => onFechar?.()}
      acoes={acoes}
    />
  )
}

export const IrParaOMapa = ({
  game,
  nome = 'Ir para o mapa',
}: Readonly<{ game: Pick<FaiscaGameChrome, 'onExit'>; nome?: string }>) => (
  <Botao papel="outro" icone={Mapa} onClick={game.onExit}>
    {nome}
  </Botao>
)

/** "Chamar um adulto" só existe onde a plataforma o oferece (Faísca e Explorador). */
export const ComUmAdulto = () => useChamarAdulto()?.({}) ?? null
