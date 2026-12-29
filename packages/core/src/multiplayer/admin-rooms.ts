import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { StaffHostingRightsSchema } from './hosting-rights'
import { MULTIPLAYER_ENGINE_LANGUAGES } from './types'

/**
 * As visões do Admin sobre as salas de jogo (MP-48, Conteúdo › Multiplayer; pranchas Admin-Salas,
 * Admin-Denuncias e Admin-Uso). O serviço de salas só tem ids: os nomes reais (a equipe vê os
 * nomes; a criança da sala vê só apelidos) quem põe é o BFF do Admin, pelo Auth.
 *
 * - Ler é da equipe (`TEAM_ROLES`); encerrar e decidir uma denúncia pedem a moderação
 *   (`TEAM_ADMIN_ROLES`), na borda e de novo no serviço.
 * - Encerrar e decidir pedem um motivo, que o serviço guarda com quem decidiu e quando; a borda
 *   registra a ação na Auditoria do Admin.
 * - Uso: números do próprio serviço de salas, sem dado de criança.
 */

export const ADMIN_ROOMS_PAGE_MAX = 100
export const ADMIN_REPORTS_PAGE_MAX = 50
export const ADMIN_DECISION_REASON_MIN = 3
export const ADMIN_DECISION_REASON_MAX = 500

const ENGINE_IDS = Object.keys(MULTIPLAYER_ENGINE_LANGUAGES) as [
  keyof typeof MULTIPLAYER_ENGINE_LANGUAGES,
  ...(keyof typeof MULTIPLAYER_ENGINE_LANGUAGES)[],
]
export const AdminEngineIdSchema = z.enum(ENGINE_IDS)
const InstantSchema = z.iso.datetime({ offset: true })
const ProjectIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)
/** Os 8 primeiros caracteres do id da sala: o "código" que a equipe lê e busca. */
export const AdminRoomCodeSchema = z.string().regex(/^[0-9a-f]{8}$/)
/** Um pedaço do começo do código, para a busca (1 a 8 caracteres hexadecimais). */
export const AdminRoomCodePrefixSchema = z.string().regex(/^[0-9a-f]{1,8}$/)
const CursorSchema = z.string().regex(/^[A-Za-z0-9_-]{1,200}$/)
/** O nome do jogo como a sala guardou (o do projeto conferido na criação); `null` sem nome. */
const TitleSchema = z.string().min(1).max(60).nullable()
/** Quantas pessoas (contas e perfis achados pelo nome no Auth) uma busca leva ao serviço. */
export const ADMIN_SEARCH_PEOPLE_MAX = 200
/** Quantas contas de teste o Uso tira de uma vez (a mesma régua dos indicadores). */
export const ADMIN_USAGE_EXCLUSIONS_MAX = 200
const uuidList = (max: number) =>
  z
    .string()
    .max(max * 37)
    .transform((raw) => raw.split(',').filter(Boolean))
    .pipe(
      z
        .array(IdentityUuidSchema.transform((id) => id.toLowerCase()))
        .min(1)
        .max(max),
    )
/**
 * A busca da lista: o começo do código da sala, um pedaço do nome do jogo e as pessoas (contas e
 * perfis) que o BFF achou pelo nome no Auth. O que vier vale em OU: basta casar um.
 */
const SearchShape = {
  code: AdminRoomCodePrefixSchema.optional(),
  title: z.string().trim().min(1).max(60).optional(),
  people: uuidList(ADMIN_SEARCH_PEOPLE_MAX).optional(),
}

/** Esperando gente (reservada ou no saguão), jogando, ou voltando de uma queda do servidor. */
export const ADMIN_ROOM_STATES = ['waiting', 'playing', 'recovering'] as const
export type AdminRoomState = (typeof ADMIN_ROOM_STATES)[number]
/** O estado de uma linha da lista: os de uma sala aberta, ou encerrada (MP-48, 28/12). */
export type AdminRoomRowState = AdminRoomState | 'closed'

/**
 * MP-48 (28/12/2026): de onde vem o jogo da sala (`rooms.origin_kind`): a publicação do Mural, o
 * projeto salvo, ou o rascunho da aula no tablet da escola.
 */
export const ADMIN_ROOM_ORIGINS = ['publication', 'saved-project', 'school-lesson-draft'] as const
export type AdminRoomOrigin = (typeof ADMIN_ROOM_ORIGINS)[number]
/**
 * O código que o serviço gravou no fim da sala (`rooms.close_reason`, a guarda do banco). A tela
 * escreve a causa em português pelo código (`./room-close-reasons`); código que ela não conhece
 * aparece como "outro motivo", nunca inventado.
 */
export const AdminCloseReasonCodeSchema = z.string().regex(/^[a-z][a-z0-9.-]{0,95}$/)
/** Até quantos dias para trás a lista das salas encerradas olha. */
export const ADMIN_CLOSED_ROOMS_DAYS = 30

const AuthorSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  accountId: IdentityUuidSchema,
  audience: z.enum(['kids', 'adult']),
})

export const AdminRoomSchema = z.strictObject({
  roomId: IdentityUuidSchema,
  code: AdminRoomCodeSchema,
  engineId: AdminEngineIdSchema,
  projectId: ProjectIdSchema.nullable(),
  title: TitleSchema,
  author: AuthorSchema,
  hostProfileId: IdentityUuidSchema,
  players: z.number().int().min(0).max(4),
  capacity: z.literal(4),
  state: z.enum([...ADMIN_ROOM_STATES, 'closed']),
  openedAt: InstantSchema,
  openReports: z.number().int().min(0),
  /** MP-48 (28/12): a origem do jogo; na publicação, o post do Mural e a revisão publicada. */
  origin: z.strictObject({
    kind: z.enum(ADMIN_ROOM_ORIGINS),
    publicationId: IdentityUuidSchema.nullable(),
    revision: z.string().min(1).max(160),
  }),
  /** Na sala encerrada: quando e o código gravado do fim. Na aberta, os dois `null`. */
  closedAt: InstantSchema.nullable(),
  closeReason: AdminCloseReasonCodeSchema.nullable(),
})
export type AdminRoom = z.infer<typeof AdminRoomSchema>

export const AdminRoomsPageSchema = z.strictObject({
  rooms: z.array(AdminRoomSchema).max(ADMIN_ROOMS_PAGE_MAX),
  /** Quantas salas abertas existem agora, com os filtros. */
  total: z.number().int().min(0),
  nextCursor: CursorSchema.nullable(),
})
export type AdminRoomsPage = z.infer<typeof AdminRoomsPageSchema>

export const AdminRoomsQuerySchema = z
  .strictObject({
    /**
     * MP-48 (28/12): as abertas agora (padrão) ou as encerradas nos últimos
     * `ADMIN_CLOSED_ROOMS_DAYS` dias, da mais recente para a mais antiga.
     */
    status: z.enum(['open', 'closed']).default('open'),
    state: z.enum(['all', ...ADMIN_ROOM_STATES]).default('all'),
    engine: z.enum(['all', ...ENGINE_IDS]).default('all'),
    /** MP-48 (28/12): só as salas de uma origem (a fila das publicações usa `publication`). */
    origin: z.enum(['all', ...ADMIN_ROOM_ORIGINS]).default('all'),
    ...SearchShape,
    cursor: CursorSchema.optional(),
    limit: z.coerce.number().int().min(1).max(ADMIN_ROOMS_PAGE_MAX).default(50),
  })
  .refine((query) => query.status === 'open' || query.state === 'all', {
    message: 'O estado de uma sala aberta não filtra as encerradas.',
    path: ['state'],
  })
export type AdminRoomsQuery = z.infer<typeof AdminRoomsQuerySchema>

/**
 * MP-48 (28/12/2026): o direito de quem abriu a sala, só leitura (`GET /v1/admin/rooms/:id/rights`).
 *
 * - `recorded`: o que a sala gravou ao abrir e a cada reconferência (o fim do direito, a próxima
 *   reconferência, a versão da regra e a época dos direitos), com a origem do jogo;
 * - `current`: o direito que o Members resolve AGORA para quem abriu (a mesma resposta do cartão
 *   da criança no Família: fonte, prazo e carências). `null` quando o Members não respondeu, ou
 *   quando a sala não depende do autor: a sala da turma (o direito é da escola) e a prévia da
 *   equipe (`currentSkipped` diz qual).
 */
export const AdminRoomRightsSchema = z.strictObject({
  roomId: IdentityUuidSchema,
  code: AdminRoomCodeSchema,
  author: AuthorSchema,
  open: z.boolean(),
  recorded: z.strictObject({
    accessEnd: InstantSchema.nullable(),
    recheckAt: InstantSchema.nullable(),
    policyVersion: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
    rightsEpoch: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
    origin: z.enum(ADMIN_ROOM_ORIGINS),
    /** Na publicação: onde o post está (Mural público, da família ou da instituição). */
    space: z.enum(['public', 'family', 'institution']).nullable(),
    /** A sala da turma (Multiplayer na escola). */
    school: z.boolean(),
  }),
  current: StaffHostingRightsSchema.nullable(),
  currentSkipped: z.enum(['school', 'team-preview']).nullable(),
})
export type AdminRoomRights = z.infer<typeof AdminRoomRightsSchema>

/**
 * MP-48 (28/12/2026): o estado de revisão das publicações do Mural, lido no Hub pela equipe
 * (`GET /hub/admin/showcase-plays?playIds=<ids>`), para a fila das salas de jogos publicados. Um
 * `playId` pode ter mais de um post (publicado de novo): vêm todos, com a data.
 */
export const HUB_ADMIN_SHOWCASE_PLAYS_PATH = '/hub/admin/showcase-plays'
export const ADMIN_SHOWCASE_PLAYS_MAX = 100
export const ADMIN_SHOWCASE_STATUSES = [
  'pending',
  'visible',
  'hidden',
  'deleted',
  'rejected',
] as const
export const AdminShowcasePlaysQuerySchema = z.strictObject({
  playIds: uuidList(ADMIN_SHOWCASE_PLAYS_MAX),
})
export const AdminShowcasePlaySchema = z.strictObject({
  playId: IdentityUuidSchema,
  threadId: IdentityUuidSchema,
  status: z.enum(ADMIN_SHOWCASE_STATUSES),
  audience: z.enum(['kids', 'adult']),
  createdAt: InstantSchema,
})
export type AdminShowcasePlay = z.infer<typeof AdminShowcasePlaySchema>
export const AdminShowcasePlaysSchema = z.strictObject({
  plays: z.array(AdminShowcasePlaySchema).max(ADMIN_SHOWCASE_PLAYS_MAX * 4),
})
export type AdminShowcasePlays = z.infer<typeof AdminShowcasePlaysSchema>

export const AdminDecisionReasonSchema = z
  .string()
  .trim()
  .min(ADMIN_DECISION_REASON_MIN)
  .max(ADMIN_DECISION_REASON_MAX)

export const AdminRoomCloseInputSchema = z.strictObject({ reason: AdminDecisionReasonSchema })
/**
 * Aprovar e retirar um post do Mural pela fila: o motivo vai ao Hub (o recado da moderação) e a
 * ação, à Auditoria. `operationId` (o mesmo a cada nova tentativa da mesma decisão) deixa o Hub
 * responder a gravada em vez de decidir duas vezes.
 */
export const AdminPublicationActionInputSchema = z.strictObject({
  reason: AdminDecisionReasonSchema,
  operationId: IdentityUuidSchema.optional(),
})
export type AdminPublicationActionInput = z.infer<typeof AdminPublicationActionInputSchema>
export type AdminRoomCloseInput = z.infer<typeof AdminRoomCloseInputSchema>
/** `alreadyClosed`: a sala já tinha fechado; nada mudou e o motivo não foi gravado. */
export const AdminRoomCloseResultSchema = z.strictObject({
  closed: z.literal(true),
  alreadyClosed: z.boolean(),
})

export const ADMIN_REPORT_REASONS = ['unsafe-content', 'unexpected-player', 'other'] as const
export const ADMIN_REPORT_DECISIONS = ['close-room', 'resolve'] as const
export type AdminReportDecisionKind = (typeof ADMIN_REPORT_DECISIONS)[number]

/** Como a pessoa entrou na sala (do pedido aprovado). */
export const ADMIN_ROOM_ENTRY = [
  'host',
  'same_family',
  'guardian',
  'trusted_link',
  'other',
] as const

export const AdminRoomParticipantSchema = z.strictObject({
  slot: z.number().int().min(1).max(4),
  profileId: IdentityUuidSchema,
  /** A conta (a do responsável, na criança); `null` quando a sala não gravou. */
  accountId: IdentityUuidSchema.nullable(),
  audience: z.enum(['kids', 'adult', 'guest']).nullable(),
  /** O rótulo que a sala mostrou (apelido de outra família); a equipe vê também o nome real. */
  label: z.string().min(1).max(60).nullable(),
  author: z.boolean(),
  host: z.boolean(),
  /** Ainda está na sala agora. */
  present: z.boolean(),
  entry: z.strictObject({
    via: z.enum(ADMIN_ROOM_ENTRY),
    /** Quem aprovou a entrada de outra família (o responsável daquela criança). */
    guardianAccountId: IdentityUuidSchema.nullable(),
  }),
})
export type AdminRoomParticipant = z.infer<typeof AdminRoomParticipantSchema>

export const AdminReportSchema = z.strictObject({
  id: IdentityUuidSchema,
  reason: z.enum(ADMIN_REPORT_REASONS),
  status: z.enum(['open', 'closed']),
  createdAt: InstantSchema,
  closedAt: InstantSchema.nullable(),
  decision: z
    .strictObject({
      kind: z.enum(ADMIN_REPORT_DECISIONS),
      reason: AdminDecisionReasonSchema,
      decidedAt: InstantSchema,
      decidedByAccountId: IdentityUuidSchema,
    })
    .nullable(),
  /** `null`: quem denunciou foi anonimizado (conta removida). */
  reporter: z
    .strictObject({
      profileId: IdentityUuidSchema,
      slot: z.number().int().min(1).max(4).nullable(),
    })
    .nullable(),
  /** `null`: a sala já saiu do registro. */
  room: z
    .strictObject({
      roomId: IdentityUuidSchema,
      code: AdminRoomCodeSchema,
      engineId: AdminEngineIdSchema,
      projectId: ProjectIdSchema.nullable(),
      title: TitleSchema,
      author: AuthorSchema,
      open: z.boolean(),
      state: z.enum(ADMIN_ROOM_STATES).nullable(),
      openedAt: InstantSchema,
      closedAt: InstantSchema.nullable(),
      participants: z.array(AdminRoomParticipantSchema).max(32),
    })
    .nullable(),
})
export type AdminReport = z.infer<typeof AdminReportSchema>

export const AdminReportsPageSchema = z.strictObject({
  reports: z.array(AdminReportSchema).max(ADMIN_REPORTS_PAGE_MAX),
  /** As denúncias abertas agora (o número da aba e do menu). */
  openCount: z.number().int().min(0),
  nextCursor: CursorSchema.nullable(),
})
export type AdminReportsPage = z.infer<typeof AdminReportsPageSchema>

export const AdminReportsQuerySchema = z.strictObject({
  status: z.enum(['open', 'closed', 'all']).default('open'),
  reason: z.enum(['all', ...ADMIN_REPORT_REASONS]).default('all'),
  ...SearchShape,
  cursor: CursorSchema.optional(),
  limit: z.coerce.number().int().min(1).max(ADMIN_REPORTS_PAGE_MAX).default(20),
})
export type AdminReportsQuery = z.infer<typeof AdminReportsQuerySchema>

export const AdminReportDecisionInputSchema = z.strictObject({
  decision: z.enum(ADMIN_REPORT_DECISIONS),
  reason: AdminDecisionReasonSchema,
})
export type AdminReportDecisionInput = z.infer<typeof AdminReportDecisionInputSchema>
/** `alreadyDecided`: outra pessoa decidiu antes; vale a decisão gravada. */
export const AdminReportDecisionResultSchema = z.strictObject({
  report: AdminReportSchema,
  alreadyDecided: z.boolean(),
})

/** O Uso sem as contas de teste (a lista que o Admin já usa nos indicadores). */
export const AdminUsageQuerySchema = z.strictObject({
  excludeAccountIds: uuidList(ADMIN_USAGE_EXCLUSIONS_MAX).optional(),
})
export type AdminUsageQuery = z.infer<typeof AdminUsageQuerySchema>

export const AdminUsageSchema = z.strictObject({
  openRooms: z.number().int().min(0),
  playersNow: z.number().int().min(0),
  /** O teto de salas abertas ao mesmo tempo por perfil (os lugares de autor). */
  maxRoomsPerProfile: z.literal(3),
  /** Horas de sala no dia civil de São Paulo (soma do tempo aberto de cada sala). */
  roomHoursToday: z.number().min(0),
  roomHoursYesterday: z.number().min(0),
  /** O maior número de salas abertas ao mesmo tempo hoje, e quando. */
  peakToday: z.strictObject({ rooms: z.number().int().min(0), at: InstantSchema }).nullable(),
  /** Horas de sala por motor nos últimos 7 dias, da maior para a menor. */
  hoursByEngine: z.array(
    z.strictObject({ engineId: AdminEngineIdSchema, hours: z.number().min(0) }),
  ),
  generatedAt: InstantSchema,
  /** Quantas contas de teste ficaram fora dos números. */
  excludedAccounts: z.number().int().min(0),
})
export type AdminUsage = z.infer<typeof AdminUsageSchema>

/**
 * MP-54: a capacidade global do serviço de salas e o custo medido, para o Admin (Conteúdo ›
 * Multiplayer › Uso e Negócio › Custos de uso). Capacidade é física: conta TODAS as salas abertas,
 * inclusive as das contas de teste (elas ocupam o mesmo servidor).
 *
 * - `CAPACITY_REFUSAL_CAUSES`: por que uma sala NOVA foi recusada (as abertas nunca saem por isso).
 * - `CAPACITY_LEVELS`: o alerta de consumo e a ação de quem opera: abaixo de 70% nada; a partir de
 *   70% investigar; de 85% limitar novas salas; de 95% ampliar a capacidade aprovada.
 */
export const CAPACITY_REFUSAL_CAUSES = [
  'global-rooms',
  'node-rooms',
  'node-memory',
  'node-draining',
] as const
export type CapacityRefusalCause = (typeof CAPACITY_REFUSAL_CAUSES)[number]
export const CAPACITY_LEVELS = ['normal', 'investigate', 'limit', 'expand'] as const
export type CapacityLevel = (typeof CAPACITY_LEVELS)[number]
/** Os limiares dos alertas (fração do total), na ordem de `CAPACITY_LEVELS` a partir do segundo. */
export const CAPACITY_ALERT_THRESHOLDS = [0.7, 0.85, 0.95] as const

/** O nível de alerta de um consumo (fração da capacidade ou do orçamento). */
export function capacityLevelOf(fraction: number): CapacityLevel {
  if (!(fraction >= CAPACITY_ALERT_THRESHOLDS[0])) return 'normal'
  if (fraction < CAPACITY_ALERT_THRESHOLDS[1]) return 'investigate'
  if (fraction < CAPACITY_ALERT_THRESHOLDS[2]) return 'limit'
  return 'expand'
}

export const COST_COMPONENTS = ['cpu', 'memory', 'egress', 'journal', 'logs'] as const
export type CostComponent = (typeof COST_COMPONENTS)[number]

const NonNegative = z.number().min(0)
const Count = z.number().int().min(0)

export const AdminCapacitySchema = z.strictObject({
  /** Quantas salas podem estar abertas ao mesmo tempo, no total (a capacidade ativa). */
  activeRooms: z.number().int().min(1),
  /** `certified`: 70% da carga certificada na MP-58; `provisional`: sem certificado ainda. */
  basis: z.enum(['certified', 'provisional']),
  certifiedRooms: z.number().int().min(1).nullable(),
  /** As salas que ocupam capacidade agora (todas as contas). */
  openRooms: Count,
  utilization: NonNegative,
  level: z.enum(CAPACITY_LEVELS),
  /** Os nós de pé (o registro); `nodesKnown` falso quando o registro não respondeu. */
  nodes: z
    .array(
      z.strictObject({
        code: z.string().regex(/^[0-9a-f]{8}$/),
        state: z.enum(['ready', 'draining']),
        rooms: Count,
        slots: Count,
        self: z.boolean(),
      }),
    )
    .max(64),
  nodesKnown: z.boolean(),
  /** Salas novas recusadas nas últimas 24 horas, por causa (só as causas com alguma recusa). */
  refusalsLast24h: z
    .array(
      z.strictObject({ cause: z.enum(CAPACITY_REFUSAL_CAUSES), count: z.number().int().min(1) }),
    )
    .max(CAPACITY_REFUSAL_CAUSES.length),
  cost: z.strictObject({
    /** O mês civil de São Paulo (`2026-12`). */
    month: z.string().regex(/^\d{4}-\d{2}$/),
    /** Desde quando há medição neste mês (o começo do mês, ou a primeira hora medida). */
    since: InstantSchema.nullable(),
    measured: z.strictObject({
      cpuSeconds: NonNegative,
      memoryGbSeconds: NonNegative,
      egressBytes: NonNegative,
      journalBytes: NonNegative,
      journalWrites: NonNegative,
      logBytes: NonNegative,
    }),
    roomHours: NonNegative,
    components: z
      .array(
        z.strictObject({
          component: z.enum(COST_COMPONENTS),
          usd: NonNegative,
          brl: NonNegative,
        }),
      )
      .max(COST_COMPONENTS.length),
    totalBrl: NonNegative,
    /** O total do mês no ritmo medido até agora (`null` sem medição). */
    projectedMonthBrl: NonNegative.nullable(),
    budgetBrl: z.number().positive().nullable(),
    budgetUse: NonNegative.nullable(),
    budgetLevel: z.enum(CAPACITY_LEVELS).nullable(),
    tariffs: z.strictObject({
      checkedOn: z.iso.date(),
      usdBrl: z.number().positive(),
      sources: z.array(z.url()).min(1).max(8),
    }),
  }),
  generatedAt: InstantSchema,
})
export type AdminCapacity = z.infer<typeof AdminCapacitySchema>
