import { HOSTING_DECISIONS_TOKEN_HEADER } from '@sistemazero/core/multiplayer/hosting-decision'
import {
  PLAY_PEOPLE_MAX_PROFILES,
  PLAY_PEOPLE_PATH,
  type PlayPeopleRequest,
  PlayPeopleResponseSchema,
} from '@sistemazero/core/multiplayer/invitation'
import { type PlayPeople, PlayPeopleUnavailable } from '../../domain/ports/play-people.port'

/** O mesmo prazo da pergunta de direitos: o pedido de entrada espera, mas não indefinidamente. */
const MEMBERS_TIMEOUT_MS = 3_000

/**
 * Etapa 5.3b: o apelido público e a guarda, perguntados ao Members pela rota privada com o mesmo
 * token da `hosting-decision` (o Members pergunta ao Auth). Resposta que não é deste pedido, fora do
 * contrato ou o Members fora do ar: `PlayPeopleUnavailable`.
 */
export class MembersPlayPeople implements PlayPeople {
  constructor(
    private readonly deps: {
      membersUrl: URL
      token: string
      fetch?: typeof fetch
    },
  ) {}

  async publicNicknames(
    profileIds: readonly string[],
  ): Promise<ReadonlyMap<string, string | null>> {
    const unique = [...new Set(profileIds.map((id) => id.toLowerCase()))]
    const out = new Map<string, string | null>()
    for (let offset = 0; offset < unique.length; offset += PLAY_PEOPLE_MAX_PROFILES) {
      const batch = unique.slice(offset, offset + PLAY_PEOPLE_MAX_PROFILES)
      const answer = await this.ask({ op: 'public-nicknames', profileIds: batch })
      if (answer.op !== 'public-nicknames') throw new PlayPeopleUnavailable('outra-operacao')
      const asked = new Set(batch)
      for (const item of answer.nicknames) {
        const id = item.profileId.toLowerCase()
        // Perfil que não foi pedido, ou repetido, é resposta de outro pedido.
        if (!asked.delete(id)) throw new PlayPeopleUnavailable('fora-do-pedido')
        out.set(id, item.publicNickname?.trim() || null)
      }
      // Quem não voltou (perfil arquivado ou inexistente) não tem apelido público.
      for (const id of asked) out.set(id, null)
    }
    return out
  }

  async isGuardian(input: { accountId: string; profileId: string }): Promise<boolean> {
    const accountId = input.accountId.toLowerCase()
    const profileId = input.profileId.toLowerCase()
    const answer = await this.ask({ op: 'guardianship', accountId, profileId })
    if (
      answer.op !== 'guardianship' ||
      answer.accountId.toLowerCase() !== accountId ||
      answer.profileId.toLowerCase() !== profileId
    )
      throw new PlayPeopleUnavailable('fora-do-pedido')
    return answer.guardian
  }

  private async ask(body: PlayPeopleRequest) {
    let response: Response
    try {
      response = await (this.deps.fetch ?? fetch)(new URL(PLAY_PEOPLE_PATH, this.deps.membersUrl), {
        method: 'POST',
        cache: 'no-store',
        redirect: 'error',
        headers: {
          'content-type': 'application/json',
          [HOSTING_DECISIONS_TOKEN_HEADER]: this.deps.token,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(MEMBERS_TIMEOUT_MS),
      })
    } catch (error) {
      throw new PlayPeopleUnavailable(error instanceof Error ? error.name : 'rede')
    }
    if (response.status !== 200) {
      await response.body?.cancel().catch(() => undefined)
      throw new PlayPeopleUnavailable(`status-${response.status}`)
    }
    let raw: unknown
    try {
      raw = await response.json()
    } catch {
      throw new PlayPeopleUnavailable('json')
    }
    const parsed = PlayPeopleResponseSchema.safeParse(raw)
    if (!parsed.success) throw new PlayPeopleUnavailable('contrato')
    return parsed.data
  }
}
