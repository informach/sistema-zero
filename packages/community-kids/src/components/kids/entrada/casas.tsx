'use client'

import { Undo2, Users } from 'lucide-react'
import type { Ref } from 'react'
import { cn } from '@/lib/cn'
import { ChameUmAdulto } from '../faisca/chame-um-adulto'

/** As letras do código, sem o hífen e os espaços. */
export const letrasDoCodigo = (codigo: string) => codigo.replace(/[ -]/g, '')
export const TAMANHO_DO_CODIGO = 10

const grupos = [
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8, 9],
] as const

/**
 * O código em casas, uma por letra (5 e 5, como a família recebe). O campo é um só, de verdade, por
 * cima das casas: colar, apagar, o teclado do aparelho e o leitor de tela funcionam como sempre.
 */
export function CasasDoCodigo({
  valor,
  onChange,
  erro = false,
  desligado = false,
  descritoPor,
  campoRef,
}: {
  valor: string
  onChange: (valor: string) => void
  erro?: boolean
  desligado?: boolean
  descritoPor: string
  campoRef?: Ref<HTMLInputElement>
}) {
  const letras = letrasDoCodigo(valor)
  return (
    <div className="relative">
      <input
        ref={campoRef}
        id="study-code"
        aria-label="Código de acesso"
        aria-invalid={erro || undefined}
        aria-describedby={descritoPor}
        value={valor}
        onChange={(event) => onChange(event.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, ''))}
        // O cursor fica no fim: a casa acesa é sempre a próxima.
        onSelect={(event) => {
          const campo = event.currentTarget
          const fim = campo.value.length
          if (campo.selectionStart === campo.selectionEnd && campo.selectionEnd !== fim)
            campo.setSelectionRange(fim, fim)
        }}
        disabled={desligado}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={21}
        className="peer absolute inset-0 z-10 size-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
      />
      <div
        aria-hidden
        className="flex flex-col items-center justify-center gap-3 rounded-3xl p-1 peer-focus-visible:outline-3 peer-focus-visible:outline-(--sz-action) peer-focus-visible:outline-offset-4 sm:flex-row sm:gap-5"
      >
        {grupos.map((grupo) => (
          <span key={grupo[0]} className="grid w-full grid-cols-5 gap-2">
            {grupo.map((casa) => (
              <span
                key={casa}
                className={cn(
                  'sz-display grid aspect-[4/5] max-h-20 w-full place-items-center rounded-2xl text-3xl md:text-4xl',
                  letras[casa] ? 'bg-white' : 'bg-(--sz-ground-alt)',
                  erro
                    ? 'shadow-[inset_0_0_0_4px_#b55a00]'
                    : casa === letras.length
                      ? 'shadow-[inset_0_0_0_4px_var(--sz-action)]'
                      : 'shadow-[inset_0_0_0_3px_#b9c6d9]',
                )}
              >
                {letras[casa] ?? ''}
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  )
}

/** As casas do número secreto: quatro, ou seis quando a criança passa do quarto. */
export function CasasDoNumero({ quantos, erro = false }: { quantos: number; erro?: boolean }) {
  const casas = quantos > 4 ? 6 : 4
  return (
    <div aria-hidden className="flex justify-center gap-3 md:gap-4">
      {Array.from({ length: casas }, (_, casa) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a posição É a casa
          key={casa}
          className={cn(
            'size-12 rounded-2xl md:size-15 md:rounded-[1.25rem]',
            casa < quantos
              ? 'bg-(--sz-action)'
              : erro
                ? 'shadow-[inset_0_0_0_4px_#b55a00]'
                : 'shadow-[inset_0_0_0_4px_#b9c6d9]',
          )}
        />
      ))}
    </div>
  )
}

const TECLA =
  'grid min-h-16 place-items-center rounded-2xl bg-white text-(--sz-ink) shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)] active:translate-y-1 active:shadow-[0_0_0_2px_var(--sz-line),0_1px_0_2px_var(--sz-card-step)] disabled:opacity-60 md:min-h-[4.5rem] focus-visible:outline-3 focus-visible:outline-(--sz-action) focus-visible:outline-offset-4'

/** O teclado grande do número secreto: os números, chamar um adulto e apagar. */
export function TecladoDoNumero({
  onNumero,
  onApagar,
  desligado = false,
}: {
  onNumero: (numero: string) => void
  onApagar: () => void
  desligado?: boolean
}) {
  // Apertar uma tecla da tela não tira o foco do campo: o teclado do computador segue valendo.
  const segurarFoco = (event: { preventDefault: () => void }) => event.preventDefault()
  const numero = (valor: string) => (
    <button
      key={valor}
      type="button"
      disabled={desligado}
      onMouseDown={segurarFoco}
      onClick={() => onNumero(valor)}
      className={cn(TECLA, 'sz-display text-3xl')}
    >
      {valor}
    </button>
  )
  return (
    <div role="group" aria-label="Números" className="grid grid-cols-3 gap-3 md:gap-3.5">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(numero)}
      <ChameUmAdulto
        gatilho={(abrir) => (
          <button type="button" aria-label="Chamar um adulto" onClick={abrir} className={TECLA}>
            <Users className="size-8" strokeWidth={2.5} aria-hidden />
          </button>
        )}
      />
      {numero('0')}
      <button
        type="button"
        aria-label="Apagar"
        disabled={desligado}
        onMouseDown={segurarFoco}
        onClick={onApagar}
        className={TECLA}
      >
        <Undo2 className="size-8" strokeWidth={2.75} aria-hidden />
      </button>
    </div>
  )
}
