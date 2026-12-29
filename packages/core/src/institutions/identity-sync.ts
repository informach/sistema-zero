import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/** Uma fonte possui sua própria geração; terminar uma não apaga outra origem do mesmo vínculo. */
export const InstitutionIdentityScopeSchema = z.strictObject({
  subjectId: IdentityUuidSchema,
  subjectKind: z.enum(['account', 'profile']),
  institutionId: IdentityUuidSchema,
  institutionKind: z.enum(['escola', 'clinica', 'parceira']),
  role: z.enum(['gestao', 'coordenacao', 'professor', 'profissional', 'aluno']),
  grade: z
    .enum(['ef1', 'ef2', 'ef3', 'ef4', 'ef5', 'ef6', 'ef7', 'ef8', 'ef9', 'em1', 'em2', 'em3'])
    .nullable(),
})
export type InstitutionIdentityScope = z.infer<typeof InstitutionIdentityScopeSchema>

export const InstitutionIdentityCommandSchema = z
  .strictObject({
    sourceRef: z
      .string()
      .regex(
        /^(invitation|enrollment):[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      ),
    version: z.number().int().positive().max(2_147_483_647),
    state: z.enum(['prepared', 'active', 'ended']),
    scope: InstitutionIdentityScopeSchema,
  })
  .refine(
    (command) =>
      command.sourceRef.endsWith(`:${command.scope.subjectId}`) &&
      command.sourceRef.startsWith(
        command.scope.subjectKind === 'account' ? 'invitation:' : 'enrollment:',
      ),
    { message: 'A referência deve identificar o tipo e o sujeito da fonte' },
  )
export type InstitutionIdentityCommand = z.infer<typeof InstitutionIdentityCommandSchema>
export const InstitutionIdentityReceiptSchema = z.strictObject({
  sourceRef: z.string(),
  version: z.number().int().positive().max(2_147_483_647),
  state: z.enum(['prepared', 'active', 'ended']),
  linkId: IdentityUuidSchema.nullable(),
  active: z.boolean(),
})
export type InstitutionIdentityReceipt = z.infer<typeof InstitutionIdentityReceiptSchema>

export function institutionIdentitySourceRef(
  kind: 'invitation' | 'enrollment',
  id: string,
  subjectId: string,
): string {
  return `${kind}:${id.toLowerCase()}:${subjectId.toLowerCase()}`
}

export function sameInstitutionIdentityScope(
  a: InstitutionIdentityScope,
  b: InstitutionIdentityScope,
): boolean {
  return (
    a.subjectId === b.subjectId &&
    a.subjectKind === b.subjectKind &&
    a.institutionId === b.institutionId &&
    a.institutionKind === b.institutionKind &&
    a.role === b.role
  )
}

/** Prévia exata da autorização nominal que o responsável aceita antes de escolher outra criança. */
export const EnrollmentChildAuthorizationPreviewSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  authorization: z.strictObject({
    version: z.string().min(1).max(64),
    text: z.string().min(1),
    context: z.string().regex(/^[0-9a-f]{64}$/),
  }),
})
export type EnrollmentChildAuthorizationPreview = z.infer<
  typeof EnrollmentChildAuthorizationPreviewSchema
>
