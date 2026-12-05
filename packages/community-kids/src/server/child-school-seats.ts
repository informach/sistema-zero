import 'server-only'
import { parseParentChildSchool } from '@sistemazero/core/institutions'
import { shell } from './shell'

/**
 * Lote F (Família com escola): a vaga da escola de cada filho, POR PERFIL (a concessão efetiva do
 * perfil na fonte `institution_contract`), lida nas chaves dos pais do Members (`school`, ausente
 * sem vaga). Só leitura (Server Component da Conta). Leitura que falha fica `undefined`: a linha da
 * escola some, nunca vira "sem escola".
 */
export async function readChildrenSchoolSeats(
  profileIds: readonly string[],
): Promise<Record<string, boolean | undefined>> {
  const entries = await Promise.all(
    profileIds.map(async (id) => {
      const read = await shell.gateway
        .gatewayFetchReadonly<{ controls?: unknown; school?: unknown }>(
          `/members/parents/children/${encodeURIComponent(id)}/controls`,
        )
        .catch(() => null)
      if (read?.status !== 200 || !read.body?.controls) return [id, undefined] as const
      return [id, parseParentChildSchool(read.body.school) !== null] as const
    }),
  )
  return Object.fromEntries(entries)
}
