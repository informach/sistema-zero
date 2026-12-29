import { SCHOOL_PLAY_SESSION_PATH } from '@sistemazero/core/multiplayer/school-rooms'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { GatewayResult, InstitutionsGateway, SendEmailInput } from '../../domain/invitation'
import type { ProfileMergePurposeGateway } from '../../domain/profile-merge'
import type { SchoolAccessGateway } from '../../domain/school-access'
import type { FamilyGuardianGateway, SchoolContentGateway } from '../../domain/school-activities'
import type { SchoolClassRankingGateway } from '../../domain/school-class-ranking'
import type { SchoolPlaySessionGateway } from '../../domain/school-game-rooms'
import type { SchoolLicenseGateway } from '../../domain/school-licenses'
import type { SchoolWallGateway } from '../../domain/school-wall'
import type {
  SchoolWorkshopContentGateway,
  SchoolWorkshopLiveGateway,
} from '../../domain/school-workshops'

/**
 * E4: a borda inteira do serviço, com a leitura do conteúdo e das tentativas no Members. E5: o
 * acesso do aluno da escola no Auth (perfil provisório, bilhete, crachá e tablet).
 */
export type InstitutionsGatewayClient = InstitutionsGateway &
  ProfileMergePurposeGateway &
  SchoolContentGateway &
  FamilyGuardianGateway &
  SchoolAccessGateway &
  SchoolPlaySessionGateway &
  SchoolLicenseGateway &
  SchoolWallGateway &
  SchoolWorkshopContentGateway &
  SchoolWorkshopLiveGateway &
  SchoolClassRankingGateway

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
  /** O prazo de cada chamada (`S2S_TIMEOUT_MS`), menos as leituras do Members abaixo. */
  timeoutMs: number
  /** O prazo das leituras do Members (`MEMBERS_READ_TIMEOUT_MS` sem dizer; o teste encurta). */
  membersReadTimeoutMs?: number
  fetchImpl?: typeof fetch
}

export const CONSUMER_ID = 'institutions'

/**
 * Revisão do E4: o prazo das leituras do Members pela borda (as evidências da aula, o conteúdo da
 * atividade e as tentativas). A borda dá 10 s a cada uma dessas rotas internas
 * (`members-internal-lesson-evidence`, `-school-content-resolve` e `-school-content-attempts`), e as
 * rotas do espaço que as chamam têm 20 s (criar, mudar e atribuir a atividade; criar, mudar e passar
 * a tarefa do lote 18) e 15 s (o resultado da atividade e o detalhe da tarefa). Com 8 s o serviço
 * desiste antes da borda do Members e ainda cabe a conferência do vínculo no auth
 * (`S2S_TIMEOUT_MS`, 5 s) e a transação dentro dos 20 s e dos 15 s. Os 5 s de antes cortavam uma
 * leitura que a borda ainda deixava terminar.
 */
export const MEMBERS_READ_TIMEOUT_MS = 8_000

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
  const membersRead = { timeoutMs: opts.membersReadTimeoutMs ?? MEMBERS_READ_TIMEOUT_MS }

  /** A assinatura (a chave e a entrega) e, por chamada, o prazo (sem dizer, `timeoutMs`). */
  type CallOptions = { idempotencyKey?: string; deliveryId?: string; timeoutMs?: number }

  async function send(
    method: 'GET' | 'POST' | 'PUT',
    path: string,
    url: string,
    rawBody: string,
    signing: CallOptions = {},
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
      signing.timeoutMs ?? opts.timeoutMs,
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

  function post(path: string, body: unknown, signing?: CallOptions) {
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

    // Revisão do lote F: a guarda de agora de quem acompanha o perfil (a escola do filho no Família).
    guardianAuthorization(input) {
      return post('/auth/internal/guardian-authorization', {
        actor: { userId: input.actor.userId, sessionId: input.actor.sessionId },
        profileId: input.profileId,
        permission: input.permission,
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
      return post(
        '/members/internal/lesson-evidence',
        {
          institutionId: input.institutionId,
          lessonIds: [...input.lessonIds],
          profileIds: [...input.profileIds],
          until: input.until,
          // E6: só quando há (a tarefa antiga do lote 18 não manda).
          ...(input.assignedSince && Object.keys(input.assignedSince).length > 0
            ? { assignedSince: { ...input.assignedSince } }
            : {}),
        },
        membersRead,
      )
    },

    // ── Oficinas da escola E-3: os cursos que a escola pode escolher (só leitura) ──────────────
    workshopCourses() {
      return get('/members/internal/school-content/workshop-courses', {})
    },

    materializeSchoolWorkshop(command) {
      return post('/members/internal/school-workshops/materialize', command, membersRead)
    },

    cancelSchoolWorkshop(command) {
      return post('/members/internal/school-workshops/cancel', command, membersRead)
    },

    workshopCourse(courseId) {
      return get(
        `/members/internal/school-content/workshop-courses/${encodeURIComponent(courseId)}`,
        {},
      )
    },

    // ── E4: o conteúdo da atividade da escola e as tentativas da biblioteca (só leitura) ──────
    resolveSchoolContent(ref) {
      return post(
        '/members/internal/school-content/resolve',
        ref.kind === 'jornada_aula'
          ? { kind: ref.kind, lessonId: ref.lessonId }
          : { kind: ref.kind, activityId: ref.activityId },
        membersRead,
      )
    },

    schoolAttempts(input) {
      return post(
        '/members/internal/school-content/attempts',
        {
          institutionId: input.institutionId,
          assignmentId: input.assignmentId,
          profileIds: [...input.profileIds],
        },
        membersRead,
      )
    },

    // ── Trilhas por faixa (G1b): o ranking do mês dos alunos ativos de uma turma (só leitura) ──
    classRanking(input) {
      return post(
        '/members/internal/class-ranking',
        {
          profileIds: [...input.profileIds],
          ...(input.viewerProfileId ? { viewerProfileId: input.viewerProfileId } : {}),
        },
        membersRead,
      )
    },

    // ── E5: o acesso do aluno da escola no Auth ────────────────────────────────────────────────
    ensureLearnerProfile(input) {
      return post('/auth/internal/school/profiles', {
        requestId: input.requestId,
        institutionId: input.institutionId,
        registrationId: input.registrationId,
        fullName: input.fullName,
        birthDate: input.birthDate,
      })
    },

    // Multiplayer na escola: a sessão do crachá ainda aberta e o tempo do tablet.
    schoolPlaySession(input) {
      return post(SCHOOL_PLAY_SESSION_PATH, {
        institutionId: input.institutionId,
        profileId: input.profileId,
        sessionId: input.sessionId,
      })
    },

    profileMergePurpose(input) {
      return post('/auth/internal/profile-merge-purpose', {
        purpose: input.purpose,
        runId: input.runId,
        peer: input.peer,
      })
    },

    resolveSchoolProfiles(input) {
      return post(
        '/auth/internal/school/profiles/resolve',
        'registrationIds' in input
          ? { institutionId: input.institutionId, registrationIds: [...input.registrationIds] }
          : {
              profileId: input.profileId,
              ...(input.institutionId ? { institutionId: input.institutionId } : {}),
            },
      )
    },

    issueSchoolTickets(input) {
      return post('/auth/internal/school/tickets', {
        institutionId: input.institutionId,
        institutionName: input.institutionName,
        issuedBy: input.issuedBy,
        items: input.items.map((item) => ({
          registrationId: item.registrationId,
          className: item.className,
          fullName: item.fullName,
          birthDate: item.birthDate,
        })),
      })
    },

    issueSchoolBadges(input) {
      return post('/auth/internal/school/badges', {
        institutionId: input.institutionId,
        institutionName: input.institutionName,
        issuedBy: input.issuedBy,
        validThrough: input.validThrough,
        items: input.items.map((item) => ({
          registrationId: item.registrationId,
          className: item.className,
          fullName: item.fullName,
        })),
      })
    },

    revokeSchoolLearner(input) {
      return post('/auth/internal/school/learners/revoke', {
        institutionId: input.institutionId,
        registrationId: input.registrationId,
      })
    },

    createSchoolDeviceCode(input) {
      return post('/auth/internal/school/device-codes', {
        institutionId: input.institutionId,
        institutionName: input.institutionName,
        createdBy: input.createdBy,
        label: input.label,
        location: input.location,
      })
    },

    listSchoolDevices(institutionId) {
      return post('/auth/internal/school/devices/list', { institutionId })
    },

    revokeSchoolDevice(input) {
      return post('/auth/internal/school/devices/revoke', {
        institutionId: input.institutionId,
        deviceId: input.deviceId,
        revokedBy: input.revokedBy,
      })
    },

    // ── E6: as vagas e as licenças da escola no Members (o estado desejado) ──────────────────
    putSchoolContract(command) {
      return put(
        `/members/internal/school-access/contracts/${encodeURIComponent(command.contractId)}`,
        { ...command },
      )
    },

    putSchoolSeats(command) {
      return put('/members/internal/school-access/seats', {
        institutionId: command.institutionId,
        contractId: command.contractId,
        seats: command.seats.map((seat) => ({ profileId: seat.profileId, library: seat.library })),
        releases: [...command.releases],
      })
    },

    putSchoolStaff(command) {
      return put('/members/internal/school-access/staff', { ...command })
    },

    // ── C4: o mural da escola (o envio e a decisão no hub; a fonte do jogo no Members) ────────
    submitSchoolWall(input) {
      return post('/hub/internal/school-wall/submit', { ...input })
    },

    querySchoolWall(input) {
      return post('/hub/internal/school-wall/query', { ...input, authors: [...input.authors] })
    },

    countSchoolWall(input) {
      return post('/hub/internal/school-wall/count', {
        ...input,
        authors: [...input.authors],
        statuses: [...input.statuses],
      })
    },

    decideSchoolWall(input) {
      return post('/hub/internal/school-wall/decide', {
        ...input,
        authors: [...input.authors],
        actor: { ...input.actor },
      })
    },

    withdrawSchoolWall(input) {
      return post('/hub/internal/school-wall/withdraw', { ...input })
    },

    schoolWallSources(input) {
      return post(
        '/members/internal/school-wall/sources',
        { items: input.items.map((item) => ({ ...item })) },
        membersRead,
      )
    },

    schoolWallDownload(input) {
      return post('/members/internal/school-wall/download', { ...input }, membersRead)
    },
  }
}

/**
 * Sem GATEWAY_URL ou sem o segredo (dev local): tudo pela borda dá 502, e-mail não sai e a
 * sincronização do mural fica pendente. Lote 18: criar a tarefa responde 502, o andamento sai com
 * `progressUnavailable` e o ciclo deixa o resultado pendente. E4: criar e atribuir a atividade da
 * escola respondem 502 e o resultado sai com `progressUnavailable`. E5: ativar deixa a matrícula sem
 * perfil, e os bilhetes, os crachás e os tablets respondem 502. E6: as vagas e as licenças ficam
 * no log (`institutions.school_license.*_failed`). C4: o mural da escola responde 503. G1b: o ranking
 * da turma ligado responde 503 (`CLASS_RANKING_UNAVAILABLE`).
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
    guardianAuthorization: async () => unavailable,
    checkStaffLink: async () => unavailable,
    syncInstitutionWall: async () => unavailable,
    lessonSets: async () => unavailable,
    lessonSet: async () => unavailable,
    lessonEvidence: async () => unavailable,
    resolveSchoolContent: async () => unavailable,
    workshopCourses: async () => unavailable,
    materializeSchoolWorkshop: async () => unavailable,
    cancelSchoolWorkshop: async () => unavailable,
    workshopCourse: async () => unavailable,
    schoolAttempts: async () => unavailable,
    classRanking: async () => unavailable,
    ensureLearnerProfile: async () => unavailable,
    resolveSchoolProfiles: async () => unavailable,
    profileMergePurpose: async () => unavailable,
    issueSchoolTickets: async () => unavailable,
    issueSchoolBadges: async () => unavailable,
    revokeSchoolLearner: async () => unavailable,
    createSchoolDeviceCode: async () => unavailable,
    listSchoolDevices: async () => unavailable,
    revokeSchoolDevice: async () => unavailable,
    schoolPlaySession: async () => unavailable,
    putSchoolContract: async () => unavailable,
    putSchoolSeats: async () => unavailable,
    putSchoolStaff: async () => unavailable,
    submitSchoolWall: async () => unavailable,
    querySchoolWall: async () => unavailable,
    countSchoolWall: async () => unavailable,
    decideSchoolWall: async () => unavailable,
    withdrawSchoolWall: async () => unavailable,
    schoolWallSources: async () => unavailable,
    schoolWallDownload: async () => unavailable,
  }
}
