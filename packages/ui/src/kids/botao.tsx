import { clsx } from 'clsx'
import {
  Check,
  CircleHelp,
  Lightbulb,
  Mic,
  Play,
  Redo2,
  RefreshCw,
  RotateCcw,
  Trash2,
  Undo2,
  Users,
} from 'lucide-react'
import type { ComponentPropsWithoutRef, ComponentPropsWithRef, ElementType, ReactNode } from 'react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import { etiqueta, type Icone } from './tipos'

/**
 * O papel do botão decide a cor. Não existe outra: amarelo segue, verde termina, azul tenta de novo
 * (e envia ou verifica o projeto da aula), marinho chama um adulto, vermelho tira ou para, e branco
 * é a outra escolha.
 */
export type PapelDoBotao =
  | 'seguir'
  | 'terminar'
  | 'denovo'
  | 'projeto'
  | 'adulto'
  | 'tirar'
  | 'outro'

const ICONE_DO_PAPEL: Partial<Record<PapelDoBotao, Icone>> = {
  seguir: Play,
  terminar: Check,
  denovo: RefreshCw,
  adulto: Users,
  tirar: Trash2,
}

type PropsDaPeca<C extends ElementType> = {
  /** `Link` do Next, `'a'`... Sem isso, é um `<button type="button">`. */
  como?: C
  children: ReactNode
  /** Só para posicionar o botão na tela (margem, coluna). Cor, letra e altura são da peça. */
  className?: string
  /**
   * Numa linha apertada: no celular o desenho fica em cima e a palavra embaixo, sempre os dois. Um
   * texto é a palavra curta de lá ("Ajuda"); o leitor de tela continua dizendo o nome inteiro.
   */
  emPeNoCelular?: true | string
}
type Resto<C extends ElementType, P> = Omit<ComponentPropsWithRef<C>, keyof P>

type PropsDoBotao<C extends ElementType> = PropsDaPeca<C> & {
  papel: PapelDoBotao
  /** Troca o desenho do papel; `null` tira. */
  icone?: Icone | null
  /** O desenho depois da palavra: só no "Próxima parte". */
  iconeNoFim?: boolean
  /** O principal da tela. */
  grande?: boolean
  cheio?: boolean
  /** Enquanto faz: "Guardando". O botão fica parado e diz a palavra. */
  ocupado?: string | false
}

/** A palavra do botão e, quando o celular pede outra mais curta, as duas: o CSS mostra uma. */
function Palavra({ noCelular, children }: { noCelular?: true | string; children: ReactNode }) {
  if (typeof noCelular !== 'string') return <span>{children}</span>
  return (
    <>
      <span className="kz-botao__inteira">{children}</span>
      <span aria-hidden className="kz-botao__curta">
        {noCelular}
      </span>
    </>
  )
}

export function Botao<C extends ElementType = 'button'>({
  como,
  papel,
  icone,
  iconeNoFim = false,
  grande = false,
  cheio = false,
  ocupado = false,
  emPeNoCelular,
  className,
  children,
  ...resto
}: PropsDoBotao<C> & Resto<C, PropsDoBotao<C>>) {
  const Etiqueta = etiqueta(como, 'button')
  const escolhido = icone === undefined ? ICONE_DO_PAPEL[papel] : icone
  const desenho = escolhido ? <Desenho icone={escolhido} traco={3} /> : null
  return (
    <Etiqueta
      {...(como ? {} : { type: 'button' })}
      {...resto}
      {...(ocupado ? { 'aria-busy': true, 'aria-disabled': true, onClick: undefined } : {})}
      className={clsx(
        'kz-botao',
        papel === 'outro' ? 'kz-botao--branco' : `kz-botao--${papel}`,
        grande && 'kz-botao--grande',
        cheio && 'kz-botao--cheio',
        emPeNoCelular && 'kz-botao--em-pe-no-celular',
        className,
      )}
    >
      {iconeNoFim ? null : desenho}
      <Palavra noCelular={emPeNoCelular}>{ocupado || children}</Palavra>
      {iconeNoFim ? desenho : null}
    </Etiqueta>
  )
}

/** As ações de apoio que se repetem: o desenho, a cor e a palavra são os mesmos em toda tela. */
const ACAO = {
  dica: [Lightbulb, 'amarelo', 'Dica'],
  recomecar: [RotateCcw, 'cinza', 'Recomeçar'],
  desfazer: [Undo2, 'cinza', 'Desfazer'],
  refazer: [Redo2, 'cinza', 'Refazer'],
  ajuda: [CircleHelp, 'amarelo', 'Me ajuda'],
  falar: [Mic, 'azul', 'Falar'],
  tirar: [Trash2, 'vermelho', 'Tirar'],
} as const satisfies Record<string, readonly [Icone, CorDeFuncao, string]>

type PropsDoBotaoComFigura<C extends ElementType> = Omit<PropsDaPeca<C>, 'children'> & {
  children?: ReactNode
  grande?: boolean
} & (
    | { acao: keyof typeof ACAO; icone?: undefined; cor?: undefined }
    /** Só para o que não está na lista: "Trazer do Pinta", com o símbolo do Pinta. */
    | { acao?: undefined; icone: Icone; cor: CorDeFuncao }
  )

/**
 * As ações que ajudam sem ser a principal: Dica, Recomeçar, Desfazer, Me ajuda, Falar, Tirar. Botão
 * branco com o quadradinho da cor da função; a palavra aparece sempre.
 */
export function BotaoComFigura<C extends ElementType = 'button'>({
  como,
  acao,
  icone,
  cor,
  grande = false,
  emPeNoCelular,
  className,
  children,
  ...resto
}: PropsDoBotaoComFigura<C> &
  Omit<
    ComponentPropsWithoutRef<C>,
    'como' | 'acao' | 'icone' | 'cor' | 'grande' | 'emPeNoCelular' | 'children'
  >) {
  const Etiqueta = etiqueta(como, 'button')
  const [desenho, tom, palavra] = acao ? ACAO[acao] : [icone, cor, null]
  return (
    <Etiqueta
      {...(como ? {} : { type: 'button' })}
      {...resto}
      className={clsx(
        'kz-botao kz-botao--branco kz-botao--figura',
        grande && 'kz-botao--grande',
        emPeNoCelular && 'kz-botao--em-pe-no-celular',
        className,
      )}
    >
      <Ladrilho icone={desenho} cor={tom} />
      <Palavra noCelular={emPeNoCelular}>{children ?? palavra}</Palavra>
    </Etiqueta>
  )
}
