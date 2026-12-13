// Shim: client do members do @sistemazero/member-shell — a vitrine deste app é
// `audience: 'adult'` (configurada no `shell.ts`; o kids usa `kids`).
import { shell } from './shell-context'

export const {
  listMyCourses,
  listOwnCertificates,
  exportOwnCertificate,
  getAvatarReadonly,
  listCatalog,
  listPublishedCatalogMetadataReadonly,
  listParentCourses,
  listParentCatalog,
  getSaleOfferReadonly,
  getMyCourse,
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
