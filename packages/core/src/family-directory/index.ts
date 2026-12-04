import { z } from 'zod'
import { FAMILY_MEMBER_PERMISSIONS } from '../family-identity'

/**
 * A família vista pela equipe (proposta de melhoria do admin, 03/12/2026): uma leitura só, do
 * Auth, para a busca única e a ficha da família no admin. Só leitura e só o que a ficha mostra:
 * nome e e-mail dos responsáveis, nome e apelido das crianças com a idade em anos (nunca a data
 * de nascimento) e os aparelhos de estudo com as crianças liberadas em cada um.
 */

const uuid = z.string().uuid()
const instant = z.string().datetime()

export const FAMILY_DIRECTORY_STATES = ['active', 'recovery_pending', 'closed'] as const

export const familyDirectoryGuardianSchema = z
  .object({
    userId: uuid,
    name: z.string(),
    email: z.string(),
    permissions: z.array(z.enum(FAMILY_MEMBER_PERMISSIONS)),
    principal: z.boolean(),
    since: instant,
  })
  .strict()

export const familyDirectoryChildSchema = z
  .object({
    profileId: uuid,
    name: z.string(),
    nickname: z.string().nullable(),
    /** Idade em anos completos no calendário de São Paulo; sem data de nascimento. */
    ageYears: z.number().int().min(0).max(25).nullable(),
  })
  .strict()

export const familyDirectoryItemSchema = z
  .object({
    familyId: uuid,
    state: z.enum(FAMILY_DIRECTORY_STATES),
    guardians: z.array(familyDirectoryGuardianSchema),
    children: z.array(familyDirectoryChildSchema),
    createdAt: instant,
  })
  .strict()
export type FamilyDirectoryItem = z.infer<typeof familyDirectoryItemSchema>

export const familyDirectoryPageSchema = z
  .object({
    items: z.array(familyDirectoryItemSchema),
    total: z.number().int().nonnegative(),
  })
  .strict()
export type FamilyDirectoryPage = z.infer<typeof familyDirectoryPageSchema>

export const familyDirectoryDeviceSchema = z
  .object({
    deviceId: uuid,
    createdAt: instant,
    expiresAt: instant,
    /** O aparelho foi desligado (retirado) pelo responsável ou venceu. */
    retiredAt: instant.nullable(),
    profiles: z.array(
      z
        .object({
          profileId: uuid,
          name: z.string(),
          /**
           * O nome que o responsável deu à liberação ("Tablet da sala"). Opcional enquanto houver
           * Auth anterior no ar (cada serviço sobe na sua hora).
           */
          label: z.string().optional(),
          lastUsedAt: instant.nullable(),
          revokedAt: instant.nullable(),
        })
        .strict(),
    ),
  })
  .strict()

export const familyDirectoryDetailSchema = familyDirectoryItemSchema
  .extend({ devices: z.array(familyDirectoryDeviceSchema) })
  .strict()
export type FamilyDirectoryDetail = z.infer<typeof familyDirectoryDetailSchema>

export const familyOfUserSchema = z.object({ familyIds: z.array(uuid) }).strict()

export const FAMILY_DIRECTORY_MAX_LIMIT = 50

/** Idade em anos completos num dia `AAAA-MM-DD` (o aniversário conta no próprio dia). */
export function ageInYears(birthDate: string | null, today: string): number | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null
  const [by, bm, bd] = birthDate.split('-').map(Number) as [number, number, number]
  const [ty, tm, td] = today.split('-').map(Number) as [number, number, number]
  let age = ty - by
  if (tm < bm || (tm === bm && td < bd)) age -= 1
  return age >= 0 && age <= 25 ? age : null
}
