import type { MultiplayerErrorCode } from './errors'

export type { PublicationBinding, PublicationSpace } from './publication-binding'

export const MULTIPLAYER_ENGINE_LANGUAGES = {
  'game-2d': 'javascript',
  'game-2d-advanced': 'javascript',
  'game-3d': 'javascript',
  'game-3d-advanced': 'javascript',
  'world-3d': 'javascript',
  'python-turtle': 'python',
  'python-pgzero': 'python',
  'python-pygame': 'python',
  'python-raylib-2d': 'python',
  'python-raylib-3d': 'python',
} as const

export type EngineId = keyof typeof MULTIPLAYER_ENGINE_LANGUAGES

/**
 * Extensões principais do catálogo oficial que ainda não têm adaptador Multiplayer. Contam como a
 * única extensão principal do projeto; pedir Multiplayer nelas é recusado com o projeto preservado.
 */
export const PRIMARY_ONLY_EXTENSION_LANGUAGES = {
  'jogo-de-treino': 'javascript',
  'cena-viva': 'javascript',
} as const

export type PrimaryOnlyExtensionId = keyof typeof PRIMARY_ONLY_EXTENSION_LANGUAGES
export type PrimaryExtensionId = EngineId | PrimaryOnlyExtensionId

export const PRIMARY_EXTENSION_LANGUAGES: Readonly<
  Record<PrimaryExtensionId, 'javascript' | 'python'>
> = { ...MULTIPLAYER_ENGINE_LANGUAGES, ...PRIMARY_ONLY_EXTENSION_LANGUAGES }
export type MultiplayerLanguage = 'javascript' | 'python'
export type CompositionErrorCode = 'COMPOSITION_CONFLICT' | 'ADAPTER_UNSUPPORTED'

export interface CompositionDiagnostic {
  code: CompositionErrorCode
  path: string
  message: string
}

/** Seleção de autoria. Hashes só existem após resolver e verificar os artefatos. */
export interface EngineSelection {
  engineId: EngineId
  language: MultiplayerLanguage
  engineVersion: string
}

export interface EngineDescriptor extends EngineSelection {
  adapterVersion: string
  engineHash: string
  protocolVersion: 1
}

export interface CompositionCatalogEntry {
  id: string
  role: 'primary' | 'companion'
  language: MultiplayerLanguage | 'both'
  versions: readonly string[]
}

export interface MultiplayerAdapterSupport extends EngineSelection {
  adapterVersion: string
  protocolVersion: 1
}

export interface CompositionInput {
  language: MultiplayerLanguage
  extensions: readonly { id: string; version: string }[]
  catalog: readonly CompositionCatalogEntry[]
  adapters: readonly MultiplayerAdapterSupport[]
  /** Resolvido pelo inventário Pro confiável; não aceitar o campo cru do documento. */
  proEngine?: EngineSelection
}

export type CompositionResult =
  | { ok: true; primary: EngineSelection | null; multiplayer: boolean }
  | { ok: false; diagnostics: CompositionDiagnostic[] }

export type ExtensionRoleInspection =
  | { ok: true; primaryId: PrimaryExtensionId | null; multiplayer: boolean }
  | { ok: false; diagnostics: CompositionDiagnostic[] }

export type MultiplayerMode = 'cooperative' | 'turn-based' | 'competitive-action'
export type MultiplayerDimension = '2d' | '3d'
export type RoomStatus = 'reserved' | 'lobby' | 'running' | 'recovering' | 'draining' | 'closed'

export interface MultiplayerManifest {
  formatVersion: 1
  mode: MultiplayerMode
  enabledModes: readonly MultiplayerMode[]
  minimumPlayers: 2 | 3 | 4
  engine: EngineDescriptor
  rulesHash: string
  kernelHash: string
  protocolVersion: 1
  limitsVersion: 1
}

export interface PlayerInput {
  seq: number
  tick: number
  action: string
  values: readonly number[]
}

export interface RuleCommand {
  operationId: string
  expectedRevision: number
  action: string
  entityId: number | null
  values: readonly number[]
}

export interface MultiplayerDiagnostic {
  code: MultiplayerErrorCode
  path: string
  message: string
}

export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; diagnostics: MultiplayerDiagnostic[] }
