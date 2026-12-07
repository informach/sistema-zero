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

/**
 * Orquestra a exclusão idempotente; o Members registra a limpeza durável antes de apagar o índice.
 *
 * Virada, lote V3b ("exclusão sem trava"): o primeiro passo é a conferência prévia do Members
 * (`GET /members/admin/users/:id/data/deletion-preflight`, só leitura e sem trava), ANTES de o
 * Auth bloquear a conta e de os arquivos sumirem. Se a purga do Members recusaria (perfil canônico,
 * `ACCOUNT_REMOVAL_REQUIRED`; fonte de recados fora do `legacy`; donos demais), a resposta volta
 * intacta e nada é bloqueado nem apagado. A tela segue a mesma rota de antes. Falha do Members
 * (5xx ou rede) também para tudo.
 *
 * Os perfis: só a conta vai na conferência. Nenhuma leitura do Auth devolve os perfis da conta,
 * arquivados inclusive, sem bloquear (`GET /auth/admin/users/:id/profiles` lista só os ativos
 * legados; a lista completa sai do `deletion/prepare`, que bloqueia). A conta basta para o caso
 * canônico: o Auth só deixa seguir a conta legada (sem família, responsável ou perfil com
 * custódia), e a linha canônica de uma criança dessa conta tem a conta como criador, que a recusa
 * da purga confere (`creator_account_snapshot_id`). O Members junta os donos V1 da conta.
 *
 * Corrida que sobra: entre a conferência e o `prepare`, algo pode mudar (uma criança grava no
 * caminho nativo e ganha a linha canônica). Aí a recusa da própria purga do Members segue sendo a
 * última defesa, e a conta ainda pode ficar bloqueada, como antes deste lote.
 */
export async function executeUserDeletion(
  id: string,
  deps: UserDeletionDependencies,
): Promise<GatewayResponse> {
  const encodedId = encodeURIComponent(id)
  const preflight = await deps.gatewayFetch(
    `/members/admin/users/${encodedId}/data/deletion-preflight`,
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
  if (!prepared) {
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
