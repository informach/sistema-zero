import type {
  SubjectStanding,
  SubjectStandingRequest,
} from '@sistemazero/core/multiplayer/subject-standing'

/** A condição atual de quem é autor de uma sala multiplayer (conta, perfil e guarda), sem sessão. */
export interface SubjectStandingRepository {
  read(request: SubjectStandingRequest): Promise<SubjectStanding>
}
