import type { ParentLearnerDirectoryEntry } from '@sistemazero/core/family-identity/parent-directory'
import type { ActiveFamilyPlan } from '@sistemazero/core/family-tier'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import type { ParentDirectoryRead } from '@sistemazero/member-shell/server/parent-learner-directory'
import { z } from 'zod'
import {
  type ChildControlsRead,
  type ChildrenSchoolAccessView,
  childrenSchoolAccess,
  schoolAccessChildren,
  schoolSeatFromControls,
  selfPaidFamilyPlan,
} from './child-school-seat'
import { canViewParentArea } from './parent-view-session'

/**
 * Lote D1 (F6 no Família), revisão: a leitura da fonte Escola de cada filho para Conta › Compras.
 * Pura e sem segredo: recebe o diretório dos pais, a leitura do gateway e o plano da família, e
 * `server/school-routes.ts` a compõe com o shell deste app. A vaga é a concessão efetiva do perfil na
 * fonte `institution_contract`, lida no Members pelas chaves dos pais
 * (`GET /members/parents/children/:id/controls`, campo `school`), com a autorização dos pais de lá.
 * Nunca vem do navegador nem é deduzida da conta. Mora fora de `child-school-seat.ts` para a tela (e
 * o fixture de navegador) não carregar a régua da sessão.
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
  /** O diretório dos pais (o leitor do member-shell, composto com o shell no servidor). */
  directory: () => Promise<ParentDirectoryRead<readonly ParentLearnerDirectoryEntry[]>>
  /** A leitura do gateway que não renova cookies (Server Component). */
  read: Fetch
  /** O plano da família da conta (o `readFamilyPlan` do shell). */
  familyPlan: () => Promise<ActiveFamilyPlan>
}

/**
 * A fonte Escola dos filhos para a Conta › Compras: `null` sem a sessão própria do responsável (a de
 * suporte, a de perfil e a do Kids não leem) ou quando nenhum filho tem a vaga lida (a página fica
 * como antes). Os filhos são os de Minha família (`schoolAccessChildren`); a vaga só é pedida para
 * quem a guarda deixa ler. O plano só é lido quando algum filho tem a vaga, e o que não deu para ler
 * nunca vira o plano pago pela família.
 */
export function createChildrenSchoolAccessReader(deps: ChildrenSchoolAccessDeps) {
  return async function readChildrenSchoolAccess(
    session: SessionUser | null,
  ): Promise<ChildrenSchoolAccessView | null> {
    if (!session || !canViewParentArea(session)) return null
    const directory = await deps.directory().catch(() => null)
    if (directory?.kind !== 'ok') return null
    const children = schoolAccessChildren(directory.value)
    const seats = await readChildrenSchoolSeats(
      deps.read,
      children.filter((child) => child.readsSeat).map((child) => child.id),
    )
    if (!children.some((child) => seats[child.id] === true)) return null
    const plan = await deps.familyPlan().catch((): ActiveFamilyPlan => ({ state: 'unknown' }))
    return childrenSchoolAccess(children, seats, selfPaidFamilyPlan(plan))
  }
}
