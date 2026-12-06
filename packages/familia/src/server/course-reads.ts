import 'server-only'
import { createCourseReads } from './course-reads-factory'
import { getLesson, getMyCourse, listParentCatalog } from './members'

/** O curso e a aula do Família, com o curso para pais quando a vitrine adulta não o tem. */
export const courseReads = createCourseReads({ getMyCourse, getLesson, listParentCatalog })
