// Shim: as leituras da inscrição pelo código (lote 14) vivem no @sistemazero/member-shell
// (`server/institution-enrollments.ts`), parametrizadas pelos cookies deste app via `shell.ts`.
import { shell } from './shell'

export const {
  readInstitutionCode,
  readEnrollmentOptions,
  readEnrollment,
  listEnrollments,
  readFamilyPlan,
  readCodePlanOffers,
  readCommunityOffer,
} = shell.institutionEnrollments
