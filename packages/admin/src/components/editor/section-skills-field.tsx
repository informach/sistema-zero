'use client'

import { SKILL_IDS, SKILLS, type SkillId } from '@sistemazero/core/skills'
import { useId } from 'react'
import { cn } from '@/lib/cn'

/**
 * As habilidades que uma parte, um objetivo ou uma questão praticam (Mapa de habilidades, Famílias
 * e Escolas, lotes 5 e 6). Vão para o Mapa que as famílias e as escolas leem; a criança nunca vê.
 * Sem nenhuma marcada, o campo sai (`undefined`), e o JSON da aula fica como antes.
 */
export function SectionSkillsField({
  value,
  onChange,
  label = 'Habilidades que esta parte pratica',
}: {
  value: readonly SkillId[]
  onChange: (next: SkillId[] | undefined) => void
  label?: string
}) {
  const id = useId()
  const toggle = (skill: SkillId) => {
    const on = value.includes(skill)
    // A ordem é sempre a da lista do core (o JSON não muda com a ordem dos cliques).
    const next = SKILL_IDS.filter((item) => (item === skill ? !on : value.includes(item)))
    onChange(next.length > 0 ? next : undefined)
  }
  return (
    <fieldset aria-describedby={`${id}-hint`} className="space-y-2 rounded-xl border p-3 text-sm">
      <legend className="px-1 font-medium">{label}</legend>
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        Entram no Mapa de habilidades que as famílias e as escolas leem. As crianças não veem.
      </p>
      <div className="flex flex-wrap gap-2">
        {SKILL_IDS.map((skill) => {
          const on = value.includes(skill)
          return (
            <button
              key={skill}
              type="button"
              aria-pressed={on}
              title={SKILLS[skill].inGame}
              onClick={() => toggle(skill)}
              className={cn(
                'min-h-9 rounded-full border px-3 text-xs font-medium transition-colors',
                on ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted',
              )}
            >
              {SKILLS[skill].title}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
