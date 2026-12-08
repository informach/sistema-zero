import { ForbiddenError } from '@sistemazero/core/http'

const MUTATING_METHODS: ReadonlySet<string> = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/** O perfil da escola que o Members já juntou no da família (a junção aplicada, não desfeita). */
export interface MergedProfileFence {
  isMergedAway(profileId: string): Promise<boolean>
}

/**
 * Lote M do Sistema Zero Escola: o perfil da escola (S) juntado no da família não grava mais. A
 * cerca do Auth arquiva S e encerra as sessões do crachá, mas o token de acesso da criança vale até
 * 15 minutos: sem esta recusa, o que ela fizesse ainda iria para S, arquivado. Só as sessões de
 * perfil (o Kids, o crachá da escola e a sessão de perfil) pagam a leitura, pelo índice da origem
 * da junção; o adulto e as chamadas entre serviços passam direto, como na cerca da exclusão da
 * conta. Entre a cerca do Auth e o passo do Members, a gravação em S muda o inventário e a junção
 * volta sozinha (`PROFILE_MERGE_CHANGED`).
 */
export async function assertMergedProfileMutationAllowed(input: {
  method: string
  headers: Record<string, string | undefined>
  fence: MergedProfileFence | undefined
}): Promise<void> {
  if (!input.fence || !MUTATING_METHODS.has(input.method.toUpperCase())) return
  const profileId = input.headers['x-auth-user-id']
  if (!profileId) return
  const account = input.headers['x-auth-account-id']
  const learner =
    input.headers['x-auth-kids-context'] !== undefined ||
    (account !== undefined && account !== '' && account !== profileId)
  if (!learner) return
  if (await input.fence.isMergedAway(profileId))
    throw new ForbiddenError('Este perfil agora faz parte do perfil da família. Entre de novo.')
}
