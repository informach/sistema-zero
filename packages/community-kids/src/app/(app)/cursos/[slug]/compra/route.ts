import { previousCourseEntry } from '@sistemazero/member-shell/server/previous-course'
import { familiaHref } from '@/server/familia-url'
import { getMyCourse } from '@/server/members'
import { getSession } from '@/server/session'
export const dynamic = 'force-dynamic'
export const GET = previousCourseEntry(
  getMyCourse,
  getSession,
  () => familiaHref('/conta/compras') ?? '/pais/conta/planos',
)
