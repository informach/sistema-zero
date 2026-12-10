import { inspectExtensionRoles } from '@sistemazero/core/multiplayer/composition'
import type { RuntimeCompanionLifecycleContract, RuntimeLifecycleContract } from './types'

export const MULTIPLAYER_LIFECYCLE: RuntimeCompanionLifecycleContract = {
  target: 'multiplayer',
  extensionId: 'multiplayer',
  globalName: 'SZMultiplayer',
  attachMethod: 'attachRun',
}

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
  // Pausa do anfitrião (separada do fim de jogo da criança): solta as teclas e congela a partida.
  pauseMethod: 'pause',
  resumeMethod: 'resume',
  disposeMethod: 'disposeAll',
}

export const GAME_3D_ADVANCED_LIFECYCLE: RuntimeLifecycleContract = {
  target: 'game-3d-advanced',
  extensionId: 'game-3d-advanced',
  globalName: 'SZGameKit3D',
  runMethod: 'runProject',
  managedProjectRun: true,
  bootMethod: 'start',
  // Pausa de quem hospeda (separada do estado "pausado" da criança): solta teclas e congela o mundo.
  pauseMethod: 'pause',
  resumeMethod: 'resume',
  disposeMethod: 'disposeAll',
}

export const WORLD_3D_LIFECYCLE: RuntimeLifecycleContract = {
  target: 'world-3d',
  extensionId: 'world-3d',
  globalName: 'SZWorld3D',
  runMethod: 'runProject',
  // A execução do projeto tem contexto descartável (o runtime traz o gerente e o encerra no
  // `disposeAll`): timers, quadros e eventos do código gerado acabam junto com a partida.
  managedProjectRun: true,
  bootMethod: 'start',
  // "Reiniciar o jogo" continua LEVE no Mundo 3D: o jogador volta ao começo e as regras zeram,
  // mas o mundo (terreno, cidade, natureza) NÃO é reconstruído e o projeto NÃO roda de novo. O
  // contexto da execução segue o mesmo: os listeners e laços da partida continuam valendo.
  restartMethod: 'restart',
  // Pausa de quem hospeda (separada da pausa da criança): solta as teclas e congela o mundo.
  pauseMethod: 'pause',
  resumeMethod: 'resume',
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

export const CENA_VIVA_LIFECYCLE: RuntimeLifecycleContract = {
  target: 'cena-viva',
  extensionId: 'cena-viva',
  globalName: 'SZCenaViva',
  runMethod: 'runProject',
  // "Rodar de novo" no palco roda o projeto outra vez no MESMO documento: o contexto da partida
  // encerra os tempos e os avisos do código gerado antes de cada execução.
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
  ['cena-viva', CENA_VIVA_LIFECYCLE],
])

export function runtimeExtensionForGlobal(globalName: string): string | undefined {
  if (globalName === MULTIPLAYER_LIFECYCLE.globalName) return MULTIPLAYER_LIFECYCLE.extensionId
  for (const [extensionId, contract] of CONTRACT_BY_EXTENSION)
    if (contract.globalName === globalName) return extensionId
}

export function lifecycleContractForExtensions(
  extensions: readonly { extensionId: string }[],
): RuntimeLifecycleContract {
  const composition = inspectExtensionRoles(extensions.map((extension) => extension.extensionId))
  if (!composition.ok)
    throw new Error(
      `Extensões de runtime incompatíveis na IR: ${composition.diagnostics.map((item) => item.message).join(' ')}`,
    )
  const extensionId = composition.primaryId
  if (extensionId) {
    const contract = CONTRACT_BY_EXTENSION.get(extensionId)
    if (!contract) throw new Error(`Contrato de runtime ausente: ${extensionId}`)
    if (composition.multiplayer && !contract.managedProjectRun)
      throw new Error(
        'A integração Multiplayer deste motor ainda não oferece um contexto descartável de execução.',
      )
    return composition.multiplayer ? { ...contract, companions: [MULTIPLAYER_LIFECYCLE] } : contract
  }
  return CORE_LIFECYCLE
}

export function lifecycleContractForTarget(
  target: RuntimeLifecycleContract['target'],
): RuntimeLifecycleContract {
  if (target === 'core') return CORE_LIFECYCLE
  const contract = CONTRACT_BY_EXTENSION.get(target)
  if (!contract) throw new Error(`Contrato de runtime ausente: ${target}`)
  return contract
}
