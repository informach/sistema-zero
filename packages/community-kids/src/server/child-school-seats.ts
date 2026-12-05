import 'server-only'
import { schoolSeatFromControls } from '@/lib/child-school-seat'
import { shell } from './shell'

/**
 * Lote F (Família com escola): a vaga da escola de cada filho, POR PERFIL (a concessão efetiva do
 * perfil na fonte `institution_contract`), lida nas chaves dos pais do Members (`school`, ausente
 * sem vaga). Só leitura (Server Component da Conta). O que não deu para saber (a leitura que falha,
 * o campo torto ou a vaga que o Members não conseguiu ler) fica `undefined`: a linha da escola some,
 * nunca vira "sem escola" (`schoolSeatFromControls`).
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
      return [id, schoolSeatFromControls(read)] as const
    }),
  )
  return Object.fromEntries(entries)
}
