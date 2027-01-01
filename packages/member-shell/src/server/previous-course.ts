import { matchesPurchaseEntry, purchaseWindow } from '../lib/previous-course'
import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { NativeCourseDetailView, SessionUser } from '../lib/types'
import type { GatewayResponse } from './gateway'

type CurrentCourse = Extract<NativeCourseDetailView, { viewMode: 'study' }>
const pathFor = (slug: string) => `/cursos/${encodeURIComponent(slug)}`
const keyFor = (id: string) => `sz-compra-${id}`

/** Cada perfil retoma dentro de uma janela de navegação da compra. O Members
 * continua a conferir matrícula, perfil, vencimento e revogação em toda leitura. */
export function previousCourseEntry(
  read: (slug: string) => Promise<GatewayResponse<NativeCourseDetailView>>,
  session: () => Promise<SessionUser | null>,
  purchases: () => string,
) {
  return async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params
    const reference = new URL(req.url).searchParams.get('entrada')
    if (!/^[a-z0-9_-]+$/i.test(slug) || !reference || !/^[a-f0-9]{64}$/.test(reference))
      redirect(purchases())
    const [user, result] = await Promise.all([session(), read(slug)])
    const course = result.body
    if (
      !user ||
      user.act ||
      result.status !== 200 ||
      course?.viewMode !== 'study' ||
      !course.previousEdition ||
      !course.id ||
      course.slug !== slug ||
      reference !== course.purchaseEntry
    )
      redirect(purchases())
    const path = pathFor(slug)
    const maxAge = purchaseWindow(course.access.expiresAt)
    if (!maxAge) redirect(purchases())
    const jar = await cookies()
    jar.set(keyFor(course.id), `${user.id}.${reference}`, {
      path,
      httpOnly: true,
      secure: new URL(req.url).protocol === 'https:',
      sameSite: 'lax',
      maxAge,
    })
    const lesson = course.continueLessonId
    redirect(lesson ? `${path}/aulas/${encodeURIComponent(lesson)}` : path)
  }
}

export async function requirePurchaseEntry(
  course: CurrentCourse,
  user: SessionUser | null,
  purchases: string,
) {
  if (!course.previousEdition) return
  if (
    !user ||
    user.act ||
    !course.id ||
    !matchesPurchaseEntry(
      user.id,
      course.purchaseEntry,
      (await cookies()).get(keyFor(course.id))?.value,
    )
  )
    redirect(purchases)
}
