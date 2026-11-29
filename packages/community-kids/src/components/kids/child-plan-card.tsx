import {
  type ChildPlanCardView,
  childPlanCardTexts,
  type InstitutionLinkClaim,
  isInstitutionAreaKind,
} from '@sistemazero/core/institutions'
import { ArrowRight, HeartHandshake } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/cn'

/**
 * O cartão do plano combinado no Início da criança em casa (29/11/2026, Famílias e Escolas, lote
 * 19; telas C5 e o miolo da E5, regra adotada 106): a origem escrita ("Clínica Girassol · plano
 * combinado com Camila L."), o objetivo, o ritmo, as aulas com o estado e "Continuar a aula N".
 * ⚠️ A criança nunca vê oferta, preço nem compra: nada disso entra aqui. Nada do aparelho da
 * clínica (lote 21).
 */

/** No máximo dois cartões no Início (10.4). */
export const CHILD_PLAN_CARDS_MAX = 2

/**
 * Só a sessão de PERFIL (a criança) lê os planos, e só com um vínculo de aluno numa clínica ou num
 * projeto parceiro no token (revisão do lote 19): sem ele, o Início não vai à borda (é a página
 * mais aberta do Kids, e quase nenhuma criança tem vínculo). A conta e a equipe, nunca.
 */
export function readsChildPlans(
  session:
    | {
        activeProfile?: unknown
        institutions?: readonly InstitutionLinkClaim[] | undefined
      }
    | null
    | undefined,
): boolean {
  if (!session?.activeProfile) return false
  return (session.institutions ?? []).some(
    (link) => link.r === 'aluno' && isInstitutionAreaKind(link.k),
  )
}

/** O curso do cartão nos cursos da criança (o `slug` do link da aula); fora da lista, `null`. */
export function childPlanCourseSlug(
  plan: ChildPlanCardView,
  courses: readonly { courseId: string; courseSlug: string }[],
): string | null {
  const id = plan.course.id.toLowerCase()
  return courses.find((course) => course.courseId.toLowerCase() === id)?.courseSlug ?? null
}

/** A frase da saudação com plano ("Você tem um plano combinado com Camila L."); sem plano, `null`. */
export function childPlanGreeting(plans: readonly ChildPlanCardView[] | null): string | null {
  const first = plans?.[0]
  return first ? childPlanCardTexts(first).greeting : null
}

export function ChildPlanCard({
  plan,
  courseSlug,
}: {
  plan: ChildPlanCardView
  /** O curso na lista da criança; sem ele, o cartão sai sem o botão. */
  courseSlug: string | null
}) {
  const texts = childPlanCardTexts(plan)
  const headingId = `plano-combinado-${plan.planId}`
  const href =
    courseSlug && texts.action
      ? `/cursos/${encodeURIComponent(courseSlug)}/aulas/${encodeURIComponent(texts.action.lessonId)}`
      : null
  return (
    <section
      aria-labelledby={headingId}
      className="kids-carta flex flex-col gap-3 p-5 md:px-7 md:py-6"
    >
      <p className="m-0 flex items-center gap-2 font-bold text-muted-foreground text-sm">
        <HeartHandshake className="size-4 shrink-0 text-primary" aria-hidden="true" />
        {texts.origin}
      </p>
      <h2 id={headingId} className="sz-display text-xl md:text-[1.625rem]">
        {/* O objetivo é opcional no plano: sem ele, o nome do conjunto de aulas (revisão do lote 19). */}
        {plan.objective.trim() || plan.lessonSetTitle}
      </h2>
      <p className="m-0 font-medium text-[0.9375rem] text-muted-foreground">{texts.rhythm}</p>
      {texts.lessons.length ? (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[0.9375rem]">
          {texts.lessons.map((lesson) => (
            <li key={lesson.id} className="font-semibold">
              {lesson.label}
            </li>
          ))}
        </ul>
      ) : null}
      {texts.done ? (
        <p className="m-0 font-extrabold text-[0.9375rem]">{texts.done}</p>
      ) : href && texts.action ? (
        <Link href={href} prefetch={false} className="sz-btn-gradient w-fit gap-1.5 px-6">
          {texts.action.label} <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      ) : null}
    </section>
  )
}

/** Os cartões do Início (até dois), cada um com o link da aula pelo curso da criança. */
export function ChildPlanCards({
  plans,
  courses,
  className,
}: {
  plans: readonly ChildPlanCardView[] | null
  courses: readonly { courseId: string; courseSlug: string }[]
  className?: string
}) {
  const shown = (plans ?? []).slice(0, CHILD_PLAN_CARDS_MAX)
  if (!shown.length) return null
  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {shown.map((plan) => (
        <ChildPlanCard
          key={plan.planId}
          plan={plan}
          courseSlug={childPlanCourseSlug(plan, courses)}
        />
      ))}
    </div>
  )
}
