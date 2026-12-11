import Link from 'next/link'
import { cn } from '@/lib/cn'

const ABAS = [
  { href: '/comunidade', nome: 'Nossa turma' },
  { href: '/mural-dos-criadores', nome: 'Mural dos Criadores' },
  { href: '/clube-dos-criadores', nome: 'Clube dos Criadores' },
] as const

/**
 * As abas da Comunidade do Construtor (proposta visual de 11/12/2026, prancha P9): Nossa turma, o
 * Mural e o Clube lado a lado, no alto das três páginas. São links (cada aba é uma página); o
 * acesso de cada uma continua decidido pela própria página.
 */
export function ComunidadeAbas({ atual }: { atual: (typeof ABAS)[number]['href'] }) {
  return (
    <nav
      aria-label="Comunidade"
      className="mb-5 flex w-fit max-w-full flex-wrap gap-1.5 rounded-2xl bg-(--sz-ground-alt) p-1.5"
    >
      {ABAS.map((aba) => (
        <Link
          key={aba.href}
          href={aba.href}
          prefetch={false}
          aria-current={aba.href === atual ? 'page' : undefined}
          className={cn(
            'flex min-h-11 items-center rounded-xl px-4 font-extrabold',
            aba.href === atual
              ? 'bg-white text-(--sz-ink) shadow-[0_2px_0_var(--sz-line)]'
              : 'text-(--sz-ink-muted) hover:text-(--sz-ink)',
          )}
        >
          {aba.nome}
        </Link>
      ))}
    </nav>
  )
}
