/**
 * Trilhas por faixa (lote T3): a leitura S2S que o members faz no serviço das escolas para compor a
 * faixa efetiva de cada aluno (`effectiveAgeBand` de `@sistemazero/core/age-bands`).
 *
 * - `activeClass`: a turma vigente do perfil (matrícula ativa, turma ativa, ano letivo ativo e ainda
 *   dentro das datas). Com mais de uma, vale a ativada por último.
 * - `lastEndedClassBand`: a faixa da última turma encerrada (o piso: a faixa não desce quando a turma
 *   termina).
 *
 * `POST /institutions/internal/profile-class-bands`, só o consumidor HMAC `members`.
 */
import { z } from 'zod'
import { AgeBandSchema, suggestedAgeBandForGrade } from '../age-bands'
import { IdentityUuidSchema } from '../identity'
import type { InstitutionGrade } from './index'
import { isSchoolClassAgeBand, type SchoolClassAgeBand } from './school'

/**
 * A faixa que a tela de criar turma sugere pelo ano escolar (a mesma régua de
 * `suggestedAgeBandForGrade`). Todo ano escolar cai numa faixa de turma; o Realizador não existe em
 * turma, e o ensino médio é Visionário.
 */
export function suggestedSchoolClassAgeBand(grade: InstitutionGrade): SchoolClassAgeBand {
  const band = suggestedAgeBandForGrade(grade)
  return isSchoolClassAgeBand(band) ? band : 'visionario'
}

export const PROFILE_CLASS_BANDS_MAX = 100

export const ProfileClassBandsRequestSchema = z.strictObject({
  profileIds: z.array(IdentityUuidSchema).min(1).max(PROFILE_CLASS_BANDS_MAX),
})
export type ProfileClassBandsRequest = z.infer<typeof ProfileClassBandsRequestSchema>

const DaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const ProfileActiveClassSchema = z.strictObject({
  institutionId: IdentityUuidSchema,
  classId: IdentityUuidSchema,
  ageBand: AgeBandSchema,
  /** Último dia do ano letivo da turma (a vigência). */
  endsOn: DaySchema,
})
export type ProfileActiveClass = z.infer<typeof ProfileActiveClassSchema>

export const ProfileClassBandSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  activeClass: ProfileActiveClassSchema.nullable(),
  lastEndedClassBand: AgeBandSchema.nullable(),
})
export type ProfileClassBand = z.infer<typeof ProfileClassBandSchema>

export const ProfileClassBandsResponseSchema = z.strictObject({
  bands: z.array(ProfileClassBandSchema).max(PROFILE_CLASS_BANDS_MAX),
})
export type ProfileClassBandsResponse = z.infer<typeof ProfileClassBandsResponseSchema>
