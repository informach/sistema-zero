import type { SectionProgressView } from '@sistemazero/core/learning'
import { Check, Coins, Flame, Pencil, Route, Zap } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * As peças do Explorador (7–8 anos), da proposta visual de 11/12/2026. Usam a base `fx-*` da Faísca
 * um passo menor e trazem o que o Explorador já tem e a Faísca não: XP, moedas, dias seguidos, liga
 * e missões, como na coluna da direita do Duolingo. Todo número vem com uma marca ao lado (o fogo,
 * a moeda, a barra), como o guia pede: marcas concretas antes de contadores.
 */

/** Os três números do topo: dias seguidos, moedas e XP. Cada um leva à página onde ele mora. */
export function ExploradorNumeros({
  dias,
  moedas,
  xp,
  mostrarDias,
}: {
  dias: number
  moedas: number | null
  xp: number
  /** Os pais podem esconder a sequência de dias (`parentShowsStreak`). */
  mostrarDias: boolean
}) {
  return (
    <ul className="m-0 flex list-none flex-wrap items-center gap-1 p-0">
      {mostrarDias ? (
        <li>
          <Link
            href="/perfil"
            prefetch={false}
            aria-label={`${dias} ${dias === 1 ? 'dia seguido' : 'dias seguidos'}`}
            className="flex min-h-11 items-center gap-2 rounded-2xl px-3 font-black text-[#e8590c] text-xl hover:bg-(--sz-surface-2)"
          >
            <Flame className="size-7" fill="currentColor" strokeWidth={1.5} aria-hidden />
            {dias}
          </Link>
        </li>
      ) : null}
      {moedas !== null ? (
        <li>
          <Link
            href="/perfil"
            prefetch={false}
            aria-label={`${moedas} moedas Zappy`}
            className="flex min-h-11 items-center gap-2 rounded-2xl px-3 font-black text-[#8a6100] text-xl hover:bg-(--sz-surface-2)"
          >
            <Coins className="size-7" strokeWidth={2} aria-hidden />
            {moedas}
          </Link>
        </li>
      ) : null}
      <li>
        <Link
          href="/perfil"
          prefetch={false}
          aria-label={`${xp} pontos de experiência`}
          className="flex min-h-11 items-center gap-2 rounded-2xl px-3 font-black text-(--sz-action) text-xl hover:bg-(--sz-surface-2)"
        >
          <Zap className="size-7" fill="currentColor" strokeWidth={1.5} aria-hidden />
          {xp} XP
        </Link>
      </li>
    </ul>
  )
}

/**
 * O topo das páginas do Construtor (proposta visual de 11/12/2026): o título, a frase da página e,
 * à direita, os números. Sem o Ouvir: nesta faixa a criança já lê sozinha.
 */
export function ConstrutorTopo({
  titulo,
  frase,
  extra,
}: {
  titulo: string
  frase?: string
  extra?: ReactNode
}) {
  return (
    <header className="flex flex-wrap items-center gap-4">
      <div className="min-w-0 flex-[1_1_16rem]">
        <h1 className="sz-display text-4xl md:text-5xl">{titulo}</h1>
        {frase ? <p className="mt-1 font-bold text-(--sz-ink-muted) text-lg">{frase}</p> : null}
      </div>
      {extra}
    </header>
  )
}

/** Uma parte da aula como a criança vê: feita, a de agora ou depois. */
export interface ParteDaAula {
  titulo: string
  estado: 'feito' | 'agora' | 'depois'
}

/** As partes da aula a partir do progresso: as concluídas, a primeira aberta e o resto. */
export function partesDaAula(progress: SectionProgressView | null | undefined): ParteDaAula[] {
  const secoes = progress?.sections ?? []
  let agoraMarcado = false
  return secoes.map((secao) => {
    if (secao.status === 'completed') return { titulo: secao.title, estado: 'feito' }
    if (!agoraMarcado) {
      agoraMarcado = true
      return { titulo: secao.title, estado: 'agora' }
    }
    return { titulo: secao.title, estado: 'depois' }
  })
}

/**
 * As partes da aula como o plano do Construtor (proposta visual de 11/12/2026, prancha P1): Feito,
 * Fazendo e A fazer, uma linha por parte, para a criança ver o que já fez e o que falta.
 */
export function PlanoDasPartes({ partes }: { partes: readonly ParteDaAula[] }) {
  if (!partes.length) return null
  const rotulo = { feito: 'Feito', agora: 'Fazendo', depois: 'A fazer' } as const
  return (
    <ol aria-label="Seu plano nesta aula" className="m-0 flex list-none flex-col gap-1.5 p-0">
      {partes.map((parte, index) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das partes é fixa na aula
          key={index}
          aria-current={parte.estado === 'agora' ? 'step' : undefined}
          className={cn(
            'flex min-h-9 items-center gap-2.5 rounded-xl font-bold',
            parte.estado === 'agora' && 'bg-(--sz-over-action) px-2.5 text-(--sz-action)',
            parte.estado === 'depois' && 'text-(--sz-ink-muted)',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'grid size-6 shrink-0 place-items-center rounded-lg',
              parte.estado === 'feito' && 'bg-[#2fbf71] text-white',
              parte.estado === 'agora' && 'bg-(--sz-action) text-white',
              parte.estado === 'depois' && 'shadow-[inset_0_0_0_2px_var(--sz-line)]',
            )}
          >
            {parte.estado === 'feito' ? (
              <Check className="size-4" strokeWidth={3} />
            ) : parte.estado === 'agora' ? (
              <Pencil className="size-3.5" strokeWidth={2.5} />
            ) : null}
          </span>
          <span className="min-w-0">
            {rotulo[parte.estado]}: {parte.titulo}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** As bolinhas das partes da aula, com o nome embaixo. */
export function PartesDaAula({ partes }: { partes: readonly ParteDaAula[] }) {
  if (!partes.length) return null
  return (
    <ol aria-label="Partes da aula" className="m-0 flex list-none flex-wrap gap-4 p-0">
      {partes.map((parte, index) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das partes é fixa na aula
          key={index}
          className="flex w-16 flex-col items-center gap-1.5 text-center"
          aria-current={parte.estado === 'agora' ? 'step' : undefined}
        >
          <span
            aria-hidden
            className={cn(
              'grid size-11 place-items-center rounded-full font-black',
              parte.estado === 'feito' && 'bg-[#2fbf71] text-white shadow-[0_4px_0_#0b7a54]',
              parte.estado === 'agora' &&
                'bg-(--sz-action) text-white shadow-[0_4px_0_var(--sz-action-step)] ring-(--sz-over-action) ring-[5px]',
              parte.estado === 'depois' &&
                'bg-white text-(--sz-ink-muted) shadow-[inset_0_0_0_3px_var(--sz-line)]',
            )}
          >
            {parte.estado === 'feito' ? <Check className="size-6" strokeWidth={3} /> : index + 1}
          </span>
          <span
            className={cn(
              'line-clamp-2 font-extrabold text-sm leading-tight',
              parte.estado === 'agora' ? 'text-(--sz-action)' : 'text-(--sz-ink-muted)',
            )}
          >
            {parte.titulo}
          </span>
        </li>
      ))}
    </ol>
  )
}

const NUMERO = {
  dias: { Icone: Flame, cor: '#e8590c', fundo: '#ffe8d6', cheio: true },
  xp: { Icone: Zap, cor: '#1b5cf3', fundo: '#e2ebff', cheio: true },
  moedas: { Icone: Coins, cor: '#8a6100', fundo: '#fff3c4', cheio: false },
  trilhas: { Icone: Route, cor: '#0b7a54', fundo: '#dcf0e4', cheio: false },
} as const

/** Um número grande do percurso (Meu espaço do Explorador), com a marca ao lado. */
export function NumeroGrande({
  tipo,
  valor,
  rotulo,
}: {
  tipo: keyof typeof NUMERO
  valor: string
  rotulo: string
}) {
  const { Icone, cor, fundo, cheio } = NUMERO[tipo]
  return (
    <li className="fx-carta flex items-center gap-4 p-4 md:p-5">
      <span
        aria-hidden
        className="grid size-13 shrink-0 place-items-center rounded-2xl"
        style={{ background: fundo, color: cor }}
      >
        <Icone
          className="size-7"
          fill={cheio ? 'currentColor' : 'none'}
          strokeWidth={cheio ? 1.5 : 2}
        />
      </span>
      <span className="flex flex-col">
        <b className="sz-display text-3xl leading-none">{valor}</b>
        <span className="mt-1 font-extrabold text-(--sz-ink-muted) text-sm">{rotulo}</span>
      </span>
    </li>
  )
}
