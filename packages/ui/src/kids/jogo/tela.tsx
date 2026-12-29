import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { clsx } from 'clsx'
import { Check, Folder, Keyboard, Users } from 'lucide-react'
import type {
  ComponentPropsWithoutRef,
  ComponentPropsWithRef,
  CSSProperties,
  ReactNode,
} from 'react'
import { Barra } from '../biblioteca'
import { Desenho } from '../icone'
import type { Ligacao } from '../mapa'
import { desde } from '../regua'
import { Estrela, Estrelas } from '../selo'
import { fundoDoPalco, type LugarDoPalco } from './fundos'

/**
 * O que muda de lugar com a largura (Ver como, Calculadora): no computador fica na barra; em tela
 * menor desce para o pé. Recebe onde está, porque no pé a palavra pode ser mais curta.
 */
export type ApoioDoJogo = (lugar: 'barra' | 'pe') => ReactNode

/** A tela de um jogo, nas três matérias: barra, fala, palco e pé, sempre nesta ordem. */
export function TelaDoJogo({
  barra,
  fala,
  pe,
  className,
  children,
  ...resto
}: {
  barra: ReactNode
  /** O `Balao` com a pergunta. A dica e a resposta entram nele. */
  fala?: ReactNode
  pe?: ReactNode
  children: ReactNode
} & Omit<ComponentPropsWithRef<'section'>, 'children'>) {
  return (
    <section {...resto} data-ouvir="sempre" className={clsx('kz-jogo', className)}>
      {barra}
      <div className="kz-jogo__corpo">
        {fala}
        {children}
      </div>
      {pe}
    </section>
  )
}

/** A barra do jogo: Voltar, a placa, as rodadas e, à direita, os apoios e o adulto. */
export function BarraDoJogo({
  voltar,
  placa,
  rodadas,
  apoio,
  rotulo = 'Este jogo',
  children,
}: {
  voltar: ReactNode
  placa: ReactNode
  rodadas?: ReactNode
  apoio?: ApoioDoJogo
  rotulo?: string
  children?: ReactNode
}) {
  return (
    <Barra rotulo={rotulo} className="kz-barra--do-jogo">
      {voltar}
      {placa}
      <span className="kz-barra__meio">{rodadas}</span>
      <span className="kz-barra__acoes">
        {apoio ? <span className="kz-jogo__na-barra">{apoio('barra')}</span> : null}
        {children}
      </span>
    </Barra>
  )
}

/** A segunda linha da placa: "Matemática · Construtor · Básico". Em tela menor a faixa sai. */
export function LugarDoJogo({
  materia,
  faixa,
  nivel,
}: {
  materia: string
  faixa?: string
  nivel?: string
}) {
  return (
    <>
      {materia}
      {faixa ? <span className="kz-placa__faixa"> · {faixa}</span> : null}
      {nivel ? ` · ${nivel}` : null}
    </>
  )
}

/** "Para o adulto". No Realizador quem joga já é adulto, e o botão guarda o registro da pessoa. */
export function ParaOAdulto({
  registro = false,
  comPalavra = false,
  className,
  ...resto
}: {
  registro?: boolean
  /** Na Faísca o botão é só o desenho; na abertura do jogo há lugar para a palavra. */
  comPalavra?: boolean
} & Omit<ComponentPropsWithoutRef<'button'>, 'children'>) {
  const nome = registro ? 'Meu registro' : 'Para o adulto'
  return (
    <button
      type="button"
      {...resto}
      aria-label={nome}
      data-com-palavra={comPalavra || undefined}
      className={clsx('kz-ouvir kz-ouvir--apoios kz-jogo__adulto', className)}
    >
      <Desenho icone={registro ? Folder : Users} />
      <span>{nome}</span>
    </button>
  )
}

/**
 * As três rodadas. A estrela leva à rodada dela; a de agora tem um aro. A frase "Rodada 2 de 3"
 * aparece do Construtor em diante. No desafio final cada parte é uma história, e o número dela entra
 * no lugar da estrela.
 */
export function Rodadas({
  feitas,
  agora = null,
  historias = false,
  abrir,
}: {
  /** Uma por rodada: já ganhou a estrela? */
  feitas: readonly boolean[]
  historias?: boolean
  /** A rodada aberta, contando de 1. */
  agora?: number | null
  abrir?: (rodada: number) => Ligacao
}) {
  const nome = historias ? 'História' : 'Rodada'
  const numero = (i: number) => (
    <span className="kz-rodadas__numero" data-feita={feitas[i] || undefined}>
      {feitas[i] ? <Desenho icone={Check} traco={4} /> : i + 1}
    </span>
  )
  return (
    <span className="kz-rodadas">
      {agora ? (
        <b className="kz-rodadas__qual">
          {nome} {agora} de {feitas.length}
        </b>
      ) : null}
      {abrir ? (
        <span role="group" aria-label={`${nome}s`} className="kz-rodadas__fila">
          {feitas.map((feita, i) => (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa da rodada
              key={i}
              type="button"
              {...abrir(i + 1)}
              aria-label={`${nome} ${i + 1}${feita ? (historias ? ', pronta' : ', com estrela') : ''}`}
              aria-current={i + 1 === agora ? 'step' : undefined}
              className="kz-rodadas__uma"
            >
              {historias ? numero(i) : <Estrela cheia={feita} />}
            </button>
          ))}
        </span>
      ) : historias ? (
        <span
          role="img"
          aria-label={`${feitas.filter(Boolean).length} de ${feitas.length} histórias prontas`}
          className="kz-rodadas__fila"
        >
          {feitas.map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa da história
            <span key={i} className="kz-rodadas__uma">
              {numero(i)}
            </span>
          ))}
        </span>
      ) : (
        <span className="kz-rodadas__fila">
          <Estrelas acesas={feitas.filter(Boolean).length} total={feitas.length} />
        </span>
      )}
    </span>
  )
}

/** O lugar desenhado atrás das peças, no palco e na telinha da abertura. */
export const LugarAtras = ({ lugar, noChao }: { lugar?: LugarDoPalco; noChao?: boolean }) =>
  lugar ? (
    <span
      className="kz-palco__lugar"
      aria-hidden
      // biome-ignore lint/security/noDangerouslySetInnerHtml: desenho fixo de `fundos.ts`
      dangerouslySetInnerHTML={{ __html: fundoDoPalco(lugar, noChao) }}
    />
  ) : null

/** O palco: a folha grande com o lugar desenhado atrás e as peças do jogo por cima. */
export function Palco({
  lugar,
  solto = false,
  noChao = false,
  aviso,
  className,
  style,
  children,
  ...resto
}: {
  lugar?: LugarDoPalco
  /** O `AvisoCurto` por cima das peças: o passo do exemplo, a rodada que voltou ao começo. */
  aviso?: ReactNode
  /** As peças ocupam o palco inteiro, sem a margem de dentro. */
  solto?: boolean
  /** As peças apoiadas embaixo, no chão do lugar: a turma na abertura e na pausa. */
  noChao?: boolean
  style?: CSSProperties
} & ComponentPropsWithoutRef<'div'>) {
  return (
    <div {...resto} className={clsx('kz-carta kz-palco', className)} style={style}>
      <LugarAtras lugar={lugar} noChao={noChao} />
      <div
        className="kz-palco__frente"
        data-solto={solto || undefined}
        data-no-chao={noChao || undefined}
      >
        {children}
      </div>
      {aviso}
    </div>
  )
}

/**
 * O pé do jogo. À esquerda, nesta ordem: Dica, Recomeçar, Desfazer e o caderno ou diário. À direita,
 * uma ação só, que nunca fica desligada: tocada antes da hora, ela diz o que falta.
 */
export function PeDoJogo({
  dica,
  apoio,
  acao,
  emPilha = false,
  children,
}: {
  dica?: ReactNode
  apoio?: ApoioDoJogo
  acao?: ReactNode
  /** No celular, um botão por linha, com a ação primeiro: as pausas e o resultado da prova. */
  emPilha?: boolean
  children?: ReactNode
}) {
  return (
    <footer className="kz-pe-do-jogo" data-em-pilha={emPilha || undefined}>
      {dica}
      {apoio ? <span className="kz-jogo__no-pe">{apoio('pe')}</span> : null}
      {children}
      {acao ? <span className="kz-pe-do-jogo__acao">{acao}</span> : null}
    </footer>
  )
}

/** No lugar do Conferir, nas rodadas de digitação: quem digita não precisa tocar em nada. */
export const ConfereSozinho = ({ faixa }: { faixa: AgeBand }) => (
  <span className="kz-confere-sozinho">
    <Desenho icone={Keyboard} />
    <span>
      Confere sozinho
      {desde(faixa, 'construtor') ? (
        <span className="kz-confere-sozinho__quando"> no fim da frase</span>
      ) : null}
    </span>
  </span>
)
