import { familyCourseCredits } from '@/server/family-course-credits-routes'

/** Deixa de autorizar o crédito do curso (compra já com o crédito reservado segue). */
export const POST = familyCourseCredits.revoke.POST
