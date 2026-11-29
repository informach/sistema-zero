import {
  AREA_TEXTS,
  areaGreeting,
  type InstitutionAttendedChildView,
  type InstitutionSpaceSummaryView,
} from '@sistemazero/core/institutions'
import Link from 'next/link'
import { areaHref, viewerFirstName } from '@/lib/institution-area'
import { dayText, shortName } from './area-format'
import { AreaBody, AreaHead, AreaSection } from './area-ui'

type Pending = { profileId: string; text: string; action: string; href: string }

/**
 * O que pede ação do profissional (regra adotada 105): criança sem plano aberto, plano em
 * rascunho e revisão marcada que chegou. Cada um leva ao E3 da criança.
 */
export function professionalPending(
  institutionId: string,
  children: readonly InstitutionAttendedChildView[],
): Pending[] {
  const out: Pending[] = []
  for (const child of children) {
    const name = shortName(child.name)
    const href = areaHref(institutionId, `/criancas/${child.profileId}/plano`)
    const plan = child.plan
    if (plan === null)
      out.push({
        profileId: child.profileId,
        text: `${name} espera o plano combinado.`,
        action: AREA_TEXTS.combinePlan,
        href,
      })
    else if (plan.status === 'rascunho')
      out.push({
        profileId: child.profileId,
        text: `O plano de ${name} está salvo como rascunho.`,
        action: AREA_TEXTS.continuePlan,
        href,
      })
    else if (plan.reviewDue) {
      const on = dayText(plan.reviewOn)
      out.push({
        profileId: child.profileId,
        text: on
          ? `Chegou o dia de rever o plano de ${name}, marcado para ${on}.`
          : `Chegou o dia de rever o plano de ${name}.`,
        action: AREA_TEXTS.reviewPlan,
        href,
      })
    }
  }
  return out
}

/**
 * O Início do profissional (lote 19, seção 3.5.1; a proposta não o desenhou, regra adotada 105): a
 * saudação, quantas crianças a pessoa atende e o que pede ação, sem repetir a lista.
 */
export function ProfessionalHome({
  space,
  attended,
  now,
}: {
  space: InstitutionSpaceSummaryView
  attended: readonly InstitutionAttendedChildView[]
  now: Date
}) {
  const pending = professionalPending(space.id, attended)
  const n = attended.length
  return (
    <>
      <AreaHead
        title={areaGreeting(viewerFirstName(space.viewerName), now)}
        lead={`${space.name} · ${n} ${n === 1 ? 'criança que você atende' : 'crianças que você atende'}`}
      />
      <AreaBody>
        <AreaSection title={AREA_TEXTS.attentionTitle} id="precisa">
          {pending.length === 0 ? (
            <p className="m-0">{AREA_TEXTS.nothingWaiting}</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {pending.map((item) => (
                <li
                  key={item.profileId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[0.8rem] bg-muted px-4 py-3"
                >
                  <span>{item.text}</span>
                  <Link href={item.href} prefetch={false} className="sz-btn sz-btn-sm">
                    {item.action}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link
            href={areaHref(space.id, '/criancas')}
            prefetch={false}
            className="sz-link self-start"
          >
            {AREA_TEXTS.seeAttended}
          </Link>
        </AreaSection>
      </AreaBody>
    </>
  )
}
