import type { GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import { z } from 'zod'
import {
  type ChildControlsRead,
  type ChildrenSchoolAccessView,
  childrenSchoolAccess,
  type FamilyPlanState,
  schoolSeatFromControls,
} from '@/lib/child-school-seat'

/**
 * Lote D1 (Sistema Zero Escola, F6 no Família): a vaga da escola de cada filho, POR PERFIL, para
 * "De onde vem o acesso de cada filho" em Conta › Compras. A vaga é a concessão efetiva do perfil na
 * fonte `institution_contract`, lida no Members pelas chaves dos pais
 * (`GET /members/parents/children/:id/controls`, campo `school`), com a autorização dos pais de lá.
 * Nunca vem do navegador nem é deduzida da conta. Só leitura (Server Component).
 *
 * Sem `'server-only'` de propósito: as fábricas são testadas com dependências falsas. A composição
 * com o shell deste app mora em `school-routes.ts`.
 */
type Fetch = <T = unknown>(path: string) => Promise<GatewayResponse<T>>

const ProfileId = z.string().uuid()

function controlsPath(profileId: string) {
  return `/members/parents/children/${encodeURIComponent(profileId.toLowerCase())}/controls`
}

/**
 * A vaga de cada filho (uma leitura por filho, ao mesmo tempo). O que não deu para saber (o id torto,
 * a leitura que falha ou lança, o campo torto, a vaga que o Members não leu) fica `undefined`.
 */
export async function readChildrenSchoolSeats(
  read: Fetch,
  profileIds: readonly string[],
): Promise<Record<string, boolean | undefined>> {
  const entries = await Promise.all(
    profileIds.map(async (id) => {
      if (!ProfileId.safeParse(id).success) return [id, undefined] as const
      const result: ChildControlsRead = await read<{ controls?: unknown; school?: unknown }>(
        controlsPath(id),
      ).catch(() => null)
      return [id, schoolSeatFromControls(result)] as const
    }),
  )
  return Object.fromEntries(entries)
}

export interface ChildrenSchoolAccessDeps {
  /** Os filhos da conta (o diretório dos pais; sem leitura, a lista vazia). */
  children: () => Promise<readonly { id: string; name: string }[]>
  read: Fetch
  /** O plano da família da conta (o `readFamilyPlan` do shell). */
  familyPlan: () => Promise<{ state: FamilyPlanState }>
}

/**
 * A fonte Escola dos filhos da conta, para a Conta › Compras: `null` quando nenhum filho tem a vaga
 * lida (a página fica como antes). O plano da família só é lido quando algum filho tem a vaga, e o
 * plano que não deu para ler vira `unknown`, nunca "sem plano".
 */
export function createChildrenSchoolAccessReader(deps: ChildrenSchoolAccessDeps) {
  return async function readChildrenSchoolAccess(): Promise<ChildrenSchoolAccessView | null> {
    const children: readonly { id: string; name: string }[] = await deps.children().catch(() => [])
    if (children.length === 0) return null
    const seats = await readChildrenSchoolSeats(
      deps.read,
      children.map((child) => child.id),
    )
    if (!children.some((child) => seats[child.id] === true)) return null
    const plan = await deps.familyPlan().catch((): { state: FamilyPlanState } => ({
      state: 'unknown',
    }))
    return childrenSchoolAccess(children, seats, plan.state)
  }
}
