import { randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import { CREATOR_CAPABILITIES } from '@sistemazero/core/creator-tools'
import { isFamilyTier } from '@sistemazero/core/family-tier'
import {
  LearningDeliveryActorSchema,
  LearningShowcaseSourceSchema,
} from '@sistemazero/core/learning-identity'
import type { Logger } from '@sistemazero/core/logging'
import { AdultProfilePreferencesSchema } from '@sistemazero/core/profiles'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { z } from 'zod'
import type {
  ChallengeEntryArgs,
  ClubContributionArgs,
  CourseAccessResult,
  MembersGateway,
  MuralCommentArgs,
  MuralModerationMessageArgs,
  PlaysMilestoneArgs,
  ShowcaseEligibilityArgs,
  ShowcaseEligibilityResult,
  ShowcasePublishedArgs,
  StandaloneShowcaseArgs,
} from '../../domain/ports/members-gateway.port'
import { captureLearningPublicationAuthority } from '../../domain/showcase/learning-publication-authority'

export interface MembersHttpGatewayOptions {
  /** Base do members (ex.: http://localhost:3004). Sem `/members`. */
  baseUrl: string
  /** Timeout por chamada (ms). Sem ele, um members travado pendura a leitura. */
  timeoutMs?: number
  /** Token interno exigido pelo members na rota S2S (= INTERNAL_API_TOKEN do members). */
  internalToken?: string
  /**
   * Segredo HMAC (= GATEWAY_HMAC_SECRET) p/ assinar o webhook `/members/webhooks/showcase`
   * (o members o verifica). Sem ele, a notificação de Mural é um no-op silencioso.
   */
  hmacSecret?: string
  /** Injetável em testes; default = fetch global. */
  fetchImpl?: typeof fetch
  /** Injetável em testes (clock do timestamp da assinatura). */
  now?: () => Date
  logger?: Logger
}

const DEFAULT_TIMEOUT_MS = 5_000
/** Paths EXATOS que o members assina/verifica (`<MÉTODO>.<path>.<corpo>`; S2S direta). */
const SHOWCASE_WEBHOOK_PATH = '/members/webhooks/showcase'
const CHALLENGE_WEBHOOK_PATH = '/members/webhooks/challenge'
const CLUBE_WEBHOOK_PATH = '/members/webhooks/clube'
const MURAL_COMMENT_WEBHOOK_PATH = '/members/webhooks/mural-comment'
const STANDALONE_SHOWCASE_WEBHOOK_PATH = '/members/webhooks/showcase-standalone'
const PLAYS_MILESTONE_WEBHOOK_PATH = '/members/webhooks/plays-milestone'
const MURAL_MESSAGE_WEBHOOK_PATH = '/members/webhooks/mural-message'
const SHOWCASE_NOTIFY_ATTEMPTS = 3
const SHOWCASE_NOTIFY_RETRY_BASE_MS = 100

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const retryableShowcaseStatus = (status: number) =>
  status === 408 || status === 429 || status >= 500

/**
 * Adapter HTTP do members. Resolve `POST /members/internal/access-check` (rota S2S
 * que devolve os grants do usuário) — chamada direta na rede interna com o
 * `x-internal-token`. Erro/timeout → FAIL-CLOSED (lança): não dá acesso por falha
 * de infra. O chamador (leitura) trata como "sem acesso" para aquele recurso.
 */
export function createMembersHttpGateway(opts: MembersHttpGatewayOptions): MembersGateway {
  const doFetch = opts.fetchImpl ?? fetch
  const base = opts.baseUrl.replace(/\/$/, '')
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const now = opts.now ?? (() => new Date())
  const headers: Record<string, string> = {
    accept: 'application/json',
    'content-type': 'application/json',
  }
  if (opts.internalToken) headers['x-internal-token'] = opts.internalToken

  return {
    async getPublicProfileIdentities(ids) {
      if (!ids.length) return new Map()
      const response = await doFetch(`${base}/members/internal/public-profile-identities`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ids }),
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!response.ok) throw new Error('Identidades públicas indisponíveis')
      const parsed = z
        .object({
          profiles: z.array(
            z.object({
              id: z.string(),
              publicNickname: z.string(),
              publicProfileEnabled: z.boolean(),
            }),
          ),
        })
        .parse(await response.json())
      return new Map(
        parsed.profiles.map((p) => [
          p.id,
          { publicNickname: p.publicNickname, publicProfileEnabled: p.publicProfileEnabled },
        ]),
      )
    },
    async getAdultCreatorState(userId: string) {
      const response = await doFetch(
        `${base}/members/internal/adult-creator-state?${new URLSearchParams({ userId })}`,
        { headers, signal: AbortSignal.timeout(timeoutMs) },
      )
      if (!response.ok) throw new Error('Estado de criador adulto indisponível')
      const parsed = z
        .object({
          audience: z.literal('adult'),
          // Lote FA: as ferramentas da faixa Realizador (o vocabulário inteiro das capacidades). O
          // schema é montado com o zod do Hub a partir da lista do core (as versões do zod diferem).
          capabilities: z.array(z.enum(CREATOR_CAPABILITIES)),
          // O nome público do adulto é o apelido do Auth; daqui só a escolha de aparecer.
          identity: AdultProfilePreferencesSchema.pick({ publicEnabled: true }),
        })
        .safeParse(await response.json())
      if (!parsed.success) throw new Error('Contrato do estado de criador adulto inválido')
      return {
        capabilities: parsed.data.capabilities,
        publicEnabled: parsed.data.identity.publicEnabled,
      }
    },
    async getLiveMuralAccess(userId, accountId) {
      const response = await doFetch(`${base}/members/internal/live/mural-access`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ userId, accountId }),
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!response.ok) return false
      const body: unknown = await response.json()
      return Boolean(body && typeof body === 'object' && 'allowed' in body && body.allowed === true)
    },
    async getLiveShowcaseEligibility(args) {
      const response = await doFetch(`${base}/members/internal/live/showcase-eligibility`, {
        method: 'POST',
        headers,
        body: JSON.stringify(args),
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (response.status === 403 || response.status === 404 || response.status === 409)
        return { eligible: false, title: '' }
      if (!response.ok) throw new Error(`members live eligibility respondeu ${response.status}`)
      const body: unknown = await response.json()
      if (
        args.audience === 'adult' &&
        (!body || typeof body !== 'object' || !('audience' in body) || body.audience !== 'adult')
      )
        return { eligible: false, title: '' }
      if (
        !body ||
        typeof body !== 'object' ||
        !('eligible' in body) ||
        body.eligible !== true ||
        !('title' in body) ||
        typeof body.title !== 'string'
      )
        return { eligible: false, title: '' }
      return {
        eligible: true,
        title: body.title,
        ...(args.audience === 'adult' ? { audience: 'adult' as const } : {}),
      }
    },
    async checkAccess(
      userId: string,
      courseRefs: string[],
      communityRefs: string[] = [],
      profileId?: string,
    ): Promise<CourseAccessResult> {
      const res = await doFetch(`${base}/members/internal/access-check`, {
        method: 'POST',
        headers,
        // Lote 17: com `profileId` o members devolve também a chave dos pais do Clube (`clube`).
        body: JSON.stringify({
          userId,
          courseRefs,
          communityRefs,
          ...(profileId ? { profileId } : {}),
        }),
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!res.ok) {
        throw new Error(`members access-check respondeu ${res.status}`)
      }
      // O members responde `{ grants, hasMaster, hasMasterKids, communities, familyTier, fullPlan }`
      // (access-check.service).
      const body = (await res.json()) as {
        grants?: unknown
        hasMaster?: unknown
        hasMasterKids?: unknown
        communities?: unknown
        fullPlan?: unknown
        familyTier?: unknown
        clube?: unknown
      }
      return {
        granted: Array.isArray(body.grants) ? (body.grants as string[]) : [],
        hasMaster: Boolean(body.hasMaster),
        hasMasterKids: Boolean(body.hasMasterKids),
        communities: Array.isArray(body.communities) ? (body.communities as string[]) : [],
        // Lote 12: só o `false` explícito fecha (members anterior não manda o campo).
        fullPlan: body.fullPlan !== false,
        // Lote 17: o degrau (my-walls) e a chave do Clube (só com `profileId`). Valor fora do
        // vocabulário ou ausente (members anterior) não entra: quem lê trata a ausência.
        ...(isFamilyTier(body.familyTier) ? { familyTier: body.familyTier } : {}),
        ...(typeof body.clube === 'boolean' ? { clube: body.clube } : {}),
      }
    },

    async getShowcaseEligibility(
      args: ShowcaseEligibilityArgs,
    ): Promise<ShowcaseEligibilityResult> {
      const parsed = LearningDeliveryActorSchema.safeParse(args.actor)
      if (!parsed.success) throw new Error('Sessão atual da publicação ausente.')
      const actor = parsed.data,
        userId = actor.kind === 'learner_profile' ? actor.actor.profileId : actor.accountId,
        accountId = actor.kind === 'learner_profile' ? actor.actor.userId : actor.accountId,
        started = now().getTime()
      if (
        userId !== args.userId ||
        accountId !== args.accountId ||
        !Number.isFinite(started) ||
        Date.parse(actor.sessionExpiresAt) <= started
      )
        throw new Error('Sessão atual da publicação divergente ou vencida.')
      const request = { actor, lessonId: args.lessonId, blockId: args.blockId }
      const res = await doFetch(`${base}/members/internal/showcase-eligibility`, {
        method: 'POST',
        headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(timeoutMs),
      })
      // 403 (sem matrícula real — ex.: equipe testando, que o internal checa com
      // privileged:false) e 404 (aula rascunho/ausente) são "definitivamente NÃO
      // elegível", não falha de infra: devolve eligible:false → o service responde
      // PostingNotAllowedError (403 limpo) em vez de 500 "Erro interno". 401/5xx/
      // timeout seguem FAIL-CLOSED (throw): o publish erra e pode reentregar.
      if (res.status === 403 || res.status === 404) {
        return {
          eligible: false,
          title: '',
          summary: '',
          defaultCoverUrl: null,
          chain: null,
          courseId: '',
          audience: 'adult',
        }
      }
      if (!res.ok) throw new Error(`members showcase-eligibility respondeu ${res.status}`)
      const source = LearningShowcaseSourceSchema.parse(await res.json())
      if (canonicalJson(source.request) !== canonicalJson(request))
        throw new Error('Fonte da publicação não corresponde ao pedido atual.')
      const received = now().getTime()
      if (
        !Number.isFinite(received) ||
        received < started ||
        received >= Math.min(started + 2_000, Date.parse(source.validUntil))
      )
        throw new Error('Fonte da publicação vencida ou relógio inconsistente.')
      const authority = {
        source,
        transportStartedAt: new Date(started).toISOString(),
        receivedAt: new Date(received).toISOString(),
        observedAt: new Date(received).toISOString(),
        closed: false,
      }
      if (!source.payload.eligible) return source.payload
      const current = captureLearningPublicationAuthority(
        authority,
        { authorId: userId, accountId },
        now,
      )
      current.assertCurrent()
      return { ...source.payload, authority: current.authority }
    },

    async notifyShowcasePublished(
      args: ShowcasePublishedArgs,
      deliveryId?: string,
    ): Promise<boolean> {
      return postSignedWebhook(
        SHOWCASE_WEBHOOK_PATH,
        'showcase',
        {
          userId: args.userId,
          accountId: args.accountId,
          courseId: args.courseId,
          audience: args.audience,
          ...('publication' in args ? { publication: args.publication } : {}),
        },
        deliveryId,
      )
    },

    async notifyChallengeEntry(args: ChallengeEntryArgs, deliveryId?: string): Promise<boolean> {
      return postSignedWebhook(
        CHALLENGE_WEBHOOK_PATH,
        'challenge',
        {
          userId: args.userId,
          accountId: args.accountId,
          audience: args.audience,
          challengeKey: args.challengeKey,
          ...(args.publishedAt ? { publishedAt: args.publishedAt } : {}),
        },
        deliveryId,
      )
    },

    async notifyClubContribution(args: ClubContributionArgs): Promise<void> {
      await postSignedWebhook(CLUBE_WEBHOOK_PATH, 'clube', {
        userId: args.userId,
        accountId: args.accountId,
        audience: args.audience,
        kind: args.kind,
        contentId: args.contentId,
      })
    },

    async notifyMuralComment(args: MuralCommentArgs): Promise<void> {
      await postSignedWebhook(MURAL_COMMENT_WEBHOOK_PATH, 'mural-comment', {
        userId: args.userId,
        accountId: args.accountId,
        audience: args.audience,
        commentId: args.commentId,
      })
    },

    async notifyStandaloneShowcase(
      args: StandaloneShowcaseArgs,
      deliveryId?: string,
    ): Promise<boolean> {
      return postSignedWebhook(
        STANDALONE_SHOWCASE_WEBHOOK_PATH,
        'showcase-standalone',
        {
          userId: args.userId,
          accountId: args.accountId,
          audience: args.audience,
          playId: args.playId,
          ...(args.publishedAt ? { publishedAt: args.publishedAt } : {}),
        },
        deliveryId,
      )
    },

    async notifyPlaysMilestone(args: PlaysMilestoneArgs): Promise<void> {
      await postSignedWebhook(PLAYS_MILESTONE_WEBHOOK_PATH, 'plays-milestone', {
        userId: args.userId,
        accountId: args.accountId,
        audience: args.audience,
        playId: args.playId,
        milestone: args.milestone,
      })
    },

    async notifyMuralModerationMessage(args: MuralModerationMessageArgs): Promise<void> {
      // Campos opcionais só entram quando presentes (o members os aceita ausentes).
      const payload: Record<string, string> = {
        userId: args.userId,
        audience: args.audience,
        contextRef: args.contextRef,
        reason: args.reason,
      }
      if (args.accountId) payload.accountId = args.accountId
      if (args.moderatorName) payload.moderatorName = args.moderatorName
      if (args.title) payload.title = args.title
      await postSignedWebhook(MURAL_MESSAGE_WEBHOOK_PATH, 'mural-message', payload)
    },
  }

  /**
   * POST assinado (HMAC canônico incluindo `x-delivery-id`) com
   * retry — BEST-EFFORT: NUNCA lança (os chamadores disparam em fire-and-forget
   * `void`; uma rejeição viraria unhandled rejection e derrubaria o processo).
   * Sem segredo HMAC (dev/local) → no-op.
   */
  async function postSignedWebhook(
    path: string,
    kind: string,
    payload: Record<string, unknown>,
    persistentDeliveryId?: string,
  ): Promise<boolean> {
    if (!opts.hmacSecret) return false
    const rawBody = JSON.stringify(payload)
    const deliveryId = persistentDeliveryId ?? randomUUID()
    for (let attempt = 1; attempt <= SHOWCASE_NOTIFY_ATTEMPTS; attempt++) {
      try {
        // Assinatura DENTRO do try (falha ao assinar cai no best-effort abaixo).
        const ts = Math.floor(now().getTime() / 1000)
        const signature = signHmac(
          opts.hmacSecret,
          canonicalHmacMessage({ method: 'POST', path, deliveryId, body: rawBody }),
          ts,
        )
        const res = await doFetch(`${base}${path}`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-signature': `t=${ts},v1=${signature}`,
            'x-delivery-id': deliveryId,
          },
          body: rawBody,
          signal: AbortSignal.timeout(timeoutMs),
        })
        if (res.ok) return true
        if (retryableShowcaseStatus(res.status) && attempt < SHOWCASE_NOTIFY_ATTEMPTS) {
          await delay(SHOWCASE_NOTIFY_RETRY_BASE_MS * attempt)
          continue
        }
        opts.logger?.warn(`members.${kind}_notify_failed`, {
          userId: payload.userId,
          status: res.status,
          attempt,
        })
        return false
      } catch (error) {
        if (attempt < SHOWCASE_NOTIFY_ATTEMPTS) {
          await delay(SHOWCASE_NOTIFY_RETRY_BASE_MS * attempt)
          continue
        }
        // Best-effort: a publicação no Mural NUNCA falha por causa da gamificação.
        opts.logger?.warn(`members.${kind}_notify_error`, {
          userId: payload.userId,
          attempt,
          error: error instanceof Error ? error.message : String(error),
        })
        return false
      }
    }
    return false
  }
}
