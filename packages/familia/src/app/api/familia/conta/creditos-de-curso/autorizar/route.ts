import { familyCourseCredits } from '@/server/family-course-credits-routes'

/** O titular autoriza o outro adulto a usar o crédito do curso. Suporte nunca autoriza. */
export const POST = familyCourseCredits.authorize.POST
