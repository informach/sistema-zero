import { Placa } from '../biblioteca'
import { Botao, BotaoComFigura } from '../botao'
import { Balao } from '../fala'
import { iconeDeTexto } from '../icone-de-texto'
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
import { emTexto } from './em-texto'
import { ICONES, type NomeDoIcone } from './icones'

/** O que o botão carrega para o jogo saber o que foi tocado: `{ 'data-go': 'check' }`. */
export type Liga = Readonly<Record<string, string | number | boolean | undefined>>

/** O nome de um desenho da moldura ou o miolo do `<svg>` que o jogo já tem. */
type DesenhoDoJogo = NomeDoIcone | { corpo: string }
const desenho = (qual: DesenhoDoJogo) =>
  typeof qual === 'string' ? ICONES[qual] : iconeDeTexto(qual.corpo)

/** Texto que o jogo já montou, com as marcas dele (`<b>`, as cores, as frações). */
const Cru = ({ html }: { html: string }) => (
  // biome-ignore lint/security/noDangerouslySetInnerHtml: trecho montado pelo próprio jogo
  <span className="contents" dangerouslySetInnerHTML={{ __html: html }} />
)

export type BotaoDoJogo = {
  liga: Liga
  nome: string
  /** Como o leitor de tela lê, quando o nome é curto demais. */
  rotulo?: string
  desligado?: boolean
  /** Botão que abre e fecha algo, como a Dica: `true` quando está aberto. */
  aberto?: boolean
  classe?: string
} & (
  | {
      papel: 'seguir' | 'terminar' | 'denovo' | 'adulto' | 'tirar' | 'outro'
      icone?: DesenhoDoJogo
      iconeNoFim?: boolean
      /** A palavra enquanto trabalha ("Guardando"): o botão continua no lugar e não responde. */
      ocupado?: string
    }
  | { acao: 'dica' | 'recomecar' | 'desfazer' }
  | { figura: DesenhoDoJogo; cor: CorDeFuncao }
)

function UmBotao({ botao, grande }: { botao: BotaoDoJogo; grande?: boolean }) {
  const comum = {
    ...botao.liga,
    'aria-label': botao.rotulo,
    'aria-pressed': botao.aberto,
    disabled: botao.desligado,
    className: botao.classe,
    grande,
  }
  if ('papel' in botao)
    return (
      <Botao
        {...comum}
        papel={botao.papel}
        icone={botao.icone && desenho(botao.icone)}
        iconeNoFim={botao.iconeNoFim}
        ocupado={botao.ocupado}
      >
        {botao.nome}
      </Botao>
    )
  if ('acao' in botao)
    return (
      <BotaoComFigura {...comum} acao={botao.acao}>
        {botao.nome}
      </BotaoComFigura>
    )
  return (
    <BotaoComFigura {...comum} icone={desenho(botao.figura)} cor={botao.cor}>
      {botao.nome}
    </BotaoComFigura>
  )
}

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
  fala: {
    /** O endereço do Zappy, no movimento da hora. */
    zappy: string
    /** A pergunta da rodada, que fica à vista o tempo todo. */
    pergunta: string
    /** O que entra embaixo dela: a dica, o engano, o acerto ou um aviso sem tipo. */
    resposta?: { tipo?: 'dica' | 'certa' | 'quase'; texto: string } | null
    ouvir?: { liga: Liga; estado?: EstadoDoOuvir; desligado?: boolean }
  }
  /** O lugar desenhado atrás das peças. */
  lugar?: LugarDoPalco
  /** As peças do jogo. */
  palco: string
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
  solto,
  dica,
  botoes = [],
  acao,
  acaoGrande,
  classe,
}: Jogo) {
  const { abrir, fechada } = rodadas ?? {}
  const { resposta, ouvir } = fala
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
        <Balao
          largo
          quem={<img src={fala.zappy} alt="" />}
          resposta={resposta && { tipo: resposta.tipo, texto: <Cru html={resposta.texto} /> }}
          ouvir={
            ouvir ? (
              <Ouvir redondo {...ouvir.liga} estado={ouvir.estado} disabled={ouvir.desligado} />
            ) : null
          }
        >
          <Cru html={fala.pergunta} />
        </Balao>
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
      <Palco lugar={lugar} solto={solto}>
        <Cru html={palco} />
      </Palco>
    </TelaDoJogo>
  )
}

/** A mesma tela, em texto, para o `innerHTML` do jogo. */
export const telaDoJogo = (jogo: Jogo) => emTexto(<TelaDeUmJogo {...jogo} />)
