import type { MultiplayerManifest } from '@sistemazero/core/multiplayer'
import { type SQL, sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  customType,
  foreignKey,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

export const multiplayer = pgSchema('multiplayer')
const instant = (name: string) => timestamp(name, { withTimezone: true })
// PostgreSQL CHECK accepts NULL. Protocol and binding predicates must be explicitly true.
const strictCheck = (name: string, predicate: SQL) => check(name, sql`(${predicate}) is true`)
/** Bytes crus (`bytea`): o postgres.js entrega `Buffer`, a aplicação usa `Uint8Array`. */
const bytes = customType<{ data: Uint8Array; driverData: Buffer }>({
  dataType: () => 'bytea',
  toDriver: (value) => Buffer.from(value.buffer, value.byteOffset, value.byteLength),
  fromDriver: (value) => new Uint8Array(value),
})

export const rooms = multiplayer.table(
  'rooms',
  {
    id: uuid('id').primaryKey(),
    /**
     * De onde vem o jogo (`@sistemazero/core/multiplayer/room-origin`): `publication` (vínculo da
     * publicação, a MP-27), `saved-project` (a cópia selada do projeto salvo, Etapa 6.4) ou
     * `school-lesson-draft` (o rascunho do bloco do Estúdio da aula no tablet da escola, 23/12/2026).
     * Cada tipo tem só os seus campos (`rooms_origin_shape`); nenhum finge o outro. Só o rascunho da
     * aula abre a sala da turma, e ele só abre a sala da turma.
     */
    // O padrão só vale para as salas que já existiam (todas de publicação); o serviço sempre grava
    // o tipo, e um projeto salvo sem ele cai no `rooms_origin_shape`.
    originKind: text('origin_kind', {
      enum: ['publication', 'saved-project', 'school-lesson-draft'],
    })
      .notNull()
      .default('publication'),
    publicationId: uuid('publication_id'),
    /** Projeto salvo: o id do projeto na conta e o SHA-256 do manifesto selado da revisão. */
    projectId: varchar('project_id', { length: 64 }),
    sourceHash: text('source_hash'),
    revision: text('revision').notNull(),
    /** MP-48: o nome do jogo do projeto conferido, só para as telas (nada decide por ele). */
    title: varchar('title', { length: 60 }),
    authorAccountId: uuid('author_account_id').notNull(),
    authorProfileId: uuid('author_profile_id').notNull(),
    authorSlot: smallint('author_slot').notNull(),
    audience: text('audience', { enum: ['kids', 'adult'] }).notNull(),
    ownershipVersion: bigint('ownership_version', { mode: 'number' }),
    ownershipReceiptHash: text('ownership_receipt_hash'),
    spaceKind: text('space_kind', { enum: ['public', 'family', 'institution'] }),
    spaceId: uuid('space_id'),
    hostProfileId: uuid('host_profile_id').notNull(),
    /**
     * MP-45 (28/12/2026): quem abriu a sala do jogo de OUTRO autor, a partir da publicação visível
     * no Mural (a conta e o perfil da sessão na criação, nunca do corpo). O autor continua no
     * vínculo (crédito, as três salas dele); o lugar de quem abriu reconfere o direito de hospedar
     * dessa pessoa. Os dois nulos: o próprio autor abriu. Só na publicação; nunca muda.
     */
    openerAccountId: uuid('opener_account_id'),
    openerProfileId: uuid('opener_profile_id'),
    /**
     * MP-45: o nome de exibição de quem abriu a sala, da sessão na criação (nunca do corpo). Só a
     * família da sala o vê na lista dos lugares; quem é de outra família vê o apelido público.
     * Nulo nas salas de antes da MP-45.
     */
    hostLabel: text('host_label'),
    /**
     * Multiplayer na escola (23/12/2026, `@sistemazero/core/multiplayer/school-rooms`): a escola e a
     * turma da sala aberta por um aluno na sessão do crachá. Só entra quem é da mesma escola e da
     * mesma turma; `null` nos dois na sala da família. Imutáveis (guarda da 0022).
     */
    schoolInstitutionId: uuid('school_institution_id'),
    schoolClassId: uuid('school_class_id'),
    /**
     * Origem `school-lesson-draft`: a aula e o bloco do Estúdio do rascunho (a revisão confirmada
     * fica em `revision` e o SHA-256 do manifesto em `source_hash`). Nulos nas outras origens.
     */
    schoolLessonId: uuid('school_lesson_id'),
    schoolBlockId: uuid('school_block_id'),
    status: text('status', {
      enum: ['reserved', 'lobby', 'running', 'recovering', 'draining', 'closed'],
    })
      .notNull()
      .default('reserved'),
    generation: bigint('generation', { mode: 'number' }).notNull(),
    processId: uuid('process_id').notNull(),
    leaseUntil: instant('lease_until').notNull(),
    accessEnd: instant('access_end'),
    /** Próxima reconferência dos direitos (Etapa 5.1); a sala retomada herda. */
    rightsRecheckAt: instant('rights_recheck_at'),
    /**
     * Desde quando a sala está sem anfitrião e sem ninguém para receber a vez (5.5): a reserva
     * recusa gente nova enquanto isso, e a sala retomada continua o mesmo prazo de fechamento.
     * `null`: a sala tem anfitrião. Só o processo dono grava; a troca de anfitrião apaga.
     */
    hostlessSince: instant('hostless_since'),
    rightsEpoch: bigint('rights_epoch', { mode: 'number' }).notNull(),
    policyVersion: bigint('policy_version', { mode: 'number' }).notNull(),
    rulesHash: text('rules_hash').notNull(),
    kernelHash: text('kernel_hash').notNull(),
    manifest: jsonb('manifest').$type<MultiplayerManifest>().notNull(),
    durableTick: bigint('durable_tick', { mode: 'number' }).notNull().default(0),
    durableCursor: bigint('durable_cursor', { mode: 'number' }).notNull().default(0),
    checkpointCursor: bigint('checkpoint_cursor', { mode: 'number' }).notNull().default(0),
    /**
     * Retomada (6.5, MP-23): até quando a sala pode voltar depois da perda do processo dono. Nasce
     * na primeira eleição (60 s desde a última posse confirmada) e não muda nas eleições seguintes
     * da mesma queda; some quando a sala volta. Vencido, a sala fecha com `recovery-expired`.
     */
    recoveryDeadline: instant('recovery_deadline'),
    createdAt: instant('created_at').notNull().defaultNow(),
    updatedAt: instant('updated_at').notNull().defaultNow(),
    closedAt: instant('closed_at'),
    closeReason: text('close_reason'),
    /**
     * MP-27: o pin da revisão da publicação no studio-runtime (a referência durável da revisão).
     * `artifact_lease_url` é a capacidade do Worker (`POST` renova, `DELETE` solta), gravada na
     * criação e imutável (guarda da 0024); `artifact_lease_until`, até quando o pin vale (a
     * renovação só avança, e só com a sala aberta); `artifact_released_at`, quando o pin foi solto
     * depois do fim da sala (a única mudança que a sala fechada aceita, uma vez). Só a publicação.
     */
    artifactLeaseUrl: text('artifact_lease_url'),
    artifactLeaseUntil: instant('artifact_lease_until'),
    artifactReleasedAt: instant('artifact_released_at'),
  },
  (t) => [
    strictCheck('rooms_author_slot_range', sql`${t.authorSlot} between 1 and 3`),
    // MP-27: o lease do pin só na publicação, URL e prazo juntos; solto só depois do fim.
    strictCheck(
      'rooms_artifact_lease_shape',
      sql`((${t.artifactLeaseUrl} is null and ${t.artifactLeaseUntil} is null and ${t.artifactReleasedAt} is null) or (${t.artifactLeaseUrl} is not null and ${t.artifactLeaseUntil} is not null and ${t.originKind} = 'publication' and char_length(${t.artifactLeaseUrl}) between 1 and 4096)) and (${t.artifactReleasedAt} is null or ${t.status} = 'closed')`,
    ),
    strictCheck('rooms_generation_range', sql`${t.generation} between 1 and 4294967295`),
    strictCheck(
      'rooms_versions_range',
      sql`(${t.ownershipVersion} is null or ${t.ownershipVersion} between 1 and 9007199254740991) and ${t.rightsEpoch} between 0 and 9007199254740991 and ${t.policyVersion} between 1 and 9007199254740991`,
    ),
    strictCheck(
      'rooms_origin_shape',
      sql`(${t.originKind} = 'publication' and ${t.publicationId} is not null and ${t.ownershipVersion} is not null and ${t.ownershipReceiptHash} is not null and ${t.spaceKind} is not null and ${t.projectId} is null and ${t.sourceHash} is null and ${t.schoolLessonId} is null and ${t.schoolBlockId} is null and ${t.schoolInstitutionId} is null) or (${t.originKind} = 'saved-project' and ${t.projectId} ~ '^[A-Za-z0-9_-]{1,64}$' and ${t.sourceHash} ~ '^[a-f0-9]{64}$' and ${t.revision} ~ '^[1-9][0-9]{0,15}$' and ${t.publicationId} is null and ${t.ownershipVersion} is null and ${t.ownershipReceiptHash} is null and ${t.spaceKind} is null and ${t.spaceId} is null and ${t.schoolLessonId} is null and ${t.schoolBlockId} is null and ${t.schoolInstitutionId} is null) or (${t.originKind} = 'school-lesson-draft' and ${t.schoolLessonId} is not null and ${t.schoolBlockId} is not null and ${t.schoolInstitutionId} is not null and ${t.schoolClassId} is not null and ${t.sourceHash} ~ '^[a-f0-9]{64}$' and ${t.revision} ~ '^[1-9][0-9]{0,15}$' and ${t.authorAccountId} = ${t.authorProfileId} and ${t.audience} = 'kids' and ${t.projectId} is null and ${t.publicationId} is null and ${t.ownershipVersion} is null and ${t.ownershipReceiptHash} is null and ${t.spaceKind} is null and ${t.spaceId} is null)`,
    ),
    strictCheck(
      'rooms_tick_cursor_range',
      sql`${t.durableTick} between 0 and 4294967295 and ${t.durableCursor} between 0 and 4294967295 and ${t.checkpointCursor} between 0 and ${t.durableCursor}`,
    ),
    strictCheck('rooms_audience_allowed', sql`${t.audience} in ('kids','adult')`),
    // MP-45: quem abriu a sala do jogo de outro autor vem com a conta e o perfil juntos, só na
    // publicação e nunca é o próprio autor.
    strictCheck(
      'rooms_opener_shape',
      sql`(${t.openerAccountId} is null and ${t.openerProfileId} is null) or (${t.openerAccountId} is not null and ${t.openerProfileId} is not null and ${t.originKind} = 'publication' and ${t.openerProfileId} <> ${t.authorProfileId})`,
    ),
    strictCheck(
      'rooms_host_label_length',
      sql`${t.hostLabel} is null or char_length(${t.hostLabel}) between 1 and 60`,
    ),
    // A sala da turma: a escola e a turma juntas, sempre de criança.
    strictCheck(
      'rooms_school_shape',
      sql`(${t.schoolInstitutionId} is null and ${t.schoolClassId} is null) or (${t.schoolInstitutionId} is not null and ${t.schoolClassId} is not null and ${t.audience} = 'kids')`,
    ),
    strictCheck(
      'rooms_status_allowed',
      sql`${t.status} in ('reserved','lobby','running','recovering','draining','closed')`,
    ),
    strictCheck(
      'rooms_space_shape',
      sql`(${t.spaceKind} is null and ${t.spaceId} is null) or (${t.spaceKind} = 'public' and ${t.spaceId} is null) or (${t.spaceKind} in ('family','institution') and ${t.spaceId} is not null)`,
    ),
    strictCheck('rooms_revision_length', sql`length(${t.revision}) between 1 and 160`),
    strictCheck(
      'rooms_hashes_shape',
      sql`${t.rulesHash} ~ '^[a-f0-9]{64}$' and ${t.kernelHash} ~ '^[a-f0-9]{64}$' and (${t.ownershipReceiptHash} is null or ${t.ownershipReceiptHash} ~ '^[a-f0-9]{64}$')`,
    ),
    strictCheck(
      'rooms_manifest_shape',
      sql`jsonb_typeof(${t.manifest}) = 'object' and octet_length(${t.manifest}::text) <= 4096 and ${t.manifest}->>'rulesHash' = ${t.rulesHash} and ${t.manifest}->>'kernelHash' = ${t.kernelHash} and ${t.manifest}->>'protocolVersion' = '1'`,
    ),
    strictCheck(
      'rooms_closed_shape',
      sql`(${t.status} = 'closed' and ${t.closedAt} is not null and ${t.closeReason} ~ '^[a-z][a-z0-9.-]{0,95}$') or (${t.status} <> 'closed' and ${t.closedAt} is null and ${t.closeReason} is null)`,
    ),
    unique('rooms_id_generation_uq').on(t.id, t.generation),
    unique('rooms_artifact_hashes_uq').on(t.id, t.rulesHash, t.kernelHash),
    // MP-09 (Passo 2): o autor é TIPADO pelo público (`adult` = `adult_account`, `kids` =
    // `learner_profile`, o mesmo mapa do `saved-project.resolver`). Um adulto e um perfil infantil
    // com o mesmo UUID são autores diferentes, cada um com as suas três salas.
    unique('rooms_author_slot_id_uq').on(t.audience, t.authorProfileId, t.authorSlot, t.id),
    unique('rooms_host_id_uq').on(t.hostProfileId, t.id),
    uniqueIndex('rooms_active_author_slot_uq')
      .on(t.audience, t.authorProfileId, t.authorSlot)
      .where(sql`${t.status} <> 'closed'`),
    index('rooms_active_lease_idx').on(t.leaseUntil, t.id).where(sql`${t.status} <> 'closed'`),
    // Retenção do diário (6.5b): as salas fechadas mais antigas primeiro, sem varrer a tabela.
    index('rooms_closed_at_idx').on(t.closedAt).where(sql`${t.status} = 'closed'`),
    // MP-27: os pins a soltar (sala fechada) e a renovar (sala aberta), sem varrer a tabela.
    index('rooms_artifact_lease_pending_idx')
      .on(t.artifactLeaseUntil, t.id)
      .where(sql`${t.artifactLeaseUrl} is not null and ${t.artifactReleasedAt} is null`),
    index('rooms_publication_revision_idx').on(t.publicationId, t.revision),
    index('rooms_author_history_idx').on(t.authorProfileId, t.createdAt),
    // MP-48: o uso e a lista do Admin pelo intervalo de criação.
    index('rooms_created_at_idx').on(t.createdAt),
    // As salas abertas de uma turma (a página do aluno e a aba da equipe).
    index('rooms_school_class_open_idx')
      .on(t.schoolInstitutionId, t.schoolClassId)
      .where(sql`${t.schoolClassId} is not null and ${t.status} <> 'closed'`),
  ],
)

export const authorRoomSlots = multiplayer.table(
  'author_room_slots',
  {
    /**
     * MP-09 (Passo 2): o tipo do autor, pelo público da sala (`adult` = `adult_account`, `kids` =
     * `learner_profile`). A cota de três salas é por autor tipado: o mesmo UUID nos dois tipos
     * nunca divide as salas.
     */
    authorAudience: text('author_audience', { enum: ['kids', 'adult'] }).notNull(),
    profileId: uuid('profile_id').notNull(),
    slot: smallint('slot').notNull(),
    roomId: uuid('room_id'),
    generation: bigint('generation', { mode: 'number' }).notNull().default(0),
    leaseUntil: instant('lease_until'),
  },
  (t) => [
    primaryKey({ columns: [t.authorAudience, t.profileId, t.slot] }),
    strictCheck('author_room_slot_range', sql`${t.slot} between 1 and 3`),
    strictCheck('author_room_slot_audience_allowed', sql`${t.authorAudience} in ('kids','adult')`),
    strictCheck('author_room_slot_generation_range', sql`${t.generation} between 0 and 4294967295`),
    strictCheck(
      'author_room_slot_lease_shape',
      sql`(${t.roomId} is null) = (${t.leaseUntil} is null)`,
    ),
    uniqueIndex('author_room_slot_room_uq').on(t.roomId).where(sql`${t.roomId} is not null`),
    foreignKey({
      name: 'author_room_slot_binding_fk',
      columns: [t.authorAudience, t.profileId, t.slot, t.roomId],
      foreignColumns: [rooms.audience, rooms.authorProfileId, rooms.authorSlot, rooms.id],
    }),
    foreignKey({
      name: 'author_room_slot_generation_fk',
      columns: [t.roomId, t.generation],
      foreignColumns: [rooms.id, rooms.generation],
    }).onUpdate('cascade'),
  ],
)

export const hostRoomLeases = multiplayer.table(
  'host_room_leases',
  {
    hostProfileId: uuid('host_profile_id').primaryKey(),
    roomId: uuid('room_id').notNull(),
    generation: bigint('generation', { mode: 'number' }).notNull(),
    leaseUntil: instant('lease_until').notNull(),
  },
  (t) => [
    unique('host_room_lease_room_uq').on(t.roomId),
    strictCheck('host_room_lease_generation_range', sql`${t.generation} between 1 and 4294967295`),
    foreignKey({
      name: 'host_room_lease_binding_fk',
      columns: [t.hostProfileId, t.roomId],
      foreignColumns: [rooms.hostProfileId, rooms.id],
    }).onUpdate('cascade'),
    foreignKey({
      name: 'host_room_lease_generation_fk',
      columns: [t.roomId, t.generation],
      foreignColumns: [rooms.id, rooms.generation],
    }).onUpdate('cascade'),
    index('host_room_lease_expiry_idx').on(t.leaseUntil),
  ],
)

export const roomSeats = multiplayer.table(
  'room_seats',
  {
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    slot: smallint('slot').notNull(),
    seatEpoch: bigint('seat_epoch', { mode: 'number' }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.roomId, t.slot] }),
    unique('room_seats_epoch_uq').on(t.roomId, t.slot, t.seatEpoch),
    strictCheck('room_seat_slot_range', sql`${t.slot} between 1 and 4`),
    strictCheck('room_seat_epoch_range', sql`${t.seatEpoch} between 1 and 4294967295`),
  ],
)

export const roomParticipants = multiplayer.table(
  'room_participants',
  {
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id').notNull(),
    slot: smallint('slot').notNull(),
    seatEpoch: bigint('seat_epoch', { mode: 'number' }).notNull(),
    /** Null after definitive departure; the historical epoch must not follow a new occupant. */
    reservedSeatEpoch: bigint('reserved_seat_epoch', { mode: 'number' }),
    status: text('status', { enum: ['reserved', 'connected', 'reconnecting', 'left'] }).notNull(),
    joinedAt: instant('joined_at').notNull(),
    reconnectUntil: instant('reconnect_until'),
    leftAt: instant('left_at'),
    /** A reserved seat is a lease: past `reservation_until` it no longer counts among the four. */
    reservationId: uuid('reservation_id'),
    reservationUntil: instant('reservation_until'),
    /**
     * A sessão com que a pessoa reservou o lugar pela última vez (5.5) e a conta dona dela (na
     * criança com dois responsáveis, a do aparelho usado). A reconferência do lugar a prova no
     * Auth; sessão que deixou de valer tira a pessoa. `null`: lugar de antes da 5.5 ou sem sessão
     * própria, que a reconferência nega. `guest` (5.4): a sessão do convidado gratuito, com a conta
     * do responsável que o criou.
     */
    sessionKind: text('session_kind', { enum: ['regular', 'study', 'guest', 'school'] }),
    sessionId: uuid('session_id'),
    sessionAccountId: uuid('session_account_id'),
  },
  (t) => [
    primaryKey({ columns: [t.roomId, t.profileId] }),
    strictCheck(
      'room_participant_session_shape',
      sql`(${t.sessionKind} is null) = (${t.sessionId} is null) and (${t.sessionKind} is null) = (${t.sessionAccountId} is null) and (${t.sessionKind} is null or ${t.sessionKind} in ('regular','study','guest','school'))`,
    ),
    strictCheck('room_participant_slot_range', sql`${t.slot} between 1 and 4`),
    strictCheck('room_participant_epoch_range', sql`${t.seatEpoch} between 1 and 4294967295`),
    strictCheck(
      'room_participant_status_allowed',
      sql`${t.status} in ('reserved','connected','reconnecting','left')`,
    ),
    strictCheck(
      'room_participant_epoch_shape',
      sql`(${t.status} = 'left' and ${t.reservedSeatEpoch} is null and ${t.leftAt} is not null) or (${t.status} <> 'left' and ${t.reservedSeatEpoch} = ${t.seatEpoch} and ${t.leftAt} is null)`,
    ),
    strictCheck(
      'room_participant_reconnect_shape',
      sql`(${t.status} = 'reconnecting') = (${t.reconnectUntil} is not null)`,
    ),
    strictCheck(
      'room_participant_reservation_shape',
      // Quem já joga pode ter uma reserva de troca de conexão (outra aba, rede que voltou); vencida,
      // ela some sem tirar o jogador do lugar.
      sql`(${t.status} = 'reserved' and ${t.reservationId} is not null and ${t.reservationUntil} is not null) or (${t.status} = 'connected' and (${t.reservationId} is null) = (${t.reservationUntil} is null)) or (${t.status} in ('reconnecting','left') and ${t.reservationId} is null and ${t.reservationUntil} is null)`,
    ),
    uniqueIndex('room_participant_reservation_uq')
      .on(t.reservationId)
      .where(sql`${t.reservationId} is not null`),
    uniqueIndex('room_participant_active_slot_uq')
      .on(t.roomId, t.slot)
      .where(sql`${t.status} <> 'left'`),
    foreignKey({
      name: 'room_participant_current_seat_fk',
      columns: [t.roomId, t.slot, t.reservedSeatEpoch],
      foreignColumns: [roomSeats.roomId, roomSeats.slot, roomSeats.seatEpoch],
    }),
    index('room_participant_profile_idx').on(t.profileId, t.roomId),
  ],
)

export const roomCommands = multiplayer.table(
  'room_commands',
  {
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    generation: bigint('generation', { mode: 'number' }).notNull(),
    cursor: bigint('cursor', { mode: 'number' }).notNull(),
    profileId: uuid('profile_id').notNull(),
    playerSlot: smallint('player_slot').notNull(),
    seatEpoch: bigint('seat_epoch', { mode: 'number' }).notNull(),
    operationId: uuid('operation_id').notNull(),
    tick: bigint('tick', { mode: 'number' }).notNull(),
    payloadHash: text('payload_hash').notNull(),
    privateJournalRef: text('private_journal_ref').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.roomId, t.generation, t.cursor] }),
    unique('room_command_operation_uq').on(t.roomId, t.profileId, t.operationId),
    strictCheck(
      'room_command_counters_range',
      sql`${t.generation} between 1 and 4294967295 and ${t.cursor} between 1 and 4294967295 and ${t.tick} between 0 and 4294967295`,
    ),
    strictCheck('room_command_hash_shape', sql`${t.payloadHash} ~ '^[a-f0-9]{64}$'`),
    strictCheck(
      'room_command_seat_range',
      sql`${t.playerSlot} between 1 and 4 and ${t.seatEpoch} between 1 and 4294967295`,
    ),
    strictCheck('room_command_ref_length', sql`length(${t.privateJournalRef}) between 1 and 512`),
    index('room_command_profile_idx').on(t.profileId, t.roomId),
  ],
)

export const idempotencyKeys = multiplayer.table(
  'idempotency_keys',
  {
    actorId: uuid('actor_id').notNull(),
    operation: text('operation').notNull(),
    keyHash: text('key_hash').notNull(),
    payloadHash: text('payload_hash').notNull(),
    resultRoomId: uuid('result_room_id').references(() => rooms.id),
    status: text('status', { enum: ['pending', 'complete'] }).notNull(),
    responseStatus: smallint('response_status'),
    createdAt: instant('created_at').notNull().defaultNow(),
    expiresAt: instant('expires_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.actorId, t.operation, t.keyHash] }),
    strictCheck(
      'idempotency_hashes_shape',
      sql`${t.keyHash} ~ '^[a-f0-9]{64}$' and ${t.payloadHash} ~ '^[a-f0-9]{64}$'`,
    ),
    strictCheck('idempotency_operation_length', sql`length(${t.operation}) between 1 and 48`),
    strictCheck(
      'idempotency_status_shape',
      sql`(${t.status} = 'pending' and ${t.responseStatus} is null) or (${t.status} = 'complete' and ${t.responseStatus} between 200 and 599)`,
    ),
    strictCheck('idempotency_expiry_order', sql`${t.expiresAt} > ${t.createdAt}`),
    index('idempotency_expiry_idx').on(t.expiresAt),
    index('idempotency_room_idx').on(t.resultRoomId),
  ],
)

export const roomInvitations = multiplayer.table(
  'room_invitations',
  {
    id: uuid('id').primaryKey(),
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    issuerProfileId: uuid('issuer_profile_id').notNull(),
    recipientProfileId: uuid('recipient_profile_id'),
    scopeKind: text('scope_kind', { enum: ['closed', 'family', 'institution'] }).notNull(),
    scopeId: uuid('scope_id'),
    createdAt: instant('created_at').notNull().defaultNow(),
    expiresAt: instant('expires_at').notNull(),
    revokedAt: instant('revoked_at'),
  },
  (t) => [
    unique('room_invitation_token_uq').on(t.tokenHash),
    unique('room_invitation_id_room_uq').on(t.id, t.roomId),
    strictCheck('room_invitation_hash_shape', sql`${t.tokenHash} ~ '^[a-f0-9]{64}$'`),
    strictCheck(
      'room_invitation_scope_shape',
      sql`(${t.scopeKind} = 'closed' and ${t.scopeId} is null) or (${t.scopeKind} in ('family','institution') and ${t.scopeId} is not null)`,
    ),
    strictCheck('room_invitation_expiry_order', sql`${t.expiresAt} > ${t.createdAt}`),
    index('room_invitation_room_idx').on(t.roomId),
    index('room_invitation_expiry_idx').on(t.expiresAt),
    index('room_invitation_issuer_idx').on(t.issuerProfileId),
  ],
)

export const admissionRequests = multiplayer.table(
  'admission_requests',
  {
    id: uuid('id').primaryKey(),
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id').notNull(),
    invitationId: uuid('invitation_id'),
    status: text('status', {
      enum: [
        'pending',
        'approved',
        'denied',
        'revoked',
        'expired',
        'guardian_pending',
        'cancelled',
      ],
    }).notNull(),
    approvedByAccountId: uuid('approved_by_account_id'),
    consentVersion: bigint('consent_version', { mode: 'number' }).notNull().default(0),
    consentHash: text('consent_hash'),
    /** Etapa 5.3: o nome de exibição que quem hospeda vê no pedido (o da sessão, nunca do corpo). */
    displayLabel: text('display_label'),
    /** Etapa 5.3c: a conta e o público de quem pediu (a sessão), para reconferir o lugar sem ela. */
    participantAccountId: uuid('participant_account_id'),
    /** 5.4: `guest` = o convidado gratuito (a conta é a do responsável que o criou). */
    /** Multiplayer na escola: `school` = o aluno na sessão do crachá (a conta é o próprio perfil). */
    participantAudience: text('participant_audience', {
      enum: ['kids', 'adult', 'guest', 'school'],
    }),
    /** A equipe (papel da sessão) entrou por pedido: a reconferência por lugar não a trata como criança. */
    participantTeam: boolean('participant_team').notNull().default(false),
    /**
     * Etapa 5.3b: quem hospedava quando o pedido nasceu (a criança amiga do vínculo de confiança) e
     * como a espera do responsável foi cumprida: `same_family` (a própria família da sala, sem
     * espera), `guardian` (o responsável da criança aprovou: quem e quando) ou `trusted_link` (o
     * vínculo de confiança pulou a espera; desfeito, o lugar é reconferido e sai). Nulo nos pedidos
     * de antes da 5.3b (todos da mesma família) e enquanto espera o responsável.
     */
    hostProfileId: uuid('host_profile_id'),
    /** Multiplayer na escola: `school_class` = colega da mesma turma, sem espera de responsável. */
    guardianVia: text('guardian_via', {
      enum: ['same_family', 'guardian', 'trusted_link', 'school_class'],
    }),
    guardianAccountId: uuid('guardian_account_id'),
    guardianDecidedAt: instant('guardian_decided_at'),
    trustedLinkId: uuid('trusted_link_id').references(() => trustedPlayLinks.id),
    createdAt: instant('created_at').notNull().defaultNow(),
    expiresAt: instant('expires_at').notNull(),
    decidedAt: instant('decided_at'),
  },
  (t) => [
    foreignKey({
      name: 'admission_invitation_room_fk',
      columns: [t.invitationId, t.roomId],
      foreignColumns: [roomInvitations.id, roomInvitations.roomId],
    }),
    strictCheck(
      'admission_status_allowed',
      sql`${t.status} in ('pending','approved','denied','revoked','expired','guardian_pending','cancelled')`,
    ),
    strictCheck(
      'admission_guardian_via_allowed',
      sql`${t.guardianVia} is null or ${t.guardianVia} in ('same_family','guardian','trusted_link','school_class')`,
    ),
    // Esperando o responsável: só criança ou convidado (5.4), e a espera ainda não foi cumprida.
    strictCheck(
      'admission_guardian_pending_shape',
      sql`${t.status} <> 'guardian_pending' or (${t.guardianVia} is null and ${t.participantAudience} in ('kids','guest') and ${t.trustedLinkId} is null)`,
    ),
    strictCheck(
      'admission_guardian_proof',
      sql`(${t.guardianVia} is distinct from 'guardian' or (${t.guardianAccountId} is not null and ${t.guardianDecidedAt} is not null)) and (${t.guardianVia} is distinct from 'trusted_link' or ${t.trustedLinkId} is not null)`,
    ),
    strictCheck('admission_consent_range', sql`${t.consentVersion} between 0 and 9007199254740991`),
    strictCheck(
      'admission_approval_proof',
      sql`${t.status} <> 'approved' or (${t.approvedByAccountId} is not null and ${t.consentVersion} > 0 and ${t.consentHash} ~ '^[a-f0-9]{64}$' and ${t.decidedAt} is not null)`,
    ),
    strictCheck('admission_expiry_order', sql`${t.expiresAt} > ${t.createdAt}`),
    strictCheck(
      'admission_participant_audience_allowed',
      sql`${t.participantAudience} is null or ${t.participantAudience} in ('kids','adult','guest','school')`,
    ),
    strictCheck(
      'admission_label_length',
      sql`${t.displayLabel} is null or char_length(${t.displayLabel}) between 1 and 60`,
    ),
    uniqueIndex('admission_pending_profile_uq')
      .on(t.roomId, t.profileId)
      .where(sql`${t.status} in ('pending','guardian_pending')`),
    index('admission_trusted_link_idx').on(t.trustedLinkId),
    index('admission_profile_idx').on(t.profileId),
    index('admission_room_idx').on(t.roomId),
    index('admission_invitation_idx').on(t.invitationId),
    index('admission_expiry_idx').on(t.expiresAt),
  ],
)

/**
 * Etapa 5.3c: quem foi expulso de uma sala não volta a ela (nem pede, nem reserva lugar). O bloqueio
 * é desta sala só; outra sala da mesma pessoa não muda.
 */
export const roomBlocks = multiplayer.table(
  'room_blocks',
  {
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id').notNull(),
    blockedByProfileId: uuid('blocked_by_profile_id').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.roomId, t.profileId] }),
    strictCheck('room_block_not_self', sql`${t.profileId} <> ${t.blockedByProfileId}`),
  ],
)

/**
 * Etapa 5.3b: vínculo de confiança. O responsável de uma criança (`profileId`) marca outra criança
 * (`friendProfileId`, quem hospedava a sala de um pedido que ele recebeu: nunca por busca, para não
 * enumerar crianças). Enquanto o vínculo existir, os pedidos da criança para as salas da amiga
 * pulam a espera do responsável. Vale só nesse sentido: a amiga continua precisando do responsável
 * dela. Desfazer (`revokedAt`) vale na hora para os pedidos novos e manda reconferir os lugares.
 */
export const trustedPlayLinks = multiplayer.table(
  'trusted_play_links',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    friendProfileId: uuid('friend_profile_id').notNull(),
    createdByAccountId: uuid('created_by_account_id').notNull(),
    /** O pedido pelo qual o responsável marcou a criança amiga. */
    sourceRequestId: uuid('source_request_id').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
    revokedAt: instant('revoked_at'),
    revokedByAccountId: uuid('revoked_by_account_id'),
  },
  (t) => [
    strictCheck('trusted_play_distinct_profiles', sql`${t.profileId} <> ${t.friendProfileId}`),
    strictCheck(
      'trusted_play_revocation_shape',
      sql`(${t.revokedAt} is null) = (${t.revokedByAccountId} is null)`,
    ),
    uniqueIndex('trusted_play_active_pair_uq')
      .on(t.profileId, t.friendProfileId)
      .where(sql`${t.revokedAt} is null`),
    index('trusted_play_profile_idx').on(t.profileId),
  ],
)

const privateBlobColumns = () => ({
  blobRef: text('blob_ref').notNull(),
  blobHash: text('blob_hash').notNull(),
  keyId: text('key_id').notNull(),
  nonce: text('nonce').notNull(),
  tag: text('tag').notNull(),
  plainBytes: integer('plain_bytes').notNull(),
  storedBytes: integer('stored_bytes').notNull(),
})
type BlobColumns = {
  blobRef: AnyPgColumn
  blobHash: AnyPgColumn
  keyId: AnyPgColumn
  nonce: AnyPgColumn
  tag: AnyPgColumn
  plainBytes: AnyPgColumn
  storedBytes: AnyPgColumn
}
const privateBlobChecks = (name: string, t: BlobColumns) => [
  strictCheck(
    `${name}_blob_shape`,
    sql`length(${t.blobRef}) between 1 and 512 and ${t.blobHash} ~ '^[a-f0-9]{64}$' and length(${t.keyId}) between 1 and 64 and ${t.nonce} ~ '^[a-f0-9]{24}$' and ${t.tag} ~ '^[a-f0-9]{32}$'`,
  ),
  strictCheck(
    `${name}_blob_sizes`,
    sql`${t.plainBytes} between 1 and 2097152 and ${t.storedBytes} between 1 and 2101248`,
  ),
]

export const roomCheckpoints = multiplayer.table(
  'room_checkpoints',
  {
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    generation: bigint('generation', { mode: 'number' }).notNull(),
    cursor: bigint('cursor', { mode: 'number' }).notNull(),
    tick: bigint('tick', { mode: 'number' }).notNull(),
    rulesHash: text('rules_hash').notNull(),
    kernelHash: text('kernel_hash').notNull(),
    ...privateBlobColumns(),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (t) => [
    // `tick` é a posição do diário da sala (um por quadro e por troca de rodada), que só cresce;
    // o `cursor` (comandos confirmados) pode ficar igual entre dois checkpoints.
    primaryKey({ columns: [t.roomId, t.generation, t.tick] }),
    unique('room_checkpoint_blob_uq').on(t.blobRef),
    foreignKey({
      name: 'room_checkpoint_artifact_fk',
      columns: [t.roomId, t.rulesHash, t.kernelHash],
      foreignColumns: [rooms.id, rooms.rulesHash, rooms.kernelHash],
    }),
    strictCheck(
      'room_checkpoint_counters',
      sql`${t.generation} between 1 and 4294967295 and ${t.cursor} between 0 and 4294967295 and ${t.tick} between 0 and 4294967295`,
    ),
    strictCheck(
      'room_checkpoint_hashes',
      sql`${t.rulesHash} ~ '^[a-f0-9]{64}$' and ${t.kernelHash} ~ '^[a-f0-9]{64}$'`,
    ),
    ...privateBlobChecks('room_checkpoint', t),
    index('room_checkpoint_created_idx').on(t.createdAt),
  ],
)

export const roomInputBatches = multiplayer.table(
  'room_input_batches',
  {
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    generation: bigint('generation', { mode: 'number' }).notNull(),
    firstTick: bigint('first_tick', { mode: 'number' }).notNull(),
    lastTick: bigint('last_tick', { mode: 'number' }).notNull(),
    firstCursor: bigint('first_cursor', { mode: 'number' }).notNull(),
    lastCursor: bigint('last_cursor', { mode: 'number' }).notNull(),
    ...privateBlobColumns(),
    /**
     * MP-58: a cauda do diário mora aqui, cifrada (os mesmos bytes que iriam ao armazenamento
     * privado, com o mesmo `blob_ref` como dado autenticado), gravada na MESMA transação que
     * confere a posse e sobe a posição durável. O objeto do R2 fica só para os checkpoints; a
     * compactação depois de cada checkpoint apaga estas linhas. Nulo: lote antigo, no R2.
     */
    inlineBlob: bytes('inline_blob'),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.roomId, t.generation, t.firstTick, t.lastTick] }),
    strictCheck(
      'room_input_inline_size',
      sql`${t.inlineBlob} is null or octet_length(${t.inlineBlob}) = ${t.storedBytes}`,
    ),
    unique('room_input_blob_uq').on(t.blobRef),
    strictCheck(
      'room_input_tick_range',
      sql`${t.generation} between 1 and 4294967295 and ${t.firstTick} between 0 and 4294967295 and ${t.lastTick} between ${t.firstTick} and 4294967295`,
    ),
    strictCheck(
      'room_input_cursor_range',
      sql`${t.firstCursor} between 0 and 4294967295 and ${t.lastCursor} between ${t.firstCursor} and 4294967295`,
    ),
    ...privateBlobChecks('room_input', t),
    index('room_input_created_idx').on(t.createdAt),
  ],
)

/**
 * Retenção do diário (6.5): a sala fechada há mais de um dia teve os objetos privados (checkpoints,
 * lotes de entrada, regras e órfãos) e as linhas do diário apagados. Uma linha por sala; sem ela,
 * a limpeza tenta de novo na volta seguinte. A sala fechada não muda (gatilho), por isso o registro
 * mora aqui.
 */
export const roomJournalPurges = multiplayer.table('room_journal_purges', {
  roomId: uuid('room_id')
    .primaryKey()
    .references(() => rooms.id, { onDelete: 'cascade' }),
  purgedAt: instant('purged_at').notNull(),
  objects: integer('objects').notNull(),
})

export const roomEvents = multiplayer.table(
  'room_events',
  {
    id: uuid('id').primaryKey(),
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    generation: bigint('generation', { mode: 'number' }).notNull(),
    kind: text('kind').notNull(),
    actorProfileId: uuid('actor_profile_id'),
    correlationId: uuid('correlation_id').notNull(),
    privateDetailsRef: text('private_details_ref'),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (t) => [
    strictCheck('room_event_generation_range', sql`${t.generation} between 1 and 4294967295`),
    strictCheck('room_event_kind_shape', sql`${t.kind} ~ '^[a-z][a-z0-9.-]{0,95}$'`),
    strictCheck(
      'room_event_details_length',
      sql`${t.privateDetailsRef} is null or length(${t.privateDetailsRef}) between 1 and 512`,
    ),
    index('room_event_room_time_idx').on(t.roomId, t.createdAt),
    index('room_event_actor_idx').on(t.actorProfileId),
    index('room_event_correlation_idx').on(t.correlationId),
  ],
)

export const reports = multiplayer.table(
  'reports',
  {
    id: uuid('id').primaryKey(),
    roomId: uuid('room_id').references(() => rooms.id, { onDelete: 'set null' }),
    reporterProfileId: uuid('reporter_profile_id'),
    anonymizedAt: instant('anonymized_at'),
    reason: text('reason', { enum: ['unsafe-content', 'unexpected-player', 'other'] }).notNull(),
    status: text('status', { enum: ['open', 'closed'] }).notNull(),
    correlationId: uuid('correlation_id').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
    closedAt: instant('closed_at'),
    closedByAccountId: uuid('closed_by_account_id'),
  },
  (t) => [
    strictCheck(
      'report_reason_allowed',
      sql`${t.reason} in ('unsafe-content','unexpected-player','other')`,
    ),
    strictCheck(
      'report_identity_shape',
      sql`${t.reporterProfileId} is not null or ${t.anonymizedAt} is not null`,
    ),
    strictCheck(
      'report_close_shape',
      sql`(${t.status} = 'open' and ${t.closedAt} is null and ${t.closedByAccountId} is null) or (${t.status} = 'closed' and ${t.closedAt} is not null and ${t.closedByAccountId} is not null)`,
    ),
    index('report_open_time_idx').on(t.createdAt).where(sql`${t.status} = 'open'`),
    index('report_room_idx').on(t.roomId),
    index('report_reporter_idx').on(t.reporterProfileId),
  ],
)

export const eventInbox = multiplayer.table(
  'event_inbox',
  {
    eventId: uuid('event_id').primaryKey(),
    source: text('source').notNull(),
    aggregateId: uuid('aggregate_id').notNull(),
    sourceVersion: bigint('source_version', { mode: 'number' }).notNull(),
    payloadHash: text('payload_hash').notNull(),
    receivedAt: instant('received_at').notNull().defaultNow(),
    processedAt: instant('processed_at'),
  },
  (t) => [
    strictCheck(
      'event_inbox_version_range',
      sql`${t.sourceVersion} between 1 and 9007199254740991`,
    ),
    strictCheck('event_inbox_hash_shape', sql`${t.payloadHash} ~ '^[a-f0-9]{64}$'`),
    strictCheck('event_inbox_source_shape', sql`${t.source} ~ '^[a-z][a-z0-9.-]{0,47}$'`),
    index('event_inbox_aggregate_idx').on(t.source, t.aggregateId, t.sourceVersion),
    index('event_inbox_pending_idx').on(t.receivedAt).where(sql`${t.processedAt} is null`),
  ],
)

export const outbox = multiplayer.table(
  'outbox',
  {
    eventId: uuid('event_id').primaryKey(),
    aggregateId: uuid('aggregate_id').notNull(),
    aggregateVersion: bigint('aggregate_version', { mode: 'number' }).notNull(),
    kind: text('kind').notNull(),
    privatePayloadRef: text('private_payload_ref').notNull(),
    payloadHash: text('payload_hash').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
    availableAt: instant('available_at').notNull(),
    attempts: integer('attempts').notNull().default(0),
    leaseOwner: uuid('lease_owner'),
    leaseUntil: instant('lease_until'),
    deliveredAt: instant('delivered_at'),
  },
  (t) => [
    strictCheck('outbox_version_range', sql`${t.aggregateVersion} between 1 and 9007199254740991`),
    strictCheck(
      'outbox_payload_shape',
      sql`${t.payloadHash} ~ '^[a-f0-9]{64}$' and length(${t.privatePayloadRef}) between 1 and 512`,
    ),
    strictCheck('outbox_kind_shape', sql`${t.kind} ~ '^[a-z][a-z0-9.-]{0,95}$'`),
    strictCheck('outbox_attempts_range', sql`${t.attempts} between 0 and 2147483647`),
    strictCheck('outbox_lease_shape', sql`(${t.leaseOwner} is null) = (${t.leaseUntil} is null)`),
    index('outbox_ready_idx').on(t.availableAt).where(sql`${t.deliveredAt} is null`),
    index('outbox_lease_idx').on(t.leaseUntil).where(sql`${t.deliveredAt} is null`),
    index('outbox_aggregate_idx').on(t.aggregateId, t.aggregateVersion),
  ],
)

export const upgradeTicketUses = multiplayer.table(
  'upgrade_ticket_uses',
  {
    jtiHash: text('jti_hash').primaryKey(),
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    generation: bigint('generation', { mode: 'number' }).notNull(),
    profileId: uuid('profile_id').notNull(),
    processId: uuid('process_id').notNull(),
    consumedAt: instant('consumed_at').notNull(),
    expiresAt: instant('expires_at').notNull(),
  },
  (t) => [
    strictCheck('upgrade_ticket_hash_shape', sql`${t.jtiHash} ~ '^[a-f0-9]{64}$'`),
    strictCheck('upgrade_ticket_generation_range', sql`${t.generation} between 1 and 4294967295`),
    strictCheck('upgrade_ticket_expiry_order', sql`${t.expiresAt} > ${t.consumedAt}`),
    index('upgrade_ticket_room_idx').on(t.roomId),
    index('upgrade_ticket_profile_idx').on(t.profileId),
    index('upgrade_ticket_expiry_idx').on(t.expiresAt),
  ],
)
