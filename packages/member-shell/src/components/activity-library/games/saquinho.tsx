'use client'

import type { FAISCA_CHANCE_ANSWERS, FAISCA_CHANCE_ITEMS } from '@sistemazero/core/activity-games'
import { Ban, Check, Volume2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { CoracaoArte, EstrelaArte, LuaArte, SaquinhoArte } from './faisca-arte'

export type ChanceItem = (typeof FAISCA_CHANCE_ITEMS)[number]
export type ChanceAnswer = (typeof FAISCA_CHANCE_ANSWERS)[number]

/** A peça que sai do saquinho: a estrela sorri e a lua dorme. */
export function ChanceIcon({
  item,
  className,
}: Readonly<{ item: ChanceItem; className?: string }>) {
  const Arte = item === 'estrela' ? EstrelaArte : item === 'coracao' ? CoracaoArte : LuaArte
  return <Arte className={cn('size-10', className)} />
}

/** O saquinho de pano com as peças à vista em cima dele. */
export function Saco({
  cor,
  className,
  children,
  ...rest
}: Readonly<{
  cor?: 'roxo' | 'verde'
  className?: string
  children?: ReactNode
  role?: 'group' | 'img'
  'aria-label'?: string
}>) {
  return (
    <div className={cn('relative w-64 shrink-0', className)} {...rest}>
      <SaquinhoArte cor={cor} className="h-auto w-full" />
      <div className="absolute inset-x-[13%] top-[27%] bottom-[8%] flex flex-wrap content-center items-center justify-center gap-1.5">
        {children}
      </div>
    </div>
  )
}

/** As três respostas: o que cada uma quer dizer, em desenho, palavra e voz. */
export const RESPOSTAS: readonly {
  value: ChanceAnswer
  label: string
  fala: (peca: string) => string
  cor: string
  degrau: string
}[] = [
  {
    value: 'certeza',
    label: 'Com certeza',
    fala: (peca) => `Com certeza. Vai sair ${peca} sempre.`,
    cor: '#d8f5df',
    degrau: '#2f9e4f',
  },
  {
    value: 'pode',
    label: 'Pode ser',
    fala: (peca) => `Pode ser. Às vezes sai ${peca}, às vezes não.`,
    cor: '#fff0c2',
    degrau: '#d08a00',
  },
  {
    value: 'impossivel',
    label: 'Não tem como',
    fala: (peca) => `Não tem como. Nunca vai sair ${peca}.`,
    cor: '#ffe0e4',
    degrau: '#d43c5a',
  },
]

/** A figura da resposta: a peça com o visto, com a dúvida ou riscada. */
function RespostaArte({ value, item }: Readonly<{ value: ChanceAnswer; item: ChanceItem }>) {
  return (
    <span className="relative flex size-20 items-center justify-center" aria-hidden="true">
      <ChanceIcon item={item} className={cn('size-16', value === 'impossivel' && 'opacity-60')} />
      {value === 'impossivel' ? (
        <Ban className="absolute size-20 text-[var(--kz-vermelho)]" strokeWidth={2.4} />
      ) : (
        <span
          className="absolute -right-1 -bottom-1 flex size-9 items-center justify-center rounded-full border-4 border-white font-black text-white text-xl"
          style={{ background: value === 'certeza' ? '#2f9e4f' : '#d08a00' }}
        >
          {value === 'certeza' ? <Check className="size-5" strokeWidth={4} /> : '?'}
        </span>
      )}
    </span>
  )
}

/** Uma pergunta só, com a peça em destaque, e as três respostas lado a lado. */
export function PerguntaDoSaquinho({
  item,
  nome,
  escolhida,
  errada,
  disabled,
  onPick,
  onSay,
}: Readonly<{
  item: ChanceItem
  nome: string
  escolhida: ChanceAnswer | null
  errada: boolean
  disabled: boolean
  onPick: (value: ChanceAnswer) => void
  onSay: (text: string) => void
}>) {
  return (
    <div
      role="group"
      aria-label={`Vai sair ${nome}?`}
      className="fg-pop flex flex-col items-center gap-4"
    >
      <p className="m-0 flex items-center gap-3 rounded-3xl bg-white px-5 py-2 font-black text-2xl text-[var(--sz-ink)] shadow-[0_4px_0_var(--sz-card-step)]">
        <ChanceIcon item={item} className="size-12" />
        Vai sair {nome}?
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {RESPOSTAS.map((resposta) => (
          <div key={resposta.value} className="flex flex-col items-center gap-2">
            <button
              type="button"
              disabled={disabled}
              aria-pressed={escolhida === resposta.value}
              aria-label={resposta.label}
              onClick={() => onPick(resposta.value)}
              className={cn(
                'flex w-36 flex-col items-center gap-1 rounded-3xl border-4 border-white px-2 py-3 font-black text-[var(--sz-ink)] text-lg leading-tight',
                escolhida === resposta.value &&
                  (errada ? 'fg-wrong ring-4 ring-rose-400' : 'ring-4 ring-amber-400'),
              )}
              style={{ background: resposta.cor, boxShadow: `0 6px 0 ${resposta.degrau}` }}
            >
              <RespostaArte value={resposta.value} item={item} />
              {resposta.label}
            </button>
            <button
              type="button"
              aria-label={`Ouvir: ${resposta.label}`}
              onClick={() => onSay(resposta.fala(nome))}
              className="flex size-12 items-center justify-center rounded-full bg-white text-[var(--sz-action)] shadow-[0_3px_0_var(--sz-card-step)]"
            >
              <Volume2 className="size-6" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
