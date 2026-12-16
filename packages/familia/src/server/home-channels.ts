import 'server-only'
import { FALHOU, type HubRead, lido } from '@/lib/home-data'
import type { HubChannelView } from '@/lib/types'
import { shell } from '@/server/shell-context'

/** O Hub diferencia o espaço fechado da falha ao consultar os direitos. */
export async function readHomeChannels(slug: string): Promise<HubRead<HubChannelView[]>> {
  const response = await shell.hub.listChannels(slug).catch(() => null)
  if (response?.status === 403) {
    const body = response.body as { error?: { code?: unknown } } | null
    if (body?.error?.code === 'ACCESS_DENIED') return { state: 'fechado' }
  }
  return response?.status === 200 && Array.isArray(response.body?.items)
    ? lido(response.body.items)
    : FALHOU
}
