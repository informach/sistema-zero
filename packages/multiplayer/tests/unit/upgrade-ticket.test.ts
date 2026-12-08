import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  GATEWAY_CLOSE_CODES,
  MULTIPLAYER_SOCKET_PATH,
  ROOM_CLOSE_CODES,
  ROOM_JOIN_REFUSED_CODE,
} from '@sistemazero/multiplayer-client/room-protocol'
import {
  gatewaySocketUrlBuilder,
  normalizeRoomJoinError,
} from '@sistemazero/multiplayer-client/transport'
import {
  signUpgradeProof as gatewaySignProof,
  verifyUpgradeTicket as gatewayVerify,
} from '../../../api-gateway/src/application/multiplayer/upgrade-ticket'
import {
  SOCKET_CLOSE_CODES,
  UPSTREAM_CLOSE_PASSTHROUGH,
} from '../../../api-gateway/src/domain/ws/socket-transport.port'
import { MULTIPLAYER_SOCKET_PATH_PREFIX } from '../../../api-gateway/src/infrastructure/config/multiplayer-routes'
import {
  SocketAdmission,
  UPGRADE_PROOF_HEADERS,
  UPGRADE_TICKET_TTL_MS,
} from '../../src/infrastructure/socket/socket-admission'

const TOKEN = 'token-interno-de-teste-sala-0001'
const ORIGIN = 'https://kids.staging.sistemazero.test'

function seat() {
  return {
    jti: randomUUID(),
    sub: randomUUID(),
    room: randomUUID(),
    gen: 3,
    node: 'Xy_z09-ab',
    sid: 'aBcD_eFg-1',
  }
}

function proofHeaders(ticket: string, at: number, origin = ORIGIN, jti?: string) {
  const claims = gatewayVerify(ticket, TOKEN, at)
  return new Headers({
    [UPGRADE_PROOF_HEADERS.ticket]: ticket,
    [UPGRADE_PROOF_HEADERS.origin]: origin,
    [UPGRADE_PROOF_HEADERS.at]: String(at),
    [UPGRADE_PROOF_HEADERS.proof]: gatewaySignProof(
      { jti: jti ?? claims?.jti ?? 'x', origin, at },
      TOKEN,
    ),
  })
}

describe('bilhete de upgrade: o serviço emite, a borda confere', () => {
  test('o bilhete do serviço passa na borda com as mesmas claims, prazo de até 30 s', () => {
    const now = 1_800_000_000_000
    const admission = new SocketAdmission(TOKEN, () => now)
    const input = seat()
    const ticket = admission.issue(input)
    const claims = gatewayVerify(ticket, TOKEN, now)
    expect(claims).toMatchObject({ ...input, v: 1, aud: 'multiplayer-socket', iat: now })
    expect(claims?.exp).toBe(now + UPGRADE_TICKET_TTL_MS)
    expect(UPGRADE_TICKET_TTL_MS).toBeLessThanOrEqual(30_000)
    // Vence exatamente no prazo, e outro token não confere.
    expect(gatewayVerify(ticket, TOKEN, now + UPGRADE_TICKET_TTL_MS)).toBeNull()
    expect(gatewayVerify(ticket, 'outro-token-interno-qualquer-000', now)).toBeNull()
  })

  test('cada bilhete é novo (jti próprio): renovar para nova tentativa', () => {
    const admission = new SocketAdmission(TOKEN)
    const input = seat()
    const first = admission.issue(input)
    const second = admission.issue({ ...input, jti: randomUUID() })
    expect(first).not.toBe(second)
  })

  test('sem token interno o serviço não emite bilhete (falha fechada)', () => {
    expect(() => new SocketAdmission(undefined).issue(seat())).toThrow()
  })

  test('sessionId, nó e sala com caracteres que viram endereço não entram no bilhete', () => {
    const admission = new SocketAdmission(TOKEN)
    for (const bad of [{ sid: '../x' }, { node: 'a/b' }, { room: 'nao-uuid' }, { gen: 0 }])
      expect(() => admission.issue({ ...seat(), ...bad })).toThrow()
  })
})

describe('prova da borda: o processo dono confere', () => {
  test('a prova da borda vale; sem prova, com prova de outro jti, origem trocada ou velha, não', () => {
    const now = 1_800_000_000_000
    const admission = new SocketAdmission(TOKEN, () => now)
    const input = seat()
    const ticket = admission.issue(input)
    expect(admission.verify(proofHeaders(ticket, now))).toMatchObject(input)
    // Sem nenhum cabeçalho da borda (ingresso direto no processo dono).
    expect(admission.verify(new Headers())).toBeNull()
    // Só o token interno cru não basta: a prova é do upgrade.
    expect(admission.verify(new Headers({ 'x-internal-token': TOKEN }))).toBeNull()
    // Prova assinada para outro jti, outra origem ou fora do prazo.
    expect(admission.verify(proofHeaders(ticket, now, ORIGIN, randomUUID()))).toBeNull()
    const swapped = proofHeaders(ticket, now)
    swapped.set(UPGRADE_PROOF_HEADERS.origin, 'https://evil.example')
    expect(admission.verify(swapped)).toBeNull()
    expect(admission.verify(proofHeaders(ticket, now - 11_000))).toBeNull()
    expect(admission.verify(proofHeaders(ticket, now + 11_000))).toBeNull()
    // Origem que não é origem https exata.
    expect(admission.verify(proofHeaders(ticket, now, 'null'))).toBeNull()
    // Bilhete vencido, mesmo com prova nova.
    const later = new SocketAdmission(TOKEN, () => now + UPGRADE_TICKET_TTL_MS + 1)
    expect(later.verify(proofHeaders(ticket, now + UPGRADE_TICKET_TTL_MS - 1))).toBeNull()
  })
})

describe('o anfitrião do navegador fala só com a borda, por wss', () => {
  test('a URL do socket vai para a borda com o bilhete, sem sessionId nem outra query', () => {
    const build = gatewaySocketUrlBuilder(
      'https://api.staging.sistemazero.test',
      'BILHETE.assinado',
    )
    const room = randomUUID()
    const url = build(
      new URL(
        `wss://api.staging.sistemazero.test/Xy_z09-ab/${room}?sessionId=s1&reconnectionToken=r`,
      ),
    )
    expect(url).toBe(
      `wss://api.staging.sistemazero.test${MULTIPLAYER_SOCKET_PATH}/Xy_z09-ab/${room}?ticket=BILHETE.assinado`,
    )
    expect(MULTIPLAYER_SOCKET_PATH).toBe(MULTIPLAYER_SOCKET_PATH_PREFIX)
  })

  test('bilhete só vai para wss (http só em loopback de teste); caminho estranho é recusado', () => {
    expect(() => gatewaySocketUrlBuilder('http://api.example.com', 't')).toThrow()
    expect(() => gatewaySocketUrlBuilder('ws://api.example.com', 't')).toThrow()
    const local = gatewaySocketUrlBuilder('http://127.0.0.1:4100', 't')
    const room = randomUUID()
    expect(local(new URL(`ws://127.0.0.1:4100/proc/${room}?sessionId=x`))).toBe(
      `ws://127.0.0.1:4100${MULTIPLAYER_SOCKET_PATH}/proc/${room}?ticket=t`,
    )
    expect(() => local(new URL('ws://127.0.0.1:4100/a%2Fb/nao-uuid'))).toThrow()
    // O SDK monta a URL no host da borda: outro host nunca recebe o bilhete.
    expect(() => local(new URL(`ws://evil.example/proc/${room}`))).toThrow()
  })

  test('a recusa vira o código do contrato, venha da sala, do Colyseus ou da borda', () => {
    const error = (code: unknown, message = '') => Object.assign(new Error(message), { code })
    expect(normalizeRoomJoinError(error(ROOM_JOIN_REFUSED_CODE, 'TICKET_INVALID'))).toBe(
      'TICKET_INVALID',
    )
    expect(normalizeRoomJoinError(error(ROOM_JOIN_REFUSED_CODE, 'PLAYER_LIMIT'))).toBe(
      'PLAYER_LIMIT',
    )
    expect(normalizeRoomJoinError(error(ROOM_JOIN_REFUSED_CODE, 'inventado'))).toBe(
      'SERVICE_UNAVAILABLE',
    )
    // Reserva do Colyseus já usada ou vencida: o mesmo que bilhete inválido.
    expect(normalizeRoomJoinError(error(524, 'already consumed'))).toBe('TICKET_INVALID')
    expect(normalizeRoomJoinError(error(GATEWAY_CLOSE_CODES.rateLimited))).toBe('RATE_LIMITED')
    expect(normalizeRoomJoinError(error(GATEWAY_CLOSE_CODES.unavailable))).toBe(
      'SERVICE_UNAVAILABLE',
    )
    expect(normalizeRoomJoinError(error(GATEWAY_CLOSE_CODES.tooLarge))).toBe('PROTOCOL_MISMATCH')
    expect(normalizeRoomJoinError(error(undefined))).toBe('SERVICE_UNAVAILABLE')
    expect(normalizeRoomJoinError('texto')).toBe('SERVICE_UNAVAILABLE')
  })
})

describe('códigos de fechamento: um contrato só', () => {
  test('a borda emite os mesmos números do protocolo e repassa os da sala', () => {
    expect({ ...SOCKET_CLOSE_CODES }).toEqual({ ...GATEWAY_CLOSE_CODES })
    for (const code of Object.values(ROOM_CLOSE_CODES))
      expect(UPSTREAM_CLOSE_PASSTHROUGH.has(code)).toBe(true)
  })

  test('os códigos da sala não colidem com os do Colyseus (4000-4010) nem com os da borda', () => {
    const room = Object.values(ROOM_CLOSE_CODES)
    for (const code of room) expect(code < 4000 || code > 4010).toBe(true)
    const gatewayOwn = [GATEWAY_CLOSE_CODES.rateLimited, GATEWAY_CLOSE_CODES.unavailable]
    for (const code of gatewayOwn) expect(room.includes(code as never)).toBe(false)
    expect(new Set(room).size).toBe(room.length)
    expect(ROOM_JOIN_REFUSED_CODE).toBe(4900)
  })
})
