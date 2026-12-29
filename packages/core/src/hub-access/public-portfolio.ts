import { z } from 'zod'
import { AgeBandSchema } from '../age-bands'
import { IdentityUuidSchema } from '../identity'

export const PublicPortfolioItemSchema = z.strictObject({
  publicationKey: z.string().regex(/^[a-f0-9]{64}$/),
  title: z.string().max(300),
  playId: z.string().min(1).max(160).nullable(),
  coverUrl: z.url().nullable(),
  publishedAt: z.iso.datetime({ offset: true }),
  ageBand: AgeBandSchema.nullable(),
})
export const PublicPortfolioPageSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  items: z.array(PublicPortfolioItemSchema).max(24),
  nextCursor: z.string().min(1).max(1024).nullable(),
})
export type PublicPortfolioPage = z.infer<typeof PublicPortfolioPageSchema>
export const PublicPortfolioCursorSchema = z.strictObject({
  version: z.literal(1),
  profileId: IdentityUuidSchema,
  at: z.iso.datetime({ offset: true }),
  id: IdentityUuidSchema,
})
