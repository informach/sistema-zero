/**
 * A aparência aprovada da partida na floresta (MP-38), na ordem das definições das regras (a chave
 * `kind`). Vem do projeto, nunca do jogador.
 */
import type { World3dReplicaAppearance, World3dTool } from '../../world3dRuntimeBridge'
import { AVATAR_STATES } from './rules'

export const WORLD_3D_APPEARANCE: readonly World3dReplicaAppearance[] = Object.freeze([
  {
    avatar: true,
    color: '#38bdf8',
    ownColor: '#facc15',
    marker: true,
    state: { field: 'field.estado', states: AVATAR_STATES },
    hit: 'field.vida',
    followCamera: true,
  },
  { color: '#a855f7' },
  { color: '#78716c' },
  { color: '#ef4444' },
  { color: '#22c55e' },
])

/** As ferramentas pessoais: 1 quebra a pedra solta perto, 2 finca uma bandeira. */
export const WORLD_3D_TOOLS: readonly World3dTool[] = Object.freeze([
  { label: 'Picareta', action: 'quebrar' },
  { label: 'Bandeira', action: 'bandeira' },
])
