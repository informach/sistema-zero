import {
  GUEST_SESSION_PROOF_PATH,
  GuestSessionProofRequestSchema,
  GuestSessionProofSchema,
} from '@sistemazero/core/family-identity/sponsored-play'
import {
  SUBJECT_STANDING_PATH,
  type SubjectStandingRequest,
  SubjectStandingRequestSchema,
  SubjectStandingSchema,
} from '@sistemazero/core/multiplayer/subject-standing'
import { z } from 'zod'
import type { Env } from './infrastructure/config/env'
import { createLearnerStorageHttpGateway } from './infrastructure/gateways/learner-storage-http.gateway'
import { createOwnRegularSessionHttpGateway } from './infrastructure/gateways/own-regular-session-http.gateway'

type Fetch = (url: URL, init: RequestInit) => Promise<Response>

/**
 * Prazo de cada pergunta ao Auth. Uma negação confirmada faz duas, com a espera entre elas
 * (`CONFIRM_DENIAL_MS`), e tudo tem de caber antes de o Multiplayer desistir da resposta (3 s).
 */
export const PROOF_TIMEOUT_MS = 1_000

/** A rota interna dos perfis do Auth (a mesma do resumo dos pais), lida só pelo apelido. */
const PROFILES_BATCH_PATH = '/auth/internal/profiles/batch'
const ProfilesBatchSchema = z.object({
  profiles: z
    .array(z.object({ id: z.string(), publicNickname: z.string().nullable().optional() }))
    .max(100),
})

const TeamDirectorySchema = z.array(z.object({ id: z.uuid(), active: z.boolean() })).max(1)

/**
 * As provas que a reconferência do Multiplayer pede ao Auth (Etapa 5.5):
 * - `sessions`: a sessão de quem ocupa um lugar, pelas mesmas perguntas que o resto do Members já
 *   faz (a sessão regular própria do adulto e a sessão de estudo da criança);
 * - `standing`: a condição do autor da sala, sem sessão (conta, perfil e guarda); na 5.3b, também
 *   se uma conta é responsável vigente de uma criança de outra família;
 * - `publicNicknames` (5.3b): só o apelido público dos perfis (a rota interna dos perfis do Auth,
 *   que também traz o nome real: ele nunca sai daqui);
 * - `sessions.guest` (5.4): a sessão do convidado gratuito guardada no lugar ainda vale.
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
  async function proveAuthor(path: string, request: unknown): Promise<unknown> {
    if (!env.AUTH_BASE_URL || !env.AUTH_INTERNAL_TOKEN?.trim())
      throw new Error('Auth não configurado para a condição do autor.')
    const url = new URL(path, env.AUTH_BASE_URL)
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
    return response.json()
  }
  return {
    // O diretório do Auth verifica o papel atual e o estado da conta. Descartamos os nomes.
    async activeTeam(accountId: string): Promise<boolean> {
      const id = z.uuid().parse(accountId).toLowerCase()
      const [record] = TeamDirectorySchema.parse(
        await proveAuthor('/auth/internal/staff-directory', { ids: [id] }),
      )
      return record?.id.toLowerCase() === id && record.active
    },
    // Confirma a titularidade sem estender a prévia ao outro adulto da família.
    async ownsProfile(accountId: string, profileId: string): Promise<boolean> {
      const response = await proveAuthor('/auth/internal/profiles/ownership', {
        accountId: z.uuid().parse(accountId).toLowerCase(),
        profileId: z.uuid().parse(profileId).toLowerCase(),
      })
      return z.object({ valid: z.boolean() }).parse(response).valid
    },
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
    async publicNicknames(ids: string[]): Promise<Map<string, string | null>> {
      if (!env.AUTH_BASE_URL || !env.AUTH_INTERNAL_TOKEN?.trim())
        throw new Error('Auth não configurado para o apelido público.')
      const url = new URL(PROFILES_BATCH_PATH, env.AUTH_BASE_URL)
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL do Auth inválida.')
      const unique = [...new Set(ids.map((id) => id.toLowerCase()))]
      const response = await (fetchImpl ?? fetch)(url, {
        method: 'POST',
        cache: 'no-store',
        redirect: 'error',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': env.AUTH_INTERNAL_TOKEN,
        },
        body: JSON.stringify({ ids: unique }),
        signal: AbortSignal.timeout(PROOF_TIMEOUT_MS),
      })
      if (response.status !== 200) throw new Error(`Auth respondeu ${response.status}.`)
      const body = ProfilesBatchSchema.parse(await response.json())
      const out = new Map<string, string | null>(unique.map((id) => [id, null]))
      for (const profile of body.profiles) {
        const id = profile.id.toLowerCase()
        // Perfil que não foi pedido não entra (nem o nome real de ninguém).
        if (out.has(id)) out.set(id, profile.publicNickname?.trim() || null)
      }
      return out
    },
    async guestSession(input: {
      accountId: string
      guestId: string
      sessionId: string
    }): Promise<boolean> {
      const request = GuestSessionProofRequestSchema.parse(input)
      if (!env.AUTH_BASE_URL || !env.AUTH_INTERNAL_TOKEN?.trim())
        throw new Error('Auth não configurado para a prova da sessão de convidado.')
      const url = new URL(GUEST_SESSION_PROOF_PATH, env.AUTH_BASE_URL)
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
      const proof = GuestSessionProofSchema.parse(await response.json())
      if (JSON.stringify(proof.request) !== JSON.stringify(request))
        throw new Error('Resposta do Auth fora do pedido.')
      return proof.valid
    },
    async standing(input: SubjectStandingRequest): Promise<boolean> {
      const request = SubjectStandingRequestSchema.parse(input)
      const standing = SubjectStandingSchema.parse(
        await proveAuthor(SUBJECT_STANDING_PATH, request),
      )
      // A resposta tem de ser deste pedido, não de outro.
      if (JSON.stringify(standing.request) !== JSON.stringify(request))
        throw new Error('Resposta do Auth fora do pedido.')
      return standing.state === 'active'
    },
  }
}
