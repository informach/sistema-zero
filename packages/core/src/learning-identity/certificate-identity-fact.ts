import { z } from 'zod'

/** Private confirmed name of the physical learner; never a public nickname or a license. */
export const CertificateIdentityFactSchema = z
  .strictObject({ fullName: z.string().min(1).max(200), confirmed: z.boolean() })
  .readonly()
export type CertificateIdentityFact = z.infer<typeof CertificateIdentityFactSchema>
