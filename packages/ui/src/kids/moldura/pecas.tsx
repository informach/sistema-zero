import type { ReactNode } from 'react'
import { AvisoCurto, Recado } from '../avisos'
import { Placa } from '../biblioteca'
import { Balao } from '../fala'
import { AberturaDoJogo, NomesDasRodadas, Telinha } from '../jogo/abertura'
import { FimDoJogo } from '../jogo/fim'
import type { LugarDoPalco } from '../jogo/fundos'
import { Alternativas } from '../jogo/prova'
import {
  type ApoioDoJogo,
  BarraDoJogo,
  LugarDoJogo,
  Palco,
  ParaOAdulto,
  PeDoJogo,
  Rodadas,
  TelaDoJogo,
} from '../jogo/tela'
import { type EstadoDoOuvir, Ouvir } from '../ouvir'
import { Voltar } from '../quadrado'
import type { CorDeFuncao } from '../regua'
import { type BotaoDoJogo, Cru, type DesenhoDoJogo, desenho, type Liga, UmBotao } from './botao'
import { type Bloco, Conteudo } from './conteudo'
import { emTexto } from './em-texto'

const MATERIA = {
  matematica: ['Matemática', 'azul'],
  financas: ['Educação financeira', 'verde'],
  computacao: ['Computação', 'roxo'],
} as const satisfies Record<string, readonly [string, CorDeFuncao]>

type Onde = {
  materia: keyof typeof MATERIA
  /** "Construtor" */
  faixa: string
  /** "Básico" */
  nivel: string
}
type BotaoDeOuvir = { liga: Liga; estado?: EstadoDoOuvir; desligado?: boolean }
const BotaoOuvir = ({ liga, estado, desligado }: BotaoDeOuvir) => (
  <Ouvir redondo {...liga} estado={estado} disabled={desligado} />
)

export type FimDeUmJogo = {
  /** Os endereços que a plataforma mandou (`cenaDaVitoria`), com o Zappy como imagem. */
  cena: { pronta: string } | { dede: string; debinha: string; zappy: string }
  frase?: string
  ouvir?: BotaoDeOuvir
  /** A carta ao lado: a pergunta final, o desafio para explicar. */
  carta?: readonly Bloco[]
}

export type AberturaDeUmJogo = {
  /** O nome de cada rodada, na ordem. Sem eles (Faísca), o Zappy fica em cima da fala. */
  nomes?: readonly string[]
  /** O jogo de verdade numa tela pequena: joga sozinho uma vez ou mostra o exemplo, passo a passo. */
  telinha: { palco: string; titulo?: string; legenda?: string; deNovo?: Liga; proximo?: Liga }
  /** "Vamos!", o único botão amarelo. */
  acao: BotaoDoJogo
  /** A telinha acabou: a mãozinha (um `<svg>`) aponta o botão. */
  chamando?: boolean
  mao?: string
}

/**
 * A primeira vez num jogo, do Construtor em diante: o convite, os nomes das rodadas e o exemplo numa
 * tela pequena, antes da primeira rodada. Depois disso o jogo abre onde a pessoa parou.
 */
export const aberturaComExemplo = <Telinha,>({
  crianca,
  vamos,
  ...abertura
}: {
  /** No Construtor e no Inventor a frase é para criança. */
  crianca: boolean
  /** Os atributos do "Vamos!". */
  vamos: Liga
  nomes?: readonly string[]
  /** Em Educação financeira ela vai sem o `palco`, que é o do próprio jogo. */
  telinha: Telinha
}): {
  convite: string
  abertura: Pick<AberturaDeUmJogo, 'nomes' | 'acao'> & { telinha: Telinha }
} => ({
  convite: crianca ? 'Veja o exemplo. Depois é a sua vez!' : 'Veja o exemplo antes de começar.',
  abertura: { ...abertura, acao: { nome: 'Vamos!', papel: 'seguir', liga: vamos } },
})

export type Jogo = {
  onde: Onde
  nome: string
  /** O da parada no mapa. Na Faísca ele fica na placa, e a segunda linha dela sai. */
  numero?: number
  voltar: { liga: Liga; rotulo: string; desligado?: boolean }
  /** Uma por rodada: já ganhou a estrela? */
  rodadas?: {
    feitas: readonly boolean[]
    agora: number | null
    /** Sem isto, as estrelas só mostram. */
    abrir?: (rodada: number) => Liga
    /** A rodada que ainda não abriu, ou todas enquanto a resposta é conferida. */
    fechada?: (rodada: number) => boolean
  }
  /** Ver exemplo e Calculadora: na barra do computador, no pé das telas menores. */
  apoios?: readonly (BotaoDoJogo & { nomeNoPe?: string })[]
  adulto?: { liga: Liga; desligado?: boolean; registro?: boolean }
  /** No fim não há fala: a festa toma o lugar. */
  fala?: {
    /** O endereço do Zappy, no movimento da hora. */
    zappy: string
    /** A pergunta da rodada, que fica à vista o tempo todo. */
    pergunta: string
    /** O que entra embaixo dela: a dica, o engano, o acerto ou um aviso sem tipo. */
    resposta?: { tipo?: 'dica' | 'certa' | 'quase'; texto: string } | null
    ouvir?: BotaoDeOuvir
  }
  /** O lugar desenhado atrás das peças. */
  lugar?: LugarDoPalco
  /** A partida não pode seguir. A placa, o fundo e a volta ao mapa continuam no lugar. */
  impedimento?: {
    titulo: string
    motivo: string
    zappy: string
    ouvir?: BotaoDeOuvir
    acoes: readonly BotaoDoJogo[]
  }
  /** As peças do jogo. */
  palco?: string
  /** No lugar das peças, a festa do fim. */
  fim?: FimDeUmJogo
  /** No lugar do palco, antes de começar: a fala vira o convite, com as rodadas embaixo. */
  abertura?: AberturaDeUmJogo
  /** Por cima do palco: o passo do exemplo, a rodada que voltou ao começo. */
  aviso?: { icone: DesenhoDoJogo; texto: string; acao?: { nome: string; liga: Liga } }
  /** As peças ocupam o palco inteiro. */
  solto?: boolean
  dica?: BotaoDoJogo
  /** Recomeçar, Desfazer e o caderno ou diário, nesta ordem. */
  botoes?: readonly BotaoDoJogo[]
  acao?: BotaoDoJogo | readonly BotaoDoJogo[]
  /** Na Faísca o botão principal é maior. */
  acaoGrande?: boolean
  classe?: string
}

const emLista = (botoes: Jogo['acao']) => (botoes ? [botoes].flat() : [])

const OFim = ({ cena, frase, ouvir, carta }: FimDeUmJogo) => (
  <Palco lugar="festival">
    <FimDoJogo
      cena={'zappy' in cena ? { ...cena, zappy: <img src={cena.zappy} alt="" /> } : cena}
      frase={frase}
      ouvir={ouvir ? <BotaoOuvir {...ouvir} /> : null}
    >
      {carta ? <Conteudo blocos={carta} /> : null}
    </FimDoJogo>
  </Palco>
)

const AAbertura = ({
  cor,
  abertura: { nomes, telinha, acao, chamando, mao },
  convite,
  feitas,
  lugar,
}: {
  cor: CorDeFuncao
  abertura: AberturaDeUmJogo
  convite: ReactNode
  feitas?: readonly boolean[]
  lugar?: LugarDoPalco
}) => (
  <AberturaDoJogo
    convite={convite}
    chamando={chamando}
    mao={mao ? <Cru html={mao} /> : null}
    telinha={
      <Telinha
        titulo={telinha.titulo}
        lugar={lugar}
        legenda={telinha.legenda ? <Cru html={telinha.legenda} /> : null}
        deNovo={telinha.deNovo}
        proximo={telinha.proximo}
      >
        <Cru html={telinha.palco} />
      </Telinha>
    }
    acao={<UmBotao botao={acao} grande cheio />}
  >
    {nomes ? (
      <div className="kz-carta kz-folha">
        <h2 className="kz-nome">{`São ${nomes.length} rodadas`}</h2>
        <NomesDasRodadas cor={cor} nomes={nomes} feitas={feitas} />
      </div>
    ) : null}
  </AberturaDoJogo>
)

/** A tela inteira de um jogo, com as mesmas peças de quem joga em React. */
export function TelaDeUmJogo({
  onde,
  nome,
  numero,
  voltar,
  rodadas,
  apoios = [],
  adulto,
  fala,
  lugar,
  impedimento,
  palco,
  fim,
  abertura,
  aviso,
  solto,
  dica,
  botoes = [],
  acao,
  acaoGrande,
  classe,
}: Jogo) {
  const { abrir, fechada } = rodadas ?? {}
  const [materia, cor] = MATERIA[onde.materia]
  const lerNaBarra = ['Arquiteto', 'Visionário', 'Realizador'].includes(onde.faixa)
  const ler = impedimento?.ouvir ? <BotaoOuvir {...impedimento.ouvir} /> : null
  const apoio: ApoioDoJogo | undefined = apoios.length
    ? (lugar) =>
        apoios.map((botao) => (
          <UmBotao
            key={botao.nome}
            botao={lugar === 'pe' ? { ...botao, nome: botao.nomeNoPe ?? botao.nome } : botao}
          />
        ))
    : undefined
  const acoes = emLista(acao)
  const balao = fala ? (
    <Balao
      largo={!abertura}
      emCima={abertura && !abertura.nomes}
      quem={<img src={fala.zappy} alt="" />}
      resposta={
        fala.resposta && {
          tipo: fala.resposta.tipo,
          texto: <Cru html={fala.resposta.texto} />,
        }
      }
      ouvir={fala.ouvir ? <BotaoOuvir {...fala.ouvir} /> : null}
    >
      <Cru html={fala.pergunta} />
    </Balao>
  ) : null
  return (
    <TelaDoJogo
      className={classe}
      barra={
        <BarraDoJogo
          voltar={
            <Voltar
              {...voltar.liga}
              como="button"
              rotulo={voltar.rotulo}
              disabled={voltar.desligado}
            />
          }
          placa={
            <Placa
              nome={nome}
              cor={cor}
              numero={numero}
              lugar={
                numero ? null : (
                  <LugarDoJogo materia={materia} faixa={onde.faixa} nivel={onde.nivel} />
                )
              }
            />
          }
          rodadas={
            rodadas ? (
              <Rodadas
                feitas={rodadas.feitas}
                agora={rodadas.agora}
                abrir={
                  abrir &&
                  ((rodada) => ({ ...abrir(rodada), disabled: fechada?.(rodada) || undefined }))
                }
              />
            ) : null
          }
          apoio={apoio}
        >
          {adulto ? (
            <ParaOAdulto
              {...adulto.liga}
              registro={adulto.registro}
              comPalavra={!rodadas}
              disabled={adulto.desligado}
            />
          ) : null}
          {lerNaBarra ? ler : null}
        </BarraDoJogo>
      }
      fala={abertura ? null : balao}
      pe={
        dica || botoes.length || acoes.length || apoio ? (
          <PeDoJogo
            dica={dica ? <UmBotao botao={dica} /> : null}
            apoio={apoio}
            acao={
              acoes.length
                ? acoes.map((botao) => (
                    <UmBotao key={botao.nome} botao={botao} grande={acaoGrande} />
                  ))
                : null
            }
          >
            {botoes.map((botao) => (
              <UmBotao key={botao.nome} botao={botao} />
            ))}
          </PeDoJogo>
        ) : null
      }
    >
      {fim ? <OFim {...fim} /> : null}
      {abertura ? (
        <AAbertura
          cor={cor}
          abertura={abertura}
          convite={balao}
          feitas={rodadas?.feitas}
          lugar={lugar}
        />
      ) : null}
      {impedimento ? (
        <Palco lugar={lugar}>
          <div className="kz-no-lugar kz-impedimento">
            <Recado
              falha
              titulo={impedimento.titulo}
              figura={<img src={impedimento.zappy} alt="" />}
              figuraEhZappy
              ouvir={lerNaBarra ? null : ler}
              acoes={impedimento.acoes.map((botao) => <UmBotao key={botao.nome} botao={botao} />)}
            >
              {impedimento.motivo}
            </Recado>
          </div>
        </Palco>
      ) : palco === undefined ? null : (
        <Palco
          lugar={lugar}
          className={aviso?.icone === 'info' ? 'kz-palco--novidade' : undefined}
          solto={solto}
          aviso={
            aviso ? (
              <AvisoCurto
                icone={desenho(aviso.icone)}
                acao={aviso.acao && { nome: aviso.acao.nome, ...aviso.acao.liga }}
              >
                {aviso.texto}
              </AvisoCurto>
            ) : null
          }
        >
          <Cru html={palco} />
        </Palco>
      )}
    </TelaDoJogo>
  )
}

/** A mesma tela, em texto, para o `innerHTML` do jogo. */
export const telaDoJogo = (jogo: Jogo) => emTexto(<TelaDeUmJogo {...jogo} />)

/** A mesma lista da prova para quem recebe os cliques no palco do jogo. */
export const alternativasDoJogo = (
  rotulo: string,
  respostas: readonly string[],
  escolhida: number,
  acao: (indice: number) => string,
  className?: string,
) =>
  emTexto(
    <Alternativas
      className={className}
      rotulo={rotulo}
      itens={respostas.map((conteudo, i) => {
        const letra = String.fromCharCode(65 + i)
        return {
          id: letra,
          letra,
          conteudo,
          rotulo: `${letra}: ${conteudo}`,
          escolhida: i === escolhida,
          acao: acao(i),
        }
      })}
    />,
  )
