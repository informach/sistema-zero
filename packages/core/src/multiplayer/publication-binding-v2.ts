import { z } from 'zod'
import { canonicalJson, sha256Hex } from '../creations/content-fingerprint'
import { IdentityUuidSchema } from '../identity'
import { LearningSubjectSchema } from '../learning-identity/learning-subject'
import {
  NativeStudioPublicationProvenanceSchema,
  PublicationAuthorOriginSchema,
} from './publication-author-origin'
import { PublicationBindingSchema } from './publication-binding'
import { StudioPublicationProvenanceSchema } from './publication-provenance'

const sha256 = z.string().regex(/^[a-f0-9]{64}$/)
const ownershipVersion = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)

/** New family bindings cannot reinterpret an historical institution as an enabled school. */
const space = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('public'), id: z.null() }),
  z.strictObject({ kind: z.literal('family'), id: IdentityUuidSchema }),
])

/** Structural identity only; neither a custody decision nor an execution capability. */
export const PublicationBindingV2Schema = z.strictObject({
  version: z.literal(2),
  publicationId: IdentityUuidSchema,
  revision: sha256,
  author: LearningSubjectSchema,
  ownershipVersion,
  artifactOwnerHash: sha256,
  audience: z.enum(['kids', 'adult']),
  space,
})
export type PublicationBindingV2 = z.infer<typeof PublicationBindingV2Schema>

/** Preserves the legacy value as legacy. Parsing never fabricates a native author. */
export const PublicationBindingReadSchema = z.union([
  PublicationBindingSchema,
  PublicationBindingV2Schema,
])
export type PublicationBindingRead = z.infer<typeof PublicationBindingReadSchema>

/**
 * Immutable source facts retained per revision. The producer must verify Hub, Auth and the
 * exact runtime artifact before recording them. This schema checks correlation, not authority.
 */
export const PublicationBindingEvidenceV2Schema = z
  .strictObject({
    version: z.literal(2),
    author: LearningSubjectSchema,
    proof: StudioPublicationProvenanceSchema,
    origin: PublicationAuthorOriginSchema.optional(),
    subjectGenerationCreatedAt: z.iso.datetime({ precision: 6 }).optional(),
    artifact: z.strictObject({
      publicationId: IdentityUuidSchema,
      revision: sha256,
      ownerHash: sha256,
      sourceHash: sha256,
      artifactHash: sha256,
    }),
  })
  .superRefine((value, ctx) => {
    if (
      value.subjectGenerationCreatedAt &&
      (!value.origin ||
        value.subjectGenerationCreatedAt > value.origin.acceptedAt ||
        (value.author.kind === 'learner_profile' &&
          value.subjectGenerationCreatedAt !== value.origin.learnerProfileCreatedAt))
    )
      ctx.addIssue({
        code: 'custom',
        path: ['subjectGenerationCreatedAt'],
        message: 'Geração divergente da origem aceita.',
      })
    if (
      value.origin &&
      !NativeStudioPublicationProvenanceSchema.safeParse({
        version: 2,
        publication: value.proof,
        origin: value.origin,
      }).success
    )
      ctx.addIssue({
        code: 'custom',
        path: ['origin'],
        message: 'Origem divergente da publicação.',
      })
    const expectedIdentity = value.author.kind === 'adult_account' ? 'account' : 'profile'
    const expectedId =
      value.author.kind === 'adult_account' ? value.author.accountId : value.author.profileId
    if (value.proof.authorIdentity !== expectedIdentity || value.proof.authorId !== expectedId)
      ctx.addIssue({ code: 'custom', path: ['author'], message: 'Autor divergente da origem.' })
    if (value.proof.publicationId !== value.artifact.publicationId)
      ctx.addIssue({
        code: 'custom',
        path: ['artifact', 'publicationId'],
        message: 'Artefato de outra publicação.',
      })
    if (value.proof.space.kind === 'institution')
      ctx.addIssue({
        code: 'custom',
        path: ['proof', 'space'],
        message: 'Origem institucional exige tratamento histórico próprio.',
      })
  })
export type PublicationBindingEvidenceV2 = z.infer<typeof PublicationBindingEvidenceV2Schema>
/** New writers require a recorded native origin; structural legacy evidence cannot supply it. */
export const NativePublicationBindingEvidenceV2Schema =
  PublicationBindingEvidenceV2Schema.safeExtend({
    origin: PublicationAuthorOriginSchema,
    subjectGenerationCreatedAt: z.iso.datetime({ precision: 6 }),
  })
export type NativePublicationBindingEvidenceV2 = z.infer<
  typeof NativePublicationBindingEvidenceV2Schema
>

/** A correlated receipt still needs its digest checked and current authorization resolved. */
export const StoredPublicationBindingV2Schema = z
  .strictObject({
    version: z.literal(2),
    receiptId: IdentityUuidSchema,
    receiptHash: sha256,
    binding: PublicationBindingV2Schema,
    evidence: PublicationBindingEvidenceV2Schema,
  })
  .superRefine(({ binding, evidence }, ctx) => {
    const matches = {
      publicationId: binding.publicationId === evidence.artifact.publicationId,
      revision: binding.revision === evidence.artifact.revision,
      author: canonicalJson(binding.author) === canonicalJson(evidence.author),
      audience: binding.audience === evidence.proof.audience,
      space: canonicalJson(binding.space) === canonicalJson(evidence.proof.space),
      artifactOwnerHash: binding.artifactOwnerHash === evidence.artifact.ownerHash,
    }
    for (const [field, equal] of Object.entries(matches))
      if (!equal)
        ctx.addIssue({
          code: 'custom',
          path: ['binding', field],
          message: 'Vínculo divergente da evidência preservada.',
        })
  })
export type StoredPublicationBindingV2 = z.infer<typeof StoredPublicationBindingV2Schema>

/** Domain-separated integrity material, not a signature, bearer token or ownership proof. */
export function publicationBindingEvidenceV2Material(
  evidence: PublicationBindingEvidenceV2,
): string {
  return canonicalJson([
    'studio-publication-binding-evidence',
    2,
    PublicationBindingEvidenceV2Schema.parse(evidence),
  ])
}

/**
 * Reads only a structurally correlated receipt with the correct content digest. Zod captures
 * the input before hashing, so a caller cannot mutate the body during the asynchronous digest.
 * Positive integrity is not permission to edit, publish, host, delete or join a room.
 */
export async function readStoredPublicationBindingV2(
  value: unknown,
): Promise<StoredPublicationBindingV2 | null> {
  const parsed = StoredPublicationBindingV2Schema.safeParse(value)
  if (!parsed.success) return null
  const expected = await sha256Hex(publicationBindingEvidenceV2Material(parsed.data.evidence))
  return expected === parsed.data.receiptHash ? parsed.data : null
}

/** Version 1 must retain its original canonical payload and meaning. */
const legacyBoundEvent = z.strictObject({
  version: z.literal(1),
  publicationId: IdentityUuidSchema,
  revision: z.string().min(1).max(160),
  accountId: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  audience: z.enum(['kids', 'adult']),
  receiptHash: sha256,
  ownershipVersion,
})
export const PublicationBoundEventSchema = z.discriminatedUnion('version', [
  legacyBoundEvent,
  z.strictObject({
    version: z.literal(2),
    binding: PublicationBindingV2Schema,
    receiptId: IdentityUuidSchema,
    receiptHash: sha256,
  }),
])
export type PublicationBoundEvent = z.infer<typeof PublicationBoundEventSchema>
