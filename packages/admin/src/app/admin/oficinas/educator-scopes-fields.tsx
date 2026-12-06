'use client'
import {
  LIVE_EDUCATOR_ACTION_LABELS,
  LIVE_EDUCATOR_ACTIONS,
  LIVE_EDUCATOR_ROLE_LABELS,
  LIVE_EDUCATOR_ROLES,
  type LiveEducatorAction,
  type LiveEducatorRole,
  type LiveEducatorScope,
} from '@sistemazero/core/live'

/** O escopo de quem ainda não tem um: tudo, como professora (o mesmo que a turma antiga). */
export const fullEducatorScope = (): LiveEducatorScope => ({
  role: 'professor',
  actions: [...LIVE_EDUCATOR_ACTIONS],
  validUntil: null,
})

/**
 * As ações de cada pessoa da equipe nesta turma (proposta Família, Etapa 4): conduzir a sala,
 * ajudar no projeto da criança e revisar a gravação, com vigência opcional. Professora, tutora e
 * monitora são só rótulos; o que vale são as ações. Tirar uma ação corta na hora, até a sala aberta.
 */
export function EducatorScopesFields({
  teacherIds,
  names,
  value,
  onChange,
  disabled,
}: {
  teacherIds: readonly string[]
  names: Readonly<Record<string, string>>
  value: Readonly<Record<string, LiveEducatorScope>>
  onChange(next: Record<string, LiveEducatorScope>): void
  disabled?: boolean
}) {
  if (!teacherIds.length) return null
  const scopeOf = (id: string) => value[id] ?? fullEducatorScope()
  const set = (id: string, scope: LiveEducatorScope) => onChange({ ...value, [id]: scope })
  return (
    <fieldset className="space-y-3 rounded-lg border p-3">
      <legend className="px-1 text-sm font-medium">O que cada pessoa faz nesta turma</legend>
      {teacherIds.map((id) => {
        const scope = scopeOf(id)
        const name = names[id] ?? 'Pessoa da equipe'
        return (
          <div key={id} className="space-y-2 border-t pt-2 first:border-t-0 first:pt-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">{name}</span>
              <select
                aria-label={`Papel de ${name}`}
                className="min-h-10 rounded-lg border bg-background p-2 text-sm"
                disabled={disabled}
                value={scope.role}
                onChange={(event) =>
                  set(id, { ...scope, role: event.target.value as LiveEducatorRole })
                }
              >
                {LIVE_EDUCATOR_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {LIVE_EDUCATOR_ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-3">
              {LIVE_EDUCATOR_ACTIONS.map((action: LiveEducatorAction) => (
                <label key={action} className="flex min-h-10 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={scope.actions.includes(action)}
                    onChange={(event) =>
                      set(id, {
                        ...scope,
                        actions: event.target.checked
                          ? LIVE_EDUCATOR_ACTIONS.filter(
                              (item) => item === action || scope.actions.includes(item),
                            )
                          : scope.actions.filter((item) => item !== action),
                      })
                    }
                  />
                  {LIVE_EDUCATOR_ACTION_LABELS[action]}
                </label>
              ))}
            </div>
            <label className="flex flex-wrap items-center gap-2 text-sm">
              Vale até
              <input
                type="date"
                className="min-h-10 rounded-lg border bg-background p-2"
                disabled={disabled}
                value={scope.validUntil ? scope.validUntil.slice(0, 10) : ''}
                onChange={(event) =>
                  set(id, {
                    ...scope,
                    validUntil: event.target.value
                      ? new Date(`${event.target.value}T23:59:59-03:00`).toISOString()
                      : null,
                  })
                }
              />
              <span className="text-xs text-muted-foreground">
                Vazio = enquanto estiver na turma.
              </span>
            </label>
          </div>
        )
      })}
    </fieldset>
  )
}
