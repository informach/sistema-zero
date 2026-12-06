import {
  LIVE_CONTENT_PURPOSE_LABELS,
  type LiveRoomView,
  type LiveSessionContentPlan,
} from '@sistemazero/core/live'

/**
 * Só a equipe vê (o members só manda `contentPlanStale` à professora): a aula foi publicada de
 * novo depois do plano deste encontro. A sala continua com as partes do plano fixado; trocar é a
 * revisão explícita em Oficinas › Plano do encontro.
 */
export function LiveContentPlanNotice({ room }: { room: Pick<LiveRoomView, 'contentPlanStale'> }) {
  if (!room.contentPlanStale) return null
  return (
    <p role="status" className="rounded-xl bg-warning/15 p-3 text-sm">
      A aula deste encontro foi publicada de novo depois do plano. A sala segue o plano salvo; para
      usar a versão nova, revise o plano do encontro em Oficinas.
    </p>
  )
}

/**
 * O que o encontro dá (o plano fixado): as partes, na ordem da aula, com a finalidade. A família
 * vê antes de o encontro acontecer; enriquecimento é complemento, não pendência.
 */
export function LiveContentPlanParts({ plan }: { plan: Pick<LiveSessionContentPlan, 'parts'> }) {
  if (!plan.parts.length) return null
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-semibold">
        {plan.parts.length === 1
          ? '1 parte neste encontro'
          : `${plan.parts.length} partes neste encontro`}
      </summary>
      <ol className="mt-2 list-decimal space-y-1 pl-5">
        {plan.parts.map((part) => (
          <li key={part.sectionId}>
            {part.title}{' '}
            <span className="text-muted-foreground">
              · {LIVE_CONTENT_PURPOSE_LABELS[part.purpose]}
            </span>
          </li>
        ))}
      </ol>
    </details>
  )
}
