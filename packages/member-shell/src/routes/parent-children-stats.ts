import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const Directory = z.object({ profiles: z.array(z.object({ id: IdentityUuidSchema })).max(100) })
const Batch = z
  .object({
    children: z.array(ParentDashboardSchema),
    pendingProfileIds: z.array(IdentityUuidSchema).min(1).optional(),
  })
  .strict()
type Reply = { status: number; body?: unknown }

/** A listagem seleciona alvos; Members confere read_progress atual por perfil. */
export function createParentChildrenStatsRoute(deps: {
  listProfiles(): Promise<Reply>
  readStats(profileIds: string[]): Promise<Reply>
}) {
  const unavailable = {
    error: { code: 'SERVICE_UNAVAILABLE', message: 'Não foi possível conferir o acompanhamento.' },
  }
  const response = (body: unknown, status = 200) =>
    NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
  return {
    GET: async () => {
      const list = await deps.listProfiles()
      if (list.status !== 200) return response(list.body ?? unavailable, list.status)
      const directory = Directory.safeParse(list.body)
      if (!directory.success) return response(unavailable, 503)
      const ids = directory.data.profiles.map((profile) => profile.id)
      const expected = new Set(ids)
      if (expected.size !== ids.length) return response(unavailable, 503)
      if (ids.length === 0) return response({ children: [] })
      const stats = await deps.readStats(ids)
      if (stats.status !== 200) return response(stats.body ?? unavailable, stats.status)
      const parsed = Batch.safeParse(stats.body)
      if (!parsed.success || !parsed.data.children.length) return response(unavailable, 503)
      // Cada perfil do diretório precisa aparecer exatamente uma vez no lote.
      const reported = [
        ...parsed.data.children.map((child) => child.profileId),
        ...(parsed.data.pendingProfileIds ?? []),
      ]
      if (
        reported.length !== expected.size ||
        new Set(reported).size !== expected.size ||
        reported.some((id) => !expected.has(id))
      )
        return response(unavailable, 503)
      return response(parsed.data)
    },
  }
}
