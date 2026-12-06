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
 * O filtro Em casa e Na escola do Progresso (lote F, F4), só para o filho que está numa escola.
 * C3: desde o C2 o tablet da escola grava as aulas no mesmo perfil, pelos mesmos gravadores de casa
 * (partes, quiz, conclusão, XP e conquistas). Os registros não guardam onde cada coisa foi feita,
 * então "Tudo" mostra o progresso junto, com a frase que diz isso, e "Em casa" e "Na escola" dizem
 * que ainda não dá para separar, sem número inventado ("Na escola" leva à aba Escola).
 * Revisão do C3: vale para o perfil da família ligado à escola e para o perfil que a família assumiu
 * da escola (o resumo lê os dois pela guarda do Auth, não pela conta das linhas). Nenhuma opção
 * esconde o progresso que existe: a frase muda e o progresso fica embaixo.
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
            As aulas que {name} faz no tablet da escola entram no mesmo progresso, junto com o que
            faz em casa.
          </p>
          <p className="text-muted-foreground">
            Ainda não dá para ver só a parte da escola. O que a professora passou e os recados ficam
            na aba Escola. A escola vê só a parte da escola.
          </p>
          <button type="button" onClick={onOpenSchool} className="sz-btn-outline min-h-11 px-5">
            Ver a aba Escola
          </button>
        </div>
      ) : where === 'casa' ? (
        <div className="sz-card flex flex-col items-start gap-3 p-5 text-sm">
          <p className="font-bold">Ainda não dá para separar o que {name} fez em casa.</p>
          <p className="text-muted-foreground">
            O progresso abaixo junta o que {name} faz em casa e no tablet da escola.
          </p>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">
          O progresso junta o que {name} faz em casa e as aulas feitas no tablet da escola, no mesmo
          perfil. Este registro mostra o que {name} fez, e não mede o quanto sabe.
        </p>
      )}
      {children}
    </div>
  )
}
