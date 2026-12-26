import { classeDaJanela, MioloDaJanela } from '../janela'
import { Ladrilho } from '../ladrilho'
import { type EstadoDoOuvir, Ouvir } from '../ouvir'
import { Fechar } from '../quadrado'
import type { CorDeFuncao } from '../regua'
import { type BotaoDoJogo, type DesenhoDoJogo, desenho, type Liga, UmBotao } from './botao'
import { type Bloco, Conteudo } from './conteudo'
import { emTexto } from './em-texto'

export type JanelaDoJogo = {
  /** `gaveta` para o adulto, o diário e o caderno; `larga` para um laboratório; `comum` pergunta. */
  largura?: 'comum' | 'larga' | 'inteira' | 'gaveta'
  titulo: string
  frase?: string
  /** O quadrado do assunto ao lado do título, ou o rosto da Helena no "Para o adulto". */
  simbolo?: { icone: DesenhoDoJogo; cor: CorDeFuncao } | { rosto: string }
  /** Na janela que pergunta: o endereço do Zappy, no alto dela. */
  zappy?: string
  /** Ao lado do título, para quem ainda não lê. */
  ouvir?: { liga: Liga; estado?: EstadoDoOuvir }
  fechar: Liga
  conteudo?: readonly Bloco[]
  acoes?: readonly BotaoDoJogo[]
}

/** O nome do título: o `<dialog>` do jogo aponta para ele com `aria-labelledby`. */
export const TITULO_DA_JANELA = 'titulo-da-janela'

/**
 * Uma janela do jogo, com o desenho das da plataforma. O `<dialog>` é do jogo: ele põe a classe, o
 * texto e abre com `showModal()`.
 */
export function janelaDoJogo({
  largura = 'gaveta',
  titulo,
  frase,
  simbolo,
  zappy,
  ouvir,
  fechar,
  conteudo = [],
  acoes = [],
}: JanelaDoJogo): { classe: string; html: string } {
  return {
    classe: classeDaJanela(largura),
    html: emTexto(
      <>
        <Fechar className="kz-janela__fechar" {...fechar} />
        <MioloDaJanela
          id={TITULO_DA_JANELA}
          titulo={titulo}
          frase={frase}
          aEsquerda={largura !== 'comum'}
          figura={zappy ? <img src={zappy} alt="" /> : null}
          ouvir={ouvir ? <Ouvir redondo {...ouvir.liga} estado={ouvir.estado} /> : null}
          simbolo={
            !simbolo ? null : 'rosto' in simbolo ? (
              <img src={simbolo.rosto} alt="" className="kz-janela__rosto" />
            ) : (
              <Ladrilho icone={desenho(simbolo.icone)} cor={simbolo.cor} />
            )
          }
          acoes={
            acoes.length
              ? acoes.map((b) => <UmBotao key={b.nome} botao={b} cheio={largura === 'gaveta'} />)
              : null
          }
        >
          <Conteudo blocos={conteudo} />
        </MioloDaJanela>
      </>,
    ),
  }
}
