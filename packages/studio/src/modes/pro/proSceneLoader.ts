/**
 * O carregador do cenário do Molda que a conversão para o Pro escreve antes do motor 3D
 * (`export/fileMap.ts` o põe em `public/sz-ext/molda-cenarios.js`; por ser módulo, a conversão o
 * move para `src/converted`). É da plataforma só quando é, byte a byte, o de hoje (o sha256 da
 * tabela `multiplayerCopies.generated.json`): aí ele não é regra do compilador (MP-36), não é uso do
 * Multiplayer e pode rodar antes do motor na partida. Leve: só a tabela, nunca o módulo das cenas.
 */
import { sha256Hex } from '@sistemazero/core/security/sha256'
import { PRO_MULTIPLAYER_COPIES } from './multiplayerDescriptor'

export const PRO_SCENE_LOADER_PATH = 'src/converted/sz-ext/molda-cenarios.js'

export function isIntactProSceneLoader(content: string): boolean {
  return PRO_MULTIPLAYER_COPIES.sceneLoader.includes(sha256Hex(new TextEncoder().encode(content)))
}
