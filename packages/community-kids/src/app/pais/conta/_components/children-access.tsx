import type { FamilyPlanOptionsView } from '@sistemazero/core/family-plan'
import Link from 'next/link'
import { childAccessLine, coverageNote, extraWithoutPlanNote, PLANOS_HREF } from '@/lib/planos'
import { ParentSection } from '../../_components/parent-ui'

/** Um filho da conta. */
export interface ChildAccess {
  id: string
  name: string
}

/**
 * "De onde vem o acesso de cada filho" (B8, texto 9.1): um cartão por perfil, com por onde a
 * criança entra (o plano pelo código, o plano de R$ 97, o liberado pela equipe ou "sem o plano").
 * Abaixo, o recado de cobertura (perfis acima do teto) e o do perfil extra pago sem o plano. O
 * acesso é da conta: a linha é a mesma para todos.
 */
export function ChildrenAccess({
  view,
  items,
  maxProfiles,
}: {
  view: FamilyPlanOptionsView | null
  /** `null` = a lista dos perfis não veio. */
  items: ChildAccess[] | null
  /** O teto de perfis da conta (`null` = ilimitado ou sem leitura). */
  maxProfiles: number | null
}) {
  if (!items || items.length === 0) return null
  const coverage = coverageNote(maxProfiles, items.length)
  const extraAlone = view ? extraWithoutPlanNote(view) : null
  const access = view ? childAccessLine(view) : null
  return (
    <ParentSection title="De onde vem o acesso de cada filho" id="conta-acesso-filhos">
      <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
        {items.map((child) => (
          <li key={child.id} className="kids-carta flex flex-col gap-2 p-5">
            <h3 className="m-0 font-extrabold text-lg">{child.name}</h3>
            {access ? <p className="m-0 font-bold text-sm">{access}</p> : null}
          </li>
        ))}
      </ul>
      {coverage ? (
        <p className="m-0 rounded-2xl bg-(--band-amarelo) px-4 py-3 text-sm">
          {coverage}{' '}
          <Link href={PLANOS_HREF} className="font-bold underline">
            Ver os planos
          </Link>
        </p>
      ) : null}
      {extraAlone ? (
        <p className="m-0 rounded-2xl bg-(--band-amarelo) px-4 py-3 text-sm">{extraAlone}</p>
      ) : null}
    </ParentSection>
  )
}
