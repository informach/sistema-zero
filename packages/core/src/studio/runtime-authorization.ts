import { z } from 'zod'
import { StudioProjectCurationSchema } from './project-capabilities'
import { StudioProjectIdSchema } from './project-document'
import { StudioRuntimeSelectionSchema, StudioSha256Schema } from './project-environment'
import {
  StudioProjectCapabilitySchema,
  StudioRuntimeProfileSchema,
  StudioRuntimeReleaseSchema,
  StudioRuntimeReleaseStatusSchema,
} from './runtime-catalog'
import { StudioRuntimeSubjectSchema } from './runtime-subject'

/** Remote operations implemented in this release. This is not the list of editor buttons. */
export const StudioRuntimeOperationSchema = z.enum(['execute', 'analyze', 'python-repl'])
export type StudioRuntimeOperation = z.infer<typeof StudioRuntimeOperationSchema>

export const StudioLessonRuntimeRequestSchema = z.strictObject({
  baselineId: StudioSha256Schema,
  operation: StudioRuntimeOperationSchema,
  subject: StudioRuntimeSubjectSchema,
  // Claimed revision bound to this permission decision, NOT a server evaluation of source.
  // The executor must hash the actual immutable snapshot and compare before dispatching it.
  revision: StudioSha256Schema,
})
export type StudioLessonRuntimeRequest = z.infer<typeof StudioLessonRuntimeRequestSchema>

export const StudioAccountRuntimeActorSchema = z.strictObject({
  userId: z.uuid(),
  accountId: z.uuid(),
})
export const StudioLessonRuntimeActorSchema = z.union([
  StudioAccountRuntimeActorSchema,
  z
    .strictObject({
      userId: z.uuid(),
      accountId: z.null(),
      school: z.strictObject({
        purpose: z.literal('school_learning_scope_v1'),
        profileId: z.uuid(),
        institutionId: z.uuid(),
        sessionId: z.uuid(),
      }),
    })
    .refine(
      (actor) => actor.userId === actor.school.profileId,
      'A sessão escolar pertence a outro perfil.',
    ),
  /**
   * C2b (Sistema Zero Escola): what the school tablet PAGE receives in place of the badge actor
   * above. The tablet BFF checks the full actor (profile, school and session) against the current
   * badge session and hands the page only its own session, the identity the page opened with (the
   * page never receives the profile). Members never emits it; it authorizes nothing by itself.
   */
  z
    .strictObject({
      userId: z.uuid(),
      accountId: z.null(),
      school: z.strictObject({
        purpose: z.literal('school_tablet_session_v1'),
        sessionId: z.uuid(),
      }),
    })
    .refine(
      (actor) => actor.userId === actor.school.sessionId,
      'A decisão do tablet pertence a outra sessão.',
    ),
])

/** A short-lived UI decision, NOT a bearer credential. Servers must authorize every operation. */
export const StudioLessonRuntimeDecisionSchema = z.strictObject({
  version: z.literal(1),
  actor: StudioLessonRuntimeActorSchema,
  context: z.strictObject({
    kind: z.literal('lesson'),
    lessonId: z.uuid(),
    blockId: z.uuid(),
    baselineId: StudioSha256Schema,
  }),
  projectId: StudioProjectIdSchema,
  revision: StudioSha256Schema,
  subjectSha256: StudioSha256Schema,
  runtime: StudioRuntimeSelectionSchema,
  releaseStatus: StudioRuntimeReleaseStatusSchema,
  operation: StudioRuntimeOperationSchema,
  capabilities: z.array(StudioProjectCapabilitySchema).max(9),
  grantedExtensionIds: z.array(z.string().min(1).max(128)).max(256),
  catalog: z.strictObject({
    profiles: z.array(StudioRuntimeProfileSchema).length(1),
    releases: z.array(StudioRuntimeReleaseSchema).length(1),
  }),
  blockIds: z.array(z.string().min(1).max(128)).max(10000),
  curation: StudioProjectCurationSchema,
  frame: z.strictObject({ url: z.url(), allowedOrigins: z.array(z.url()).min(1).max(8) }),
  issuedAt: z.number().int().nonnegative(),
  expiresAt: z.number().int().nonnegative(),
})
export type StudioLessonRuntimeDecision = z.infer<typeof StudioLessonRuntimeDecisionSchema>

export const StudioAuthoringRuntimeContextSchema = z
  .strictObject({
    kind: z.literal('authoring'),
    lessonId: z.uuid(),
    draftRevision: z.uuid(),
    /** New unsaved blocks have no durable ID yet; rehearsal always requires one. */
    blockId: z.uuid().nullable(),
    purpose: z.enum(['authoring', 'rehearsal']),
  })
  .refine((context) => context.purpose !== 'rehearsal' || context.blockId !== null, {
    message: 'O ensaio precisa identificar o bloco do rascunho.',
  })
export type StudioAuthoringRuntimeContext = z.infer<typeof StudioAuthoringRuntimeContextSchema>

export const StudioAuthoringRuntimeRequestSchema = StudioLessonRuntimeRequestSchema.omit({
  baselineId: true,
}).extend({
  context: StudioAuthoringRuntimeContextSchema,
})
export type StudioAuthoringRuntimeRequest = z.infer<typeof StudioAuthoringRuntimeRequestSchema>
export const StudioAuthoringRuntimeDecisionSchema = StudioLessonRuntimeDecisionSchema.extend({
  actor: StudioAccountRuntimeActorSchema,
  context: StudioAuthoringRuntimeContextSchema,
})
export type StudioAuthoringRuntimeDecision = z.infer<typeof StudioAuthoringRuntimeDecisionSchema>

/** A room context identifies a concrete admitted block; library continuation has neither. */
export const StudioLiveRuntimeContextSchema = z
  .strictObject({
    kind: z.literal('live'),
    workspaceId: z.uuid(),
    sessionId: z.uuid().nullable(),
    blockId: z.uuid().nullable(),
    deviceId: z.uuid(),
    writerEpoch: z.number().int().nonnegative(),
  })
  .refine((context) => (context.sessionId === null) === (context.blockId === null), {
    message: 'Informe o encontro e o bloco juntos, ou abra o projeto pela biblioteca.',
  })
export type StudioLiveRuntimeContext = z.infer<typeof StudioLiveRuntimeContextSchema>
export const StudioLiveRuntimeRequestSchema = StudioLessonRuntimeRequestSchema.omit({
  baselineId: true,
}).extend({
  context: StudioLiveRuntimeContextSchema,
  // Autosave advances this value without replacing the interpreter's authority lifetime.
  expectedWorkspaceRevision: z.number().int().nonnegative(),
})
export type StudioLiveRuntimeRequest = z.infer<typeof StudioLiveRuntimeRequestSchema>
export const StudioLiveRuntimeDecisionSchema = StudioLessonRuntimeDecisionSchema.extend({
  actor: StudioAccountRuntimeActorSchema,
  context: StudioLiveRuntimeContextSchema,
  workspaceRevision: z.number().int().nonnegative(),
  baselineId: StudioSha256Schema.nullable(),
})
export type StudioLiveRuntimeDecision = z.infer<typeof StudioLiveRuntimeDecisionSchema>

export const StudioFreeRuntimeContextSchema = z.strictObject({
  kind: z.literal('free'),
  audience: z.enum(['kids', 'adult']),
  projectId: StudioProjectIdSchema,
})
export type StudioFreeRuntimeContext = z.infer<typeof StudioFreeRuntimeContextSchema>
export const StudioFreeRuntimeRequestSchema = StudioLessonRuntimeRequestSchema.omit({
  baselineId: true,
}).extend({
  context: StudioFreeRuntimeContextSchema,
})
export type StudioFreeRuntimeRequest = z.infer<typeof StudioFreeRuntimeRequestSchema>
export const StudioFreeRuntimeDecisionSchema = StudioLessonRuntimeDecisionSchema.extend({
  actor: StudioAccountRuntimeActorSchema,
  context: StudioFreeRuntimeContextSchema,
})
export type StudioFreeRuntimeDecision = z.infer<typeof StudioFreeRuntimeDecisionSchema>

/**
 * A challenge opened in the Arquipélago (C02b). The game service attests the published revision
 * and its initial project; Members authorizes only that environment. It never depends on the
 * separately sold Studio product and has no remote language analysis.
 */
export const StudioArquipelagoRuntimeContextSchema = z.strictObject({
  kind: z.literal('arquipelago'),
  audience: z.enum(['kids', 'adult']),
  desafioId: z.uuid(),
  revisao: z.number().int().min(1).max(2_147_483_647),
  projectId: StudioProjectIdSchema,
})
export type StudioArquipelagoRuntimeContext = z.infer<typeof StudioArquipelagoRuntimeContextSchema>
export const StudioArquipelagoRuntimeRequestSchema = StudioLessonRuntimeRequestSchema.omit({
  baselineId: true,
})
  .extend({
    operation: z.enum(['execute', 'analyze']),
    context: StudioArquipelagoRuntimeContextSchema,
  })
  .refine((request) => request.context.projectId === request.subject.id, {
    message: 'O contexto precisa corresponder ao projeto aberto.',
  })
export type StudioArquipelagoRuntimeRequest = z.infer<typeof StudioArquipelagoRuntimeRequestSchema>
export const StudioArquipelagoRuntimeDecisionSchema = StudioLessonRuntimeDecisionSchema.extend({
  actor: StudioAccountRuntimeActorSchema,
  context: StudioArquipelagoRuntimeContextSchema,
  operation: z.enum(['execute', 'analyze']),
  capabilities: z.array(z.enum(['edit', 'execute', 'pause'])).max(3),
})
export type StudioArquipelagoRuntimeDecision = z.infer<
  typeof StudioArquipelagoRuntimeDecisionSchema
>

/** Internal BFF attestation after Hub visibility and immutable revision resolution.
 * Browser callers never supply this subject or snapshot digest to Members directly.
 */
export const StudioPublicRuntimeContextSchema = z.strictObject({
  kind: z.literal('public'),
  playId: z.uuid(),
  publicationRevision: StudioSha256Schema,
})
export const StudioPublicRuntimeRequestSchema = StudioLessonRuntimeRequestSchema.omit({
  baselineId: true,
}).extend({
  operation: z.literal('execute'),
  context: StudioPublicRuntimeContextSchema,
})
export type StudioPublicRuntimeRequest = z.infer<typeof StudioPublicRuntimeRequestSchema>
export const StudioPublicRuntimeDecisionSchema = StudioLessonRuntimeDecisionSchema.extend({
  actor: z.null(),
  context: StudioPublicRuntimeContextSchema,
  operation: z.literal('execute'),
  capabilities: z.array(z.enum(['execute', 'pause'])).max(2),
  blockIds: z.array(z.never()).length(0),
})
export type StudioPublicRuntimeDecision = z.infer<typeof StudioPublicRuntimeDecisionSchema>

/**
 * MP-45 (aprovado em 23/12/2026): o jogo Python da sala de jogo, na página de quem ENTRA (a criança
 * chamada e o convidado). O BFF lê o jogo DA SALA pela borda (só quem tem lugar consegue), confere
 * a geração e atesta o projeto; o Members autoriza só esse ambiente, como no jogo publicado: sem
 * ator, só rodar e pausar, sem paleta de blocos, por no máximo 30 segundos.
 */
export const STUDIO_MULTIPLAYER_ROOM_RUNTIME_TTL_MS = 30_000
export const StudioMultiplayerRoomRuntimeContextSchema = z.strictObject({
  kind: z.literal('multiplayer-room'),
  roomId: z.uuid(),
  generation: z.number().int().min(1).max(4_294_967_295),
})
export type StudioMultiplayerRoomRuntimeContext = z.infer<
  typeof StudioMultiplayerRoomRuntimeContextSchema
>
export const StudioMultiplayerRoomRuntimeRequestSchema = StudioLessonRuntimeRequestSchema.omit({
  baselineId: true,
}).extend({
  operation: z.literal('execute'),
  context: StudioMultiplayerRoomRuntimeContextSchema,
})
export type StudioMultiplayerRoomRuntimeRequest = z.infer<
  typeof StudioMultiplayerRoomRuntimeRequestSchema
>
export const StudioMultiplayerRoomRuntimeDecisionSchema = StudioLessonRuntimeDecisionSchema.extend({
  actor: z.null(),
  context: StudioMultiplayerRoomRuntimeContextSchema,
  operation: z.literal('execute'),
  capabilities: z.array(z.enum(['execute', 'pause'])).max(2),
  blockIds: z.array(z.never()).length(0),
}).refine(
  (decision) =>
    decision.expiresAt > decision.issuedAt &&
    decision.expiresAt - decision.issuedAt <= STUDIO_MULTIPLAYER_ROOM_RUNTIME_TTL_MS,
  { message: 'A autorização da sala vale no máximo 30 segundos.' },
)
export type StudioMultiplayerRoomRuntimeDecision = z.infer<
  typeof StudioMultiplayerRoomRuntimeDecisionSchema
>

/** A saved owner revision may be published after the room closes; this is not
 * an editor writer lease and never grants free Pro or REPL capabilities.
 * `publish` appears only when the selected release declares it; the BFF requires it.
 */
export const StudioLivePublicationRuntimeContextSchema = z.strictObject({
  kind: z.literal('live-publication'),
  workspaceId: z.uuid(),
  workspaceRevision: z.number().int().positive(),
})
export const StudioLivePublicationRuntimeRequestSchema = StudioLessonRuntimeRequestSchema.omit({
  baselineId: true,
}).extend({
  operation: z.literal('execute'),
  context: StudioLivePublicationRuntimeContextSchema,
})
export type StudioLivePublicationRuntimeRequest = z.infer<
  typeof StudioLivePublicationRuntimeRequestSchema
>
export const StudioLivePublicationRuntimeDecisionSchema = StudioLessonRuntimeDecisionSchema.extend({
  actor: StudioAccountRuntimeActorSchema,
  context: StudioLivePublicationRuntimeContextSchema,
  operation: z.literal('execute'),
  capabilities: z.array(z.enum(['execute', 'pause', 'publish'])).max(3),
  blockIds: z.array(z.never()).length(0),
})
export type StudioLivePublicationRuntimeDecision = z.infer<
  typeof StudioLivePublicationRuntimeDecisionSchema
>

/**
 * D2 (Sistema Zero Escola): a game on the school wall, pinned to the wall post and to the exact
 * version the post carries (the revision and the fingerprint of the canonical lesson draft). The
 * BFF reads and checks the bytes after the institutions service confirmed, for the current viewer,
 * that the post can be played; Members checks the source is still that version. Execution only:
 * no editing, analysis, export, REPL or publication. The actor is the viewer: the staff account in
 * the Escola app, the badge scope from Members, and the tablet session view on the tablet page.
 */
export const StudioSchoolWallRuntimeContextSchema = z.strictObject({
  kind: z.literal('school-wall'),
  postId: z.uuid(),
  revision: z.number().int().positive().max(2_147_483_647),
  contentFingerprint: z.string().regex(/^v[12]:[a-f0-9]{64}$/),
})
export type StudioSchoolWallRuntimeContext = z.infer<typeof StudioSchoolWallRuntimeContextSchema>
export const StudioSchoolWallRuntimeRequestSchema = StudioLessonRuntimeRequestSchema.omit({
  baselineId: true,
}).extend({
  operation: z.literal('execute'),
  context: StudioSchoolWallRuntimeContextSchema,
})
export type StudioSchoolWallRuntimeRequest = z.infer<typeof StudioSchoolWallRuntimeRequestSchema>
export const StudioSchoolWallRuntimeDecisionSchema = StudioLessonRuntimeDecisionSchema.extend({
  context: StudioSchoolWallRuntimeContextSchema,
  operation: z.literal('execute'),
  capabilities: z.array(z.enum(['execute', 'pause'])).max(2),
  blockIds: z.array(z.never()).length(0),
})
export type StudioSchoolWallRuntimeDecision = z.infer<typeof StudioSchoolWallRuntimeDecisionSchema>

export const StudioContextualRuntimeDecisionSchema = z.union([
  StudioLessonRuntimeDecisionSchema,
  StudioAuthoringRuntimeDecisionSchema,
  StudioLiveRuntimeDecisionSchema,
  StudioFreeRuntimeDecisionSchema,
])
export type StudioContextualRuntimeDecision = z.infer<typeof StudioContextualRuntimeDecisionSchema>
export type StudioPublicationRuntimeDecision =
  | StudioContextualRuntimeDecision
  | StudioLivePublicationRuntimeDecision
export const StudioRuntimeDecisionSchema = z.union([
  StudioContextualRuntimeDecisionSchema,
  StudioPublicRuntimeDecisionSchema,
  StudioArquipelagoRuntimeDecisionSchema,
  StudioSchoolWallRuntimeDecisionSchema,
  StudioMultiplayerRoomRuntimeDecisionSchema,
])
export type StudioRuntimeDecision = z.infer<typeof StudioRuntimeDecisionSchema>
export type StudioRuntimeCandidate = Omit<StudioLessonRuntimeRequest, 'baselineId'>
