'use client'

import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { type LucideIcon, X } from 'lucide-react'
import { type ReactNode, useEffect, useId, useRef } from 'react'
import { cn } from '@/lib/cn'
import type { FaiscaParte } from '../faisca/faisca-parts'
import { Ladrilho } from './pagina'

/**
 * A janela do Explorador (proposta de 24/12/2026): o fundo escurece, há um só botão forte e o
 * "Fechar" fica sempre no mesmo canto. É um `<dialog>` de verdade: o foco fica preso nela, Esc
 * fecha e quem abriu recebe o foco de volta. Quem chama só monta a janela enquanto ela está aberta.
 */
export function JanelaDoExplorador({
  titulo,
  texto,
  ouvir,
  arte,
  onClose,
  children,
  acoes,
  className,
  alerta = false,
}: {
  titulo: string
  texto?: string | null
  /** O que o Ouvir lê; sem isso, o título e o texto. */
  ouvir?: readonly string[]
  arte?: ReactNode
  onClose: () => void
  children?: ReactNode
  /** Os botões; recebem `fechar` quando precisam fechar a janela. */
  acoes?: ReactNode | ((fechar: () => void) => ReactNode)
  className?: string
  /** A falha é lida na hora pelo leitor de tela. */
  alerta?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const janela = ref.current
    janela?.showModal()
    return () => janela?.close()
  }, [])
  const fechar = () => ref.current?.close()
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose()
      }}
      className={cn(
        'm-auto max-h-[92dvh] w-[min(46rem,calc(100vw-1.5rem))] overflow-auto overscroll-contain rounded-[1.75rem] bg-white p-5 text-(--sz-ink) shadow-[0_6px_0_#16213d] backdrop:bg-[rgb(15_26_51/0.66)] md:p-8',
        className,
      )}
    >
      <div role={alerta ? 'alert' : undefined} className="flex flex-col gap-5">
        <div className="flex items-start gap-4 md:items-center md:gap-5">
          {arte ? <div className="shrink-0 max-sm:hidden">{arte}</div> : null}
          <div className="min-w-0 flex-1">
            <h2 id={id} className="sz-display m-0 text-3xl leading-tight [overflow-wrap:anywhere]">
              {titulo}
            </h2>
            {texto ? <p className="m-0 mt-1 font-extrabold text-lg leading-snug">{texto}</p> : null}
          </div>
          <ZappyOuvirButton
            textos={ouvir ?? [titulo, texto ?? '']}
            compacto
            className="fx-ouvir shrink-0"
          />
          <button
            type="button"
            aria-label="Fechar"
            onClick={fechar}
            className="grid size-13 shrink-0 place-items-center rounded-2xl bg-(--sz-ground-alt) text-(--sz-ink)"
          >
            <X className="size-7" strokeWidth={3} aria-hidden />
          </button>
        </div>
        {children}
        {acoes ? (
          <div className="flex flex-wrap gap-3 [&>*]:min-h-14 max-sm:[&>*]:w-full">
            {typeof acoes === 'function' ? acoes(fechar) : acoes}
          </div>
        ) : null}
      </div>
    </dialog>
  )
}

/** As respostas de tocar das janelas: o ícone na cor, a palavra e o anel azul na escolhida. */
export function EscolhasComFigura<T extends string>({
  opcoes,
  escolhidas,
  onEscolher,
  rotulo,
  desligado = false,
  className,
}: {
  opcoes: readonly {
    id: T
    texto: string
    icone: LucideIcon
    cor: FaiscaParte | `#${string}`
  }[]
  escolhidas: readonly T[]
  onEscolher: (id: T) => void
  rotulo: string
  desligado?: boolean
  className?: string
}) {
  return (
    <div role="group" aria-label={rotulo} className={cn('grid gap-3 sm:grid-cols-2', className)}>
      {opcoes.map((opcao) => {
        const marcada = escolhidas.includes(opcao.id)
        return (
          <button
            key={opcao.id}
            type="button"
            aria-pressed={marcada}
            disabled={desligado}
            onClick={() => onEscolher(opcao.id)}
            className={cn(
              'flex min-h-18 items-center gap-3.5 rounded-[1.25rem] px-4 py-2.5 text-left font-black text-lg leading-tight disabled:opacity-60',
              marcada
                ? 'bg-[#eaf0ff] shadow-[0_0_0_4px_var(--sz-action),0_5px_0_4px_var(--sz-action-step)]'
                : 'bg-white shadow-[0_0_0_2px_var(--sz-line),0_4px_0_2px_var(--sz-card-step)]',
            )}
          >
            <Ladrilho icone={opcao.icone} cor={opcao.cor} className="size-11" />
            {opcao.texto}
          </button>
        )
      })}
    </div>
  )
}
