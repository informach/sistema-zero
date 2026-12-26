import { clsx } from 'clsx'
import { ChevronRight } from 'lucide-react'
import { type ComponentPropsWithoutRef, type ElementType, type ReactNode, useId } from 'react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import { etiqueta, type Icone } from './tipos'

type TextoDaLinha = {
  /** O quadrado colorido do assunto. */
  icone?: Icone
  cor?: CorDeFuncao
  /** No lugar do quadrado: uma foto, um rosto, a capa. */
  figura?: ReactNode
  nome: ReactNode
  frase?: ReactNode
}

function Texto({ icone, cor = 'azul', figura, nome, frase, id }: TextoDaLinha & { id?: string }) {
  return (
    <>
      {figura ?? (icone ? <Ladrilho icone={icone} cor={cor} /> : null)}
      <span className="kz-item__texto">
        <b className="kz-nome" id={id}>
          {nome}
        </b>
        {frase ? (
          <span className="kz-apoio" id={id && `${id}-frase`}>
            {frase}
          </span>
        ) : null}
      </span>
    </>
  )
}

/** Poucas coisas do mesmo assunto, uma embaixo da outra. */
export function Lista({
  juntas = false,
  emPar = false,
  className,
  children,
}: {
  juntas?: boolean
  /** Duas por linha quando cabem. */
  emPar?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <ul
      className={clsx(
        'kz-lista',
        juntas && 'kz-lista--juntas',
        emPar && 'kz-lista--em-par',
        className,
      )}
    >
      {children}
    </ul>
  )
}

/** Uma linha da `Lista`: só conta, ou leva a um lugar quando recebe `como` (link ou botão). */
export function Linha<C extends ElementType = 'div'>({
  como,
  icone,
  cor,
  figura,
  nome,
  frase,
  lado,
  className,
  ...resto
}: TextoDaLinha & {
  como?: C
  /** No fim da linha: a contagem, um selo. Quem leva a um lugar ganha a seta. */
  lado?: ReactNode
  className?: string
} & Omit<ComponentPropsWithoutRef<C>, keyof TextoDaLinha | 'como' | 'lado' | 'className'>) {
  const Etiqueta = etiqueta(como, 'div')
  return (
    <li>
      <Etiqueta
        {...(como === 'button' ? { type: 'button' } : {})}
        {...resto}
        className={clsx('kz-carta kz-item', className)}
      >
        <Texto icone={icone} cor={cor} figura={figura} nome={nome} frase={frase} />
        {lado}
        {como ? <Desenho icone={ChevronRight} traco={3} /> : null}
      </Etiqueta>
    </li>
  )
}

/** Liga ou desliga uma preferência na hora. A linha inteira é o botão. */
export function Interruptor({
  onMudar,
  ...resto
}: TextoDaLinha & {
  ligado: boolean
  onMudar: (ligado: boolean) => void
  desligado?: boolean
}) {
  return (
    <InterruptorComId {...resto} id={useId()} liga={{ onClick: () => onMudar(!resto.ligado) }} />
  )
}

/** A mesma linha para quem já tem o nome dela: a moldura dos jogos, que não é React. */
export function InterruptorComId({
  id,
  liga,
  ligado,
  desligado = false,
  ...texto
}: TextoDaLinha & {
  id: string
  liga: ComponentPropsWithoutRef<'button'>
  ligado: boolean
  desligado?: boolean
}) {
  // O leitor de tela diz o nome e, à parte, a frase.
  return (
    <li>
      <button
        type="button"
        {...liga}
        role="switch"
        aria-labelledby={id}
        aria-describedby={texto.frase ? `${id}-frase` : undefined}
        aria-checked={ligado}
        disabled={desligado}
        className="kz-carta kz-item"
      >
        <Texto {...texto} id={id} />
        <span className="kz-chave" aria-hidden />
      </button>
    </li>
  )
}
