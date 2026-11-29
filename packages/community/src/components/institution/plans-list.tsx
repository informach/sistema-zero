import { AREA_TEXTS, type AssignmentSummaryView } from '@sistemazero/core/institutions'
import Link from 'next/link'
import { cn } from '@/lib/cn'
import { areaHref } from '@/lib/institution-area'
import { dayText, shortName } from './area-format'

export type PlansTab = 'andamento' | 'encerrados'

/** A segunda linha de um plano: o conjunto, a fase e a data (12.2). */
function planDetail(plan: AssignmentSummaryView, tab: PlansTab): string {
  if (tab === 'encerrados') return `${plan.lessonSet.title} · Encerrado em ${dayText(plan.endedAt)}`
  if (plan.status === 'rascunho')
    return `${plan.lessonSet.title} · ${AREA_TEXTS.planDraft} · Salvo em ${dayText(plan.createdAt)}`
  return `${plan.lessonSet.title} · ${AREA_TEXTS.planActive} · Combinado em ${dayText(plan.passedAt ?? plan.createdAt)}`
}

/**
 * Planos combinados do profissional (lote 19, seção 3.5.4): as duas abas (links, a página lê no
 * servidor) e uma linha por plano, que leva à ficha da criança. A lista já vem só com as crianças
 * que a pessoa atende (lote 18).
 */
export function PlansList({
  institutionId,
  tab,
  items,
}: {
  institutionId: string
  tab: PlansTab
  items: readonly AssignmentSummaryView[]
}) {
  const base = areaHref(institutionId, '/planos')
  const tabs: { id: PlansTab; label: string; href: string }[] = [
    { id: 'andamento', label: AREA_TEXTS.tabOpen, href: base },
    { id: 'encerrados', label: AREA_TEXTS.tabClosed, href: `${base}?aba=encerrados` },
  ]
  return (
    <div className="flex flex-col gap-5">
      <nav aria-label={AREA_TEXTS.plansTitle} className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            prefetch={false}
            aria-current={item.id === tab ? 'page' : undefined}
            className={cn(
              'sz-chip min-h-[2.6rem] px-4 text-[1rem]',
              item.id === tab && 'sz-chip-novo',
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <p className="m-0">
          {tab === 'encerrados' ? AREA_TEXTS.plansClosedEmpty : AREA_TEXTS.plansOpenEmpty}
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {items.map((plan) => {
            const recipient = plan.recipients[0]
            const child = recipient ? shortName(recipient.childName) : ''
            const title = plan.objective ? `${child} · ${plan.objective}` : child
            const body = (
              <>
                <span className="sz-h4">{title}</span>
                <span className="text-muted-foreground">{planDetail(plan, tab)}</span>
              </>
            )
            return (
              <li key={plan.id}>
                {recipient ? (
                  <Link
                    href={areaHref(institutionId, `/criancas/${recipient.profileId}`)}
                    prefetch={false}
                    className="sz-card-sm flex flex-col gap-1 p-5 no-underline"
                  >
                    {body}
                  </Link>
                ) : (
                  <div className="sz-card-sm flex flex-col gap-1 p-5">{body}</div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
