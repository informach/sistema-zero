import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { PackageLockView } from '@/components/familia/package/package-lock-view'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import {
  courseBackLink,
  creditCourseNames,
  creditLine,
  muralOpen,
  type PackageLockOrigin,
  readPackageLockOrigin,
} from '@/lib/package-lock'
import { CREATIVE_TOOLS, toolLockReason } from '@/lib/tool-lock'
import { getCreativeToolsState } from '@/server/creative-tools'
import { readOwnCourseCredits } from '@/server/family-course-credits-routes'
import {
  getSaleOfferReadonly,
  listCatalog,
  listMyCourses,
  listParentCatalog,
} from '@/server/members'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Pacote da família' }

function titleFor(origin: PackageLockOrigin): string {
  if (origin.kind === 'course') return 'Este curso faz parte do pacote da família'
  if (origin.kind === 'tool')
    return `Criar à vontade no ${CREATIVE_TOOLS[origin.tool].name} faz parte do pacote da família`
  if (origin.kind === 'mural') return 'Publicar e comentar no Mural faz parte do pacote da família'
  if (origin.kind === 'community') return 'A Comunidade entre famílias faz parte do pacote'
  return 'Tudo do Sistema Zero, para a família inteira'
}

/**
 * O cadeado que mostra valor (`/pacote`): "Cadeado só aparece para recurso realmente não
 * adquirido". Quem chega por um curso ou uma ferramenta que JÁ abre na conta volta para eles (o
 * acesso é decidido pelo Members, nunca pela URL). O resto são leituras: o curso no catálogo, os
 * cursos da conta (a volta e o "Mural do meu curso"), os cursos avulsos para a linha do crédito e
 * o Mural no hub. Leitura que falha some com o pedaço dela, nunca com a página.
 */
export default async function PackageLockPage({
  searchParams,
}: {
  searchParams: Promise<{ curso?: string; ferramenta?: string; de?: string }>
}) {
  const origin = readPackageLockOrigin(await searchParams)
  const [catalog, parentCatalog, mine, credits, mural, tools] = await Promise.all([
    origin.kind === 'course' ? listCatalog().catch(() => null) : null,
    // O curso para pais (catálogo Kids, `learner: parents`) também leva ao pacote.
    origin.kind === 'course' ? listParentCatalog().catch(() => null) : null,
    listMyCourses().catch(() => null),
    readOwnCourseCredits(),
    shell.hub.getSpaceReadonly(CREATOR_SHOWCASE_SLUGS.adult).catch(() => null),
    origin.kind === 'tool' ? getCreativeToolsState() : null,
  ])

  const findIn = (read: typeof catalog) =>
    origin.kind === 'course' && read?.status === 200 && Array.isArray(read.body?.courses)
      ? (read.body?.courses.find((entry) => entry.courseSlug === origin.slug) ?? null)
      : null
  const adultCourse = findIn(catalog)
  if (
    origin.kind === 'course' &&
    (catalog?.status !== 200 ||
      !Array.isArray(catalog.body?.courses) ||
      (!adultCourse &&
        (parentCatalog?.status !== 200 || !Array.isArray(parentCatalog.body?.courses))))
  )
    throw new Error('Não foi possível consultar o acesso deste curso. Tente novamente.')
  const parentCourse = adultCourse ? null : findIn(parentCatalog)
  const course = adultCourse ?? parentCourse
  if (course?.hasAccess) redirect(`/cursos/${encodeURIComponent(course.courseSlug)}`)
  // O curso para pais tem compra própria, pela oferta de venda dele (produto do Kids, #32). Sem
  // oferta à venda agora, só o pacote: nunca preço inventado.
  const parentOffer = parentCourse?.salesOfferRef
    ? await getSaleOfferReadonly(parentCourse.salesOfferRef, 'kids').catch(() => null)
    : null
  if (
    origin.kind === 'tool' &&
    tools?.kind === 'ready' &&
    toolLockReason(origin.tool, tools) !== 'plan'
  )
    redirect(FAMILIA_ROUTES.criar)
  if (origin.kind === 'mural' && muralOpen(mural)) redirect(FAMILIA_ROUTES.mural)

  const myCourses = mine?.status === 200 ? studyCoursesOf(mine.body) : null
  const back = courseBackLink(myCourses)
  const ownsCourse = (myCourses ?? []).some((entry) => entry.accessReason === 'direct-purchase')

  return (
    <PackageLockView
      title={titleFor(origin)}
      courseTitle={course?.title ?? null}
      courseSalesUrl={course?.salesPageUrl ?? null}
      courseOffer={
        parentCourse && parentOffer?.pricingMode === 'one_time'
          ? {
              offer: parentOffer,
              courseSlug: parentCourse.courseSlug,
              coverImageUrl: parentCourse.coverImageUrl ?? null,
            }
          : null
      }
      credit={creditLine(creditCourseNames(credits, new Date()))}
      back={back}
      muralShortcut={ownsCourse && muralOpen(mural) && origin.kind !== 'mural'}
    />
  )
}
