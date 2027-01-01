import type { BlockLevel, ExampleExperience, ProjectAsset } from '#core'
import type { SZIRV2 } from '#ir'
import type { BlockDefinition } from '../blockly/blocks/types'
import type { ExtensionToolboxCategory } from './toolboxTypes'

/**
 * `microphone`: a extensão grava a voz da criança NO EDITOR (as falas gravadas da Cena Viva), só
 * quando o host libera; o documento da prévia nunca recebe o microfone.
 */
export type ExtensionPermission =
  | 'canvas'
  | 'keyboard'
  | 'mouse'
  | 'audio'
  | 'storage'
  | 'network'
  | 'microphone'

export interface ProjectRunScheduler {
  onFrame(callback: (deltaSeconds: number) => void): () => void
  everyFrames(frames: number, callback: () => void): () => void
  everySeconds(seconds: number, callback: () => void): () => void
  pause(): void
  resume(): void
  dispose(): void
}

/** Handles são números no iframe do navegador e objetos no ambiente Bun/Node. */
export type ProjectRunTimeoutHandle = number | ReturnType<typeof setTimeout>
export type ProjectRunIntervalHandle = number | ReturnType<typeof setInterval>

export interface ProjectRunContext {
  signal: AbortSignal
  scheduler: ProjectRunScheduler
  /** Executa um callback dentro da fronteira terminal da partida atual. */
  run<T>(callback: () => T): T | undefined
  /** Distingue o sinal interno de reinício de erros reais do projeto. */
  isControlSignal(error: unknown): boolean
  setTimeout(callback: () => void, delayMs: number): ProjectRunTimeoutHandle
  setInterval(callback: () => void, delayMs: number): ProjectRunIntervalHandle
  requestFrame(callback: FrameRequestCallback): number
  /**
   * Instala um handler de propriedade DOM (onclick/onload/onerror) que deixa de
   * executar e é removido quando a partida atual termina.
   */
  setEventHandler(
    target: object | null | undefined,
    property: string,
    callback: (event: Event) => unknown,
  ): void
  registerResource(dispose: () => void): void
  requestRestart(): void
}

export type ProjectLifecycleTarget =
  | 'core'
  | 'game-2d'
  | 'game-2d-advanced'
  | 'game-3d'
  | 'game-3d-advanced'
  | 'world-3d'
  | 'jogo-de-treino'
  | 'cena-viva'

/** Descreve como o gerador conversa com o adapter implementado no iframe. */
export interface RuntimeLifecycleContract {
  target: ProjectLifecycleTarget
  extensionId?: string
  globalName?: string
  runMethod?: string
  runId?: string
  /** A factory pode rodar novamente em memória e precisa descartar recursos web. */
  managedProjectRun?: boolean
  bootMethod?: string
  restartMethod?: string
  pauseMethod?: string
  resumeMethod?: string
  disposeMethod?: string
  companions?: readonly RuntimeCompanionLifecycleContract[]
}

/** Complemento não possui fábrica de palco, boot de motor ou controle de câmera. */
export interface RuntimeCompanionLifecycleContract {
  target: 'multiplayer'
  extensionId: 'multiplayer'
  globalName: string
  attachMethod: string
}

/**
 * Default do `minLevel` de extensão SEM classificação: `intermediario-3d` — o
 * degrau em que o legado `intermediario` normaliza. Preserva "aparecia quando o
 * intermediário antigo aparecia" para perfis legados e é CONSERVADOR para os
 * degraus novos (extensão nova não vaza p/ Inventor/Explorador sem opt-in).
 */
export const DEFAULT_EXTENSION_MIN_LEVEL: BlockLevel = 'intermediario-3d'

/** Degrau mínimo efetivo de uma extensão (fonte única — não use `?? '…'` inline). */
export function extensionMinLevel(ext: Pick<ExtensionDefinition, 'minLevel'>): BlockLevel {
  return ext.minLevel ?? DEFAULT_EXTENSION_MIN_LEVEL
}

export interface ExtensionManifest {
  /** Identificador único (kebab-case). Ex.: 'game-2d'. */
  id: string
  role?: 'primary' | 'companion'
  name: string
  version: string
  description: string
  category: string
  /** Sempre true; o catálogo do Sistema Zero só aceita extensões oficiais. */
  official: true
  /** Não-oficiais nunca aparecem; este flag é apenas auto-documentação. */
  enabledByDefault: boolean
  permissions: ExtensionPermission[]
  /**
   * Resumo em markdown disponível no carregamento inicial. Manuais extensos usam
   * `ExtensionDefinition.documentation`; o contexto da IA vive em `ai`.
   */
  docs: string
}

export type ExtensionExampleDifficulty = 'beginner' | 'intermediate' | 'advanced'

export interface ExtensionExample {
  /** Miniatura opcional carregada com a galeria da extensão. */
  cover?: string
  name: string
  experience: ExampleExperience
  description?: string
  /** Complexidade editorial para descoberta; não altera os blocos liberados. */
  difficulty?: ExtensionExampleDifficulty
  /** Conceitos pesquisáveis, em linguagem curta para criança/professor. */
  concepts?: readonly string[]
  /** Família do jogo (plataforma, corrida, RPG, quebra-cabeça…). */
  genre?: string
  /** Posição opcional num percurso recomendado; menor aparece primeiro. */
  recommendedOrder?: number
  /** Destaca o exemplo no percurso inicial da galeria. */
  featured?: boolean
  ir: SZIRV2
  /**
   * Assets embutidos que o exemplo precisa (ex.: um sprite pequeno do inimigo). Como
   * os assets de jogos reais são pesados, use SÓ imagens minúsculas geradas (ver o
   * `invadersStarfieldPng` do exemplo clássico). Vazio/ausente = exemplo sem asset.
   */
  assets?: ProjectAsset[]
}

/** Catálogo pesado de exemplos, carregado somente quando alguma UI o exibe. */
export interface ExtensionExamplesProvider {
  /** Quantidade disponível para metadados e estados vazios sem baixar o catálogo. */
  count: number
  /** Importa o chunk dos exemplos preservando a ordem editorial declarada. */
  load(): Promise<readonly ExtensionExample[]>
}

/** Manual completo carregado somente quando o usuário abre os detalhes. */
export interface ExtensionDocumentationProvider {
  load(): Promise<string>
}

export type { ExtensionToolboxCategory, ToolboxBlockInputs } from './toolboxTypes'

/**
 * O que o host sabe do projeto ao pedir o runtime (lote 14 do review 3D). Monte SEMPRE com
 * `extensionBootstrapContext` (`runtime.ts`): preview, capa, export e player têm de passar o
 * MESMO texto para o mesmo projeto, senão injetariam variantes diferentes.
 */
export interface ExtensionBootstrapContext {
  /** Todo o código do aluno que vai para o documento: index.html, script.js e os extras. */
  code: string
}

export type ExtensionRuntimeDefinition = {
  /** Contrato interno do ciclo de vida; obrigatório em toda extensão oficial. */
  lifecycle: RuntimeLifecycleContract | RuntimeCompanionLifecycleContract
  /** Módulos ESM exigidos pelo bootstrap. */
  esmImports?: Record<string, string>
  /**
   * Módulos ESM que só uma VARIANTE do bootstrap pede (chave = `bootstrapVariant`), somados aos
   * `esmImports`. Assim a variante leve não vira script de módulo nem abre o importmap à toa: a
   * Cena Viva só pede o three quando o projeto usa o palco 3D. Lido por `extensionEsmImports`.
   */
  esmImportsByVariant?: Readonly<Record<string, Record<string, string>>>
} & (
  | {
      /** Compatibilidade para fixtures/runtimes pequenos já residentes. */
      bootstrapScript: string
      loadBootstrapScript?: never
      bootstrapVariant?: never
    }
  | {
      /**
       * Importa o chunk pesado somente quando a extensão vai executar. Sem contexto (chamador
       * antigo, teste) devolve o runtime COMPLETO: é a variante segura.
       */
      bootstrapScript?: never
      loadBootstrapScript(context?: ExtensionBootstrapContext): Promise<string>
      /**
       * Chave curta da variante que `loadBootstrapScript(context)` devolve para este código.
       * `''` é a variante padrão, a MESMA de `loadBootstrapScript()` sem contexto. O host
       * memoiza por (runtime, chave): dois códigos com a mesma chave recebem o mesmo texto,
       * então a chave tem de decidir o texto sozinha. Sem a função, a extensão tem uma
       * variante só e o contexto não muda nada.
       */
      bootstrapVariant?(context: ExtensionBootstrapContext): string
    }
)

/**
 * Definição completa de uma extensão oficial — bundlada estaticamente.
 */
export interface ExtensionDefinition {
  manifest: ExtensionManifest
  /** Mantém manuais extensos fora do bundle inicial; `manifest.docs` é o resumo. */
  documentation?: ExtensionDocumentationProvider
  /** Provider assíncrono obrigatório; mantém IRs e assets fora do boot do Studio. */
  examples: ExtensionExamplesProvider
  /** Extensões oficiais que não podem coexistir no mesmo projeto. */
  conflictsWith?: readonly string[]
  /**
   * `unlisted`: fica no catálogo (blocos, conversão, projetos que já a usam) mas não é
   * oferecida na loja de extensões. Ausente = `listed`.
   */
  catalogVisibility?: 'listed' | 'unlisted'
  /**
   * Degrau mínimo de aprendizado para a categoria da extensão aparecer na paleta
   * (divulgação progressiva). Ausente ⇒ `DEFAULT_EXTENSION_MIN_LEVEL`. Use
   * `extensionMinLevel(ext)` nos call sites (nunca `?? '…'` inline).
   */
  minLevel?: BlockLevel
  blockly: {
    /** Block JSON definitions (compatíveis com defineBlocksWithJsonArray). */
    blocks: BlockDefinition[]
    toolboxCategory: ExtensionToolboxCategory
  }
  runtime: ExtensionRuntimeDefinition
  ai?: {
    /** Manual completo, disponível para operações especializadas/retrieval. */
    promptContext?: string
    /** Resumo operacional enviado em toda chamada; evita pagar o manual inteiro. */
    promptSummary?: string
    /** Carrega o manual completo somente quando uma operação especializada pedir. */
    loadPromptContext?: () => Promise<string>
  }
}
