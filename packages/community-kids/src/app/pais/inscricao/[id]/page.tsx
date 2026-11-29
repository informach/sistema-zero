import type { InstitutionEnrollmentView } from '@sistemazero/core/institutions'
import { PARENT_ENTRY_COURSE } from '@sistemazero/core/skills'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { lessonNumbers } from '@sistemazero/member-shell/lib/course-outline'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import {
  childAgeLabel,
  codePlanPrices,
  enrollmentHref,
  isLastCodePriceEnrollment,
  type LastCodePlanEnrollment,
  lastCodePlanFrom,
} from '@/lib/codigo-inscricao'
import { readFamilyPlanOptions } from '@/server/family-plans'
import {
  listEnrollments,
  readCodePlanOffers,
  readEnrollment,
  readFamilyPlan,
} from '@/server/institution-enrollments'
import { getMyCourseReadonly } from '@/server/members'
import { listReadonly } from '@/server/profiles'
import { getSession } from '@/server/session'
import { ParentShell } from '../../_components/parent-shell'
import { InscricaoStatusClient, type ParentEntryCourse } from './inscricao-status-client'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Inscrição',
  robots: { index: false, follow: false },
}

/**
 * A situação da inscrição pelo código e a tela "pronto" (29/11/2026, Famílias e Escolas, lote 14;
 * seção 7.6 do contrato). Serve também para voltar depois do Pix: esperando o pagamento, o botão
 * reabre o mini checkout, que recupera a compra.
 */
export default async function InscricaoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  const { id } = await params
  if (session?.kids?.kind !== 'parent')
    redirect(`/login/responsavel?next=${encodeURIComponent(enrollmentHref(id))}`)
  const read = await readEnrollment(id)
  if (read.kind === 'not-found') notFound()
  if (read.kind !== 'ok')
    return (
      <ParentShell active={null} parentName={session.firstName}>
        <section className="kids-carta max-w-2xl p-6">
          <p role="alert" className="m-0 text-base">
            Não conseguimos abrir a inscrição agora. Tente de novo em instantes.
          </p>
        </section>
      </ParentShell>
    )
  const enrollment = read.value
  const [course, profiles, offers, lastCodePlan] = await Promise.all([
    readParentCourse(),
    enrollment.status === 'aguardando_crianca' ? readProfiles() : Promise.resolve([]),
    enrollment.status === 'confirmada' ? readCodePlanOffers() : Promise.resolve(null),
    readLastCodePlan(enrollment),
  ])
  return (
    <ParentShell active={null} parentName={session.firstName}>
      <InscricaoStatusClient
        enrollment={enrollment}
        parentFirstName={session.firstName}
        profiles={profiles}
        course={course}
        maxProfiles={offers ? codePlanPrices(offers).maxProfiles : null}
        lastCodePlan={lastCodePlan}
      />
    </ParentShell>
  )
}

/**
 * Lote 15 (regra adotada 31): a inscrição é a última que dá o preço do código e a família tem o
 * plano pelo código? Então a janela de encerrar avisa que, sem outra inscrição, não dá para assinar
 * de novo nem renovar pelo preço do código (o plano NÃO é cancelado). Melhor esforço: sem a lista
 * das inscrições, a frase não entra; sem a leitura dos planos, vale o plano lido no members.
 */
async function readLastCodePlan(
  enrollment: InstitutionEnrollmentView,
): Promise<LastCodePlanEnrollment | null> {
  if (enrollment.status !== 'confirmada' && enrollment.status !== 'aguardando_crianca') return null
  const all = await listEnrollments().catch(() => null)
  if (!all || !isLastCodePriceEnrollment(enrollment, all)) return null
  const options = await readFamilyPlanOptions().catch(() => null)
  // A mensal já cancelada não "continua até você cancelar": vale até o fim do período pago.
  if (options?.kind === 'ok') return lastCodePlanFrom(options.value.current)
  const plan = await readFamilyPlan().catch(() => null)
  return plan?.state === 'active' && plan.sku === 'plano-familia-codigo'
    ? { kind: 'unknown' }
    : null
}

/**
 * O curso para pais de entrada: o número de aulas e a primeira, quando a conta já o tem (melhor
 * esforço: sem a leitura, a frase das aulas sai e o botão leva à página do curso).
 */
async function readParentCourse(): Promise<ParentEntryCourse> {
  const base = {
    slug: PARENT_ENTRY_COURSE.courseSlug,
    title: PARENT_ENTRY_COURSE.courseTitle,
    lessons: null,
    firstLessonId: null,
  }
  const response = await getMyCourseReadonly(PARENT_ENTRY_COURSE.courseSlug).catch(() => null)
  if (response?.status !== 200 || !response.body) return base
  const numbers = lessonNumbers(response.body.modules)
  const first = [...numbers.entries()].find(([, number]) => number === 1)?.[0] ?? null
  return {
    ...base,
    title: response.body.title || base.title,
    lessons: numbers.size > 0 ? numbers.size : null,
    firstLessonId: first,
  }
}

async function readProfiles(): Promise<{ id: string; label: string }[]> {
  const response = await listReadonly().catch(() => null)
  if (response?.status !== 200) return []
  const today = saoPauloDayKey(new Date())
  return (response.body?.profiles ?? []).map((profile) => ({
    id: profile.id,
    label: childAgeLabel(profile.name, profile.birthDate, today),
  }))
}
