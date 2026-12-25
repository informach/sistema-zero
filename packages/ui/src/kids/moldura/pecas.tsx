import { AvisoCurto } from '../avisos'
import { Placa } from '../biblioteca'
import { Balao } from '../fala'
import { FimDoJogo } from '../jogo/fim'
import type { LugarDoPalco } from '../jogo/fundos'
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
export type Jogo = {
  onde: Onde
  nome: string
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
  /** As peças do jogo. */
  palco?: string
  /** No lugar das peças, a festa do fim. */
  fim?: FimDeUmJogo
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

/** A tela inteira de um jogo, com as mesmas peças de quem joga em React. */
export function TelaDeUmJogo({
  onde,
  nome,
  voltar,
  rodadas,
  apoios = [],
  adulto,
  fala,
  lugar,
  palco,
  fim,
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
              lugar={<LugarDoJogo materia={materia} faixa={onde.faixa} nivel={onde.nivel} />}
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
            <ParaOAdulto {...adulto.liga} registro={adulto.registro} disabled={adulto.desligado} />
          ) : null}
        </BarraDoJogo>
      }
      fala={
        fala ? (
          <Balao
            largo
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
      }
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
      {palco === undefined ? null : (
        <Palco
          lugar={lugar}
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
