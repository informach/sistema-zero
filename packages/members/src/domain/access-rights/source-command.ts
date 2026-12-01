import {
  AccessGrantSchema,
  GrantBeneficiarySchema,
  GrantSourceSchema,
} from '@sistemazero/core/access-rights'
import { VersionSchema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'

/** Comando interno do fulfillment. Nenhum destes fatos pode vir do body do aluno. */
export const AccessSourceCommandSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    expectedVersion: z.number().int().min(0).max(2_147_483_646),
    source: GrantSourceSchema,
    beneficiary: GrantBeneficiarySchema,
    profileCapacity: z.number().int().min(1).max(100_000).nullable(),
    state: z.enum(['confirmed', 'revoked']),
    /** Só na revogação: encerramento comercial gera continuidade 30/90; segurança não gera. */
    endCause: z.enum(['commercial_end', 'security_revoked']).optional(),
    grants: z.array(AccessGrantSchema).max(1_000),
  })
  .superRefine((command, ctx) => {
    if (command.source.version !== command.expectedVersion + 1)
      ctx.addIssue({ code: 'custom', message: 'A revisão deve avançar exatamente uma versão.' })
    if ((command.beneficiary.kind === 'profile') !== (command.profileCapacity === null))
      ctx.addIssue({
        code: 'custom',
        message: 'Capacidade pertence à licença familiar/institucional.',
      })
    if (command.state !== 'revoked' && command.endCause !== undefined)
      ctx.addIssue({ code: 'custom', message: 'Causa de encerramento só existe na revogação.' })
    if (command.state === 'revoked' && command.grants.length !== 0)
      ctx.addIssue({ code: 'custom', message: 'Fonte revogada não emite concessões.' })
    if (command.state === 'confirmed' && command.grants.length === 0)
      ctx.addIssue({
        code: 'custom',
        message: 'Fonte confirmada precisa de concessões explícitas.',
      })
    const ids = new Set<string>()
    for (const grant of command.grants) {
      if (
        grant.source.kind !== command.source.kind ||
        grant.source.id !== command.source.id ||
        grant.source.version !== command.source.version ||
        JSON.stringify(grant.beneficiary) !== JSON.stringify(command.beneficiary) ||
        grant.status !== 'active' ||
        ids.has(grant.id)
      )
        ctx.addIssue({
          code: 'custom',
          message: 'Concessão não corresponde à nova revisão da fonte.',
        })
      ids.add(grant.id)
    }
  })
export type AccessSourceCommand = z.infer<typeof AccessSourceCommandSchema>

export const AllocateAccessProfileSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  allocationId: IdentityUuidSchema,
  source: GrantSourceSchema,
  profileId: IdentityUuidSchema,
})
export type AllocateAccessProfile = z.infer<typeof AllocateAccessProfileSchema>

export const ReleaseAccessProfileSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  allocationId: IdentityUuidSchema,
  expectedVersion: VersionSchema.refine((version) => version < 2_147_483_647),
})
export type ReleaseAccessProfile = z.infer<typeof ReleaseAccessProfileSchema>
