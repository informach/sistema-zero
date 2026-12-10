import 'server-only'
import { readKidsPlatformPreferences } from '@sistemazero/core/kids-platform'
import { cache } from 'react'
import { shell } from './shell-context'

export const getPlatformPreferences = cache(async () => {
  try {
    const result = await shell.gateway.gatewayFetchReadonly<{ platform?: unknown }>(
      '/members/preferences',
      { timeoutMs: 1500 },
    )
    return result.status === 200
      ? readKidsPlatformPreferences({ version: 1, platform: result.body?.platform })
      : undefined
  } catch {
    return undefined
  }
})
