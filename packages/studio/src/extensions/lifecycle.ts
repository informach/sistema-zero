import type { RuntimeLifecycleContract } from './types'

export const CORE_LIFECYCLE: RuntimeLifecycleContract = { target: 'core' }

export const GAME_2D_LIFECYCLE: RuntimeLifecycleContract = {
  target: 'game-2d',
  extensionId: 'game-2d',
  globalName: 'SZGame2D',
  runMethod: 'onStart',
  runId: '__sz-project',
  managedProjectRun: true,
  restartMethod: 'restart',
  pauseMethod: 'pauseGame',
  resumeMethod: 'resumeGame',
}

export const GAME_2D_ADVANCED_LIFECYCLE: RuntimeLifecycleContract = {
  target: 'game-2d-advanced',
  extensionId: 'game-2d-advanced',
  globalName: 'SZGameKit',
  runMethod: 'runProject',
  managedProjectRun: true,
  bootMethod: 'start',
  restartMethod: 'restartGame',
  pauseMethod: 'pause',
  resumeMethod: 'resume',
}

export const GAME_3D_LIFECYCLE: RuntimeLifecycleContract = {
  target: 'game-3d',
  extensionId: 'game-3d',
  globalName: 'SZGame3D',
  runMethod: 'runProject',
  // "Reiniciar o jogo" roda a fábrica de novo no MESMO documento: o contexto da partida
  // encerra listeners e timers do código gerado antes de cada execução.
  managedProjectRun: true,
  restartMethod: 'restart',
  disposeMethod: 'disposeAll',
}

export const GAME_3D_ADVANCED_LIFECYCLE: RuntimeLifecycleContract = {
  target: 'game-3d-advanced',
  extensionId: 'game-3d-advanced',
  globalName: 'SZGameKit3D',
  runMethod: 'runProject',
  managedProjectRun: true,
  bootMethod: 'start',
  disposeMethod: 'disposeAll',
}

export const WORLD_3D_LIFECYCLE: RuntimeLifecycleContract = {
  target: 'world-3d',
  extensionId: 'world-3d',
  globalName: 'SZWorld3D',
  runMethod: 'runProject',
  bootMethod: 'start',
  // "Reiniciar o jogo" é LEVE no Mundo 3D: o jogador volta ao começo e as regras zeram, mas o
  // mundo (terreno, cidade, natureza) NÃO é reconstruído e o projeto NÃO roda de novo. Por isso
  // não há `managedProjectRun`: os listeners e laços da partida continuam valendo.
  restartMethod: 'restart',
  disposeMethod: 'disposeAll',
}

export const TRAINING_GAME_LIFECYCLE: RuntimeLifecycleContract = {
  target: 'jogo-de-treino',
  extensionId: 'jogo-de-treino',
  globalName: 'SZTreino',
  runMethod: 'runProject',
  // "Jogar de novo" roda o projeto outra vez no MESMO documento: o contexto da partida encerra
  // os avisos e os tempos do código gerado antes de cada execução.
  managedProjectRun: true,
  restartMethod: 'restart',
  pauseMethod: 'pause',
  resumeMethod: 'resume',
  disposeMethod: 'disposeAll',
}

const CONTRACT_BY_EXTENSION = new Map<string, RuntimeLifecycleContract>([
  ['game-2d', GAME_2D_LIFECYCLE],
  ['game-2d-advanced', GAME_2D_ADVANCED_LIFECYCLE],
  ['game-3d', GAME_3D_LIFECYCLE],
  ['game-3d-advanced', GAME_3D_ADVANCED_LIFECYCLE],
  ['world-3d', WORLD_3D_LIFECYCLE],
  ['jogo-de-treino', TRAINING_GAME_LIFECYCLE],
])

const TARGET_PRECEDENCE = [
  'game-2d-advanced',
  'game-3d-advanced',
  'world-3d',
  'game-3d',
  'game-2d',
  'jogo-de-treino',
] as const

export function runtimeExtensionForGlobal(globalName: string): string | undefined {
  for (const [extensionId, contract] of CONTRACT_BY_EXTENSION)
    if (contract.globalName === globalName) return extensionId
}

export function lifecycleContractForExtensions(
  extensions: readonly { extensionId: string }[],
): RuntimeLifecycleContract {
  const installed = new Set(extensions.map((extension) => extension.extensionId))
  const targets = TARGET_PRECEDENCE.filter((extensionId) => installed.has(extensionId))
  if (targets.length > 1) {
    throw new Error(`Extensões de runtime incompatíveis na IR: ${targets.join(', ')}`)
  }
  const extensionId = targets[0]
  if (extensionId) {
    const contract = CONTRACT_BY_EXTENSION.get(extensionId)
    if (!contract) throw new Error(`Contrato de runtime ausente: ${extensionId}`)
    return contract
  }
  return CORE_LIFECYCLE
}

export function lifecycleContractForTarget(
  target: RuntimeLifecycleContract['target'],
): RuntimeLifecycleContract {
  if (target === 'core') return CORE_LIFECYCLE
  return CONTRACT_BY_EXTENSION.get(target) ?? CORE_LIFECYCLE
}
