// Shim: client do members do @sistemazero/member-shell — a vitrine deste app é
// `audience: 'adult'` (configurada no `shell.ts`; o kids usa `kids`).
import { presentFamilyCourse } from '@/lib/course-preview'
import { shell } from './shell-context'

export const {
  listMyCourses,
  listOwnCertificates,
  exportOwnCertificate,
  getAvatarReadonly,
  listCatalog,
  getSaleOfferReadonly,
  getLesson,
  openLessonStudio,
  resolveAttachment,
  resolveEbook,
  markLessonComplete,
  saveVideoPosition,
  saveCourseRating,
  submitQuizAttempt,
  listTeacherThreadsReadonly,
  getTeacherThreadsUnreadReadonly,
  getProfileAllowanceReadonly,
  listChildAvatarsReadonly,
  listSavedCoursesReadonly,
  getCourseNextStepReadonly,
} = shell.members

// A vitrine de responsáveis vem do catálogo didático. O mesmo curso precisa ter o nome
// da compra no Início, em Aprender e na aula. A prévia da equipe conserva o título editorial.
export const listParentCatalog: typeof shell.members.listParentCatalog = async () => {
  const reply = await shell.members.listParentCatalog()
  if (reply.status !== 200 || !Array.isArray(reply.body?.courses)) return reply
  return { ...reply, body: { ...reply.body, courses: reply.body.courses.map(presentFamilyCourse) } }
}

export const listParentCourses: typeof shell.members.listParentCourses = async () => {
  const reply = await shell.members.listParentCourses()
  if (
    reply.status !== 200 ||
    reply.body?.viewMode !== 'study' ||
    !Array.isArray(reply.body.courses)
  )
    return reply
  return { ...reply, body: { ...reply.body, courses: reply.body.courses.map(presentFamilyCourse) } }
}

export const getMyCourse: typeof shell.members.getMyCourse = async (slug, options) => {
  const reply = await shell.members.getMyCourse(slug, options)
  if (
    reply.status !== 200 ||
    reply.body?.viewMode !== 'study' ||
    !(reply.body.forParents || options?.parents)
  )
    return reply
  return { ...reply, body: presentFamilyCourse(reply.body) }
}
