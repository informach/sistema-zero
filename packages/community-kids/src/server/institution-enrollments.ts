// Shim: as leituras da inscrição pelo código (lote 14) vivem no @sistemazero/member-shell
// (`server/institution-enrollments.ts`), parametrizadas pelos cookies deste app via `shell.ts`.
// Lote 19: o acompanhamento da família (B10, "Quem acompanha", aba Progresso) e o cartão do plano
// no Início da criança.
import { shell } from './shell'

export const {
  readInstitutionCode,
  readEnrollmentOptions,
  readEnrollment,
  readEnrollmentFollowUp,
  readChildPlans,
  listEnrollments,
  readFamilyPlan,
  readCodePlanOffers,
  readCommunityOffer,
} = shell.institutionEnrollments
