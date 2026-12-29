import type { PythonProjectDocument } from '../core/editableProject'
import { createContextualRuntimeEnvironmentCore } from './contextEnvironmentCore'

/**
 * MP-45: o ambiente Python do jogo da sala de jogo, na página de quem entra (a criança chamada e o
 * convidado). O host manda só a sala e a geração; o BFF lê o jogo DA SALA pela borda (só quem tem
 * lugar o recebe), atesta ao Members e devolve a decisão `multiplayer-room` (só rodar e pausar, sem
 * ator, por 30 s), que este ambiente confere de novo contra o projeto que vai rodar.
 */
export function createMultiplayerRoomPythonRuntimeEnvironment(options: {
  project: PythonProjectDocument
  roomId: string
  generation: number
  signal: AbortSignal
  request(input: { roomId: string; generation: number }, signal: AbortSignal): Promise<unknown>
  clock?: () => number
}) {
  const context = {
    kind: 'multiplayer-room' as const,
    roomId: options.roomId,
    generation: options.generation,
  }
  // Sem análise de código: a sala só joga.
  return createContextualRuntimeEnvironmentCore(
    {
      project: options.project,
      scope: { userId: null, context },
      signal: options.signal,
      clock: options.clock,
      request: (_candidate, signal) =>
        options.request({ roomId: context.roomId, generation: context.generation }, signal),
    },
    null,
  )
}
