'use client'

import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowLeft, Users } from 'lucide-react'
import { type CSSProperties, type ReactNode, useId, useRef } from 'react'
import { cn } from '@/lib/cn'
import { KidsMascot } from '../mascot'
import { corDa } from './faisca-parts'

const FALA = 'Chame um adulto. Ele vai ver com você.'

/**
 * "Chamar um adulto" da Faísca (proposta visual de 11/12/2026, pranchas P9 e P10). O guia pede
 * ensaiar parar e chamar um adulto diante do que é inesperado; a janela não decide nada pela
 * criança: só convida a chamar e volta para o que ela fazia.
 */
export function ChameUmAdulto({
  grande = true,
  branco = false,
  bloco,
  gatilho,
  className,
}: {
  grande?: boolean
  /** O botão branco, ao lado do "Tentar de novo" dos estados de espera e de falha (16/12/2026). */
  branco?: boolean
  /**
   * O bloco de uma ferramenta fora do acesso da conta no Criar da Faísca: o próprio bloco (cinza,
   * com o cadeado no desenho) abre a janela, e "Chamar um adulto" fica no lugar da frase.
   */
  bloco?: { titulo: string; desenho: ReactNode }
  /** Um botão próprio no lugar do padrão (a tecla do número secreto). */
  gatilho?: (abrir: () => void) => ReactNode
  /** O tamanho da faixa (`fx-botao--ex`), ao lado de outro botão. */
  className?: string
}) {
  const janela = useRef<HTMLDialogElement>(null)
  const titulo = useId()
  return (
    <>
      {gatilho ? (
        gatilho(() => janela.current?.showModal())
      ) : bloco ? (
        <button
          type="button"
          onClick={() => janela.current?.showModal()}
          className="fx-bloco h-full min-h-48 cursor-pointer text-left md:min-h-56 lg:min-h-72"
          style={{ '--fx-cor': '#5b6785', '--fx-degrau': '#434d66' } as CSSProperties}
        >
          <span className="grid flex-1 place-items-center self-stretch px-4 pt-5 [zoom:0.72] lg:px-5 lg:pt-6 lg:[zoom:1]">
            {bloco.desenho}
          </span>
          <span className="self-stretch px-5 pt-3 pb-5 lg:px-6 lg:pt-4 lg:pb-6">
            <span className="sz-display block text-2xl lg:text-3xl">{bloco.titulo}</span>
            <span className="mt-1 block font-extrabold text-lg">Chamar um adulto</span>
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => janela.current?.showModal()}
          className={cn(
            'fx-botao',
            grande && 'fx-botao--g',
            branco && 'fx-botao--branco',
            className,
          )}
          style={
            branco ? undefined : ({ '--fx-cor': '#0f1a33', '--fx-degrau': '#000' } as CSSProperties)
          }
        >
          <Users className={className ? 'size-6' : 'size-8'} aria-hidden />
          Chamar um adulto
        </button>
      )}
      <dialog
        ref={janela}
        aria-labelledby={titulo}
        className="m-auto w-[min(46rem,calc(100vw-2rem))] rounded-[2rem] bg-white p-8 text-center text-(--sz-ink) shadow-[0_0_0_2px_var(--sz-line),0_8px_0_2px_var(--sz-card-step)] backdrop:bg-[rgb(15_26_51/0.62)] md:p-12"
      >
        <div className="flex flex-col items-center gap-6">
          <KidsMascot expression="thinking" className="size-40" />
          <div className="flex flex-wrap items-center justify-center gap-4">
            <h2 id={titulo} className="sz-display text-4xl md:text-5xl">
              Chame um adulto
            </h2>
            <ZappyOuvirButton textos={[FALA]} className="fx-ouvir" />
          </div>
          <p className="font-extrabold text-(--sz-ink-muted) text-2xl">
            Um adulto vai ver com você.
          </p>
          <button
            type="button"
            onClick={() => janela.current?.close()}
            className="fx-botao fx-botao--g"
            style={corDa('ajuda')}
          >
            <Users className="size-8 text-(--sz-ink)" aria-hidden />
            <span className="text-(--sz-ink)">Um adulto está aqui</span>
          </button>
          <button
            type="button"
            onClick={() => janela.current?.close()}
            className="inline-flex min-h-12 items-center gap-2 font-black text-(--sz-action) text-xl"
          >
            <ArrowLeft className="size-6" aria-hidden />
            Voltar para o que eu fazia
          </button>
        </div>
      </dialog>
    </>
  )
}
