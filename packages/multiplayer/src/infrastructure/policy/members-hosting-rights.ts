import { HOSTING_DECISIONS_TOKEN_HEADER } from '@sistemazero/core/multiplayer/hosting-decision'
import {
  HOSTING_RIGHTS_PATH,
  type HostingRights,
  type HostingRightsRequest,
  HostingRightsResponseSchema,
} from '@sistemazero/core/multiplayer/hosting-rights'
import {
  type HostingRightsReader,
  HostingRightsUnavailable,
} from '../../domain/ports/hosting-rights.port'

/** O mesmo prazo das outras perguntas ao Members: a tela espera, mas não indefinidamente. */
const MEMBERS_TIMEOUT_MS = 3_000

/**
 * MP-47/48: o direito de abrir salas resolvido pelo Members, pela rota privada com o mesmo token
 * da `hosting-decision`. Resposta de outra pessoa, fora do contrato ou o Members fora do ar:
 * `HostingRightsUnavailable`.
 */
export class MembersHostingRights implements HostingRightsReader {
  constructor(
    private readonly deps: {
      membersUrl: URL
      token: string
      fetch?: typeof fetch
    },
  ) {}

  async rightsOf(subject: HostingRightsRequest): Promise<HostingRights> {
    const profileId = subject.profileId.toLowerCase()
    let response: Response
    try {
      response = await (this.deps.fetch ?? fetch)(
        new URL(HOSTING_RIGHTS_PATH, this.deps.membersUrl),
        {
          method: 'POST',
          cache: 'no-store',
          redirect: 'error',
          headers: {
            'content-type': 'application/json',
            [HOSTING_DECISIONS_TOKEN_HEADER]: this.deps.token,
          },
          body: JSON.stringify({ audience: subject.audience, profileId }),
          signal: AbortSignal.timeout(MEMBERS_TIMEOUT_MS),
        },
      )
    } catch (error) {
      throw new HostingRightsUnavailable(error instanceof Error ? error.name : 'rede')
    }
    if (response.status !== 200) {
      await response.body?.cancel().catch(() => undefined)
      throw new HostingRightsUnavailable(`status-${response.status}`)
    }
    let raw: unknown
    try {
      raw = await response.json()
    } catch {
      throw new HostingRightsUnavailable('json')
    }
    const parsed = HostingRightsResponseSchema.safeParse(raw)
    if (!parsed.success) throw new HostingRightsUnavailable('contrato')
    if (
      parsed.data.audience !== subject.audience ||
      parsed.data.profileId.toLowerCase() !== profileId
    )
      throw new HostingRightsUnavailable('fora-do-pedido')
    return parsed.data.rights
  }
}
