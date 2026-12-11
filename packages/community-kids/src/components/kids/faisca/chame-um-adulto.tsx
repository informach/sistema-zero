'use client'

import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowLeft, Users } from 'lucide-react'
import { type CSSProperties, useId, useRef } from 'react'
import { KidsMascot } from '../mascot'
import { corDa } from './faisca-parts'

const FALA = 'Chame um adulto. Ele vai ver com você.'

/**
 * "Chamar um adulto" da Faísca (proposta visual de 11/12/2026, pranchas P9 e P10). O guia pede
 * ensaiar parar e chamar um adulto diante do que é inesperado; a janela não decide nada pela
 * criança: só convida a chamar e volta para o que ela fazia.
 */
export function ChameUmAdulto({ grande = true }: { grande?: boolean }) {
  const janela = useRef<HTMLDialogElement>(null)
  const titulo = useId()
  return (
    <>
      <button
        type="button"
        onClick={() => janela.current?.showModal()}
        className={`fx-botao ${grande ? 'fx-botao--g' : ''}`}
        style={{ '--fx-cor': '#0f1a33', '--fx-degrau': '#000' } as CSSProperties}
      >
        <Users className="size-8" aria-hidden />
        Chamar um adulto
      </button>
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
