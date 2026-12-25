'use client'

import { clsx } from 'clsx'
import { type CSSProperties, type ReactNode, useId, useRef } from 'react'
import { useDialogoAberto } from './dialogo'
import { Figura } from './fala'
import { Ladrilho } from './ladrilho'
import { Fechar } from './quadrado'
import type { CorDeFuncao } from './regua'
import { type Icone, tinta } from './tipos'

/** O papel picado fica dos lados, no alto e no pé: nunca atrás do texto. */
const PAPEIS = Array.from({ length: 90 }, (_, i) => ({
  y: ((i * 137) % 860) / 8.6,
  estilo: {
    left: `${((i * 191) % 1400) / 14.4}%`,
    top: `${((i * 137) % 860) / 8.8}%`,
    rotate: `${(i * 31) % 180}deg`,
    '--kz-lado': `${10 + (i % 3) * 5}px`,
  } as CSSProperties,
})).filter(({ estilo, y }) => {
  const x = Number.parseFloat(String(estilo.left))
  return x < 22 || x > 76 || y < 7 || y > 94
})

export interface Ganho {
  readonly icone: Icone
  readonly cor: CorDeFuncao
  /** A moeda do Zappy no lugar do ícone. */
  readonly figura?: ReactNode
  /** "+100 XP", "Selo novo" */
  readonly texto: string
  /** A linha de baixo ("XP", "moedas"), que aparece nos quadros e nas fichas. */
  readonly detalhe?: string
}

/**
 * O que entrou junto da festa ou do baú: XP, moedas, selo, conquista. São pílulas; com `emQuadros`,
 * do Arquiteto em diante viram quadros com o número em destaque. Com `emFichas`, o desenho fica ao
 * lado do número em todas as faixas: é o placar do fim da aula.
 */
export function Ganhos({
  itens,
  mais,
  emQuadros = false,
  emFichas = false,
  className,
}: {
  itens: readonly Ganho[]
  /** Quando há mais do que cabe: "+6", com a frase inteira para o leitor de tela. */
  mais?: { readonly texto: string; readonly rotulo: string }
  emQuadros?: boolean
  emFichas?: boolean
  className?: string
}) {
  if (!itens.length) return null
  return (
    <ul
      className={clsx(
        'kz-ganhos',
        emQuadros && 'kz-ganhos--quadros',
        emFichas && 'kz-ganhos--fichas',
        className,
      )}
    >
      {itens.map(({ icone, cor, figura, texto, detalhe }) => (
        <li key={texto}>
          {figura ? (
            <span className="kz-ganhos__figura" aria-hidden>
              {figura}
            </span>
          ) : null}
          <Ladrilho icone={icone} cor={cor} />
          <b>{texto}</b>
          {detalhe ? <span className="kz-apoio"> {detalhe}</span> : null}
        </li>
      ))}
      {mais ? (
        <li>
          <b aria-hidden>{mais.texto}</b>
          <span className="sr-only">{mais.rotulo}</span>
        </li>
      ) : null}
    </ul>
  )
}

/**
 * Comemora o que é raro, em tela cheia: curso completo, trilha completa, faixa nova, ferramenta
 * nova, aniversário. Do Arquiteto em diante, um cartão com o resumo do que a pessoa fez. Com
 * `onFechar` abre por cima da tela, como a `Janela`; sem ele, ocupa o lugar onde foi posta.
 */
export function Festa({
  titulo,
  children,
  figura,
  figuraEhZappy = true,
  ouvir,
  resumo,
  acoes,
  cor = 'verde',
  efeito,
  onFechar,
  foraFecha = false,
  className,
}: {
  titulo: ReactNode
  children?: ReactNode
  figura: ReactNode
  /** O Zappy no tamanho da faixa. Outra figura traz a medida dela. */
  figuraEhZappy?: boolean
  ouvir?: ReactNode
  /** O que ganhou ou o que fez. */
  resumo?: ReactNode
  /** O amarelo primeiro. Recebe `fechar` quando a festa abre por cima da tela. */
  acoes: ReactNode | ((fechar: () => void) => ReactNode)
  cor?: CorDeFuncao
  /** O confete e o som, que precisam nascer dentro da festa. */
  efeito?: ReactNode
  onFechar?: () => void
  /** No cartão (do Arquiteto em diante) tocar fora também fecha, no lugar do X. */
  foraFecha?: boolean
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useDialogoAberto(ref)
  const fechar = () => ref.current?.close()
  const Titulo = onFechar ? 'h2' : 'h1'
  const festa = (
    <section className={clsx('kz-festa', className)} style={tinta(cor)}>
      {PAPEIS.map((papel) => (
        <i
          key={`${papel.estilo.left} ${papel.estilo.top}`}
          aria-hidden
          className="kz-festa__papel"
          style={papel.estilo}
        />
      ))}
      {efeito}
      {onFechar && !foraFecha ? <Fechar className="kz-festa__fechar" onClick={fechar} /> : null}
      <div className="kz-festa__miolo">
        {figuraEhZappy ? <Figura>{figura}</Figura> : figura}
        <div className="kz-linha">
          <Titulo id={id} className="kz-titulo">
            {titulo}
          </Titulo>
          {ouvir}
        </div>
        {children ? <p>{children}</p> : null}
        {resumo}
        <div className="kz-acoes">{typeof acoes === 'function' ? acoes(fechar) : acoes}</div>
      </div>
    </section>
  )
  if (!onFechar) return festa
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={(evento) => {
        if (!evento.currentTarget.open) onFechar()
      }}
      onClick={(evento) => {
        if (foraFecha && !(evento.target as Element).closest('.kz-festa__miolo')) fechar()
      }}
      className="kz-festa-aberta"
    >
      {festa}
    </dialog>
  )
}
