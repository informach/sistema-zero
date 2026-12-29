import { cenaVivaPromptContext } from './cena-viva/ai'
import { gameTwoDPromptSummary } from './game-2d/aiSummary'
import { gameKitPromptSummary } from './game-2d-advanced/aiSummary'
import { gameThreeDPromptSummary } from './game-3d/aiSummary'
import { gameKit3DPromptContext } from './game-3d-advanced/ai'
import { GAME_EXTENSION_VISUAL_GUIDANCE } from './gameVisualPolicy'
import { multiplayerPromptContext } from './multiplayer/ai'
import { trainingGamePromptContext } from './training-game/ai'
import { world3DPromptContext } from './world-3d/ai'

// MP-52: a seção do Multiplayer de cada motor (o member-shell a junta ao Zappy do projeto).
export {
  getMultiplayerKnowledge,
  type KnowledgeSection,
  MULTIPLAYER_OFFICIAL_BLOCK_IDS,
  type MultiplayerKnowledgeCapabilities,
  type MultiplayerKnowledgeInput,
  multiplayerEngineOf,
} from './multiplayer/knowledge'

export interface ServerMechanicDocument {
  extension: string
  title: string
  content: string
}

/**
 * Manuais oficiais das extensões em formato server-safe. São strings estáticas:
 * este módulo não carrega Blockly, DOM, runtimes ou projetos de exemplo.
 */
const documents: readonly ServerMechanicDocument[] = [
  { extension: 'game-2d', title: 'Manual oficial — Jogo 2D', content: gameTwoDPromptSummary },
  {
    extension: 'game-2d-advanced',
    title: 'Manual oficial — Jogo 2D Avançado',
    content: gameKitPromptSummary,
  },
  { extension: 'game-3d', title: 'Manual oficial — Jogo 3D', content: gameThreeDPromptSummary },
  {
    extension: 'game-3d-advanced',
    title: 'Manual oficial — Jogo 3D Avançado',
    content: gameKit3DPromptContext,
  },
  { extension: 'world-3d', title: 'Manual oficial — Mundo 3D', content: world3DPromptContext },
  {
    extension: 'multiplayer',
    title: 'Manual oficial — Multiplayer (complemento)',
    content: multiplayerPromptContext,
  },
  {
    extension: 'jogo-de-treino',
    title: 'Manual oficial — Jogo de Treino',
    content: trainingGamePromptContext,
  },
  {
    extension: 'cena-viva',
    title: 'Manual oficial — Cena Viva',
    content: cenaVivaPromptContext,
  },
]

export const SERVER_MECHANIC_DOCUMENTS: readonly ServerMechanicDocument[] = documents.map(
  (document) => ({
    ...document,
    content: `${GAME_EXTENSION_VISUAL_GUIDANCE}\n\n${document.content}`,
  }),
)
