import type { GatewayResult } from './invitation'

/**
 * Oficinas da escola, E-3: a leitura dos cursos que a escola pode escolher, no Members (consumidor
 * HMAC `institutions`). Só leitura.
 */
export interface SchoolWorkshopContentGateway {
  /** `GET /members/internal/school-content/workshop-courses`: 200 `{courses}`. */
  workshopCourses(): Promise<GatewayResult>
  /** `GET …/workshop-courses/:courseId`: 200 `{course}` (`null` quando não está apto). */
  workshopCourse(courseId: string): Promise<GatewayResult>
}
