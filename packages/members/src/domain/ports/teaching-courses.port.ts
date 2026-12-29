/** Um curso em que a pessoa é autora ou revisora (melhoria do admin, Lote 16). */
export interface TeachingCourse {
  courseId: string
  title: string
  audience: 'kids' | 'adult'
  status: string
  roles: ('autor' | 'revisor')[]
}

export interface TeachingCoursesReader {
  coursesOf(userId: string): Promise<TeachingCourse[]>
}
