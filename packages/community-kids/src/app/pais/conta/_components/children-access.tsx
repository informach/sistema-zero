import type { FamilyPlanOptionsView } from '@sistemazero/core/family-plan'
import { type InstitutionEnrollmentView, institutionPhrase } from '@sistemazero/core/institutions'
import Link from 'next/link'
import { enrollmentHref } from '@/lib/codigo-inscricao'
import {
  childAccessLine,
  coverageNote,
  enrollmentLine,
  extraWithoutPlanNote,
  PLANOS_HREF,
} from '@/lib/planos'
import { ParentSection } from '../../_components/parent-ui'

/** Um filho da conta e as inscrições DELE (todas; o cartão mostra as confirmadas). */
export interface ChildAccess {
  id: string
  name: string
  enrollments: InstitutionEnrollmentView[]
}

/**
 * "De onde vem o acesso de cada filho" (B8, texto 9.1): um cartão por perfil, com as inscrições
 * confirmadas, por onde a criança entra (o plano pelo código e a instituição que dá o preço, o plano
 * de R$ 97, o liberado pela equipe ou "sem o plano") e o link de cada inscrição. Abaixo, o recado de
 * cobertura (perfis acima do teto) e o do perfil extra pago sem o plano. Até o lote 29 o acesso é da
 * conta: a linha é a mesma para todos, e só a instituição muda.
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
  return (
    <ParentSection title="De onde vem o acesso de cada filho" id="conta-acesso-filhos">
      <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
        {items.map((child) => {
          const confirmed = child.enrollments.filter((item) => item.status === 'confirmada')
          const access = view ? childAccessLine(view, confirmed) : null
          return (
            <li key={child.id} className="kids-carta flex flex-col gap-2 p-5">
              <h3 className="m-0 font-extrabold text-lg">{child.name}</h3>
              {confirmed.length ? (
                <p className="m-0 text-muted-foreground text-sm">
                  {confirmed.map(enrollmentLine).join(' · ')}
                </p>
              ) : null}
              {access ? <p className="m-0 font-bold text-sm">{access}</p> : null}
              {confirmed.map((item) => (
                <Link
                  key={item.id}
                  href={enrollmentHref(item.id)}
                  className="self-start font-bold text-sm underline underline-offset-4"
                >
                  Ver a inscrição {institutionPhrase(item.institutionName, 'em')}
                </Link>
              ))}
            </li>
          )
        })}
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
