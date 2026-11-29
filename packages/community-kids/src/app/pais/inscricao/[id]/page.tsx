import { PARENT_ENTRY_COURSE } from '@sistemazero/core/skills'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { lessonNumbers } from '@sistemazero/member-shell/lib/course-outline'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { childAgeLabel, codePlanPrices, enrollmentHref } from '@/lib/codigo-inscricao'
import { readCodePlanOffers, readEnrollment } from '@/server/institution-enrollments'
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
  const [course, profiles, offers] = await Promise.all([
    readParentCourse(),
    enrollment.status === 'aguardando_crianca' ? readProfiles() : Promise.resolve([]),
    enrollment.status === 'confirmada' ? readCodePlanOffers() : Promise.resolve(null),
  ])
  return (
    <ParentShell active={null} parentName={session.firstName}>
      <InscricaoStatusClient
        enrollment={enrollment}
        parentFirstName={session.firstName}
        profiles={profiles}
        course={course}
        maxProfiles={offers ? codePlanPrices(offers).maxProfiles : null}
      />
    </ParentShell>
  )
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
