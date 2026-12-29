import type { LiveSchoolWorkshopCancel, LiveSchoolWorkshopCommand } from '@sistemazero/core/live'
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

/**
 * Oficinas da escola, E-5: a agenda vira a turma do live no Members (consumidor HMAC
 * `institutions`). Sempre fora da transação, depois de gravar a agenda.
 */
export interface SchoolWorkshopLiveGateway {
  /** `POST /members/internal/school-workshops/materialize`: 200 `materialized` ou `refused`. */
  materializeSchoolWorkshop(command: LiveSchoolWorkshopCommand): Promise<GatewayResult>
  /** `POST /members/internal/school-workshops/cancel`: 200 (a turma fecha). */
  cancelSchoolWorkshop(command: LiveSchoolWorkshopCancel): Promise<GatewayResult>
}
