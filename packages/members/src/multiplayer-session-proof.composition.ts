import {
  SUBJECT_STANDING_PATH,
  type SubjectStandingRequest,
  SubjectStandingRequestSchema,
  SubjectStandingSchema,
} from '@sistemazero/core/multiplayer/subject-standing'
import type { Env } from './infrastructure/config/env'
import { createLearnerStorageHttpGateway } from './infrastructure/gateways/learner-storage-http.gateway'
import { createOwnRegularSessionHttpGateway } from './infrastructure/gateways/own-regular-session-http.gateway'

type Fetch = (url: URL, init: RequestInit) => Promise<Response>

/**
 * Prazo de cada pergunta ao Auth. Uma negação confirmada faz duas, com a espera entre elas
 * (`CONFIRM_DENIAL_MS`), e tudo tem de caber antes de o Multiplayer desistir da resposta (3 s).
 */
export const PROOF_TIMEOUT_MS = 1_000

/**
 * As provas que a reconferência do Multiplayer pede ao Auth (Etapa 5.5):
 * - `sessions`: a sessão de quem ocupa um lugar, pelas mesmas perguntas que o resto do Members já
 *   faz (a sessão regular própria do adulto e a sessão de estudo da criança);
 * - `standing`: a condição do autor da sala, sem sessão (conta, perfil e guarda).
 * `false` = deixou de valer; sem o Auth configurado ou fora do ar, lançam e a sala segue só até o
 * prazo que já tem.
 */
export function multiplayerSessionProof(env: Env, clock: () => Date, fetchImpl?: Fetch) {
  const regular = createOwnRegularSessionHttpGateway({
    baseUrl: env.AUTH_BASE_URL,
    internalToken: env.AUTH_INTERNAL_TOKEN,
    clock,
    timeoutMs: PROOF_TIMEOUT_MS,
    ...(fetchImpl ? { fetchImpl } : {}),
  })
  const study = env.AUTH_BASE_URL
    ? createLearnerStorageHttpGateway({
        baseUrl: env.AUTH_BASE_URL,
        internalToken: env.AUTH_INTERNAL_TOKEN,
        clock,
        timeoutMs: PROOF_TIMEOUT_MS,
        ...(fetchImpl ? { fetchImpl: fetchImpl as typeof fetch } : {}),
      })
    : null
  return {
    sessions: {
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
    },
    async standing(input: SubjectStandingRequest): Promise<boolean> {
      const request = SubjectStandingRequestSchema.parse(input)
      if (!env.AUTH_BASE_URL || !env.AUTH_INTERNAL_TOKEN?.trim())
        throw new Error('Auth não configurado para a condição do autor.')
      const url = new URL(SUBJECT_STANDING_PATH, env.AUTH_BASE_URL)
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL do Auth inválida.')
      const response = await (fetchImpl ?? fetch)(url, {
        method: 'POST',
        cache: 'no-store',
        redirect: 'error',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': env.AUTH_INTERNAL_TOKEN,
        },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(PROOF_TIMEOUT_MS),
      })
      if (response.status !== 200) throw new Error(`Auth respondeu ${response.status}.`)
      const standing = SubjectStandingSchema.parse(await response.json())
      // A resposta tem de ser deste pedido, não de outro.
      if (JSON.stringify(standing.request) !== JSON.stringify(request))
        throw new Error('Resposta do Auth fora do pedido.')
      return standing.state === 'active'
    },
  }
}
