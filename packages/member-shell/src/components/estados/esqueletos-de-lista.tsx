import { Blocks, Box, Palette } from 'lucide-react'
import { cn } from '../../lib/cn'

/**
 * Uma lista chegando (24/12/2026): ela já aparece no formato dela, no lugar de "Buscando…" solto.
 * `criacoes`: os cartões com o desenho e a cor de cada ferramenta; `linhas`: recados, avisos, pedidos e
 * oficinas. Sem `'use client'`: serve de `fallback` num Server Component.
 */
const FERRAMENTAS = [
  { icone: Blocks, cor: 'var(--kz-azul, #1b5cf3)' },
  { icone: Palette, cor: 'var(--kz-roxo, #6d3bf5)' },
  { icone: Box, cor: 'var(--kz-teal, #0a7889)' },
] as const
const NOMES = ['71%', '56%', '64%', '60%', '48%', '66%'] as const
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
        {NOMES.slice(0, quantos).map((largura, i) => {
          const { icone: Icone, cor } = FERRAMENTAS[i % FERRAMENTAS.length] ?? FERRAMENTAS[0]
          return (
            <div
              key={largura}
              className="kids-carta rounded-3xl border border-border bg-card p-2.5"
            >
              <span
                className="grid aspect-[4/3] animate-pulse place-items-center rounded-2xl motion-reduce:animate-none"
                style={{
                  background: `color-mix(in oklab, ${cor} 16%, #fff)`,
                  color: cor,
                  animationDelay: `${i * 140}ms`,
                }}
              >
                <Icone className="size-[28%] opacity-55" strokeWidth={2.25} />
              </span>
              <span className="flex flex-col gap-2 px-1.5 pt-4 pb-2">
                <Barra largura={largura} className="h-4" />
                <Barra largura="40%" className="h-3" />
              </span>
            </div>
          )
        })}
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
