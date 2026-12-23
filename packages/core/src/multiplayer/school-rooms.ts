import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { SCHOOL_BADGE_NICKNAME_MAX } from '../institutions/school-access'

/**
 * Multiplayer na escola: a sala da turma (proposta aprovada em 23/12/2026,
 * `docs/propostas/multiplayer-escola-2026-12-23/`). Contrato aprovado pela dona do produto com três
 * partes, e só elas:
 *
 * 1. **A regra de entrada.** Na escola, o aluno (a sessão do crachá no tablet) joga só com colegas da
 *    MESMA escola e da MESMA turma (`schoolRoomAdmits`). Sala da família nunca recebe aluno da
 *    escola, e sala da turma nunca recebe ninguém de fora dela. Quem resolve a turma de agora do
 *    aluno é o serviço das escolas (a matrícula ATIVA, a turma com o combinado "Os alunos jogam
 *    juntos online" ligado e a sessão do crachá ainda aberta), pela pergunta
 *    `SCHOOL_ROOM_STANDING_PATH`.
 * 2. **A lista das salas para a equipe, por papel.** O professor vê as turmas em que dá aula; a
 *    coordenação, a escola inteira; a gestão só o resumo da Visão da unidade, sem agir
 *    (`schoolRoomStaffMayAct`, `SCHOOL_ROOM_OVERVIEW_ROLES`).
 * 3. **Encerrar a sala e tirar o aluno**, sempre com motivo (`SchoolRoomActionReasonSchema`: três
 *    opções; "Outro motivo" pede um texto de até 200 caracteres) e com o registro de quem fez, o
 *    papel, a turma, a sala e a hora (`SchoolRoomLogEntrySchema`). O aluno nunca vê o motivo nem
 *    quem fez (`SchoolRoomOutcomeSchema` só diz que foi a escola).
 *
 * Os limites são os da família (3 salas por aluno, 4 pessoas por sala; moram no banco do serviço de
 * salas). A sala fecha quando acaba o tempo do tablet: o prazo da sessão do crachá
 * (`sessionEndsAt`) entra no prazo do lugar, e a sessão encerrada tira o aluno na reconferência.
 *
 * Contrato estrutural: a forma não prova nada. Quem confere a matrícula e o combinado é o serviço
 * das escolas; quem confere a sessão é o Auth; quem aplica a regra na sala é o serviço de salas.
 */

// ── A regra de entrada ──────────────────────────────────────────────────────────────────────

/** A escola e a turma de uma sala da escola, ou de um aluno agora. */
export const SchoolRoomScopeSchema = z.strictObject({
  institutionId: IdentityUuidSchema,
  classId: IdentityUuidSchema,
})
export type SchoolRoomScope = z.infer<typeof SchoolRoomScopeSchema>

/**
 * A regra de entrada aprovada: `room` é a turma da sala (`null` na sala da família) e `person` a
 * turma de agora de quem quer entrar (`null` quem não está na sessão do crachá). Entra só quem é do
 * mesmo lado e, na escola, da mesma escola e da mesma turma.
 */
export function schoolRoomAdmits(
  room: SchoolRoomScope | null,
  person: SchoolRoomScope | null,
): boolean {
  if (room === null || person === null) return room === null && person === null
  return (
    room.institutionId.toLowerCase() === person.institutionId.toLowerCase() &&
    room.classId.toLowerCase() === person.classId.toLowerCase()
  )
}

/**
 * A pergunta do serviço de salas ao serviço das escolas (rota privada, sem a borda), a cada
 * abertura, pedido, lugar e reconferência de um aluno da escola. O token é o par próprio dos dois
 * serviços (`SCHOOL_ROOMS_TOKEN_HEADER`), nunca o interno entre os nós.
 */
export const SCHOOL_ROOM_STANDING_PATH = '/institutions/internal/multiplayer/school-standing'
export const SCHOOL_ROOMS_TOKEN_HEADER = 'x-multiplayer-school-token'

export const SchoolRoomStandingRequestSchema = z.strictObject({
  institutionId: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  /** A sessão do crachá (`x-auth-kids-session-id`); o Auth diz se ainda está aberta. */
  sessionId: IdentityUuidSchema,
})
export type SchoolRoomStandingRequest = z.infer<typeof SchoolRoomStandingRequestSchema>

/** Por que o aluno não joga agora (só o serviço de salas lê; o aluno vê a frase da tela). */
export const SCHOOL_ROOM_STANDING_REFUSALS = [
  /** Sem matrícula ATIVA numa turma vigente desta escola. */
  'not_enrolled',
  /** O combinado "Os alunos jogam juntos online" da turma está desligado. */
  'switched_off',
  /** A sessão do crachá acabou (saiu, ficou parada, passou do tempo do tablet). */
  'session_ended',
] as const
export type SchoolRoomStandingRefusal = (typeof SCHOOL_ROOM_STANDING_REFUSALS)[number]

const InstantSchema = z.iso.datetime({ offset: true })
const ClassNameSchema = z.string().min(1).max(80)
/** O apelido do crachá ("Bruno T."), o único nome que os colegas veem. */
const BadgeLabelSchema = z.string().min(1).max(SCHOOL_BADGE_NICKNAME_MAX)

export const SchoolRoomStandingSchema = z.discriminatedUnion('allowed', [
  z.strictObject({
    allowed: z.literal(true),
    classId: IdentityUuidSchema,
    className: ClassNameSchema,
    label: BadgeLabelSchema,
    /** O fim do tempo do tablet (o teto da sessão do crachá): o lugar não passa dele. */
    sessionEndsAt: InstantSchema,
  }),
  z.strictObject({
    allowed: z.literal(false),
    reason: z.enum(SCHOOL_ROOM_STANDING_REFUSALS),
  }),
])
export type SchoolRoomStanding = z.infer<typeof SchoolRoomStandingSchema>

/**
 * A sessão do crachá vista pelo Auth (o serviço das escolas pergunta pela borda, HMAC próprio):
 * aberta (no prazo, sem ficar parada, tablet e crachá em uso) e o teto dela (o tempo do tablet).
 */
export const SCHOOL_PLAY_SESSION_PATH = '/auth/internal/school/sessions/standing'
export const SchoolPlaySessionRequestSchema = SchoolRoomStandingRequestSchema
export const SchoolPlaySessionSchema = z.discriminatedUnion('open', [
  z.strictObject({ open: z.literal(true), endsAt: InstantSchema }),
  z.strictObject({ open: z.literal(false) }),
])
export type SchoolPlaySession = z.infer<typeof SchoolPlaySessionSchema>

// ── O aluno no tablet ───────────────────────────────────────────────────────────────────────

/** As salas abertas agora na turma do aluno (a página "Salas da turma"), sem as dele. */
export const SCHOOL_CLASS_ROOMS_MAX = 40

export const SchoolClassRoomSchema = z.strictObject({
  roomId: IdentityUuidSchema,
  generation: z.number().int().min(1).max(4294967295),
  /** O apelido do crachá de quem abriu ("Sala de Bruno T."). */
  hostLabel: BadgeLabelSchema,
  /** O nome do jogo quando a sala abriu. */
  title: z.string().min(1).max(60).nullable(),
  /** Quem ocupa um lugar agora (de 0 a 4). */
  players: z.number().int().min(0).max(4),
  full: z.boolean(),
})
export type SchoolClassRoom = z.infer<typeof SchoolClassRoomSchema>

export const SchoolClassRoomsSchema = z.discriminatedUnion('enabled', [
  /** O combinado desligado (ou o aluno fora da turma): o cartão e a página não aparecem. */
  z.strictObject({ enabled: z.literal(false) }),
  z.strictObject({
    enabled: z.literal(true),
    className: ClassNameSchema,
    rooms: z.array(SchoolClassRoomSchema).max(SCHOOL_CLASS_ROOMS_MAX),
  }),
])
export type SchoolClassRooms = z.infer<typeof SchoolClassRoomsSchema>

/**
 * Como a sala acabou para o aluno que esteve nela: a escola encerrou a sala ou tirou o aluno. Nunca
 * o motivo nem quem fez (isso fica no registro da turma).
 */
export const SchoolRoomOutcomeSchema = z.strictObject({
  closedBySchool: z.boolean(),
  removedBySchool: z.boolean(),
})
export type SchoolRoomOutcome = z.infer<typeof SchoolRoomOutcomeSchema>

// ── A equipe da escola ──────────────────────────────────────────────────────────────────────

/** Quem encerra a sala e tira o aluno: o professor (só nas turmas dele) e a coordenação. */
export const SCHOOL_ROOM_STAFF_ROLES = ['professor', 'coordenacao'] as const
export type SchoolRoomStaffRole = (typeof SCHOOL_ROOM_STAFF_ROLES)[number]
/** Quem vê o cartão "Salas de jogo agora" na Visão da unidade (a gestão só vê). */
export const SCHOOL_ROOM_OVERVIEW_ROLES = ['gestao', 'coordenacao'] as const

/**
 * Pode ver as salas da turma, encerrar e tirar? A coordenação em qualquer turma da escola; o
 * professor só na turma em que dá aula; a gestão nunca (ela vê a Visão da unidade, sem agir).
 */
export function schoolRoomStaffMayAct(role: string, teachesClass: boolean): boolean {
  if (role === 'coordenacao') return true
  if (role === 'professor') return teachesClass
  return false
}

export const SCHOOL_ROOM_STAFF_ROLE_LABELS: Readonly<Record<SchoolRoomStaffRole, string>> = {
  professor: 'Professor',
  coordenacao: 'Coordenação',
}

/** Os motivos de encerrar e tirar, na ordem da janela. */
export const SCHOOL_ROOM_ACTION_REASONS = ['other-activity', 'room-behavior', 'other'] as const
export type SchoolRoomActionReason = (typeof SCHOOL_ROOM_ACTION_REASONS)[number]
/** O texto de "Outro motivo": obrigatório e até este tamanho (em caracteres). */
export const SCHOOL_ROOM_REASON_TEXT_MAX = 200

/** Os motivos do registro: os da janela e o combinado desligado (que encerra as salas da turma). */
export const SCHOOL_ROOM_LOG_REASONS = [...SCHOOL_ROOM_ACTION_REASONS, 'switched-off'] as const
export type SchoolRoomLogReason = (typeof SCHOOL_ROOM_LOG_REASONS)[number]

export const SCHOOL_ROOM_REASON_LABELS: Readonly<Record<SchoolRoomLogReason, string>> = {
  'other-activity': 'Hora de outra atividade',
  'room-behavior': 'Comportamento na sala',
  other: 'Outro motivo',
  'switched-off': 'Salas de jogo desligadas em Combinados',
}

/**
 * O motivo que a janela manda (`{reason, text?}`). "Outro motivo" exige o texto (de 1 a 200
 * caracteres depois de tirar os espaços das pontas); os outros dois não levam texto.
 */
export const SchoolRoomActionReasonSchema = z
  .strictObject({
    reason: z.enum(SCHOOL_ROOM_ACTION_REASONS),
    text: z
      .string()
      .max(SCHOOL_ROOM_REASON_TEXT_MAX * 4)
      .optional(),
  })
  .transform((value, ctx) => {
    if (value.reason !== 'other') {
      if (value.text !== undefined && value.text.trim() !== '') {
        ctx.addIssue({ code: 'custom', message: 'Só "Outro motivo" leva texto.' })
        return z.NEVER
      }
      return { reason: value.reason, text: null }
    }
    const text = (value.text ?? '').replace(/[\p{Cc}\p{Cf}]/gu, ' ').trim()
    if (!text || [...text].length > SCHOOL_ROOM_REASON_TEXT_MAX) {
      ctx.addIssue({
        code: 'custom',
        message: `Escreva o motivo em até ${SCHOOL_ROOM_REASON_TEXT_MAX} caracteres.`,
      })
      return z.NEVER
    }
    return { reason: value.reason, text }
  })
export type SchoolRoomActionReasonInput = z.input<typeof SchoolRoomActionReasonSchema>
export type SchoolRoomActionReasonValue = z.output<typeof SchoolRoomActionReasonSchema>

/** Quem fez (o registro): a conta, o papel conferido e o primeiro nome que a tela mostra. */
export const SchoolRoomActorSchema = z.strictObject({
  accountId: IdentityUuidSchema,
  role: z.enum(SCHOOL_ROOM_STAFF_ROLES),
  label: z.string().min(1).max(60),
})
export type SchoolRoomActor = z.infer<typeof SchoolRoomActorSchema>

/** Uma sala aberta da turma vista pela equipe (aba "Salas de jogo"). */
export const SchoolStaffRoomSchema = z.strictObject({
  roomId: IdentityUuidSchema,
  hostLabel: BadgeLabelSchema,
  title: z.string().min(1).max(60).nullable(),
  openedAt: InstantSchema,
  /** A partida começou (`false`: esperando colegas). */
  playing: z.boolean(),
  players: z
    .array(
      z.strictObject({
        /** O perfil do aluno (para tirar da sala); só a equipe da turma recebe. */
        profileId: IdentityUuidSchema,
        label: BadgeLabelSchema.nullable(),
        /** Quem abriu a sala (não sai por "tirar": a sala dele se encerra). */
        author: z.boolean(),
      }),
    )
    .max(4),
})
export type SchoolStaffRoom = z.infer<typeof SchoolStaffRoomSchema>

/** Uma linha do registro da turma (encerrar ou tirar), com quem fez e o motivo. */
export const SchoolRoomLogEntrySchema = z.strictObject({
  id: IdentityUuidSchema,
  kind: z.enum(['close', 'remove']),
  at: InstantSchema,
  /** O apelido de quem abriu a sala ("Sala de Bruno T."). */
  roomLabel: BadgeLabelSchema,
  title: z.string().min(1).max(60).nullable(),
  /** Quem foi tirado (só em `remove`). */
  targetLabel: BadgeLabelSchema.nullable(),
  actor: z.strictObject({
    label: z.string().min(1).max(60),
    role: z.enum(SCHOOL_ROOM_STAFF_ROLES),
  }),
  reason: z.enum(SCHOOL_ROOM_LOG_REASONS),
  text: z.string().min(1).max(SCHOOL_ROOM_REASON_TEXT_MAX).nullable(),
})
export type SchoolRoomLogEntry = z.infer<typeof SchoolRoomLogEntrySchema>

/** A aba "Salas de jogo" de uma turma (o combinado, as salas de agora e o registro de hoje). */
export const SchoolClassGameRoomsSchema = z.strictObject({
  enabled: z.boolean(),
  rooms: z.array(SchoolStaffRoomSchema).max(SCHOOL_CLASS_ROOMS_MAX),
  today: z.array(SchoolRoomLogEntrySchema).max(200),
})
export type SchoolClassGameRooms = z.infer<typeof SchoolClassGameRoomsSchema>

/** O registro maior de uma turma de uma vez (Relatórios): os mais novos primeiro. */
export const SCHOOL_ROOM_LOG_MAX = 200

/**
 * O registro completo da turma no período (Relatórios, gestão e coordenação, só leitura): encerrar e
 * tirar, com quem fez e o motivo. `truncated`: o período tem mais que `SCHOOL_ROOM_LOG_MAX` linhas e
 * a lista mostra as mais novas.
 */
export const SchoolClassGameRoomsLogSchema = z.strictObject({
  entries: z.array(SchoolRoomLogEntrySchema).max(SCHOOL_ROOM_LOG_MAX),
  truncated: z.boolean(),
})
export type SchoolClassGameRoomsLog = z.infer<typeof SchoolClassGameRoomsLogSchema>

/** O cartão "Salas de jogo agora" da Visão da unidade (só turmas com o combinado ligado). */
export const SchoolUnitGameRoomsSchema = z.strictObject({
  classes: z
    .array(
      z.strictObject({
        classId: IdentityUuidSchema,
        className: ClassNameSchema,
        rooms: z.number().int().min(0),
        players: z.number().int().min(0),
      }),
    )
    .max(200),
  today: z.strictObject({
    closed: z.number().int().min(0),
    removed: z.number().int().min(0),
  }),
})
export type SchoolUnitGameRooms = z.infer<typeof SchoolUnitGameRoomsSchema>

// ── O serviço das escolas pergunta ao serviço de salas (rotas privadas, token do par) ─────────

export const SCHOOL_ROOMS_INTERNAL_PREFIX = '/internal/v1/school'
/** As turmas de uma leitura (a Visão da unidade lê todas as ligadas). */
export const SCHOOL_ROOMS_QUERY_CLASSES_MAX = 200

export const SchoolRoomsQuerySchema = z.strictObject({
  institutionId: IdentityUuidSchema,
  classIds: z.array(IdentityUuidSchema).min(1).max(SCHOOL_ROOMS_QUERY_CLASSES_MAX),
  /** O começo do dia (São Paulo) para o registro de hoje. */
  since: InstantSchema,
  /** O fim do período do registro (exclusivo), em Relatórios; sem ele, até agora. */
  until: InstantSchema.optional(),
})
export type SchoolRoomsQuery = z.infer<typeof SchoolRoomsQuerySchema>

export const SchoolRoomsQueryResultSchema = z.strictObject({
  classes: z.array(
    z.strictObject({
      classId: IdentityUuidSchema,
      rooms: z.array(SchoolStaffRoomSchema).max(SCHOOL_CLASS_ROOMS_MAX),
      log: z.array(SchoolRoomLogEntrySchema).max(SCHOOL_ROOM_LOG_MAX + 1),
    }),
  ),
})
export type SchoolRoomsQueryResult = z.infer<typeof SchoolRoomsQueryResultSchema>

const ActionBase = {
  institutionId: IdentityUuidSchema,
  classId: IdentityUuidSchema,
  actor: SchoolRoomActorSchema,
  reason: z.enum(SCHOOL_ROOM_ACTION_REASONS),
  text: z.string().min(1).max(SCHOOL_ROOM_REASON_TEXT_MAX).nullable(),
}
const reasonShape = (value: { reason: SchoolRoomActionReason; text: string | null }) =>
  (value.reason === 'other') === (value.text !== null)

export const SchoolRoomCloseInputSchema = z
  .strictObject(ActionBase)
  .refine(reasonShape, 'O texto vai só com "Outro motivo".')
export type SchoolRoomCloseInput = z.infer<typeof SchoolRoomCloseInputSchema>

export const SchoolRoomRemoveInputSchema = z
  .strictObject({ ...ActionBase, profileId: IdentityUuidSchema })
  .refine(reasonShape, 'O texto vai só com "Outro motivo".')
export type SchoolRoomRemoveInput = z.infer<typeof SchoolRoomRemoveInputSchema>

/** O combinado desligado: todas as salas abertas da turma se encerram na hora. */
export const SchoolClassSwitchOffInputSchema = z.strictObject({
  institutionId: IdentityUuidSchema,
  classId: IdentityUuidSchema,
  actor: SchoolRoomActorSchema,
})
export type SchoolClassSwitchOffInput = z.infer<typeof SchoolClassSwitchOffInputSchema>
