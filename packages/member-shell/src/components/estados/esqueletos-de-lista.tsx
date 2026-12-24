import { cn } from '../../lib/cn'

/**
 * Uma lista chegando (24/12/2026): ela já aparece no formato dela, no lugar de "Buscando…" solto.
 * `criacoes`: os cartões com a cor de cada ferramenta; `linhas`: recados, avisos, pedidos e
 * oficinas. Sem `'use client'`: serve de `fallback` num Server Component.
 */
const CORES = ['#c9d9f8', '#ded3fb', '#bfe9e6', '#fbdfb8', '#c9d9f8', '#ded3fb'] as const
const NOMES = ['64%', '48%', '72%', '56%', '44%', '66%'] as const
const ASSUNTOS = [
  ['38%', '72%'],
  ['30%', '60%'],
  ['44%', '66%'],
  ['34%', '54%'],
] as const

function Barra({ largura, className }: { largura: string; className?: string }) {
  return (
    <span
      className={cn(
        'block animate-pulse rounded-xl bg-muted motion-reduce:animate-none',
        className,
      )}
      style={{ width: largura }}
    />
  )
}

export function EsqueletoDeCriacoes({
  frase = 'Buscando suas criações',
  quantos = 6,
  className,
}: {
  /** Só para o leitor de tela. */
  frase?: string
  quantos?: number
  className?: string
}) {
  return (
    <div role="status" aria-busy="true" data-espera="criacoes" className={className}>
      <span className="sr-only">{frase}</span>
      <div aria-hidden className="grid grid-cols-2 gap-4 lg:grid-cols-3 lg:gap-6">
        {CORES.slice(0, quantos).map((cor, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: os cartões do esqueleto são fixos.
            key={i}
            className="rounded-3xl border border-border bg-card p-2.5"
          >
            <span
              className="block aspect-[4/3] animate-pulse rounded-2xl motion-reduce:animate-none"
              style={{ background: cor, animationDelay: `${i * 140}ms` }}
            />
            <span className="block px-2 pt-4 pb-2">
              <Barra largura={NOMES[i] ?? '60%'} className="h-5" />
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function EsqueletoDeLinhas({
  frase,
  quantas = 4,
  className,
}: {
  /** Só para o leitor de tela ("Buscando seus recados"). */
  frase: string
  quantas?: number
  className?: string
}) {
  return (
    <div role="status" aria-busy="true" data-espera="linhas" className={className}>
      <span className="sr-only">{frase}</span>
      <div aria-hidden className="flex flex-col gap-4">
        {ASSUNTOS.slice(0, quantas).map(([titulo, texto]) => (
          <div
            key={titulo}
            className="flex items-center gap-4 rounded-3xl border border-border bg-card p-4 sm:gap-5 sm:p-5"
          >
            <span className="block size-14 shrink-0 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />
            <span className="flex min-w-0 flex-1 flex-col gap-3">
              <Barra largura={titulo} className="h-5" />
              <Barra largura={texto} className="h-4 opacity-70" />
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
