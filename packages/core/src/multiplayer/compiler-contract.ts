import type { RulesArtifact } from './rule-bindings.generated'
import type { MultiplayerDiagnostic, MultiplayerManifest } from './types'

export const MULTIPLAYER_COMPILER_VERSION = '1.0.0'
export const MULTIPLAYER_AUTHORING_VERSION = '1.0.0'
/** Stable authoring IDs. These describe one companion, never additional extensions. */
export const MULTIPLAYER_OPERATIONS = {
  when_started: 'presentation-event',
  when_player_joined: 'presentation-event',
  when_player_left: 'presentation-event',
  my_player: 'expression',
  player_count: 'expression',
  for_each_player: 'effect',
  is_connected: 'expression',
  bind_player: 'effect',
  spawn_shared: 'effect',
  define_shared: 'declaration',
  set_shared: 'effect',
  shared_value: 'expression',
  when_shared_changed: 'presentation-event',
  request_action: 'request',
  define_action_rule: 'declaration',
  set_team: 'effect',
  team_score: 'expression',
  set_team_score: 'effect',
  define_objective: 'declaration',
  when_objective_completed: 'presentation-event',
  start_round: 'effect',
  current_player: 'expression',
  is_my_turn: 'expression',
  submit_turn: 'request',
  pass_turn: 'effect',
  end_round: 'effect',
  use_player_controls: 'effect',
  follow_player: 'presentation',
  confirm_point: 'effect',
  round_result: 'presentation',
  declare_winner: 'effect',
} as const
export type MultiplayerOperationName = keyof typeof MULTIPLAYER_OPERATIONS
/** Local attachment/enumeration sends control intent or reads confirmation, never changes authority. */
export const MULTIPLAYER_LOCAL_BRIDGE_OPERATIONS: readonly MultiplayerOperationName[] = [
  'for_each_player',
  'bind_player',
  'use_player_controls',
]
export type MultiplayerBlockId = `multiplayer_${MultiplayerOperationName}`
export interface MultiplayerSourceLocation {
  path: string
  /** UTF-16 offsets into the captured exact source, end exclusive. */
  start: number
  end: number
}
export interface MultiplayerSourceMapping extends MultiplayerSourceLocation {
  rulePath: string | null
  blockId: MultiplayerBlockId | null
}
export interface MultiplayerCompilationEvidence {
  version: 1
  compilerVersion: string
  /** Includes presentation, all files, dependencies and project material declarations. */
  projectHash: string
  sourceMapHash: string
  manifestHash: string
}
export type MultiplayerCompileResult =
  | {
      ok: true
      rules: RulesArtifact
      manifest: MultiplayerManifest
      sourceMap: readonly MultiplayerSourceMapping[]
      evidence: MultiplayerCompilationEvidence
      diagnostics: readonly []
    }
  | {
      ok: false
      diagnostics: readonly (MultiplayerDiagnostic & { location?: MultiplayerSourceLocation })[]
    }
