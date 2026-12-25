'use client'

import { clsx } from 'clsx'
import { ArrowRight, Check, ChevronDown, ChevronUp, Sparkles, Target } from 'lucide-react'
import { type ReactNode, useId } from 'react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import { Selo } from './selo'

/** `falta` é quem ainda não foi verificado; `quase`, quem foi e ainda não passou. */
export type EstadoDoObjetivo = 'feito' | 'falta' | 'quase'

export interface ObjetivoDoProjeto {
  id: string
  texto: string
  estado: EstadoDoObjetivo
  /** O estado, para o leitor de tela. */
  lido: string
  /** Só depois de verificar, e só no que ainda não passou. */
  dica?: ReactNode
  /** Mudou o projeto depois de verificar: o resultado é de antes. */
  antigo?: boolean
}

const DO_ESTADO = {
  feito: { icone: Check, cor: 'verde', selo: 'Passou', tipo: 'feito' },
  quase: { icone: ArrowRight, cor: 'laranja', selo: 'Ainda não', tipo: 'neutro' },
} as const

function Objetivos({
  itens,
  verificado,
  comSelo,
  extra,
}: {
  itens: readonly ObjetivoDoProjeto[]
  verificado: boolean
  comSelo: boolean
  extra?: ReactNode
}) {
  return (
    <ul className="kz-objetivos__lista">
      {itens.map((item) => {
        const visto = item.estado === 'falta' ? null : DO_ESTADO[item.estado]
        return (
          <li
            key={item.id}
            className="kz-objetivo"
            data-estado={item.estado}
            data-cartao={verificado || undefined}
            data-antigo={item.antigo || undefined}
          >
            {visto ? (
              <Ladrilho icone={visto.icone} cor={visto.cor} />
            ) : extra ? (
              <Ladrilho icone={Sparkles} cor="roxo" />
            ) : (
              <span className="kz-objetivo__bola" aria-hidden />
            )}
            <span className="kz-objetivo__texto">
              {item.texto}
              <span className="kz-so-leitor">: {item.lido}</span>
              {item.dica ? <span>{item.dica}</span> : null}
              {extra && item.estado !== 'feito' ? <span>{extra}</span> : null}
            </span>
            {comSelo && verificado && visto ? <Selo tipo={visto.tipo}>{visto.selo}</Selo> : null}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Os objetivos da parte, embaixo da ferramenta dentro da aula: quantos já foram cumpridos, a lista
 * que abre e fecha, e "Verificar projeto". `cheia` é a ferramenta ocupando a tela: vira uma barra
 * branca no pé, e a lista abre por cima do trabalho, sem empurrar nada.
 */
export function ObjetivosDoProjeto({
  titulo,
  conta,
  aberta,
  onAbrir,
  cheia = false,
  comSelo = false,
  objetivos,
  extras = [],
  extraFrase,
  verificado,
  ouvir,
  acao,
  premio,
  children,
}: {
  titulo: string
  /** "1 de 2 cumpridos". */
  conta: string
  aberta: boolean
  onAbrir: () => void
  cheia?: boolean
  /** "Passou" e "Ainda não" escritos, do Construtor em diante. */
  comSelo?: boolean
  objetivos: readonly ObjetivoDoProjeto[]
  extras?: readonly ObjetivoDoProjeto[]
  /** "Não precisa para seguir. Vale XP!" */
  extraFrase?: string
  /** Há um resultado na tela: a lista vira cartões. */
  verificado: boolean
  ouvir?: ReactNode
  /** O botão "Verificar projeto". */
  acao: ReactNode
  /** O XP que acabou de ganhar. */
  premio?: ReactNode
  /** O que a verificação respondeu e o aviso de que o projeto mudou. */
  children?: ReactNode
}) {
  const id = useId()
  const abre = {
    type: 'button',
    'aria-expanded': aberta,
    'aria-controls': `${id}-lista`,
    onClick: onAbrir,
  } as const
  const quadro = (
    <section
      aria-labelledby={`${id}-titulo`}
      className={clsx('kz-objetivos', cheia && 'kz-objetivos--cheia')}
      data-aberta={aberta || undefined}
    >
      <div className="kz-objetivos__alto">
        {cheia ? (
          <>
            <Ladrilho icone={Target} cor="roxo" />
            <h3 id={`${id}-titulo`} className="kz-nome">
              {titulo}
            </h3>
            <span className="kz-apoio">{conta}</span>
            <button
              {...abre}
              aria-label={`${aberta ? 'Fechar' : 'Ver'} os objetivos`}
              className="kz-quadrado kz-painel-botao"
            >
              <Desenho icone={aberta ? ChevronDown : ChevronUp} traco={3} />
              <span>{aberta ? 'Fechar' : 'Ver'}</span>
            </button>
          </>
        ) : (
          <h3 className="kz-nome">
            <button {...abre} className="kz-objetivos__abre">
              <span>
                <span id={`${id}-titulo`}>{titulo}</span> <span className="kz-apoio">{conta}</span>
              </span>
              <Desenho icone={aberta ? ChevronUp : ChevronDown} traco={3} />
            </button>
          </h3>
        )}
        <span className="kz-objetivos__fim">
          {ouvir}
          {premio ? <Selo tipo="premio">{premio}</Selo> : null}
          {acao}
        </span>
      </div>
      <div id={`${id}-lista`} hidden={!aberta} className="kz-objetivos__miolo">
        {objetivos.length > 0 ? (
          <Objetivos itens={objetivos} verificado={verificado} comSelo={comSelo} />
        ) : null}
        {extras.length > 0 ? (
          <Objetivos itens={extras} verificado comSelo={comSelo} extra={extraFrase} />
        ) : null}
      </div>
      {children}
    </section>
  )
  // O lugar da barra no pé fica reservado: a folha sobe por cima do trabalho, sem empurrar nada.
  return cheia ? <div className="kz-objetivos-lugar">{quadro}</div> : quadro
}
