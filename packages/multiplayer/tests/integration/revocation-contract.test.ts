/**
 * MP-56: contrato do aviso de revogação (Members e Auth → Multiplayer). O cliente é o do Core que
 * os dois serviços usam (`sendProfileRevocation`); a rota é a real do serviço de salas
 * (`createHttpApi`, `/internal/v1/revocations`), com o token próprio do aviso. Só a reação ao
 * aviso (`RevocationService`, que mexe no banco) é de mentira; ela tem prova própria.
 */
import { describe, expect, test } from 'bun:test'
import {
  type ProfileRevocation,
  sendProfileRevocation,
} from '@sistemazero/core/multiplayer/profile-revocation'
import type { RoomService } from '../../src/application/rooms/room.service'
import { createHttpApi } from '../../src/interfaces/http/api'

const REVOCATION = 'mp56-revocation-token-'.padEnd(48, 'r')
const ADULT = '7a7a7a7a-7a7a-4a7a-8a7a-7a7a7a7a7a7a'
const CHILD = '1d1d1d1d-1d1d-4d1d-8d1d-1d1d1d1d1d1d'

describe('MP-56: Members/Auth → Multiplayer, aviso de revogação', () => {
  const seen: unknown[] = []
  const handle = createHttpApi({
    rooms: {} as RoomService,
    internalToken: 'mp56-internal-node-token-'.padEnd(48, 'n'),
    ready: async () => true,
    revocations: {
      token: REVOCATION,
      service: {
        async notify(input) {
          seen.push(input)
          return { rooms: 1 }
        },
      },
    },
  })
  const fetchInto = ((input: string | URL | Request, init?: RequestInit) =>
    handle(new Request(input, init))) as typeof fetch
  const notice: ProfileRevocation = {
    accountId: ADULT,
    profileIds: [CHILD],
    reason: 'guardian_changed',
  }

  test('o cliente do Core chega à rota real com o token próprio e o corpo estrito', async () => {
    seen.length = 0
    expect(
      await sendProfileRevocation({ url: 'http://mp.internal', token: REVOCATION }, notice, {
        fetch: fetchInto,
      }),
    ).toBe(true)
    expect(seen).toEqual([notice])
  })

  test('token errado ou ausente: o aviso não passa e o cliente responde falso sem lançar', async () => {
    seen.length = 0
    expect(
      await sendProfileRevocation({ url: 'http://mp.internal', token: 'x'.repeat(48) }, notice, {
        fetch: fetchInto,
      }),
    ).toBe(false)
    expect(
      await sendProfileRevocation({ url: 'http://mp.internal', token: undefined }, notice, {
        fetch: fetchInto,
      }),
    ).toBe(false)
    expect(seen).toEqual([])
  })
})
