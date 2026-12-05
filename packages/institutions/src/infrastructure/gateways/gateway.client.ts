import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { GatewayResult, InstitutionsGateway, SendEmailInput } from '../../domain/invitation'
import type { SchoolContentGateway } from '../../domain/school-activities'

/** E4: a borda inteira do serviço, com a leitura do conteúdo e das tentativas no Members. */
export type InstitutionsGatewayClient = InstitutionsGateway & SchoolContentGateway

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

export function createInstitutionsGatewayClient(
  opts: GatewayClientOptions,
): InstitutionsGatewayClient {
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
    applyIdentitySource(input) {
      return post('/auth/internal/institution-link-sources/apply', input)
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
      })
    },

    // ── E4: o conteúdo da atividade da escola e as tentativas da biblioteca (só leitura) ──────
    resolveSchoolContent(ref) {
      return post(
        '/members/internal/school-content/resolve',
        ref.kind === 'jornada_aula'
          ? { kind: ref.kind, lessonId: ref.lessonId }
          : { kind: ref.kind, activityId: ref.activityId },
      )
    },

    schoolAttempts(input) {
      return post('/members/internal/school-content/attempts', {
        institutionId: input.institutionId,
        assignmentId: input.assignmentId,
        profileIds: [...input.profileIds],
      })
    },
  }
}

/**
 * Sem GATEWAY_URL ou sem o segredo (dev local): tudo pela borda dá 502, e-mail não sai e a
 * sincronização do mural fica pendente. Lote 18: criar a tarefa responde 502, o andamento sai com
 * `progressUnavailable` e o ciclo deixa o resultado pendente. E4: criar e atribuir a atividade da
 * escola respondem 502 e o resultado sai com `progressUnavailable`.
 */
export function createNullInstitutionsGateway(): InstitutionsGatewayClient {
  const unavailable: GatewayResult = {
    status: 502,
    body: { error: { code: 'GATEWAY_UNCONFIGURED', message: 'GATEWAY_URL ausente' } },
  }
  return {
    applyIdentitySource: async () => unavailable,
    sendEmail: async () => unavailable,
    profileOwnership: async () => unavailable,
    checkStaffLink: async () => unavailable,
    syncInstitutionWall: async () => unavailable,
    lessonSets: async () => unavailable,
    lessonSet: async () => unavailable,
    lessonEvidence: async () => unavailable,
    resolveSchoolContent: async () => unavailable,
    schoolAttempts: async () => unavailable,
  }
}
