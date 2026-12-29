import { Check, Clock3, CloudOff, Target } from 'lucide-react'
import type { ReactNode } from 'react'
import { Ladrilho } from '../ladrilho'
import type { Ligacao } from '../mapa'
import type { CorDeFuncao } from '../regua'
import type { Icone } from '../tipos'
import { Folha } from './prova'

/** Uma atividade de criar ou de resolver: a ficha, as etapas na barra e o que cada etapa mostra. */

export type Etapa = {
  id: string
  /** "Montar", "Jogar", "Contar". */
  nome: string
  icone: Icone
  /** A cor dela na ficha. */
  cor: CorDeFuncao
}

export type EtapaNaBarra = Omit<Etapa, 'cor'> & {
  /** O que se faz nela, só no nome falado: "Contar o que mudou". */
  titulo?: string
  feita: boolean
}

/**
 * As etapas no meio da barra: a feita com o certo, a de agora em azul. Na Faísca e no Explorador só a
 * de agora leva a palavra; do Construtor em diante, todas.
 */
export function Etapas({
  etapas,
  agora,
  abrir,
}: {
  etapas: readonly EtapaNaBarra[]
  agora: string
  abrir: (id: string) => Ligacao
}) {
  return (
    <nav aria-label="Etapas da atividade">
      <ol className="kz-etapas-na-barra" data-muitas={etapas.length > 4 || undefined}>
        {etapas.map(({ id, nome, titulo, icone, feita }, i) => {
          const atual = id === agora
          const pronta = feita && !atual
          return (
            <li key={id}>
              <button
                type="button"
                {...abrir(id)}
                aria-label={`${i + 1}. ${nome}${titulo ? `: ${titulo}` : ''}${feita ? ', feita' : ''}`}
                aria-current={atual ? 'step' : undefined}
                className="kz-etapas-na-barra__uma"
              >
                <Ladrilho
                  icone={pronta ? Check : icone}
                  cor={pronta ? 'amarelo' : atual ? 'azul' : 'cinza'}
                />
                <span>{nome}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** A ficha antes de começar: a figura; do outro lado a fala, os selos, as etapas e um botão só. */
export function FichaDaAtividade({
  figura,
  fala,
  selos,
  etapas,
  acao,
  children,
}: {
  figura?: ReactNode
  fala: ReactNode
  /** "Uns 10 minutos", "Computador ou tablet". */
  selos?: ReactNode
  /** Com uma etapa só, não há o que contar. */
  etapas?: readonly Etapa[]
  acao: ReactNode
  /** O que mais há para escolher antes de começar. */
  children?: ReactNode
}) {
  return (
    <div className="kz-ficha">
      <section className="kz-carta kz-ficha__carta" data-com-figura={figura ? '' : undefined}>
        {figura}
        <div className="kz-ficha__lado">
          {fala}
          {selos ? <div className="kz-ficha__selos">{selos}</div> : null}
          {children}
          {etapas && etapas.length > 1 ? (
            <ol className="kz-ficha__etapas" aria-label="Etapas">
              {etapas.map(({ id, nome, icone, cor }) => (
                <li key={id}>
                  <Ladrilho icone={icone} cor={cor} />
                  {nome}
                </li>
              ))}
            </ol>
          ) : null}
          {acao}
        </div>
      </section>
    </div>
  )
}

/** Embaixo da ficha: o que a pessoa vai conseguir fazer. */
export function OQueVaiFazer({
  itens,
  ouvir,
}: {
  itens: readonly { id: string; texto: ReactNode }[]
  ouvir?: ReactNode
}) {
  const titulo = 'O que você vai fazer'
  return (
    <Folha aria-label={titulo}>
      <div className="kz-linha">
        <h2 className="kz-nome">{titulo}</h2>
        {ouvir}
      </div>
      <ul className="kz-conferencia">
        {itens.map(({ id, texto }) => (
          <li key={id}>
            <Ladrilho icone={Target} cor="verde" />
            <b>{texto}</b>
          </li>
        ))}
      </ul>
    </Folha>
  )
}

/** O jogo que a pessoa montou, para jogar, e a conversa ao lado dele, quando há. */
export function JogoAoLado({ jogo, children }: { jogo: ReactNode; children: ReactNode }) {
  return (
    <div className="kz-jogo-ao-lado" data-com-conversa={children ? '' : undefined}>
      <div>{jogo}</div>
      {children ? <div className="kz-jogo-ao-lado__conversa">{children}</div> : null}
    </div>
  )
}

const CONFERENCIA = {
  funciona: ['Está funcionando', Check, 'verde'],
  ainda: ['Ainda não', Clock3, 'cinza'],
  semResposta: ['Não deu para conferir agora', CloudOff, 'cinza'],
} as const satisfies Record<string, readonly [string, Icone, CorDeFuncao]>

/** A resposta do Conferir, um critério por linha. */
export function OQueJaFunciona({
  itens,
}: {
  itens: readonly { id: string; texto: ReactNode; estado: keyof typeof CONFERENCIA }[]
}) {
  return (
    <Folha titulo="O que já funciona">
      <ul className="kz-conferencia">
        {itens.map(({ id, texto, estado }) => {
          const [nome, icone, cor] = CONFERENCIA[estado]
          return (
            <li key={id}>
              <Ladrilho icone={icone} cor={cor} />
              <span>
                <b>{texto}</b>
                <span className="kz-apoio">{nome}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </Folha>
  )
}
