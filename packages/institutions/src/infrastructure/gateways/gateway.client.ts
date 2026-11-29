import { CODE_PLAN_DEFAULT_OFFER_SLUG } from '@sistemazero/core/family-tier'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { GatewayResult, InstitutionsGateway, SendEmailInput } from '../../domain/invitation'

/**
 * Cliente institutions → api-gateway (HMAC de borda, consumidor `institutions`), no molde do
 * cliente do referrals: mensagem canônica `<MÉTODO>.<path>.<idempotencyKey>.<corpo>` (com o
 * `x-delivery-id` quando há um) assinada com o horário (`x-signature: t=,v1=`); a borda confere,
 * injeta o token interno do destino (auth, members, messaging ou hub) e re-injeta o `x-consumer-id`
 * autenticado. O consumidor só alcança as rotas dele (`allowedRouteIds` na borda). Rede e tempo
 * esgotado NUNCA lançam: viram 502 GATEWAY_UNREACHABLE e 504 GATEWAY_TIMEOUT (quem chama trata pelo
 * status).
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

  async function send(
    method: 'GET' | 'POST' | 'PUT',
    path: string,
    url: string,
    rawBody: string,
    signing: { idempotencyKey?: string; deliveryId?: string } = {},
  ): Promise<GatewayResult> {
    const ts = Math.floor(Date.now() / 1000)
    // O path assinado é o MESMO da URL (pathname, sem query).
    const signature = signHmac(
      opts.hmacSecret,
      canonicalHmacMessage({
        method,
        path,
        idempotencyKey: signing.idempotencyKey,
        deliveryId: signing.deliveryId,
        body: rawBody,
      }),
      ts,
    )
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'x-consumer-id': CONSUMER_ID,
      'x-signature': `t=${ts},v1=${signature}`,
    }
    if (signing.idempotencyKey) headers['idempotency-key'] = signing.idempotencyKey
    if (signing.deliveryId) headers['x-delivery-id'] = signing.deliveryId

    const controller = new AbortController()
    // AbortController + clearTimeout (NÃO AbortSignal.timeout): o timer de fábrica não é
    // cancelável e pendura o bun test.
    const timer = setTimeout(
      () => controller.abort(new DOMException('gateway timeout', 'TimeoutError')),
      opts.timeoutMs,
    )
    try {
      const res = await doFetch(url, {
        method,
        headers,
        ...(method === 'GET' ? {} : { body: rawBody }),
        signal: controller.signal,
      })
      return { status: res.status, body: await readBody(res) }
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
      }
    } finally {
      clearTimeout(timer)
    }
  }

  function post(
    path: string,
    body: unknown,
    signing?: { idempotencyKey?: string; deliveryId?: string },
  ) {
    return send('POST', path, `${baseUrl}${path}`, JSON.stringify(body), signing)
  }

  /** PUT assinado (lote 17, a sincronização do mural no hub): o corpo inteiro na assinatura. */
  function put(path: string, body: unknown) {
    return send('PUT', path, `${baseUrl}${path}`, JSON.stringify(body))
  }

  /** GET assinado: o pathname SEM a query e o corpo vazio (a régua da borda). */
  function get(path: string, query: Record<string, string>) {
    const search = new URLSearchParams(query).toString()
    return send('GET', path, `${baseUrl}${path}${search ? `?${search}` : ''}`, '')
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
        { idempotencyKey },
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

    grantCourtesy(input) {
      return post(
        '/members/webhooks/grant-manual',
        {
          mode: 'offer',
          userId: input.accountId,
          offerRef: CODE_PLAN_DEFAULT_OFFER_SLUG,
          expiresAt: input.expiresAt,
          sourceId: input.sourceId,
        },
        { deliveryId: input.deliveryId },
      )
    },

    codePlanPayers(accountIds) {
      return post('/members/internal/families/code-plan-payers', { accountIds: [...accountIds] })
    },

    checkStaffLink(input) {
      return get('/auth/internal/institution-links/check', {
        subjectId: input.userId,
        institutionId: input.institutionId,
        role: input.role,
        subjectKind: 'account',
      })
    },

    syncInstitutionWall(institutionId, input) {
      return put(`/hub/internal/institution-walls/${encodeURIComponent(institutionId)}`, {
        kind: input.kind,
        name: input.name,
        status: input.status,
        muralOn: input.muralOn,
        participants: [...input.participants],
        version: input.version,
      })
    },

    // ── Lote 18: as leituras internas dos conjuntos e das evidências (só leitura) ─────────────
    lessonSets() {
      return get('/members/internal/lesson-sets', {})
    },

    lessonSet(lessonSetId) {
      return get(`/members/internal/lesson-sets/${encodeURIComponent(lessonSetId)}`, {})
    },

    lessonEvidence(input) {
      return post('/members/internal/lesson-evidence', {
        institutionId: input.institutionId,
        lessonIds: [...input.lessonIds],
        profileIds: [...input.profileIds],
        until: input.until,
        // Lote 19: os começos da linha do tempo e das habilidades, só quando vierem (sem eles, o
        // corpo é o do lote 18 byte a byte).
        ...(input.timelineSince ? { timelineSince: input.timelineSince } : {}),
        ...(input.skillsSince ? { skillsSince: input.skillsSince } : {}),
      })
    },

    // ── Lote 19: a idade (auth) e o posto (members) para a área da instituição ──────────────
    profileAges(profileIds) {
      return post('/auth/internal/profiles/ages', { profileIds: [...profileIds] })
    },

    journeyLevels(profileIds) {
      return post('/members/internal/journey-levels', { profileIds: [...profileIds] })
    },
  }
}

/**
 * Sem GATEWAY_URL ou sem o segredo (dev local): tudo pela borda dá 502, e-mail não sai e a
 * sincronização do mural fica pendente. Lote 18: criar a tarefa responde 502, o andamento sai com
 * `progressUnavailable` e o ciclo deixa o resultado pendente. Lote 19: a idade e o posto saem
 * `null` na área da instituição.
 */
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
    grantCourtesy: async () => unavailable,
    codePlanPayers: async () => unavailable,
    checkStaffLink: async () => unavailable,
    syncInstitutionWall: async () => unavailable,
    lessonSets: async () => unavailable,
    lessonSet: async () => unavailable,
    lessonEvidence: async () => unavailable,
    profileAges: async () => unavailable,
    journeyLevels: async () => unavailable,
  }
}
