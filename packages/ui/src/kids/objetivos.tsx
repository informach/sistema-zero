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
  /** O que o jogo precisa fazer, em figuras: o personagem e os blocos. Faísca e Explorador. */
  figuras?: ReactNode
  /** O Ouvir só desta frase, na Faísca e no Explorador. */
  ouvir?: ReactNode
}

const DO_ESTADO = {
  feito: { icone: Check, cor: 'verde', selo: 'Passou', tipo: 'feito' },
  quase: { icone: ArrowRight, cor: 'laranja', selo: 'Ainda não', tipo: 'neutro' },
} as const

/** O estado do objetivo num círculo: vazio, a seta de "ainda não" ou o certo. */
function Marca({ estado, extra = false }: { estado: EstadoDoObjetivo; extra?: boolean }) {
  const visto = estado === 'falta' ? null : DO_ESTADO[estado]
  return visto ? (
    <Ladrilho icone={visto.icone} cor={visto.cor} className="kz-objetivo__marca" />
  ) : extra ? (
    <Ladrilho icone={Sparkles} cor="roxo" className="kz-objetivo__marca" />
  ) : (
    <span className="kz-objetivo__marca" aria-hidden />
  )
}

/**
 * Os objetivos de longe, sem abrir a lista: uma parte da barra por objetivo, que fica verde quando
 * ele passa. Na Faísca e no Explorador cada parte leva as figuras do objetivo.
 */
function BarraDosObjetivos({
  itens,
  comFiguras,
}: {
  itens: readonly ObjetivoDoProjeto[]
  comFiguras: boolean
}) {
  return (
    <ul className="kz-objetivos__barra" data-figuras={comFiguras || undefined} aria-hidden>
      {itens.map((item) => (
        <li key={item.id} data-estado={item.estado} data-antigo={item.antigo || undefined}>
          {comFiguras ? item.figuras : null}
          {comFiguras ? <Marca estado={item.estado} /> : null}
        </li>
      ))}
    </ul>
  )
}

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
            data-figuras={item.figuras ? true : undefined}
          >
            {item.figuras ? (
              <span className="kz-objetivo__figuras">{item.figuras}</span>
            ) : (
              <Marca estado={item.estado} extra={Boolean(extra)} />
            )}
            <span className="kz-objetivo__texto">
              {item.texto}
              <span className="kz-so-leitor">: {item.lido}</span>
              {item.dica ? <span>{item.dica}</span> : null}
              {extra && item.estado !== 'feito' ? <span>{extra}</span> : null}
            </span>
            {item.ouvir}
            {item.figuras ? <Marca estado={item.estado} extra={Boolean(extra)} /> : null}
            {comSelo && verificado && visto ? <Selo tipo={visto.tipo}>{visto.selo}</Selo> : null}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Os objetivos da parte, embaixo da ferramenta dentro da aula: a barra que enche a cada um cumprido, a
 * lista que abre e fecha, e "Verificar projeto". `cheia` é a ferramenta ocupando a tela: vira uma
 * barra branca no pé, e a lista abre por cima do trabalho, sem empurrar nada.
 */
export function ObjetivosDoProjeto({
  titulo,
  conta,
  aberta,
  onAbrir,
  cheia = false,
  comSelo = false,
  comFiguras = false,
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
  /** As figuras já na barra, sem abrir a lista: Faísca e Explorador. */
  comFiguras?: boolean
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
  const barra = (
    <BarraDosObjetivos itens={objetivos.length > 0 ? objetivos : extras} comFiguras={comFiguras} />
  )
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
            {barra}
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
        {cheia ? null : barra}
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
