import { expect, test } from 'bun:test'
import { MULTIPLAYER_ERRORS, multiplayerErrorView } from './errors'
import { MULTIPLAYER_LIMITS_V1 } from './limits'

test('limites da dona são únicos e imutáveis para todos os motores', () => {
  expect(MULTIPLAYER_LIMITS_V1.authorRooms).toBe(3)
  expect(MULTIPLAYER_LIMITS_V1.playersPerRoom).toBe(4)
  expect(MULTIPLAYER_LIMITS_V1.kernelMemoryBytes).toBe(32 * 1024 * 1024)
  expect(Object.isFrozen(MULTIPLAYER_LIMITS_V1)).toBe(true)
})

test('todo erro tem status e mensagens públicas para criança, responsável e operador', () => {
  // MP-58: ROOM_OUTPUT_EXCEEDED (a recusa na publicação pela saída da sala) é o 27º.
  expect(Object.keys(MULTIPLAYER_ERRORS)).toHaveLength(27)
  expect(MULTIPLAYER_ERRORS.ROOM_OUTPUT_EXCEEDED.httpStatus).toBe(422)
  for (const [code, definition] of Object.entries(MULTIPLAYER_ERRORS)) {
    expect([400, 401, 403, 404, 409, 410, 422, 429, 503]).toContain(definition.httpStatus)
    for (const audience of ['child', 'guardian', 'operator'] as const) {
      const view = multiplayerErrorView(code as keyof typeof MULTIPLAYER_ERRORS, audience)
      expect<string>(view.code).toBe(code)
      expect(view.message.length).toBeGreaterThan(15)
      expect(view.message).not.toContain('—')
      expect(view.message).not.toMatch(/@|stack|token|cpf|email/i)
    }
  }
})
