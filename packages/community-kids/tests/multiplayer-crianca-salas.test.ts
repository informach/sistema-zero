import { afterEach, describe, expect, test } from 'bun:test'
import { childMayOpenRooms, multiplayerOpenForFamilies } from '../src/server/multiplayer-kids'

// MP-45: a aba "Jogar junto" e a página da sala só aparecem para a criança quando o Multiplayer
// está aberto para as famílias (`MULTIPLAYER_FAMILY_CONTROLS=on`, a mesma chave do Família); a aba
// "Jogar junto", só com a chave "Abrir salas com os jogos que criou". Quem decide é o servidor.

const student = { kids: { kind: 'student' as const }, act: undefined }
const controls = (multiplayerHost: boolean, multiplayerParticipate = false) => ({
  parentControls: { multiplayerHost, multiplayerParticipate },
})

const original = process.env.MULTIPLAYER_FAMILY_CONTROLS
afterEach(() => {
  if (original === undefined) delete process.env.MULTIPLAYER_FAMILY_CONTROLS
  else process.env.MULTIPLAYER_FAMILY_CONTROLS = original
})

describe('quando a criança vê as salas', () => {
  test('desligado para as famílias: nada aparece, mesmo com as chaves ligadas', () => {
    delete process.env.MULTIPLAYER_FAMILY_CONTROLS
    expect(multiplayerOpenForFamilies()).toBe(false)
    expect(childMayOpenRooms(student, controls(true, true))).toBe(false)
    process.env.MULTIPLAYER_FAMILY_CONTROLS = 'sim'
    expect(childMayOpenRooms(student, controls(true, true))).toBe(false)
  })

  test('aberto para as famílias: só a chave de abrir salas liga a aba', () => {
    process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
    expect(multiplayerOpenForFamilies()).toBe(true)
    expect(childMayOpenRooms(student, controls(true))).toBe(true)
    expect(childMayOpenRooms(student, controls(false, true))).toBe(false)
    // Sem a leitura das chaves (Members fora, campo ausente): desligado.
    expect(childMayOpenRooms(student, null)).toBe(false)
    expect(childMayOpenRooms(student, {})).toBe(false)
  })

  test('suporte, sessão de leitura e quem não é a criança nunca', () => {
    process.env.MULTIPLAYER_FAMILY_CONTROLS = 'on'
    expect(childMayOpenRooms({ kids: { kind: 'support' } }, controls(true, true))).toBe(false)
    expect(
      childMayOpenRooms(
        { kids: { kind: 'student' }, act: { mode: 'read' } } as never,
        controls(true, true),
      ),
    ).toBe(false)
    expect(childMayOpenRooms(null, controls(true, true))).toBe(false)
    expect(childMayOpenRooms({}, controls(true, true))).toBe(false)
  })
})
