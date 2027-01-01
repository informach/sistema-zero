import 'server-only'
import { createCourseReads } from './course-reads-factory'
import { getLesson, getMyCourse } from './members'

export const courseReads = createCourseReads({ getMyCourse, getLesson })
