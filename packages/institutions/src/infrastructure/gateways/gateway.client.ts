import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { GatewayResult, InstitutionsGateway, SendEmailInput } from '../../domain/invitation'

/**
 * Cliente institutions → api-gateway (HMAC de borda, consumidor `institutions`), no molde do
 * cliente do referrals: mensagem canônica `<MÉTODO>.<path>.<idempotencyKey>.<corpo>` assinada com
 * o horário (`x-signature: t=,v1=`); a borda confere, injeta o token interno do destino (auth ou
 * messaging) e re-injeta o `x-consumer-id` autenticado. O consumidor só alcança as rotas dele
 * (`allowedRouteIds` na borda). Rede e tempo esgotado NUNCA lançam: viram 502 GATEWAY_UNREACHABLE
 * e 504 GATEWAY_TIMEOUT (quem chama trata pelo status).
 */
export interface GatewayClientOptions {
  baseUrl: string
  hmacSecret: string
  timeoutMs: number
  fetchImpl?: typeof fetch
}

export const CONSUMER_ID = 'institutions'

async function readBody(res: Response): Promise<unknown> {
  try {
    return await res.json()
  } catch {
    return null
  }
}

export function createInstitutionsGatewayClient(opts: GatewayClientOptions): InstitutionsGateway {
  const doFetch = opts.fetchImpl ?? fetch
  const baseUrl = opts.baseUrl.replace(/\/+$/, '')

  async function post(path: string, body: unknown, idempotencyKey?: string) {
    const rawBody = JSON.stringify(body)
    const ts = Math.floor(Date.now() / 1000)
    // O path assinado é o MESMO da URL (pathname, sem query).
    const signature = signHmac(
      opts.hmacSecret,
      canonicalHmacMessage({ method: 'POST', path, idempotencyKey, body: rawBody }),
      ts,
    )
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'x-consumer-id': CONSUMER_ID,
      'x-signature': `t=${ts},v1=${signature}`,
    }
    if (idempotencyKey) headers['idempotency-key'] = idempotencyKey

    const controller = new AbortController()
    // AbortController + clearTimeout (NÃO AbortSignal.timeout): o timer de fábrica não é
    // cancelável e pendura o bun test.
    const timer = setTimeout(
      () => controller.abort(new DOMException('gateway timeout', 'TimeoutError')),
      opts.timeoutMs,
    )
    try {
      const res = await doFetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers,
        body: rawBody,
        signal: controller.signal,
      })
      return { status: res.status, body: await readBody(res) } satisfies GatewayResult
    } catch (err) {
      const timedOut = err instanceof DOMException && err.name === 'TimeoutError'
      return {
        status: timedOut ? 504 : 502,
        body: {
          error: {
            code: timedOut ? 'GATEWAY_TIMEOUT' : 'GATEWAY_UNREACHABLE',
            message: err instanceof Error ? err.message : String(err),
          },
        },
      } satisfies GatewayResult
    } finally {
      clearTimeout(timer)
    }
  }

  return {
    saveStaffLink(input) {
      return post('/auth/internal/institution-links', {
        subjectId: input.userId,
        subjectKind: 'account',
        institutionId: input.institutionId,
        institutionKind: input.institutionKind,
        role: input.role,
        status: 'active',
      })
    },

    endLink(linkId) {
      return post(`/auth/internal/institution-links/${encodeURIComponent(linkId)}/end`, {})
    },

    sendEmail(input: SendEmailInput, idempotencyKey: string) {
      return post(
        '/messaging/send',
        {
          channel: 'email',
          templateKey: input.templateKey,
          recipient: input.recipient,
          variables: input.variables,
        },
        idempotencyKey,
      )
    },

    profileOwnership(input) {
      return post('/auth/internal/profiles/ownership', {
        accountId: input.accountId,
        profileId: input.profileId,
      })
    },

    createChildProfile(input) {
      return post('/auth/internal/profiles', {
        requestId: input.requestId,
        accountId: input.accountId,
        name: input.name,
        birthDate: input.birthDate,
      })
    },

    saveStudentLink(input) {
      return post('/auth/internal/institution-links', {
        subjectId: input.profileId,
        subjectKind: 'profile',
        institutionId: input.institutionId,
        institutionKind: input.institutionKind,
        role: 'aluno',
        status: 'active',
        // Só a escola manda o ano escolar (vai para o vínculo e para a claim `g`).
        ...(input.grade ? { grade: input.grade } : {}),
      })
    },
  }
}

/** Sem GATEWAY_URL ou sem o segredo (dev local): tudo pela borda dá 502, e-mail não sai. */
export function createNullInstitutionsGateway(): InstitutionsGateway {
  const unavailable: GatewayResult = {
    status: 502,
    body: { error: { code: 'GATEWAY_UNCONFIGURED', message: 'GATEWAY_URL ausente' } },
  }
  return {
    saveStaffLink: async () => unavailable,
    endLink: async () => unavailable,
    sendEmail: async () => unavailable,
    profileOwnership: async () => unavailable,
    createChildProfile: async () => unavailable,
    saveStudentLink: async () => unavailable,
  }
}
