import { describe, expect, test } from 'bun:test'
import { newInvitationCode } from '@sistemazero/core/multiplayer/invitation'
import {
  REDACTED,
  redactingLog,
  redactLogDetails,
} from '../../src/application/privacy/log-redaction'
import { SocketAdmission } from '../../src/infrastructure/socket/socket-admission'

// MP-55: nada sensível sai nos registros do serviço, venha pelo nome do campo ou pela forma do valor.

const ROOM = '0f1e2d3c-4b5a-4968-8776-a5b4c3d2e1f0'

describe('redação dos registros (MP-55)', () => {
  test('campos de segredo, bilhete, código, nome, apelido, contato e IP nunca saem', () => {
    const out = redactLogDetails({
      token: 'abc',
      internalToken: 'x',
      'x-mp-upgrade-ticket': 'y',
      inviteCode: 'z',
      hostLabel: 'Ana Souza',
      displayLabel: 'Ana',
      displayName: 'Ana Souza',
      profileName: 'Ana',
      nickname: 'Raposa Roxa 14',
      email: 'ana@example.com',
      clientIp: '203.0.113.9',
      cookie: 'sid=1',
      authorization: 'Bearer abc',
      jti: 'j',
    })
    for (const value of Object.values(out ?? {})) expect(value).toBe(REDACTED)
  })

  test('valor perigoso em campo inocente: JWT, código de convite, bilhete, e-mail, query', () => {
    const ticket = new SocketAdmission('s'.repeat(32)).issue({
      jti: crypto.randomUUID(),
      sub: ROOM,
      room: ROOM,
      gen: 1,
      node: ROOM,
      sid: 'abc',
    })
    const out = redactLogDetails({
      detail: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3OCJ9.c2lnbmF0dXJlLWZha2U',
      what: newInvitationCode(),
      upgrade: ticket,
      who: 'contato: ana@example.com',
      address: `wss://borda.test/multiplayer/v1/socket/n/${ROOM}?ticket=${ticket}`,
      nested: { deep: [newInvitationCode()] },
    })
    expect(out?.detail).toBe(REDACTED)
    expect(out?.what).toBe(REDACTED)
    expect(out?.upgrade).toBe(REDACTED)
    expect(out?.who).toBe(REDACTED)
    expect(out?.address).toBe(`wss://borda.test/multiplayer/v1/socket/n/${ROOM}?${REDACTED}`)
    expect(out?.nested).toEqual({ deep: [REDACTED] })
    expect(JSON.stringify(out)).not.toContain(ticket)
  })

  test('ids, hashes, contagens, nomes de erro e motivos do contrato continuam legíveis', () => {
    const error = new TypeError('falhou com postgres://usuario:senha@host/db')
    const out = redactLogDetails({
      roomId: ROOM,
      rulesHash: 'a'.repeat(64),
      purged: 3,
      ok: true,
      name: 'PostgresError',
      reason: 'hung',
      generation: 2,
      at: new Date('2026-12-24T12:00:00Z'),
      error,
    })
    expect(out).toEqual({
      roomId: ROOM,
      rulesHash: 'a'.repeat(64),
      purged: 3,
      ok: true,
      name: 'PostgresError',
      reason: 'hung',
      generation: 2,
      at: '2026-12-24T12:00:00.000Z',
      error: { name: 'TypeError' },
    })
    expect(JSON.stringify(out)).not.toContain('senha')
  })

  test('o SHA do commit (público, do GitHub) sai no campo commit; 40 hex em outro campo, não', () => {
    // A conferência do deploy (MP-59, `infraestrutura.md`) lê o `commit` do `app.started`.
    const sha = '30bd0702bf3f0c1b2a4d5e6f708192a3b4c5d6e7'
    expect(redactLogDetails({ commit: sha, release: 'deploy-1' })).toEqual({
      commit: sha,
      release: 'deploy-1',
    })
    // A exceção é estreita: só o campo `commit`, só o SHA de 40 hexadecimais minúsculos.
    expect(redactLogDetails({ secretCommit: sha })?.secretCommit).toBe(REDACTED)
    expect(redactLogDetails({ value: sha })?.value).toBe(REDACTED)
    expect(redactLogDetails({ commit: newInvitationCode() })?.commit).toBe(REDACTED)
    expect(redactLogDetails({ commit: sha.toUpperCase() })?.commit).toBe(REDACTED)
    expect(redactLogDetails({ commit: `${sha}0` })?.commit).toBe(REDACTED)
    expect(redactLogDetails({ nested: { commit: sha } })).toEqual({ nested: { commit: sha } })
  })

  test('texto longo, objeto fundo e lista enorme são cortados sem quebrar', () => {
    let deep: Record<string, unknown> = { leaf: 1 }
    for (let index = 0; index < 10; index++) deep = { inner: deep }
    const out = redactLogDetails({
      long: 'x '.repeat(500),
      deep,
      many: Array.from({ length: 500 }, (_, index) => index),
    })
    expect(out?.long).toBe(REDACTED)
    expect(JSON.stringify(out?.deep)).toContain(REDACTED)
    expect((out?.many as unknown[]).length).toBe(50)
  })

  test('o registro envolvido só recebe o que já foi redigido', () => {
    const lines: unknown[] = []
    const log = redactingLog((event, details) => lines.push([event, details]))
    log('invitation.failed', { code: newInvitationCode(), roomId: ROOM })
    log('room.opened')
    expect(lines).toEqual([
      ['invitation.failed', { code: REDACTED, roomId: ROOM }],
      ['room.opened', undefined],
    ])
  })
})
