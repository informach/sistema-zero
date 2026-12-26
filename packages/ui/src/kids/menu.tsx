'use client'

import { clsx } from 'clsx'
import {
  type ComponentPropsWithoutRef,
  type ElementType,
  type ReactNode,
  useId,
  useRef,
} from 'react'
import { useDialogoAberto } from './dialogo'
import { Ladrilho } from './ladrilho'
import { Fechar } from './quadrado'
import type { CorDeFuncao } from './regua'
import { etiqueta, type Icone } from './tipos'

/**
 * Uma linha do menu: o quadrado na cor do lugar e o nome. É a mesma no menu do lado, na barra do
 * celular, na gaveta de um grupo e no menu da conta, sempre dentro de um `.kz-menu` marinho. Sem
 * `icone`, é a página de dentro de um grupo.
 */
export function ItemDoMenu<C extends ElementType = 'a'>({
  como,
  icone,
  cor,
  figura,
  atual = false,
  lado,
  className,
  children,
  ...resto
}: {
  como?: C
  icone?: Icone
  /** Sem cor, o quadrado neutro do menu. */
  cor?: CorDeFuncao
  /** No lugar do quadrado: o rosto de quem está usando. */
  figura?: ReactNode
  /** A página de agora. */
  atual?: boolean
  /** No fim da linha: a seta do grupo, os recados novos, "abre em outra aba". */
  lado?: ReactNode
  className?: string
  children: ReactNode
} & Omit<
  ComponentPropsWithoutRef<C>,
  'como' | 'icone' | 'cor' | 'figura' | 'atual' | 'lado' | 'className' | 'children'
>) {
  const Etiqueta = etiqueta(como, 'a')
  return (
    <Etiqueta
      {...(como === 'button' ? { type: 'button' } : {})}
      {...resto}
      aria-current={atual ? 'page' : undefined}
      className={clsx('kz-menu__item', className)}
    >
      {figura ?? (icone ? <Ladrilho icone={icone} cor={cor} /> : null)}
      <span className="kz-menu__nome">{children}</span>
      {lado}
    </Etiqueta>
  )
}

/** Quantos recados novos há, num selo quente. Quem usa diz o número por extenso no nome do link. */
export function Contagem({ quantos }: { quantos: number }) {
  return quantos > 0 ? (
    <span className="kz-contagem" aria-hidden>
      {quantos > 9 ? '9+' : quantos}
    </span>
  ) : null
}

/** Um atalho no alto do celular: só o quadrado, do tamanho do dedo. */
export function QuadradoDoMenu<C extends ElementType = 'a'>({
  como,
  rotulo,
  icone,
  cor,
  quantos = 0,
  ...resto
}: {
  como?: C
  rotulo: string
  icone: Icone
  cor?: CorDeFuncao
  quantos?: number
} & Omit<ComponentPropsWithoutRef<C>, 'como' | 'rotulo' | 'icone' | 'cor' | 'quantos'>) {
  const Etiqueta = etiqueta(como, 'a')
  return (
    <Etiqueta {...resto} aria-label={rotulo} className="kz-menu__quadrado">
      <Ladrilho icone={icone} cor={cor} />
      <Contagem quantos={quantos} />
    </Etiqueta>
  )
}

/**
 * O menu que abre por cima da página: o da conta, ao lado do menu ou no alto do celular, e a gaveta
 * de um grupo, que sobe da barra. Fecha no X, no Esc e com um toque fora. Quem chama só monta
 * enquanto está aberto.
 */
export function MenuAberto({
  lugar,
  figura,
  titulo,
  frase,
  onFechar,
  children,
}: {
  lugar: 'lado' | 'alto' | 'gaveta'
  figura?: ReactNode
  titulo: ReactNode
  frase?: ReactNode
  onFechar: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useDialogoAberto(ref)
  const fechar = () => ref.current?.close()
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) fechar()
      }}
      onClose={(evento) => {
        if (!evento.currentTarget.open) onFechar()
      }}
      className={`kz-menu kz-menu--aberto kz-menu--${lugar}`}
    >
      <div className="kz-menu__miolo">
        <div className="kz-menu__topo">
          {figura}
          <div>
            <h2 id={id} className="kz-secao">
              {titulo}
            </h2>
            {frase}
          </div>
          <Fechar onClick={fechar} />
        </div>
        <div className="kz-menu__lista">{children}</div>
      </div>
    </dialog>
  )
}
