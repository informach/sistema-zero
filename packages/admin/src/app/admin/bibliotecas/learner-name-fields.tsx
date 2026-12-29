'use client'

import type { LibraryLearnerPresentation } from '@sistemazero/core/activity-library'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Textarea } from '@sistemazero/ui/textarea'

/** O nome que a criança e a família leem. Os três campos andam juntos: ou todos, ou nenhum. */
export interface LearnerNameDraft {
  title: string
  invitation: string
  label: string
}

export const learnerNameDraft = (
  value: LibraryLearnerPresentation | null | undefined,
): LearnerNameDraft => ({
  title: value?.title ?? '',
  invitation: value?.invitation ?? '',
  label: value?.label ?? '',
})

export const learnerNameOf = (draft: LearnerNameDraft): LibraryLearnerPresentation | null => {
  const title = draft.title.trim()
  const invitation = draft.invitation.trim()
  const label = draft.label.trim()
  return title || invitation || label ? { title, invitation, label } : null
}

export const learnerNameProblem = (draft: LearnerNameDraft): string | undefined => {
  const value = learnerNameOf(draft)
  return value && Object.values(value).some((text) => text.length < 3)
    ? 'Preencha o nome, o convite e a etiqueta, ou deixe os três vazios.'
    : undefined
}

export function LearnerNameFields({
  id,
  value,
  onChange,
  disabled,
}: {
  id: string
  value: LearnerNameDraft
  onChange: (value: LearnerNameDraft) => void
  disabled: boolean
}) {
  return (
    <>
      <Field
        label="Nome para a criança"
        htmlFor={`${id}-learner-title`}
        hint="É o que a criança e a família leem na lista e na trilha. Vazio, aparece o nome de cima."
        error={learnerNameProblem(value)}
      >
        <Input
          id={`${id}-learner-title`}
          value={value.title}
          maxLength={60}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, title: event.target.value })}
        />
      </Field>
      <Field
        label="Etiqueta"
        htmlFor={`${id}-learner-label`}
        hint="A matéria e a ordem, por exemplo: Matemática · 1 de 3."
      >
        <Input
          id={`${id}-learner-label`}
          value={value.label}
          maxLength={60}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, label: event.target.value })}
        />
      </Field>
      <Field
        label="Convite"
        htmlFor={`${id}-learner-invitation`}
        hint="Uma frase curta que dá vontade de entrar. O título de dentro do mapa vem com o jogo e não muda por aqui."
        className="sm:col-span-2"
      >
        <Textarea
          id={`${id}-learner-invitation`}
          rows={2}
          maxLength={160}
          value={value.invitation}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, invitation: event.target.value })}
        />
      </Field>
    </>
  )
}
