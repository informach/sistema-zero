import { PublicPortfolioPageSchema } from '@sistemazero/core/hub-access'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { Logger } from '@sistemazero/core/logging'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type {
  HubGateway,
  PlayCheckResult,
  PublicGameItem,
} from '../../domain/ports/hub-gateway.port'

export interface HubHttpGatewayOptions {
  /** Base do hub (ex.: http://hub.railway.internal:3010). Sem `/hub`. */
  baseUrl: string
  /** Segredo HMAC compartilhado (= GATEWAY_HMAC_SECRET; o hub verifica com ele). */
  hmacSecret: string
  /** Timeout por chamada (ms). */
  timeoutMs?: number
  /** Injetável em testes (só a assinatura de chamada — sem `preconnect`); default = fetch global. */
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
  /** Injetável em testes (clock do timestamp da assinatura). */
  now?: () => Date
  logger?: Logger
}

/**
 * Path EXATO que o hub assina/verifica — a mensagem canônica é
 * `<MÉTODO>.<path>.delivery=<id>.<corpo>` quando há `x-delivery-id`, então o
 * path tem de bater com o `URL.pathname` que o hub vê (chamada DIRETA, sem
 * reescrita do gateway).
 */
const SHOWCASE_BY_AUTHOR_PATH = '/hub/internal/showcase-by-author'
const PLAY_CHECK_PATH = '/hub/internal/play-check'
const DEFAULT_TIMEOUT_MS = 4_000

/**
 * Adapter HTTP do hub (comunidade): as leituras S2S DIRETAS na rede interna, assinadas com HMAC
 * (mesmo canônico `<MÉTODO>.<path>.delivery=<id>.<corpo>` + `GATEWAY_HMAC_SECRET` que o hub
 * VERIFICA) e com `x-delivery-id` (uuid). O aviso de concessão (`/hub/webhooks/grant`) saiu
 * (05/12/2026): o hub consulta o acesso a cada leitura, sem cache a invalidar.
 */
export function createHubHttpGateway(opts: HubHttpGatewayOptions): HubGateway {
  const doFetch = opts.fetchImpl ?? fetch
  const base = opts.baseUrl.replace(/\/$/, '')
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const now = opts.now ?? (() => new Date())

  return {
    async publicPortfolio(profileId, cursor) {
      const path = '/hub/internal/public-portfolio'
      const body = JSON.stringify({ authorId: profileId, ...(cursor ? { cursor } : {}) })
      const ts = Math.floor(now().getTime() / 1000)
      const signature = signHmac(
        opts.hmacSecret,
        canonicalHmacMessage({ method: 'POST', path, body }),
        ts,
      )
      const abort = new AbortController()
      const timer = setTimeout(() => abort.abort(), Math.min(timeoutMs, 1200))
      try {
        const result = await doFetch(`${base}${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-signature': `t=${ts},v1=${signature}` },
          body,
          signal: abort.signal,
        })
        if (!result.ok) return null
        const parsed = PublicPortfolioPageSchema.safeParse(await result.json())
        return parsed.success && parsed.data.profileId === profileId ? parsed.data : null
      } catch {
        return null
      } finally {
        clearTimeout(timer)
      }
    },
    async canUseAdultShowcase(
      userId: string,
      accountId: string,
      window?: { signal: AbortSignal },
      learningActor?: LearningDeliveryActor,
    ) {
      try {
        const path = '/hub/internal/adult-community-access'
        const rawBody = JSON.stringify({
          userId,
          accountId,
          ...(learningActor ? { learningActor } : {}),
        })
        const ts = Math.floor(now().getTime() / 1000)
        const signature = signHmac(
          opts.hmacSecret,
          canonicalHmacMessage({ method: 'POST', path, body: rawBody }),
          ts,
        )
        const response = await doFetch(`${base}${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-signature': `t=${ts},v1=${signature}` },
          body: rawBody,
          signal: window
            ? AbortSignal.any([window.signal, AbortSignal.timeout(timeoutMs)])
            : AbortSignal.timeout(timeoutMs),
        })
        if (!response.ok) return null
        const body: unknown = await response.json()
        if (
          !body ||
          typeof body !== 'object' ||
          !('audience' in body) ||
          body.audience !== 'adult' ||
          !('available' in body) ||
          typeof body.available !== 'boolean'
        )
          return null
        return body.available
      } catch {
        return null
      }
    },
    async listShowcaseByAuthor(
      profileId: string,
      limit: number,
      audience: 'adult' | 'kids' = 'kids',
    ): Promise<PublicGameItem[] | null> {
      try {
        const rawBody = JSON.stringify({
          authorId: profileId,
          limit,
          ...(audience === 'adult' ? { audience } : {}),
        })
        const ts = Math.floor(now().getTime() / 1000)
        const signature = signHmac(
          opts.hmacSecret,
          canonicalHmacMessage({ method: 'POST', path: SHOWCASE_BY_AUTHOR_PATH, body: rawBody }),
          ts,
        )
        const res = await doFetch(`${base}${SHOWCASE_BY_AUTHOR_PATH}`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-signature': `t=${ts},v1=${signature}`,
          },
          body: rawBody,
          signal: AbortSignal.timeout(timeoutMs),
        })
        if (!res.ok) {
          opts.logger?.warn('hub.showcase_by_author_failed', { status: res.status })
          return null
        }
        const body = (await res.json()) as { items?: unknown; audience?: unknown }
        if (audience === 'adult' && body.audience !== 'adult') return null
        if (!Array.isArray(body.items)) return null
        return body.items
          .filter((i): i is Record<string, unknown> => Boolean(i) && typeof i === 'object')
          .map((i) => ({
            title: typeof i.title === 'string' ? i.title : '',
            playId: typeof i.playId === 'string' ? i.playId : null,
            coverUrl: typeof i.coverImageUrl === 'string' ? i.coverImageUrl : null,
            publishedAt: typeof i.createdAt === 'string' ? i.createdAt : '',
          }))
      } catch (error) {
        // Best-effort: o perfil público degrada SEM a seção de jogos (games: []).
        opts.logger?.warn('hub.showcase_by_author_error', {
          error: error instanceof Error ? error.message : String(error),
        })
        return null
      }
    },

    async retirarDoMural(input) {
      const path = '/hub/internal/family-withdraw'
      const body = JSON.stringify(input)
      const ts = Math.floor(now().getTime() / 1000)
      const signature = signHmac(
        opts.hmacSecret,
        canonicalHmacMessage({ method: 'POST', path, body }),
        ts,
      )
      const res = await doFetch(base + path, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-signature': `t=${ts},v1=${signature}` },
        body,
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!res.ok) throw new Error('Retirada do Mural indisponível')
      const confirmacao = (await res.json()) as { retirado?: unknown; playId?: unknown }
      return confirmacao.retirado === true && confirmacao.playId === input.playId
    },
    async checkPlay(
      playId: string,
      audience: 'adult' | 'kids' = 'kids',
    ): Promise<PlayCheckResult | null> {
      try {
        const rawBody = JSON.stringify({ playId, ...(audience === 'adult' ? { audience } : {}) })
        const ts = Math.floor(now().getTime() / 1000)
        const signature = signHmac(
          opts.hmacSecret,
          canonicalHmacMessage({ method: 'POST', path: PLAY_CHECK_PATH, body: rawBody }),
          ts,
        )
        const res = await doFetch(`${base}${PLAY_CHECK_PATH}`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-signature': `t=${ts},v1=${signature}`,
          },
          body: rawBody,
          signal: AbortSignal.timeout(timeoutMs),
        })
        if (!res.ok) {
          opts.logger?.warn('hub.play_check_failed', { status: res.status })
          return null
        }
        const body = (await res.json()) as {
          visible?: unknown
          authorId?: unknown
          authorAccountId?: unknown
          audience?: unknown
        }
        if (audience === 'adult' && body.audience !== 'adult') return null
        return {
          visible: body.visible === true,
          authorId: typeof body.authorId === 'string' ? body.authorId : null,
          // MP-26: a conta do autor (Hub antigo não manda: `null`, e o dono vem do registro).
          authorAccountId: typeof body.authorAccountId === 'string' ? body.authorAccountId : null,
        }
      } catch (error) {
        // Indisponível → null: o chamador NÃO grava o marco (fail-closed do anti-farm).
        opts.logger?.warn('hub.play_check_error', {
          error: error instanceof Error ? error.message : String(error),
        })
        return null
      }
    },
  }
}

/** No-op (sem `HUB_BASE_URL` — dev/local ou hub não configurado): não notifica nada. */
export const noopHubGateway: HubGateway = {
  async listShowcaseByAuthor() {
    return null
  },
  async checkPlay() {
    return null
  },
}
