import type { FamilyPlanOptionsView } from '@sistemazero/core/family-plan'
import { ifSomethingChanges } from '@/lib/planos'
import { ParentSection } from '../../_components/parent-ui'

/**
 * Lote F (Família com escola): o que acontece com a escola. Só o que o sistema faz: a vaga da escola
 * é uma fonte à parte, paga pela escola, e a assinatura da família não depende dela.
 */
export function schoolChanges(withSchool: boolean): { lead: string; text: string }[] {
  if (!withSchool) return []
  return [
    {
      lead: 'Se a escola deixar de pagar,',
      text: 'a sua assinatura continua igual.',
    },
    {
      lead: 'Se a assinatura terminar,',
      text: 'os filhos continuam com as atividades da escola na escola.',
    },
    { lead: 'A escola nunca cobra nada da família.', text: '' },
  ]
}

/**
 * "Se algo mudar" (B8, texto 9.1): o que acontece ao cancelar, ao perder o vínculo com a
 * instituição (plano pelo código) e quando um perfil extra termina. Nada aqui promete o que o
 * sistema não faz: nenhum perfil é apagado, nada é cancelado sem a família pedir.
 */
export function IfSomethingChanges({
  view,
  childNames,
  withSchool = false,
}: {
  view: FamilyPlanOptionsView | null
  childNames: readonly string[]
  /** Lote F: algum filho tem vaga numa escola (as frases da escola entram junto). */
  withSchool?: boolean
}) {
  if (!view) return null
  const items = [...ifSomethingChanges(view, childNames), ...schoolChanges(withSchool)]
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
