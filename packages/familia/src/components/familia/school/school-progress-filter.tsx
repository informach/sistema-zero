'use client'

import { School } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { cn } from '@/lib/cn'

type Where = 'tudo' | 'casa' | 'escola'

const OPTIONS: { id: Where; label: string }[] = [
  { id: 'tudo', label: 'Tudo' },
  { id: 'casa', label: 'Em casa' },
  { id: 'escola', label: 'Na escola' },
]

/**
 * O filtro Em casa e Na escola do Progresso (lote F, F4), só para o filho que está numa escola. Os
 * registros das habilidades vêm do que o filho faz em casa: o tablet da escola não grava XP nem
 * habilidades (limite do E6 e do K). Por isso "Tudo" e "Em casa" mostram o mesmo progresso, com a
 * frase que diz isso, e "Na escola" leva às atividades da aba Escola, sem número inventado.
 */
export function SchoolProgressFilter({
  name,
  onOpenSchool,
  children,
}: {
  name: string
  onOpenSchool: () => void
  children: ReactNode
}) {
  const [where, setWhere] = useState<Where>('tudo')
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Onde {name} praticou</legend>
        {OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={where === option.id}
            onClick={() => setWhere(option.id)}
            className={cn(
              'sz-chip min-h-11 px-4 font-bold',
              where === option.id ? 'sz-chip-acao' : 'hover:bg-(--acao-tint)',
            )}
          >
            {option.label}
          </button>
        ))}
      </fieldset>
      {where === 'escola' ? (
        <div className="sz-card flex flex-col items-start gap-3 p-5 text-sm">
          <p className="flex items-start gap-2 font-bold">
            <School className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            As atividades da escola ainda não entram nas habilidades de {name}.
          </p>
          <p className="text-muted-foreground">
            O que a professora passou e os recados ficam na aba Escola. A escola vê só a parte da
            escola.
          </p>
          <button type="button" onClick={onOpenSchool} className="sz-btn-outline min-h-11 px-5">
            Ver a aba Escola
          </button>
        </div>
      ) : (
        <>
          <p className="text-muted-foreground text-sm">
            Por enquanto, as habilidades contam o que {name} faz em casa. Este registro mostra o que{' '}
            {name} fez, e não mede o quanto sabe.
          </p>
          {children}
        </>
      )}
    </div>
  )
}
