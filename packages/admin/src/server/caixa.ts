import 'server-only'
import { FilaDeRevisaoSchema } from '@sistemazero/arquipelago-contracts'
import type { LessonQuestionLesson } from '@sistemazero/core/lesson-questions'
import { HelpQueueSummarySchema } from '@sistemazero/core/support-routing'
import type { ResolvedTeamOwner } from '@sistemazero/core/team-operations'
import {
  MAX_TEAM_ASSIGNMENT_LOOKUP,
  type TeamAbsenceView,
  type TeamQueueView,
  teamAbsenceViewSchema,
  teamMemberViewSchema,
  teamQueueViewSchema,
  withDefaultQueues,
} from '@sistemazero/core/team-operations'
import { TeamOwnerResolutionsSchema } from '@sistemazero/core/team-operations/authority'
import type { CursorPage, TicketView } from '@sistemazero/helpdesk-contracts'
import { z } from 'zod'
import {
  buildCaixa,
  type CaixaAudience,
  type CaixaResponse,
  type CaixaSourceItem,
  type CaixaSourceResult,
} from '@/lib/caixa'
import { hydrateConversationIdentities } from './conversation-identities'
import { type GatewayResponse, gatewayFetch } from './gateway'
import { listAppeals, listPending } from './hub'
import { listLessonQuestionLessons } from './lesson-questions'
import { getMasteryQueue } from './masteries'
import { listAllStudioSubmissions, resolveSubmissionIdentities } from './studio-submissions'
import { listTeacherThreads } from './teacher-threads'
import { resolveTeamOwners } from './team'

/** Quantos itens cada fonte traz para a lista (o total da fonte entra na contagem mesmo assim). */
export const CAIXA_SOURCE_LIMIT = 50

export interface CaixaRequest {
  audience: CaixaAudience | null
  /** Superadmin e admin: a fila de casos protegidos entra na Caixa. */
  canReadProtected: boolean
  helpdeskAppUrl: string | null
  now: Date
  /**
   * Só a contagem (o chip do menu): pula nomes no Auth e a consulta das passagens, que não mudam
   * os números.
   */
  countOnly?: boolean
  /**
   * O professor (melhoria do admin, Lote 16): só as dúvidas das aulas (o Members devolve as dos
   * cursos dele), sem as outras filas e sem a configuração da equipe, que ele não lê.
   */
  teachingOnly?: boolean
}

export type { CaixaResponse }

type SourceData = { items: CaixaSourceItem[]; total: number | null; capped?: boolean }

const enc = encodeURIComponent

function ok(response: GatewayResponse<unknown>): boolean {
  return response.status >= 200 && response.status < 300 && response.body !== null
}

function source(
  id: string,
  label: string,
  queue: CaixaSourceResult['queue'],
  work: () => Promise<SourceData | null>,
): Promise<CaixaSourceResult> {
  return work()
    .then((result) =>
      result
        ? { id, label, queue, state: 'ok' as const, ...result }
        : { id, label, queue, state: 'error' as const, items: [], total: null },
    )
    .catch(() => ({ id, label, queue, state: 'error' as const, items: [], total: null }))
}

const audiences = (audience: CaixaAudience | null): CaixaAudience[] =>
  audience ? [audience] : ['kids', 'adult']

async function studioSubmissions(request: CaixaRequest) {
  const response = await listAllStudioSubmissions({
    status: 'pending',
    limit: CAIXA_SOURCE_LIMIT,
    audience: request.audience ?? undefined,
  })
  if (!ok(response) || !Array.isArray(response.body?.items)) return null
  const rows = response.body.items
  const identityOf = request.countOnly
    ? () => ({ childName: null, accountName: null, accountEmail: null })
    : await resolveSubmissionIdentities(rows)
  return {
    total: response.body.total,
    items: rows.map((row): CaixaSourceItem => {
      const identity = identityOf(row)
      return {
        key: `projetos:estudio:${row.blockId}:${row.userId}`,
        queue: 'projetos',
        origin: 'estudio',
        title: `${row.courseTitle} · ${row.lessonTitle}`,
        who: identity.childName ?? identity.accountName,
        audience: row.audience,
        openedAt: row.submittedAt,
        href: `/admin/professor/entregas?abrir=${enc(`${row.userId}:${row.blockId}`)}`,
        accountId: row.accountId,
      }
    }),
  }
}

async function masteries(request: CaixaRequest) {
  const pages = await Promise.all(
    audiences(request.audience).map((audience) =>
      getMasteryQueue({ audience, status: 'pending', limit: CAIXA_SOURCE_LIMIT, offset: 0 }),
    ),
  )
  if (pages.some((page) => !ok(page) || !Array.isArray(page.body?.submissions))) return null
  const rows = pages.flatMap((page) => page.body?.submissions ?? [])
  const identityOf = request.countOnly
    ? () => ({ childName: null, accountName: null, accountEmail: null })
    : await resolveSubmissionIdentities(
        rows.map((row) => ({ userId: row.userId, accountId: row.accountId })),
      )
  return {
    total: null,
    capped: pages.some((page) => (page.body?.submissions.length ?? 0) >= CAIXA_SOURCE_LIMIT),
    items: rows.map((row): CaixaSourceItem => {
      const identity = identityOf({ userId: row.userId, accountId: row.accountId })
      return {
        key: `projetos:maestria:${row.id}`,
        queue: 'projetos',
        origin: 'maestria',
        title: `Maestria · ${row.areaTitle}, nível ${row.level}`,
        who: identity.childName ?? identity.accountName,
        audience: row.audience,
        openedAt: row.submittedAt,
        href: '/admin/professor/maestrias',
        accountId: row.accountId,
      }
    }),
  }
}

async function legendReviews(request: CaixaRequest) {
  const response = await gatewayFetch('/arquipelago/admin/revisoes', {
    query: { estado: 'aguardando' },
  })
  if (!ok(response)) return null
  const parsed = FilaDeRevisaoSchema.safeParse(response.body)
  if (!parsed.success) return null
  const rows = parsed.data.revisoes.filter(
    (row) => !request.audience || (row.publico === 'kids' ? 'kids' : 'adult') === request.audience,
  )
  return {
    total: null,
    items: rows.map(
      (row): CaixaSourceItem => ({
        key: `projetos:lenda:${row.jogadorId}:${row.desafioId}`,
        queue: 'projetos',
        origin: 'lenda',
        title: `Projeto da Lenda · ${row.titulo}`,
        who: null,
        audience: row.publico === 'kids' ? 'kids' : 'adult',
        openedAt: row.enviadoEm,
        href: '/admin/professor/lenda',
      }),
    ),
  }
}

async function messages(request: CaixaRequest) {
  const response = await listTeacherThreads({
    workflowStatus: 'waiting_teacher',
    audience: request.audience ?? undefined,
    limit: CAIXA_SOURCE_LIMIT,
  })
  if (!ok(response) || !Array.isArray(response.body?.threads)) return null
  // A conversa de uma entrega do Estúdio é respondida na fila de Projetos.
  const threads = response.body.threads.filter((row) => row.contextType !== 'studio_submission')
  const hydrated = request.countOnly
    ? threads.map((row) => ({ ...row, childName: null, accountName: null, accountEmail: null }))
    : await hydrateConversationIdentities(threads)
  return {
    total: null,
    capped: response.body.threads.length >= CAIXA_SOURCE_LIMIT,
    items: hydrated.map(
      (row): CaixaSourceItem => ({
        key: `recados:conversa:${row.id}`,
        queue: 'recados',
        origin: 'recado',
        title: row.title ?? row.courseTitle ?? 'Recado',
        who: row.childName ?? row.accountName ?? row.displayName ?? null,
        audience: row.audience,
        openedAt: row.lastMessageAt,
        href: `/admin/professor/recados?abrir=${enc(row.id)}`,
        accountId: row.subject.kind === 'adult_account' ? row.subject.accountId : null,
      }),
    ),
  }
}

/**
 * Dúvidas das aulas (Lote 10): uma linha por aula com perguntas ainda sem grupo, que leva à
 * triagem. A resposta a cada pergunta continua em Recados.
 */
async function lessonQuestions(request: CaixaRequest) {
  const response = await listLessonQuestionLessons(request.audience)
  if (!ok(response)) return null
  const lessons = (response.body as { lessons: LessonQuestionLesson[] }).lessons.filter(
    (lesson) => lesson.open > 0,
  )
  return {
    total: lessons.length,
    capped: lessons.length > CAIXA_SOURCE_LIMIT,
    items: lessons.slice(0, CAIXA_SOURCE_LIMIT).map(
      (lesson): CaixaSourceItem => ({
        key: `duvidas:aula:${lesson.lessonId}`,
        queue: 'duvidas',
        origin: 'duvida',
        title: `${lesson.lessonTitle}: ${lesson.open} ${lesson.open === 1 ? 'dúvida sem grupo' : 'dúvidas sem grupo'}`,
        who: lesson.courseTitle,
        audience: lesson.audience,
        openedAt: lesson.oldestOpenAt ?? request.now.toISOString(),
        href: `/admin/duvidas?aula=${enc(lesson.lessonId)}`,
      }),
    ),
  }
}

type TicketPage = CursorPage<TicketView>

async function tickets(
  request: CaixaRequest,
  protection: 'standard' | 'protected',
): Promise<SourceData | null> {
  const pages = await Promise.all(
    (['new', 'open'] as const).map((status) =>
      gatewayFetch<TicketPage>('/helpdesk/tickets', {
        query: {
          status,
          // Só o que espera uma pessoa: chamado com a assistente ainda não é trabalho da equipe.
          handlingMode: 'human',
          limit: CAIXA_SOURCE_LIMIT,
          ...(protection === 'protected' ? { protection: 'protected' } : {}),
        },
      }),
    ),
  )
  if (pages.some((page) => !ok(page) || !Array.isArray(page.body?.items))) return null
  const rows = pages
    .flatMap((page) => page.body?.items ?? [])
    .filter((ticket) => ticket.protection === protection)
  const queue = protection === 'protected' ? 'protegidos' : 'ajuda'
  return {
    // Para a administração, os protegidos chegam misturados à fila comum: o total da página não
    // separa os dois tipos, então a contagem é a da lista já filtrada (com "+" se veio cheia).
    total: null,
    capped: pages.some((page) => (page.body?.items.length ?? 0) >= CAIXA_SOURCE_LIMIT),
    items: rows.map(
      (ticket): CaixaSourceItem => ({
        key: `${queue}:chamado:${ticket.id}`,
        queue,
        origin: protection === 'protected' ? 'protegido' : 'atendimento',
        // Caso protegido não mostra o assunto na lista: só a finalidade.
        title:
          protection === 'protected'
            ? ticket.purpose === 'privacy'
              ? 'Pedido de privacidade'
              : 'Relato de segurança'
            : ticket.subject,
        who: protection === 'protected' ? null : (ticket.requesterName ?? ticket.requesterEmail),
        audience: null,
        openedAt: ticket.lastInboundAt ?? ticket.firstMessageAt,
        sourceDeadline: ticket.sla?.deadlineAt ?? null,
        email: protection === 'protected' ? null : ticket.requesterEmail,
        href: request.helpdeskAppUrl
          ? `${request.helpdeskAppUrl}/tickets/${enc(ticket.id)}`
          : '/admin/atendimento',
        external: Boolean(request.helpdeskAppUrl),
      }),
    ),
  }
}

async function approvals(request: CaixaRequest) {
  const response = await listPending({
    audience: request.audience ?? undefined,
    limit: CAIXA_SOURCE_LIMIT,
  })
  if (!ok(response) || !Array.isArray(response.body?.items)) return null
  return {
    total: response.body.total,
    items: response.body.items.map(
      (row): CaixaSourceItem => ({
        key: `comunidade:aprovar:${row.type}:${row.id}`,
        queue: 'comunidade',
        origin: 'aprovacao',
        title: row.title ?? 'Publicação para aprovar',
        who: row.authorDisplayName,
        audience: request.audience,
        openedAt: row.createdAt,
        href: '/admin/comunidade/moderacao?aba=aprovar',
        accountId: row.authorAccountId,
      }),
    ),
  }
}

async function appeals(request: CaixaRequest) {
  const response = await listAppeals({
    audience: request.audience ?? undefined,
    status: 'open',
    limit: CAIXA_SOURCE_LIMIT,
  })
  if (!ok(response) || !Array.isArray(response.body?.items)) return null
  return {
    total: response.body.total,
    items: response.body.items.map(
      (row): CaixaSourceItem => ({
        key: `comunidade:recurso:${row.id}`,
        queue: 'comunidade',
        origin: 'recurso',
        title: 'Pedido de revisão de uma moderação',
        who: row.authorDisplayName,
        audience: row.audience,
        openedAt: row.createdAt,
        href: '/admin/comunidade/moderacao?aba=recursos',
        accountId: row.authorAccountId,
      }),
    ),
  }
}

const Queues = z.object({ queues: z.array(teamQueueViewSchema) })
const Absences = z.object({ absences: z.array(teamAbsenceViewSchema) })
const Members = z.object({ members: z.array(teamMemberViewSchema) })

async function teamConfig(): Promise<{
  queues: TeamQueueView[]
  absences: TeamAbsenceView[]
  inactive: ReadonlySet<string>
  partial: boolean
}> {
  const [queues, absences, members] = await Promise.all([
    gatewayFetch('/helpdesk/team/queues').catch(() => null),
    gatewayFetch('/helpdesk/team/absences').catch(() => null),
    gatewayFetch('/helpdesk/team/members').catch(() => null),
  ])
  const parsedQueues = queues && ok(queues) ? Queues.safeParse(queues.body) : null
  const parsedAbsences = absences && ok(absences) ? Absences.safeParse(absences.body) : null
  const parsedMembers = members && ok(members) ? Members.safeParse(members.body) : null
  return {
    queues: withDefaultQueues(parsedQueues?.success ? parsedQueues.data.queues : []),
    absences: parsedAbsences?.success ? parsedAbsences.data.absences : [],
    // Quem saiu do cadastro não recebe item (cai no substituto ou fica sem dono).
    inactive: new Set(
      parsedMembers?.success
        ? parsedMembers.data.members.filter((member) => !member.active).map((m) => m.userId)
        : [],
    ),
    partial: !parsedQueues?.success || !parsedAbsences?.success || !parsedMembers?.success,
  }
}

/** O Helpdesk resolve a autorização atual POR CASO; uma falha não volta ao dono cru da fila. */
async function ownersFor(items: readonly CaixaSourceItem[]) {
  const unique = [...new Map(items.map((item) => [item.key, item])).values()],
    owners = new Map<string, ResolvedTeamOwner>(),
    hidden = new Set<string>()
  let partial = false
  const chunks: CaixaSourceItem[][] = []
  for (let start = 0; start < unique.length; start += MAX_TEAM_ASSIGNMENT_LOOKUP)
    chunks.push(unique.slice(start, start + MAX_TEAM_ASSIGNMENT_LOOKUP))
  await Promise.all(
    chunks.map(async (chunk) => {
      const response = await resolveTeamOwners(
        chunk.map((item) => ({ itemKey: item.key, openedAt: item.openedAt })),
      ).catch(() => null)
      const parsed =
        response && ok(response) ? TeamOwnerResolutionsSchema.safeParse(response.body) : null
      if (
        !parsed?.success ||
        parsed.data.owners.length !== chunk.length ||
        new Set(parsed.data.owners.map((entry) => entry.itemKey)).size !== chunk.length ||
        parsed.data.owners.some((entry) => !chunk.some((item) => item.key === entry.itemKey))
      ) {
        partial = true
        return
      }
      for (const entry of parsed.data.owners)
        if (entry.state === 'hidden') hidden.add(entry.itemKey)
        else owners.set(entry.itemKey, entry.owner)
    }),
  )
  return { owners, hidden, partial }
}

async function helpSummary(): Promise<CaixaResponse['help']> {
  const response = await gatewayFetch('/members/admin/help-routing/summary').catch(() => null)
  if (!response || !ok(response)) return null
  const parsed = HelpQueueSummarySchema.safeParse(response.body)
  return parsed.success
    ? {
        awaitingTeam: parsed.data.awaitingTeam.count,
        oldestAt: parsed.data.awaitingTeam.oldestAt,
      }
    : null
}

/**
 * Busca as fontes da Caixa em paralelo. Cada fonte é independente: a que não responde aparece
 * como "não carregou" (nunca como fila vazia), e as outras seguem. A fila de casos protegidos só
 * é lida para a administração (o gateway e o Helpdesk conferem de novo).
 */
export async function loadCaixa(request: CaixaRequest): Promise<CaixaResponse> {
  if (request.teachingOnly) {
    const sources = [
      await source('duvidas', 'Dúvidas das aulas', 'duvidas', () => lessonQuestions(request)),
    ]
    // Prazo padrão de cada fila (a configuração da equipe não é lida pelo professor).
    const view = buildCaixa({
      sources,
      queues: withDefaultQueues([]),
      absences: [],
      assignments: [],
      now: request.now,
      requireQualifiedOwners: true,
    })
    return {
      ...view,
      queues: view.queues.filter((queue) => queue.key === 'duvidas'),
      help: null,
      teamConfigPartial: false,
    }
  }
  const sourceWork: Promise<CaixaSourceResult>[] = [
    source('estudio', 'Projetos do Estúdio', 'projetos', () => studioSubmissions(request)),
    source('maestrias', 'Maestrias', 'projetos', () => masteries(request)),
    source('lenda', 'Projetos da Lenda', 'projetos', () => legendReviews(request)),
    source('recados', 'Recados', 'recados', () => messages(request)),
    source('duvidas', 'Dúvidas das aulas', 'duvidas', () => lessonQuestions(request)),
    source('atendimento', 'Atendimento', 'ajuda', () => tickets(request, 'standard')),
    source('aprovacoes', 'Para aprovar', 'comunidade', () => approvals(request)),
    source('recursos', 'Pedidos de revisão', 'comunidade', () => appeals(request)),
  ]
  if (request.canReadProtected)
    sourceWork.push(
      source('protegidos', 'Casos protegidos', 'protegidos', () => tickets(request, 'protected')),
    )
  const [sources, config, help] = await Promise.all([
    Promise.all(sourceWork),
    teamConfig(),
    helpSummary(),
  ])
  const lookup = request.countOnly
    ? { owners: new Map<string, ResolvedTeamOwner>(), hidden: new Set<string>(), partial: false }
    : await ownersFor(sources.flatMap((entry) => entry.items))
  const qualifiedSources = sources.map((source) => {
    if (source.queue === 'protegidos' && lookup.partial)
      return { ...source, state: 'error' as const, items: [], total: null }
    return {
      ...source,
      items: source.items.filter((item) => !lookup.hidden.has(item.key)),
      ...(lookup.hidden.size && source.queue === 'protegidos' ? { total: null } : {}),
    }
  })
  const view = buildCaixa({
    sources: qualifiedSources,
    queues: config.queues,
    absences: config.absences,
    assignments: [],
    qualifiedOwners: lookup.owners,
    requireQualifiedOwners: true,
    now: request.now,
    inactive: config.inactive,
  })
  return { ...view, help, teamConfigPartial: config.partial || lookup.partial }
}
