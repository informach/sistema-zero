import type { FamilyPlanOptionsView } from '@sistemazero/core/family-plan'
import { ifSomethingChanges } from '@/lib/planos'
import { ParentSection } from '../../_components/parent-ui'

/**
 * "Se algo mudar" (B8, texto 9.1): o que acontece ao cancelar, ao perder o vínculo com a
 * instituição (plano pelo código) e quando um perfil extra termina. Nada aqui promete o que o
 * sistema não faz: nenhum perfil é apagado, nada é cancelado sem a família pedir.
 */
export function IfSomethingChanges({
  view,
  childNames,
}: {
  view: FamilyPlanOptionsView | null
  childNames: readonly string[]
}) {
  if (!view) return null
  const items = ifSomethingChanges(view, childNames)
  return (
    <ParentSection title="Se algo mudar" id="conta-se-algo-mudar">
      <ul className="kids-carta m-0 flex list-none flex-col gap-3 p-6 text-sm">
        {items.map((item) => (
          <li key={item.lead ?? item.text}>
            {item.lead ? <strong>{item.lead}</strong> : null} {item.text}
          </li>
        ))}
      </ul>
    </ParentSection>
  )
}
