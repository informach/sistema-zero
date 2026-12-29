/**
 * A tabela dos motores que a prévia Multiplayer já roda com o programa real da criança (Etapa 3).
 * Cada linha baixa só o seu módulo (bootstrap empacotado e variante do runtime). Um motor novo
 * entra aqui, no gerador do bootstrap (`scripts/gen-multiplayer-bootstrap.ts`) e no laboratório
 * (`editorHost/labInputs.ts`), com a sua porta nativa.
 */
import type { JavaScriptClassicResources } from '../../../runtime/javascript/classicDocument'
import type { MultiplayerPreviewEngine } from './enginePrelude'
import type { Game2dMultiplayerPreludeData } from './game2dBootstrap'

export type MultiplayerPreviewEngineId =
  | 'game-2d'
  | 'game-2d-advanced'
  | 'game-3d'
  | 'game-3d-advanced'
  | 'world-3d'

export type PrepareEngineMultiplayerResources = (
  resources: JavaScriptClassicResources,
  extensionIds: readonly string[],
  data: Game2dMultiplayerPreludeData,
) => JavaScriptClassicResources

const LOADERS: Readonly<
  Record<MultiplayerPreviewEngineId, () => Promise<PrepareEngineMultiplayerResources>>
> = Object.freeze({
  'game-2d': async () => (await import('./game2dPrelude')).prepareGame2dMultiplayerResources,
  'game-2d-advanced': async () =>
    (await import('./gameKitPrelude')).prepareGameKitMultiplayerResources,
  'game-3d': async () => (await import('./game3dPrelude')).prepareGame3dMultiplayerResources,
  'game-3d-advanced': async () =>
    (await import('./gameKit3DPrelude')).prepareGameKit3DMultiplayerResources,
  'world-3d': async () => (await import('./world3dPrelude')).prepareWorld3dMultiplayerResources,
})

/**
 * Como cada motor carrega (ver `MultiplayerPreviewEngine.loading`). Fonte única: a linha de cada
 * motor lê daqui.
 */
export const MULTIPLAYER_PREVIEW_LOADING: Readonly<
  Record<MultiplayerPreviewEngineId, 'classic' | 'module'>
> = Object.freeze({
  'game-2d': 'classic',
  'game-2d-advanced': 'classic',
  'game-3d': 'module',
  'game-3d-advanced': 'module',
  'world-3d': 'module',
})

/**
 * A página da criança (index.html e os extras em HTML) roda código ao ser lida: um `<script>` ou
 * um atributo de evento (`onerror`, `onload`…). Num motor em módulo, esse código rodaria entre o
 * início preparado e a entrega da porta pelo motor, com o registrador da partida ainda aberto e os
 * intrínsecos do motor ainda não presos; por isso a partida desses motores recusa a página assim.
 */
export function pageRunsCodeWhileParsing(
  index: unknown,
  extras: readonly { language?: string; content?: unknown }[] = [],
): boolean {
  const executable = /<script\b|\son[a-z]+\s*=/i
  // O gerador e o projeto em branco terminam o corpo com esta referência. splitHtml
  // (preview/bootstrap) a retira antes de inserir o programa uma única vez, depois
  // do motor. A exceção não vale no head, em páginas extras ou com outros atributos.
  if (typeof index === 'string') {
    const marker = /<script src="script\.js"><\/script>\s*<\/body>\s*<\/html>\s*$/.exec(index)
    const before = marker ? index.slice(0, marker.index) : index
    if (executable.test(before)) return true
    if (marker && (!before.includes('<body>') || /<\/body>|<\/html>/i.test(before))) return true
  }
  return extras.some(
    (file) =>
      file.language === 'html' && typeof file.content === 'string' && executable.test(file.content),
  )
}

export function isMultiplayerPreviewEngine(id: unknown): id is MultiplayerPreviewEngineId {
  return typeof id === 'string' && Object.hasOwn(LOADERS, id)
}

export function loadEngineMultiplayerPrelude(
  engineId: MultiplayerPreviewEngineId,
): Promise<PrepareEngineMultiplayerResources> {
  return LOADERS[engineId]()
}

const ENGINES: Readonly<
  Record<MultiplayerPreviewEngineId, () => Promise<MultiplayerPreviewEngine>>
> = Object.freeze({
  'game-2d': async () => (await import('./game2dPrelude')).GAME_2D_PREVIEW_ENGINE,
  'game-2d-advanced': async () =>
    (await import('./gameKitPrelude')).GAME_2D_ADVANCED_PREVIEW_ENGINE,
  'game-3d': async () => (await import('./game3dPrelude')).GAME_3D_PREVIEW_ENGINE,
  'game-3d-advanced': async () => (await import('./gameKit3DPrelude')).GAME_KIT_3D_PREVIEW_ENGINE,
  'world-3d': async () => (await import('./world3dPrelude')).WORLD_3D_PREVIEW_ENGINE,
})

/**
 * A linha inteira do motor (a variante com a porta nativa e o bootstrap empacotado), baixada sob
 * demanda: o documento da partida do Pro troca as cópias da árvore por ela (MP-50).
 */
export function loadMultiplayerPreviewEngine(
  engineId: MultiplayerPreviewEngineId,
): Promise<MultiplayerPreviewEngine> {
  return ENGINES[engineId]()
}
