import { afterEach, expect } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { PrivacyRetentionService } from '../../src/application/privacy/retention.service'
import { dbTest } from '../helpers/db-test'
import { createMultiplayerRig, type MultiplayerRig } from '../helpers/rig'
import { roomFixture } from '../helpers/room-fixture'

// MP-55: os prazos de guarda contra o Postgres real (opt-in, `MP_TEST_DATABASE_URL`). Cada linha
// nasce com a idade certa; a volta apaga só o que venceu e segura o que tem denúncia aberta.

const rigs: MultiplayerRig[] = []
afterEach(async () => {
  await Promise.all(rigs.splice(0).map((rig) => rig.dispose()))
})

async function exists(rig: MultiplayerRig, table: string, column: string, id: string) {
  const rows = await rig.db.sql.unsafe(`select 1 from multiplayer.${table} where ${column} = $1`, [
    id,
  ])
  return rows.length > 0
}

dbTest(
  'cada registro sai no seu prazo; denúncia aberta segura a sala',
  async () => {
    const rig = await createMultiplayerRig({ isolatedDatabase: true })
    rigs.push(rig)
    const sql = rig.db.sql
    const open = roomFixture()
    await rig.db.insertRoom(open)

    // Convites: revogado há 25 h (sai, e o pedido que o citava perde a referência) e há 1 h (fica).
    const oldInvite = randomUUID()
    const freshInvite = randomUUID()
    await sql`insert into multiplayer.room_invitations(id,room_id,token_hash,issuer_profile_id,scope_kind,created_at,expires_at,revoked_at) values (${oldInvite},${open.id},${'1'.repeat(64)},${open.hostProfileId},'closed',now()-interval '2 days',now()+interval '1 day',now()-interval '25 hours')`
    await sql`insert into multiplayer.room_invitations(id,room_id,token_hash,issuer_profile_id,scope_kind,created_at,expires_at,revoked_at) values (${freshInvite},${open.id},${'2'.repeat(64)},${open.hostProfileId},'closed',now()-interval '2 hours',now()+interval '1 day',now()-interval '1 hour')`
    const citing = randomUUID()
    await sql`insert into multiplayer.admission_requests(id,room_id,profile_id,invitation_id,status,expires_at) values (${citing},${open.id},${randomUUID()},${oldInvite},'denied',now()+interval '1 hour')`

    // Registro técnico: evento de 8 dias (sai) e de 6 (fica); bilhete e chave vencidos há 8 dias.
    const oldEvent = randomUUID()
    const freshEvent = randomUUID()
    await sql`insert into multiplayer.room_events(id,room_id,generation,kind,correlation_id,created_at) values (${oldEvent},${open.id},1,'room-reserved',${randomUUID()},now()-interval '8 days')`
    await sql`insert into multiplayer.room_events(id,room_id,generation,kind,correlation_id,created_at) values (${freshEvent},${open.id},1,'room-reserved',${randomUUID()},now()-interval '6 days')`
    const ticket = 'f'.repeat(64)
    await sql`insert into multiplayer.upgrade_ticket_uses(jti_hash,room_id,generation,profile_id,process_id,consumed_at,expires_at) values (${ticket},${open.id},1,${randomUUID()},${open.processId},now()-interval '9 days',now()-interval '8 days')`
    const actor = randomUUID()
    await sql`insert into multiplayer.idempotency_keys(actor_id,operation,key_hash,payload_hash,status,created_at,expires_at) values (${actor},'room.create',${'3'.repeat(64)},${'4'.repeat(64)},'pending',now()-interval '9 days',now()-interval '8 days')`

    // Sala fechada há 8 dias: os nomes saem e os comandos também; com denúncia aberta, os nomes ficam.
    const named = roomFixture({ hostLabel: 'Ana Souza', title: 'Corrida' })
    const reported = roomFixture({ hostLabel: 'Bia', title: 'Labirinto' })
    for (const room of [named, reported]) await rig.db.insertRoom(room)
    await sql`insert into multiplayer.room_commands(room_id,generation,cursor,profile_id,player_slot,seat_epoch,operation_id,tick,payload_hash,private_journal_ref) values (${named.id},1,1,${randomUUID()},1,1,${randomUUID()},1,${'5'.repeat(64)},'rooms/x/1')`
    for (const room of [named, reported])
      await sql`update multiplayer.rooms set status='closed',closed_at=now()-interval '8 days',close_reason='host-closed' where id=${room.id}`
    const holdingReport = randomUUID()
    await sql`insert into multiplayer.reports(id,room_id,reporter_profile_id,reason,status,correlation_id,created_at) values (${holdingReport},${reported.id},${randomUUID()},'other','open',${randomUUID()},now()-interval '91 days')`

    // Sala fechada há 91 dias: sai se o diário cifrado já saiu; sem isso, ou com denúncia, fica.
    const closed = (days: number) =>
      roomFixture({
        status: 'closed',
        closedAt: new Date(Date.now() - days * 24 * 60 * 60_000),
        closeReason: 'host-closed',
        createdAt: new Date(Date.now() - (days + 1) * 24 * 60 * 60_000),
      })
    const expired = closed(91)
    const journalKept = closed(91)
    const heldOld = closed(91)
    for (const room of [expired, journalKept, heldOld]) await rig.db.insertRoom(room)
    for (const room of [expired, heldOld])
      await sql`insert into multiplayer.room_journal_purges(room_id,purged_at,objects) values (${room.id},now()-interval '90 days',0)`
    await sql`insert into multiplayer.reports(id,room_id,reporter_profile_id,reason,status,correlation_id) values (${randomUUID()},${heldOld.id},${randomUUID()},'unsafe-content','open',${randomUUID()})`
    const seatOfExpired = randomUUID()
    await sql`insert into multiplayer.room_participants(room_id,profile_id,slot,seat_epoch,status,joined_at,left_at) values (${expired.id},${seatOfExpired},1,1,'left',now()-interval '92 days',now()-interval '91 days')`

    // Auditoria: decisão e registro da escola de 91 dias saem; denúncia resolvida há 91 dias sai.
    const oldDecision = randomUUID()
    const freshDecision = randomUUID()
    await sql`insert into multiplayer.moderation_decisions(id,kind,actor_account_id,actor_role,reason,correlation_id,created_at) values (${oldDecision},'room-close',${randomUUID()},'admin','Motivo antigo',${randomUUID()},now()-interval '91 days')`
    await sql`insert into multiplayer.moderation_decisions(id,kind,actor_account_id,actor_role,reason,correlation_id,created_at) values (${freshDecision},'room-close',${randomUUID()},'admin','Motivo recente',${randomUUID()},now()-interval '10 days')`
    const schoolAction = randomUUID()
    await sql`insert into multiplayer.school_room_actions(id,kind,institution_id,class_id,room_label,actor_account_id,actor_role,actor_label,reason,created_at) values (${schoolAction},'close',${randomUUID()},${randomUUID()},'Sala',${randomUUID()},'professor','Prof',${'other-activity'},now()-interval '91 days')`
    const resolved = randomUUID()
    await sql`insert into multiplayer.reports(id,room_id,reporter_profile_id,reason,status,correlation_id,created_at,closed_at,closed_by_account_id) values (${resolved},null,${randomUUID()},'other','closed',${randomUUID()},now()-interval '95 days',now()-interval '91 days',${randomUUID()})`

    // Vínculos desfeitos há 91 dias: sai o que nada cita; o citado por um pedido fica.
    const loose = randomUUID()
    const cited = randomUUID()
    for (const id of [loose, cited])
      await sql`insert into multiplayer.trusted_play_links(id,profile_id,friend_profile_id,created_by_account_id,source_request_id,created_at,revoked_at,revoked_by_account_id) values (${id},${randomUUID()},${randomUUID()},${randomUUID()},${randomUUID()},now()-interval '100 days',now()-interval '91 days',${randomUUID()})`
    await sql`insert into multiplayer.admission_requests(id,room_id,profile_id,status,expires_at,guardian_via,trusted_link_id,participant_audience) values (${randomUUID()},${open.id},${randomUUID()},'denied',now()+interval '1 hour','trusted_link',${cited},'kids')`

    const report = await new PrivacyRetentionService({
      db: rig.db.orm,
      clock: () => new Date(),
      journalStored: true,
    }).sweep()

    expect(await exists(rig, 'room_invitations', 'id', oldInvite)).toBe(false)
    expect(await exists(rig, 'room_invitations', 'id', freshInvite)).toBe(true)
    const [citingRow] =
      await sql`select invitation_id from multiplayer.admission_requests where id=${citing}`
    expect(citingRow?.invitation_id).toBeNull()

    expect(await exists(rig, 'room_events', 'id', oldEvent)).toBe(false)
    expect(await exists(rig, 'room_events', 'id', freshEvent)).toBe(true)
    expect(await exists(rig, 'upgrade_ticket_uses', 'jti_hash', ticket)).toBe(false)
    expect(await exists(rig, 'idempotency_keys', 'actor_id', actor)).toBe(false)
    expect(await exists(rig, 'room_commands', 'room_id', named.id)).toBe(false)
    const labels =
      await sql`select id, host_label, title from multiplayer.rooms where id in (${named.id}, ${reported.id})`
    expect(new Map(labels.map((row) => [row.id, [row.host_label, row.title]]))).toEqual(
      new Map([
        [named.id, [null, null]],
        [reported.id, ['Bia', 'Labirinto']],
      ]),
    )

    expect(await exists(rig, 'rooms', 'id', expired.id)).toBe(false)
    expect(await exists(rig, 'room_participants', 'profile_id', seatOfExpired)).toBe(false)
    expect(await exists(rig, 'rooms', 'id', journalKept.id)).toBe(true)
    expect(await exists(rig, 'rooms', 'id', heldOld.id)).toBe(true)
    expect(await exists(rig, 'moderation_decisions', 'id', oldDecision)).toBe(false)
    expect(await exists(rig, 'moderation_decisions', 'id', freshDecision)).toBe(true)
    expect(await exists(rig, 'school_room_actions', 'id', schoolAction)).toBe(false)
    expect(await exists(rig, 'reports', 'id', resolved)).toBe(false)
    expect(await exists(rig, 'reports', 'id', holdingReport)).toBe(true)
    expect(await exists(rig, 'trusted_play_links', 'id', loose)).toBe(false)
    expect(await exists(rig, 'trusted_play_links', 'id', cited)).toBe(true)
    expect(report.heldReports).toBe(1)
    expect(report.rooms).toBe(1)

    // A volta seguinte não acha mais nada vencido (idempotente entre réplicas).
    expect(
      await new PrivacyRetentionService({
        db: rig.db.orm,
        clock: () => new Date(),
        journalStored: true,
      }).sweep(),
    ).toEqual({
      invitations: 0,
      technical: 0,
      closedRoomNames: 0,
      audit: 0,
      rooms: 0,
      links: 0,
      heldReports: 1,
    })
  },
  60_000,
)
