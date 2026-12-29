'use client'

import { clsx } from 'clsx'
import { type ComponentPropsWithoutRef, type ReactNode, useEffect, useId, useRef } from 'react'
import { Desenho } from './icone'
import { Fechar } from './quadrado'
import type { Icone } from './tipos'

/**
 * O painel aberto por um botão da barra (Mais opções, Versões, Me ajuda): fica ao lado do trabalho,
 * no lugar da coluna da direita, e nunca por cima dele. Esc fecha, e quem abriu recebe o foco de
 * volta. Quem chama só o monta enquanto está aberto e decide o lugar na tela.
 */
export function PainelDoEditor({
  titulo,
  ouvir,
  largo = false,
  quieto = false,
  pe,
  onFechar,
  className,
  children,
  ...resto
}: {
  titulo: string
  ouvir?: ReactNode
  /** Duas colunas de opções. */
  largo?: boolean
  /** Já abriu junto com a tela, sem ninguém pedir: não puxa o foco. */
  quieto?: boolean
  /** No fim do painel: "Chamar um adulto", "Ver tudo". */
  pe?: ReactNode
  onFechar: () => void
} & Omit<ComponentPropsWithoutRef<'aside'>, 'title'>) {
  const painel = useRef<HTMLElement>(null)
  const id = useId()
  const puxaOFoco = useRef(!quieto)
  useEffect(() => {
    const este = painel.current
    const antes = document.activeElement
    if (puxaOFoco.current) este?.focus({ preventScroll: true })
    return () => {
      const agora = document.activeElement
      const saiuDaqui = !agora || agora === document.body || este?.contains(agora)
      if (saiuDaqui && antes instanceof HTMLElement) antes.focus({ preventScroll: true })
    }
  }, [])
  return (
    <aside
      {...resto}
      ref={painel}
      tabIndex={-1}
      aria-labelledby={id}
      onKeyDown={(evento) => {
        if (evento.key !== 'Escape') return
        evento.stopPropagation()
        onFechar()
      }}
      className={clsx('kz-painel', largo && 'kz-painel--largo', className)}
    >
      <div className="kz-painel__alto">
        <h2 id={id} className="kz-secao">
          {titulo}
        </h2>
        {ouvir}
        <Fechar onClick={onFechar} />
      </div>
      {children}
      {pe ? <div className="kz-painel__pe">{pe}</div> : null}
    </aside>
  )
}

/** Um grupo de opções com o nome em cima. */
export function Opcoes({ nome, children }: { nome: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="kz-opcoes">
      <h3 id={id} className="kz-opcoes__nome">
        {nome}
      </h3>
      <div className="kz-opcoes__grade">{children}</div>
    </section>
  )
}

/**
 * Uma opção do painel: o desenho e a palavra. Com `frase`, que diz para onde aquilo leva, ocupa a
 * linha inteira. `ligada` marca o que está à vista ("Mostrar o jogo").
 */
export function Opcao({
  icone,
  nome,
  frase,
  ligada,
  className,
  ...resto
}: {
  icone: Icone
  nome: string
  frase?: string
  ligada?: boolean
} & Omit<ComponentPropsWithoutRef<'button'>, 'children'>) {
  const id = useId()
  return (
    <button
      type="button"
      aria-pressed={ligada}
      aria-labelledby={id}
      aria-describedby={frase ? `${id}-frase` : undefined}
      {...resto}
      className={clsx('kz-opcao', frase && 'kz-opcao--larga', className)}
    >
      <Desenho icone={icone} />
      <span>
        <span id={id} className="kz-opcao__nome">
          {nome}
        </span>
        {frase ? (
          <span id={`${id}-frase`} className="kz-opcao__frase">
            {frase}
          </span>
        ) : null}
      </span>
    </button>
  )
}
