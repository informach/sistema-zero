'use client'

import { LESSON_BRIEF_LIMITS } from '@sistemazero/core/learning'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Textarea } from '@sistemazero/ui/textarea'
import { useId } from 'react'
import type { BlockForm } from '@/lib/lesson-block-form'

type BriefValue = Pick<BlockForm, 'briefPublico' | 'briefCriterios' | 'briefPedirTeste'>

/**
 * "Para quem cria" (a Proposta da parte, Visionário, 18/12/2026), nos blocos do Pinta e do Molda.
 * Na tela do Visionário a Proposta da aula nasce daqui, só para ler: o objetivo é o título da parte,
 * o público e os critérios vêm destes campos, e a aba Pessoas aparece com a caixa marcada. Sem nada
 * preenchido, o bloco sai sem a chave (`briefFromForm`); as outras faixas não mudam.
 */
export function LessonBriefFields(props: {
  value: BriefValue
  onChange: (patch: Partial<BriefValue>) => void
}) {
  const { value, onChange } = props
  const testeId = useId()
  return (
    <section aria-label="Para quem cria" className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="text-sm">
        <span className="font-medium">Para quem cria</span>
        <span className="block text-xs text-muted-foreground">
          Opcional. Aparece na Proposta da parte para quem tem de 15 a 17 anos, só para ler. O
          objetivo é o título da parte.
        </span>
      </div>
      <Field label="Público" hint="Para quem é a criação. Ex.: a turma do 6º ano, no tablet.">
        <Input
          value={value.briefPublico}
          maxLength={LESSON_BRIEF_LIMITS.publico}
          placeholder="ex.: a turma do 6º ano, no tablet"
          onChange={(e) => onChange({ briefPublico: e.target.value })}
        />
      </Field>
      <Field
        label="Critérios"
        hint={`Até ${LESSON_BRIEF_LIMITS.criterios}, um por linha, que dê para observar. A pessoa acrescenta os dela.`}
      >
        <Textarea
          value={value.briefCriterios}
          rows={LESSON_BRIEF_LIMITS.criterios}
          placeholder={'ex.: Dá para ler de longe\nUsa no máximo três cores'}
          onChange={(e) => onChange({ briefCriterios: e.target.value })}
        />
      </Field>
      <div className="flex items-start gap-2">
        <input
          id={testeId}
          type="checkbox"
          className="mt-0.5 size-4 accent-primary"
          checked={value.briefPedirTeste}
          onChange={(e) => onChange({ briefPedirTeste: e.target.checked })}
        />
        <label htmlFor={testeId} className="text-sm">
          <span className="font-medium">Pedir teste com pessoas</span>
          <span className="block text-xs text-muted-foreground">
            A aba Pessoas aparece: a pessoa mostra a criação a alguém e registra o que viu, sem nome
            nem foto.
          </span>
        </label>
      </div>
    </section>
  )
}
