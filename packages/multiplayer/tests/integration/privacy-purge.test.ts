import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { and, eq, inArray, ne, or, sql } from 'drizzle-orm'
import { InvitationService } from '../../src/application/invitations/invitation.service'
import {
  PURGE_CLOSE_REASON,
  PURGE_SYSTEM_ACCOUNT,
  SubjectPurgeService,
  TOMBSTONE_PREFIX,
} from '../../src/application/privacy/purge.service'
import { SECOND_SWEEP_AFTER_MS } from '../../src/application/privacy/retention-policy'
import { RoomRuntimeStore } from '../../src/application/rooms/room-runtime.store'
import type { MultiplayerActor } from '../../src/domain/actor'
import type {
  CheckpointBlobLister,
  CheckpointBlobStore,
} from '../../src/domain/ports/checkpoint-blob-store.port'
import {
  admissionRequests,
  reports,
  roomCommands,
  roomInvitations,
  roomParticipants,
  rooms,
  trustedPlayLinks,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { subjectPurges } from '../../src/infrastructure/persistence/drizzle/schema-privacy'
import { ConstructionTeamPolicy } from '../../src/infrastructure/policy/construction-team.policy'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import { roomFixture } from '../helpers/room-fixture'
import {
  key,
  publicationBinding,
  publicationRequest,
  RegisteredPublications,
  refusalCode,
  roomService,
  teamActor,
} from '../helpers/room-service'
import { sqlRejection } from '../helpers/sql-error'

// MP-55: a exclusão no Multiplayer contra o Postgres real (opt-in, `MP_TEST_DATABASE_URL`; no CI,
// pelo `scripts/multiplayer/test-foundation.ts`, sem pular).

const rigs: MultiplayerRig[] = []
afterEach(async () => {
  await Promise.all(rigs.splice(0).map((rig) => rig.dispose()))
})

/** O armazenamento privado na memória, com a mesma regra do real (mesma chave, mesmos bytes). */
class MemoryBlobs implements CheckpointBlobStore, CheckpointBlobLister {
  readonly objects = new Map<string, Uint8Array>()
  failDeletes = false
  async put(key: string, bytes: Uint8Array) {
    const known = this.objects.get(key)
    if (known && Buffer.compare(Buffer.from(known), Buffer.from(bytes)) !== 0)
      throw new Error('A mesma chave com outros bytes.')
    this.objects.set(key, Uint8Array.from(bytes))
  }
  async get(key: string) {
    return this.objects.get(key) ?? null
  }
  async delete(key: string) {
    if (this.failDeletes) throw new Error('armazenamento fora')
    this.objects.delete(key)
  }
  async list(prefix: string, limit: number) {
    return [...this.objects.keys()].filter((key) => key.startsWith(prefix)).slice(0, limit)
  }
}

async function setup(options: { blobs?: MemoryBlobs; rig?: MultiplayerRig } = {}) {
  // Banco próprio: as varreduras leem a fila inteira da lápide.
  const rig = options.rig ?? (await createMultiplayerRig({ isolatedDatabase: true }))
  if (!options.rig) rigs.push(rig)
  const publications = new RegisteredPublications()
  const processId = randomUUID()
  const policy = new ConstructionTeamPolicy()
  const roomsService = roomService(rig, { publications, policy, processId })
  const invitations = new InvitationService({ db: rig.db.orm, policy, clock: rig.clock.now })
  const store = new RoomRuntimeStore({ db: rig.db.orm, clock: rig.clock.now, processId })
  const told: string[] = []
  const purges = new SubjectPurgeService({
    db: rig.db.orm,
    clock: rig.clock.now,
    blobs: options.blobs ?? null,
    notify: {
      locate: async (roomId) => ({
        closed: async () => {
          told.push(`closed:${roomId}`)
        },
        removed: async (profileId) => {
          told.push(`removed:${roomId}:${profileId}`)
        },
      }),
    },
  })
  /** Abre a sala como a tela faz: cria, o processo abre, quem hospeda pega o lugar e convida. */
  async function openRoom(host: MultiplayerActor) {
    const binding = publications.register(
      publicationBinding({ accountId: host.accountId, profileId: host.subjectId }),
    )
    const room = await roomsService.create(host, {
      origin: publicationRequest(binding),
      idempotencyKey: key(),
    })
    await store.open(room.roomId)
    await roomsService.reserveSeat(host, { roomId: room.roomId, generation: room.generation })
    await invitations.issue(host, room.roomId)
    return room
  }
  return { rig, roomsService, invitations, store, purges, openRoom, told, publications }
}

async function count(rig: MultiplayerRig, query: ReturnType<typeof sql>) {
  const [row] = await rig.db.orm.execute<{ count: number }>(query)
  return Number(row?.count ?? -1)
}

/** A corrida do plano: excluir a conta enquanto ela abre sala, convida e pega lugar. */
async function purgeRaceFixture(shared?: Awaited<ReturnType<typeof setup>>) {
  const f = shared ?? (await setup())
  const adult = teamActor()
  const id = adult.accountId.toLowerCase()
  const friend = teamActor()
  // Uma sala de outra pessoa em que o adulto já tem lugar (a sala segue sem ele).
  const other = await f.openRoom(friend)
  await f.roomsService.reserveSeat(adult, { roomId: other.roomId, generation: other.generation })
  // Nenhuma sala do adulto antes da corrida: uma pessoa hospeda uma sala por vez, e a criação da
  // corrida precisa poder vencer a exclusão.
  return {
    ...f,
    adult,
    other,
    createRoom: () => f.openRoom(adult),
    purgeAccount: () => f.purges.purge({ accountId: id, profileIds: [], source: 'account_purge' }),
    liveRooms: () =>
      count(
        f.rig,
        sql`select count(*)::int as count from multiplayer.rooms where status <> 'closed' and (author_account_id = ${id} or author_profile_id = ${id} or host_profile_id = ${id})`,
      ),
    validInvites: () =>
      count(
        f.rig,
        sql`select count(*)::int as count from multiplayer.room_invitations where issuer_profile_id = ${id} and revoked_at is null and expires_at > now()`,
      ),
    // Sem app de desktop (MP-16 retirada), a "sessão de aparelho" no serviço é o lugar ocupado
    // com a sessão gravada da conta (e o bilhete que só se troca por ele).
    validDeviceSessions: () =>
      count(
        f.rig,
        sql`select count(*)::int as count from multiplayer.room_participants where status <> 'left' and (profile_id = ${id} or session_account_id = ${id})`,
      ),
  }
}

dbTest(
  'excluir conta impede nova sala e revoga dispositivos/convites',
  async () => {
    // Várias voltas (pessoas novas no mesmo banco): cada uma cruza a criação e a exclusão num
    // ponto diferente.
    const shared = await setup()
    for (let round = 0; round < 8; round++) {
      const f = await purgeRaceFixture(shared)
      await Promise.allSettled([f.createRoom(), f.purgeAccount()])
      expect(await f.liveRooms()).toBe(0)
      expect(await f.validInvites()).toBe(0)
      expect(await f.validDeviceSessions()).toBe(0)
      // A sala da outra pessoa continua aberta, só sem o adulto.
      const [other] = await f.rig.db.orm
        .select({ status: rooms.status })
        .from(rooms)
        .where(eq(rooms.id, f.other.roomId))
      expect(other?.status).not.toBe('closed')
      // Depois da lápide, abrir sala é recusado para sempre.
      expect(await refusalCode(f.createRoom())).toBe('SPACE_FORBIDDEN')
    }
  },
  120_000,
)

dbTest(
  'a lápide recusa no banco tudo que chegaria atrasado para quem saiu',
  async () => {
    const f = await purgeRaceFixture()
    await f.purgeAccount()
    const id = f.adult.accountId.toLowerCase()
    const sqlc = f.rig.db.sql
    const room = roomFixture()
    await f.rig.db.insertRoom(room)
    const purged = { code: '23514', constraint: 'subject_purged' }
    // Sala nova como autora, conta da autora ou anfitriã.
    expect(await sqlRejection(f.rig.db.insertRoom(roomFixture({ authorProfileId: id })))).toEqual(
      purged,
    )
    expect(await sqlRejection(f.rig.db.insertRoom(roomFixture({ authorAccountId: id })))).toEqual(
      purged,
    )
    expect(await sqlRejection(f.rig.db.insertRoom(roomFixture({ hostProfileId: id })))).toEqual(
      purged,
    )
    // Lugar, convite, pedido, vínculo e bilhete.
    await sqlc`insert into multiplayer.room_seats(room_id,slot,seat_epoch) values (${room.id},2,1)`
    expect(
      await sqlRejection(
        sqlc`insert into multiplayer.room_participants(room_id,profile_id,slot,seat_epoch,reserved_seat_epoch,status,joined_at,reservation_id,reservation_until) values (${room.id},${id},2,1,1,'reserved',now(),${randomUUID()},now()+interval '1 minute')`,
      ),
    ).toEqual(purged)
    expect(
      await sqlRejection(
        sqlc`insert into multiplayer.room_invitations(id,room_id,token_hash,issuer_profile_id,scope_kind,expires_at) values (${randomUUID()},${room.id},${'c'.repeat(64)},${id},'closed',now()+interval '1 hour')`,
      ),
    ).toEqual(purged)
    expect(
      await sqlRejection(
        sqlc`insert into multiplayer.admission_requests(id,room_id,profile_id,status,expires_at) values (${randomUUID()},${room.id},${id},'pending',now()+interval '1 hour')`,
      ),
    ).toEqual(purged)
    expect(
      await sqlRejection(
        sqlc`insert into multiplayer.trusted_play_links(id,profile_id,friend_profile_id,created_by_account_id,source_request_id) values (${randomUUID()},${randomUUID()},${id},${randomUUID()},${randomUUID()})`,
      ),
    ).toEqual(purged)
    expect(
      await sqlRejection(
        sqlc`insert into multiplayer.upgrade_ticket_uses(jti_hash,room_id,generation,profile_id,process_id,consumed_at,expires_at) values (${'e'.repeat(64)},${room.id},1,${id},${room.processId},now(),now()+interval '30 seconds')`,
      ),
    ).toEqual(purged)
    // Um lugar antigo que chegasse depois (já fora) entra; voltar a valer, não.
    await sqlc`insert into multiplayer.room_participants(room_id,profile_id,slot,seat_epoch,status,joined_at,left_at) values (${room.id},${id},2,1,'left',now(),now())`
    expect(
      await sqlRejection(
        sqlc`update multiplayer.room_participants set status='reserved',reserved_seat_epoch=seat_epoch,left_at=null,reservation_id=${randomUUID()},reservation_until=now()+interval '1 minute' where room_id=${room.id} and profile_id=${id}`,
      ),
    ).toEqual(purged)
  },
  60_000,
)

dbTest(
  'a lápide é permanente: não sai, não volta no tempo e só cresce de perfil para conta',
  async () => {
    const f = await setup()
    const adult = teamActor()
    const id = adult.accountId.toLowerCase()
    const child = randomUUID()
    await f.purges.purge({ accountId: null, profileIds: [id, child], source: 'learner_removal' })
    const sqlc = f.rig.db.sql
    const permanent = { code: '23514', constraint: 'subject_purge_permanent' }
    expect(
      await sqlRejection(sqlc`delete from multiplayer.subject_purges where subject_id=${child}`),
    ).toEqual(permanent)
    expect(await sqlRejection(sqlc`truncate multiplayer.subject_purges`)).toEqual(permanent)
    expect(
      await sqlRejection(
        sqlc`update multiplayer.subject_purges set fenced_at=now()-interval '1 day' where subject_id=${child}`,
      ),
    ).toEqual(permanent)
    expect(
      await sqlRejection(
        sqlc`update multiplayer.subject_purges set first_swept_at=now()+interval '1 hour' where subject_id=${child}`,
      ),
    ).toEqual(permanent)
    // O perfil adulto cercado antes vira a conta inteira na exclusão da conta (nunca o contrário).
    await f.purges.purge({ accountId: id, profileIds: [], source: 'adult_removal' })
    const [row] = await f.rig.db.orm
      .select({ scope: subjectPurges.scope, source: subjectPurges.source })
      .from(subjectPurges)
      .where(eq(subjectPurges.subjectId, id))
    expect(row).toEqual({ scope: 'account', source: 'learner_removal' })
    expect(
      await sqlRejection(
        sqlc`update multiplayer.subject_purges set scope='profile' where subject_id=${id}`,
      ),
    ).toEqual(permanent)
  },
  60_000,
)

dbTest(
  'MP-15 (Passo 2): o convidado apagado sai de vez: o lugar, o pedido e a lápide, sem tocar a conta de quem o criou',
  async () => {
    const f = await setup()
    const sponsor = randomUUID()
    const guest = randomUUID()
    const sqlc = f.rig.db.sql
    // A sala aberta de outra família, com o convidado sentado pela sessão de convidado.
    const room = roomFixture({ status: 'lobby' })
    await f.rig.db.insertRoom(room)
    await sqlc`insert into multiplayer.room_seats(room_id,slot,seat_epoch) values (${room.id},2,1)`
    await sqlc`insert into multiplayer.room_participants(room_id,profile_id,slot,seat_epoch,reserved_seat_epoch,status,joined_at,session_kind,session_id,session_account_id) values (${room.id},${guest},2,1,1,'connected',now(),'guest',${randomUUID()},${sponsor})`
    const request = randomUUID()
    await sqlc`insert into multiplayer.admission_requests(id,room_id,profile_id,status,expires_at) values (${request},${room.id},${guest},'pending',now()+interval '1 hour')`
    const receipt = await f.purges.purge({
      accountId: null,
      profileIds: [guest],
      source: 'guest_removal',
    })
    expect(receipt.subjects).toBe(1)
    expect(receipt.seatsRemoved).toBe(1)
    const [seat] = await sqlc<{ status: string }[]>`
      select status from multiplayer.room_participants where room_id=${room.id} and profile_id=${guest}`
    expect(seat?.status ?? 'apagado').not.toBe('connected')
    const [row] = await f.rig.db.orm
      .select({ scope: subjectPurges.scope, source: subjectPurges.source })
      .from(subjectPurges)
      .where(eq(subjectPurges.subjectId, guest))
    expect(row).toEqual({ scope: 'profile', source: 'guest_removal' })
    // A conta de quem criou o convidado não foi cercada: segue abrindo salas.
    expect(
      await f.rig.db.orm
        .select({ id: subjectPurges.subjectId })
        .from(subjectPurges)
        .where(eq(subjectPurges.subjectId, sponsor)),
    ).toEqual([])
    await f.rig.db.insertRoom(
      roomFixture({ authorAccountId: sponsor, authorProfileId: sponsor, audience: 'adult' }),
    )
    // O convidado nunca volta: o pedido atrasado é recusado no banco.
    expect(
      await sqlRejection(
        sqlc`insert into multiplayer.admission_requests(id,room_id,profile_id,status,expires_at) values (${randomUUID()},${room.id},${guest},'pending',now()+interval '1 hour')`,
      ),
    ).toEqual({ code: '23514', constraint: 'subject_purged' })
  },
  60_000,
)

dbTest(
  'excluir o adulto não apaga a criança da família por confusão de conta e perfil',
  async () => {
    const f = await setup()
    const account = randomUUID()
    const child = randomUUID()
    const host = randomUUID()
    const sqlc = f.rig.db.sql
    // A sala aberta da criança (autora = criança, conta = o responsável que sai).
    const childRoom = roomFixture({
      authorAccountId: account,
      authorProfileId: child,
      hostProfileId: child,
      status: 'reserved',
    })
    await f.rig.db.insertRoom(childRoom)
    await sqlc`insert into multiplayer.author_room_slots(author_audience,profile_id,slot,room_id,generation,lease_until) values ('kids',${child},1,${childRoom.id},1,now()+interval '1 minute')`
    // A sala fechada do próprio adulto e uma sala fechada de outra família.
    const adultRoom = roomFixture({
      authorAccountId: account,
      authorProfileId: account,
      hostProfileId: account,
      hostLabel: 'Ana Souza',
      title: 'Corrida da Ana',
      status: 'closed',
      closedAt: new Date(),
      closeReason: 'host-closed',
    })
    const otherRoom = roomFixture({
      hostProfileId: host,
      status: 'closed',
      closedAt: new Date(),
      closeReason: 'host-closed',
    })
    await f.rig.db.insertRoom(adultRoom)
    await f.rig.db.insertRoom(otherRoom)
    // Pedidos da criança e do adulto na sala de outra família; denúncias dos dois.
    const childRequest = randomUUID()
    const adultRequest = randomUUID()
    await sqlc`insert into multiplayer.admission_requests(id,room_id,profile_id,status,expires_at,display_label,participant_account_id,participant_audience) values (${childRequest},${otherRoom.id},${child},'denied',now()+interval '1 hour','Bia',${account},'kids')`
    await sqlc`insert into multiplayer.admission_requests(id,room_id,profile_id,status,expires_at,display_label,participant_account_id,participant_audience) values (${adultRequest},${otherRoom.id},${account},'denied',now()+interval '1 hour','Ana',${account},'adult')`
    const childReport = randomUUID()
    const adultReport = randomUUID()
    await sqlc`insert into multiplayer.reports(id,room_id,reporter_profile_id,reason,status,correlation_id) values (${childReport},${otherRoom.id},${child},'other','open',${randomUUID()})`
    await sqlc`insert into multiplayer.reports(id,room_id,reporter_profile_id,reason,status,correlation_id) values (${adultReport},${otherRoom.id},${account},'other','open',${randomUUID()})`
    // O vínculo de confiança que o adulto criou para a criança.
    const link = randomUUID()
    await sqlc`insert into multiplayer.trusted_play_links(id,profile_id,friend_profile_id,created_by_account_id,source_request_id) values (${link},${child},${host},${account},${randomUUID()})`

    const receipt = await f.purges.purge({
      accountId: account,
      profileIds: [],
      source: 'adult_removal',
    })
    expect(receipt.erasure).toBe('done')
    expect(receipt.roomsClosed).toBe(1)

    // A sala da criança fechou (a sessão da conta que saiu não segue), mas nada dela sumiu.
    const [childRow] = await f.rig.db.orm
      .select({ status: rooms.status, reason: rooms.closeReason })
      .from(rooms)
      .where(eq(rooms.id, childRoom.id))
    expect(childRow).toEqual({ status: 'closed', reason: PURGE_CLOSE_REASON })
    expect(f.told).toContain(`closed:${childRoom.id}`)
    const requests = await f.rig.db.orm
      .select({ id: admissionRequests.id })
      .from(admissionRequests)
      .where(inArray(admissionRequests.id, [childRequest, adultRequest]))
    expect(requests.map((row) => row.id)).toEqual([childRequest])
    const reported = await f.rig.db.orm
      .select({ id: reports.id, reporter: reports.reporterProfileId })
      .from(reports)
      .where(inArray(reports.id, [childReport, adultReport]))
    expect(new Map(reported.map((row) => [row.id, row.reporter]))).toEqual(
      new Map([
        [childReport, child],
        [adultReport, null],
      ]),
    )
    // A sala do adulto saiu inteira; a lápide é só do adulto.
    expect(
      await f.rig.db.orm.select({ id: rooms.id }).from(rooms).where(eq(rooms.id, adultRoom.id)),
    ).toEqual([])
    const fenced = await f.rig.db.orm
      .select({ id: subjectPurges.subjectId })
      .from(subjectPurges)
      .where(inArray(subjectPurges.subjectId, [account, child]))
    expect(fenced.map((row) => row.id)).toEqual([account])
    // O vínculo que ele criou foi desfeito pelo sistema; a criança continua podendo pedir.
    const [linkRow] = await f.rig.db.orm
      .select({ by: trustedPlayLinks.revokedByAccountId })
      .from(trustedPlayLinks)
      .where(eq(trustedPlayLinks.id, link))
    expect(linkRow?.by).toBe(PURGE_SYSTEM_ACCOUNT)
    await sqlc`insert into multiplayer.admission_requests(id,room_id,profile_id,status,expires_at) values (${randomUUID()},${otherRoom.id},${child},'denied',now()+interval '1 hour')`
  },
  60_000,
)

dbTest(
  'apagamento que falhou fica na fila; a segunda varredura limpa o que fechou depois',
  async () => {
    const blobs = new MemoryBlobs()
    const f = await setup({ blobs })
    const adult = teamActor()
    const id = adult.accountId.toLowerCase()
    const friend = teamActor()
    const own = await f.openRoom(adult)
    await blobs.put(`rooms/${own.roomId}/rules.bin`, new Uint8Array([1]))
    const other = await f.openRoom(friend)
    await f.roomsService.reserveSeat(adult, { roomId: other.roomId, generation: other.generation })
    // Um comando do adulto no diário da sala que continua aberta.
    await f.rig.db
      .sql`insert into multiplayer.room_commands(room_id,generation,cursor,profile_id,player_slot,seat_epoch,operation_id,tick,payload_hash,private_journal_ref) values (${other.roomId},${other.generation},1,${id},2,1,${randomUUID()},1,${'a'.repeat(64)},'rooms/x/journal/1')`

    blobs.failDeletes = true
    const receipt = await f.purges.purge({ accountId: id, profileIds: [], source: 'account_purge' })
    expect(receipt.erasure).toBe('pending')
    expect(receipt.roomsClosed).toBe(1)
    expect(receipt.seatsRemoved).toBe(1)
    expect(f.told).toContain(`removed:${other.roomId}:${id}`)
    // A lápide já saiu do banco para o armazenamento privado.
    expect(blobs.objects.has(`${TOMBSTONE_PREFIX}${id}.account.json`)).toBe(true)

    blobs.failDeletes = false
    expect(await f.purges.sweep()).toMatchObject({ first: 1 })
    expect(blobs.objects.has(`rooms/${own.roomId}/rules.bin`)).toBe(false)
    expect(
      await f.rig.db.orm.select({ id: rooms.id }).from(rooms).where(eq(rooms.id, own.roomId)),
    ).toEqual([])
    // A sala da outra pessoa fecha depois; o comando dele só sai na segunda varredura.
    await f.roomsService.close(friend, { roomId: other.roomId, generation: other.generation })
    expect(await f.purges.sweep()).toMatchObject({ second: 0 })
    f.rig.clock.set(new Date(Date.now() + SECOND_SWEEP_AFTER_MS + 60_000).toISOString())
    expect(await f.purges.sweep()).toMatchObject({ second: 1 })
    expect(
      await f.rig.db.orm
        .select({ cursor: roomCommands.cursor })
        .from(roomCommands)
        .where(eq(roomCommands.profileId, id)),
    ).toEqual([])
    const [row] = await f.rig.db.orm
      .select({ second: subjectPurges.secondSweptAt })
      .from(subjectPurges)
      .where(eq(subjectPurges.subjectId, id))
    expect(row?.second).not.toBeNull()
  },
  60_000,
)

dbTest(
  'depois de restaurar um backup, as lápides copiadas voltam e o que o backup trouxe sai',
  async () => {
    const blobs = new MemoryBlobs()
    const before = await setup({ blobs })
    const adult = teamActor()
    const id = adult.accountId.toLowerCase()
    await before.purges.purge({ accountId: id, profileIds: [], source: 'account_purge' })
    // "Restaurado" de um backup anterior à exclusão: banco novo, com a sala do adulto, sem lápide.
    const restored = await setup({ blobs })
    const backupRoom = roomFixture({
      authorAccountId: id,
      authorProfileId: id,
      hostProfileId: id,
      hostLabel: 'Ana',
      status: 'closed',
      closedAt: new Date(),
      closeReason: 'host-closed',
    })
    await restored.rig.db.insertRoom(backupRoom)
    expect(await restored.purges.reconcileTombstones()).toBe(1)
    expect(await restored.purges.reconcileTombstones()).toBe(0)
    const [row] = await restored.rig.db.orm
      .select({ source: subjectPurges.source, mirrored: subjectPurges.mirroredAt })
      .from(subjectPurges)
      .where(eq(subjectPurges.subjectId, id))
    expect(row?.source).toBe('restore')
    expect(row?.mirrored).not.toBeNull()
    expect(await refusalCode(restored.openRoom(adult))).toBe('SPACE_FORBIDDEN')
    expect(await restored.purges.sweep()).toMatchObject({ first: 1 })
    expect(
      await restored.rig.db.orm
        .select({ id: rooms.id })
        .from(rooms)
        .where(eq(rooms.id, backupRoom.id)),
    ).toEqual([])
  },
  60_000,
)

dbTest(
  'sala com denúncia aberta fica sem nomes até a decisão (retenção justificada)',
  async () => {
    const f = await setup()
    const id = randomUUID()
    const held = roomFixture({
      authorAccountId: id,
      authorProfileId: id,
      hostProfileId: id,
      hostLabel: 'Ana Souza',
      title: 'Jogo da Ana',
      status: 'closed',
      closedAt: new Date(),
      closeReason: 'host-closed',
    })
    await f.rig.db.insertRoom(held)
    await f.rig.db
      .sql`insert into multiplayer.reports(id,room_id,reporter_profile_id,reason,status,correlation_id) values (${randomUUID()},${held.id},${randomUUID()},'unexpected-player','open',${randomUUID()})`
    await f.purges.purge({ accountId: id, profileIds: [], source: 'account_purge' })
    const [row] = await f.rig.db.orm
      .select({ label: rooms.hostLabel, title: rooms.title })
      .from(rooms)
      .where(eq(rooms.id, held.id))
    expect(row).toEqual({ label: null, title: null })
    // A sala fechada só perde nomes: nada mais muda nela.
    expect(
      await sqlRejection(
        f.rig.db.sql`update multiplayer.rooms set host_label='Outro' where id=${held.id}`,
      ),
    ).toEqual({ code: '23514', constraint: 'room_closed_terminal' })
    // Ninguém mais tem convite ou lugar valendo em nome dele.
    const leftovers = await f.rig.db.orm
      .select({ id: roomInvitations.id })
      .from(roomInvitations)
      .where(or(eq(roomInvitations.issuerProfileId, id)))
    expect(leftovers).toEqual([])
    const seats = await f.rig.db.orm
      .select({ id: roomParticipants.roomId })
      .from(roomParticipants)
      .where(and(eq(roomParticipants.profileId, id), ne(roomParticipants.status, 'left')))
    expect(seats).toEqual([])
  },
  60_000,
)
