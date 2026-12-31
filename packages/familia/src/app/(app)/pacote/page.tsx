import { standaloneFamilyCourse } from '@sistemazero/core/course/family-standalone-courses'
import { hasStandaloneCourseTerm } from '@sistemazero/core/course/standalone'
import { CREATOR_SHOWCASE_SLUGS } from '@sistemazero/core/creations'
import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { PackageLockView } from '@/components/familia/package/package-lock-view'
import { entradaCurso } from '@/lib/entrada-curso'
import { assinarHref, FAMILIA_ROUTES } from '@/lib/familia-routes'
import { withParentCourses } from '@/lib/learn-shelves'
import {
  courseBackLink,
  creditCourseNames,
  creditLine,
  muralOpen,
  otherAdultFirstName,
  type PackageLockOrigin,
  packageLockHref,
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
  listParentCourses,
} from '@/server/members'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Pacote da família' }

/**
 * Os adultos da família, pela leitura de Compras (`/payments/my/family-subscriptions`), em melhor
 * esforço: só dão o nome do outro adulto ao texto. Qualquer falha, até síncrona, vira `null` e a
 * página segue com "o outro adulto da casa".
 */
async function readFamilyAdults() {
  try {
    return await shell.payments.listFamilySubscriptions()
  } catch {
    return null
  }
}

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
  const [catalog, parentCatalog, mine, parentMine, credits, mural, tools, adults] =
    await Promise.all([
      origin.kind === 'course' ? listCatalog().catch(() => null) : null,
      // O curso para pais (catálogo Kids, `learner: parents`) também leva ao pacote.
      origin.kind === 'course' ? listParentCatalog().catch(() => null) : null,
      listMyCourses().catch(() => null),
      listParentCourses().catch(() => null),
      readOwnCourseCredits(),
      shell.hub.getSpaceReadonly(CREATOR_SHOWCASE_SLUGS.adult).catch(() => null),
      origin.kind === 'tool' ? getCreativeToolsState() : null,
      // "para você e para Rafael": o outro adulto, só no texto do cadeado de um curso.
      origin.kind === 'course' ? readFamilyAdults() : null,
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
  // O catálogo Kids também contém cursos para adultos. Ofereça apenas a compra
  // vinculada a este curso e confirme produto e prazo na oferta vigente.
  const entradaAtiva =
    process.env.RAILWAY_ENVIRONMENT_NAME === 'staging' ||
    process.env.RAILWAY_ENVIRONMENT_NAME === 'production'
  const entry = parentCourse && entradaAtiva ? entradaCurso(parentCourse.courseSlug) : null
  const standalone =
    parentCourse && (!entradaAtiva || entry) && standaloneFamilyCourse(parentCourse.courseSlug)
  const resolved =
    standalone && parentCourse?.salesOfferRef
      ? await getSaleOfferReadonly(parentCourse.salesOfferRef, 'kids').catch(() => null)
      : null
  const saleOffer =
    resolved && resolved.product.sku === standalone?.slug && hasStandaloneCourseTerm(resolved)
      ? resolved
      : null
  if (
    origin.kind === 'tool' &&
    tools?.kind === 'ready' &&
    toolLockReason(origin.tool, tools) !== 'plan'
  )
    redirect(FAMILIA_ROUTES.criar)
  if (origin.kind === 'mural' && muralOpen(mural)) redirect(FAMILIA_ROUTES.mural)

  const myCourses = withParentCourses(
    mine?.status === 200 ? (studyCoursesOf(mine.body) ?? []) : [],
    parentMine?.status === 200 ? (studyCoursesOf(parentMine.body) ?? []) : [],
  )
  // O curso da origem está trancado. Voltar a ele causava um 404 ou outro cadeado.
  const back = courseBackLink(myCourses)
  const ownsCourse = myCourses.some((entry) => entry.accessReason === 'direct-purchase')

  const session = await getSession()
  return (
    <PackageLockView
      viewerId={session?.act ? undefined : session?.id}
      title={titleFor(origin)}
      courseTitle={course?.title ?? null}
      course={
        course
          ? {
              lessonsCount: course.lessonsCount ?? null,
              presenterName: course.presenterName ?? null,
              coverImageUrl: course.coverImageUrl ?? null,
            }
          : null
      }
      courseSalesUrl={standalone ? (course?.salesPageUrl ?? null) : null}
      courseOffer={
        course && saleOffer?.pricingMode === 'one_time'
          ? {
              offer: saleOffer,
              courseSlug: course.courseSlug,
              coverImageUrl: entry?.cover ?? course.coverImageUrl ?? null,
              firstQuestion: entry?.question,
              creditoNoPacote: false,
            }
          : null
      }
      assinarHref={assinarHref(packageLockHref(origin))}
      credit={creditLine(creditCourseNames(credits, new Date()))}
      back={back}
      muralShortcut={ownsCourse && muralOpen(mural) && origin.kind !== 'mural'}
      outroAdulto={otherAdultFirstName(adults)}
    />
  )
}
