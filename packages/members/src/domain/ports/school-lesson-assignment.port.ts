import type { SchoolStudentLessonAssignmentRequest } from '@sistemazero/core/institutions'

/**
 * Revisão do C2 (Sistema Zero Escola): a aula da Jornada no tablet abre fora da sequência só quando
 * a professora mandou esta aula ao aluno. O serviço das escolas confirma, servidor a servidor
 * (`POST /institutions/internal/school-student/lesson-assignment`, HMAC do consumidor `members`),
 * que o perfil da sessão do crachá recebeu uma atividade aberta da Jornada para a aula, numa
 * matrícula ativa da escola da sessão. `true` só nesse caso; qualquer outra resposta, rede ou prazo
 * é `false` (a trava continua). Nunca vem do navegador.
 */
export interface SchoolLessonAssignmentSource {
  assigned(input: SchoolStudentLessonAssignmentRequest): Promise<boolean>
}
