import { Botao, BotaoComFigura } from '../botao'
import { iconeDeTexto } from '../icone-de-texto'
import type { CorDeFuncao } from '../regua'
import { ICONES, type NomeDoIcone } from './icones'

/** O que o botão carrega para o jogo saber o que foi tocado: `{ 'data-go': 'check' }`. */
export type Liga = Readonly<Record<string, string | number | boolean | undefined>>

/** O nome de um desenho da moldura ou o miolo do `<svg>` que o jogo já tem. */
export type DesenhoDoJogo = NomeDoIcone | { corpo: string }
export const desenho = (qual: DesenhoDoJogo) =>
  typeof qual === 'string' ? ICONES[qual] : iconeDeTexto(qual.corpo)

/** Texto que o jogo já montou, com as marcas dele (`<b>`, as cores, as frações). */
export const Cru = ({ html }: { html: string }) => (
  // biome-ignore lint/security/noDangerouslySetInnerHtml: trecho montado pelo próprio jogo
  <span className="contents" dangerouslySetInnerHTML={{ __html: html }} />
)

export type BotaoDoJogo = {
  liga: Liga
  nome: string
  nomeCurto?: string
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

export function UmBotao({
  botao,
  grande,
  cheio,
}: {
  botao: BotaoDoJogo
  grande?: boolean
  cheio?: boolean
}) {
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
        cheio={cheio}
        papel={botao.papel}
        icone={botao.icone && desenho(botao.icone)}
        iconeNoFim={botao.iconeNoFim}
        ocupado={botao.ocupado}
      >
        {botao.nomeCurto ? (
          <>
            <span className="kz-jogo__nome-longo">{botao.nome}</span>
            <span className="kz-jogo__nome-curto">{botao.nomeCurto}</span>
          </>
        ) : (
          botao.nome
        )}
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
