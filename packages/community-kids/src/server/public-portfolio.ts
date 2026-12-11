import 'server-only'
import { PublicPortfolioPageSchema } from '@sistemazero/core/hub-access'
import { cache } from 'react'
import { shell } from './shell-context'

export const readPublicPortfolio = cache(async (profileId: string, cursor?: string) => {
  const result = await shell.gateway.gatewayFetchReadonly(
    `/members/profiles/${encodeURIComponent(profileId)}/public/portfolio`,
    {
      query: cursor ? { cursor } : {},
      timeoutMs: 1500,
    },
  )
  if (result.status !== 200) return { status: result.status, body: null }
  const parsed = PublicPortfolioPageSchema.safeParse(result.body)
  return parsed.success && parsed.data.profileId === profileId
    ? { status: 200, body: parsed.data }
    : { status: 503, body: null }
})
