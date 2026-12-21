import type { Env } from './infrastructure/config/env'
import { createLearnerStorageHttpGateway } from './infrastructure/gateways/learner-storage-http.gateway'
import { createOwnRegularSessionHttpGateway } from './infrastructure/gateways/own-regular-session-http.gateway'

/**
 * A prova da sessão guardada pela sala do Multiplayer (Etapa 5.5), pelas mesmas perguntas ao Auth
 * que o resto do Members já faz: a sessão regular própria do adulto e a sessão de estudo da
 * criança (conta ativa, perfil ativo, guarda e aparelho). `denied` = deixou de valer; sem o Auth
 * configurado ou fora do ar, as duas lançam e a sala segue só até o prazo que já tem.
 */
export function multiplayerSessionProof(env: Env, clock: () => Date) {
  const regular = createOwnRegularSessionHttpGateway({
    baseUrl: env.AUTH_BASE_URL,
    internalToken: env.AUTH_INTERNAL_TOKEN,
    clock,
  })
  const study = env.AUTH_BASE_URL
    ? createLearnerStorageHttpGateway({
        baseUrl: env.AUTH_BASE_URL,
        internalToken: env.AUTH_INTERNAL_TOKEN,
        clock,
      })
    : null
  return {
    async regular(input: { accountId: string; sessionId: string }): Promise<boolean> {
      const proof = await regular.read({
        purpose: 'own_regular_session',
        actor: { userId: input.accountId, sessionId: input.sessionId },
      })
      return proof.state === 'resolved'
    },
    async study(input: {
      accountId: string
      profileId: string
      sessionId: string
    }): Promise<boolean> {
      if (!study) throw new Error('Auth não configurado para a prova da sessão de estudo.')
      const scope = await study.read({
        userId: input.accountId,
        profileId: input.profileId,
        sessionId: input.sessionId,
      })
      return scope.state === 'resolved'
    },
  }
}
