import { InstantSchema } from '@sistemazero/core/contracts'
import { MAX_COURSE_PRESENTER_NAME_LENGTH } from '@sistemazero/core/course/presenter'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { isCertificateBlock } from './lesson-block-content'
import type { CertificateBlock, CertificateStateView, OwnCertificateListView } from './types'

export const CertificateStateSchema: z.ZodType<CertificateStateView> = z.discriminatedUnion(
  'viewMode',
  [
    z
      .strictObject({
        viewMode: z.literal('study'),
        certificateId: IdentityUuidSchema.nullable(),
        eligible: z.boolean(),
        issued: z.boolean(),
        revoked: z.boolean(),
        serial: z.string().nullable(),
        issuedAt: InstantSchema.nullable(),
        revokedAt: InstantSchema.nullable(),
      })
      .superRefine((state, ctx) => {
        if (state.issued && !state.certificateId)
          ctx.addIssue({ code: 'custom', message: 'Certificado emitido sem referência.' })
      }),
    z.strictObject({
      viewMode: z.literal('content_preview'),
      config: z.custom<CertificateBlock>(isCertificateBlock),
    }),
  ],
)
export type PublicOwnCertificateList = Omit<OwnCertificateListView, 'readReceipt'>
export const PublicOwnCertificateListSchema: z.ZodType<PublicOwnCertificateList> = z.strictObject({
  certificates: z
    .array(
      z.strictObject({
        id: IdentityUuidSchema,
        serial: z.string(),
        studentName: z.string(),
        courseTitle: z.string(),
        courseRef: z.string(),
        completedAt: InstantSchema,
        issuedAt: InstantSchema,
        revokedAt: InstantSchema.nullable(),
        workloadHours: z.number().nullable().optional(),
        presenterName: z.string().max(MAX_COURSE_PRESENTER_NAME_LENGTH).nullable().optional(),
        lessonCount: z.number().int().min(0).nullable().optional(),
      }),
    )
    .max(100),
  nextCursor: z
    .strictObject({ issuedAt: InstantSchema.regex(/\.\d{6}Z$/), id: IdentityUuidSchema })
    .nullable(),
  legacyState: z.enum(['known', 'classification_pending']),
})
