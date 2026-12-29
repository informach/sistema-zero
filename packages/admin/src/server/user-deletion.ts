import type { CallOpts, GatewayResponse } from './gateway'

interface UserDeletionDependencies {
  gatewayFetch(path: string, options?: CallOpts): Promise<GatewayResponse<unknown>>
  purgeCreationBlobs(userIds: readonly string[]): Promise<void>
}

function preparedDeletionFrom(body: unknown): { profileIds: string[]; completed: boolean } | null {
  if (
    !body ||
    typeof body !== 'object' ||
    !('profileIds' in body) ||
    !Array.isArray(body.profileIds)
  ) {
    return null
  }
  const ids: string[] = []
  for (const id of body.profileIds) {
    if (typeof id !== 'string' || id.length === 0) return null
    ids.push(id)
  }
  const completed = 'completed' in body && body.completed === true
  return { profileIds: ids, completed }
}

function preflightReady(body: unknown): boolean {
  return Boolean(body && typeof body === 'object' && 'ready' in body && body.ready === true)
}

function invalidProfilesResponse(): GatewayResponse {
  return {
    status: 502,
    body: {
      error: {
        code: 'INVALID_PROFILES_RESPONSE',
        message: 'Não foi possível identificar os perfis da conta para a exclusão.',
      },
    },
  }
}

/**
 * Orquestra a exclusão idempotente; o Members registra a limpeza durável antes de apagar o índice.
 *
 * Virada, lote V3b ("exclusão sem trava"): nada é bloqueado nem apagado antes de duas conferências
 * só de leitura, na ordem em que os efeitos viriam:
 *  1. o Auth (`GET /auth/admin/users/:id/deletion/eligibility`) responde o que o `prepare`
 *     responderia: a recusa dele (por exemplo `ACCOUNT_REMOVAL_REQUIRED`, que leva a tela à
 *     remoção adulta) volta intacta, a exclusão já concluída dá 200 como antes, e a lista de
 *     perfis é a que o `prepare` capturaria (arquivados e o perfil assumido de uma escola
 *     inclusive);
 *  2. o Members (`GET /members/admin/users/:id/data/deletion-preflight?profileIds=…`, com essa
 *     lista) responde se a purga recusaria (perfil canônico, fonte de recados fora do `legacy`,
 *     donos demais): a recusa volta intacta.
 * Falha de qualquer um (5xx ou rede) também para tudo.
 *
 * Corrida que sobra: entre as conferências e o `prepare`, algo pode mudar (uma criança grava no
 * caminho nativo e ganha a linha canônica, ou um perfil novo entra na conta). Aí a recusa da
 * própria purga do Members segue sendo a última defesa, e a conta ainda pode ficar bloqueada,
 * como antes deste lote.
 */
export async function executeUserDeletion(
  id: string,
  deps: UserDeletionDependencies,
): Promise<GatewayResponse> {
  const encodedId = encodeURIComponent(id)
  const eligibility = await deps.gatewayFetch(`/auth/admin/users/${encodedId}/deletion/eligibility`)
  if (eligibility.status >= 400) return eligibility
  const eligible = preparedDeletionFrom(eligibility.body)
  if (!eligible) return invalidProfilesResponse()
  if (eligible.completed) return { status: 200, body: { ok: true } }
  const preflight = await deps.gatewayFetch(
    `/members/admin/users/${encodedId}/data/deletion-preflight`,
    eligible.profileIds.length > 0 ? { query: { profileIds: eligible.profileIds.join(',') } } : {},
  )
  if (preflight.status >= 400) return preflight
  if (!preflightReady(preflight.body)) {
    return {
      status: 502,
      body: {
        error: {
          code: 'INVALID_DELETION_PREFLIGHT_RESPONSE',
          message: 'Não foi possível confirmar se a exclusão pode seguir. Nada foi feito.',
        },
      },
    }
  }
  const profiles = await deps.gatewayFetch(`/auth/admin/users/${encodedId}/deletion/prepare`, {
    method: 'POST',
  })
  if (profiles.status >= 400) return profiles
  const prepared = preparedDeletionFrom(profiles.body)
  if (!prepared) return invalidProfilesResponse()
  if (prepared.completed) return { status: 200, body: { ok: true } }
  const { profileIds } = prepared

  const creationOwners = [...new Set([id, ...profileIds])]
  const purgeCreationBlobs = async (): Promise<void> => {
    try {
      await deps.purgeCreationBlobs(creationOwners)
    } catch (error) {
      console.error('[user-deletion] falha ao apagar criações no R2', { id, error })
      // Redução de storage best-effort. A garantia é o job pós-TTL que a purga
      // do Members registra de forma atômica antes de apagar o índice.
    }
  }
  await purgeCreationBlobs()

  const query = profileIds.length > 0 ? { profileIds: profileIds.join(',') } : undefined
  const members = await deps.gatewayFetch(`/members/admin/users/${encodedId}/data`, {
    method: 'DELETE',
    query,
  })
  if (members.status >= 400) return members
  const hub = await deps.gatewayFetch(`/hub/admin/users/${encodedId}/data`, {
    method: 'DELETE',
    query,
  })
  if (hub.status >= 400) return hub

  // Reduz o resíduo imediato; PUTs ainda em voo são cobertos pelo job pós-TTL.
  await purgeCreationBlobs()

  const auth = await deps.gatewayFetch(`/auth/admin/users/${encodedId}`, { method: 'DELETE' })
  if (auth.status >= 400) return auth
  return { status: 200, body: { ok: true } }
}
