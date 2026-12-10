import type { KidsPlatformPreferences } from '@sistemazero/core/kids-platform'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'

export async function savePlatformPreference(
  viewerId: string,
  patch: Omit<KidsPlatformPreferences, 'version'>,
) {
  const response = await fetch('/api/members/preferences', {
    method: 'PUT',
    headers: { 'content-type': 'application/json', 'x-sz-viewer': viewerId },
    body: JSON.stringify({ platform: { version: 1, ...patch } }),
  })
  if (!response.ok) throw new Error('Não conseguimos guardar a preferência.')
}
