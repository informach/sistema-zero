/**
 * A aparência aprovada da arena 3D, na ordem de `rules.entities` (a chave `kind` do catálogo):
 * herói, bala, carrinho, plataforma, moeda, espinhos, chão e parede. Herói, bala, carrinho e moeda
 * usam os MOLDES da criança; o resto, as primitivas da forma das regras. Cores da identidade Kids:
 * o próprio jogador em amarelo, os outros em azul (no anel do dono e nas primitivas).
 */
import type { Game3dAdvancedReplicaAppearance } from '../../game3dAdvancedRuntimeBridge'
import { HERO_STATES } from './rules'

export const OWN_COLOR = '#facc15'
export const OTHER_COLOR = '#38bdf8'

export const GAME_3D_ADVANCED_APPEARANCE: readonly Game3dAdvancedReplicaAppearance[] =
  Object.freeze([
    {
      mold: 'heroi',
      color: OTHER_COLOR,
      ownColor: OWN_COLOR,
      marker: true,
      state: { field: 'field.estado', states: HERO_STATES },
      hit: 'field.vida',
      followCamera: true,
    },
    { mold: 'bala', color: '#fb7185' },
    { mold: 'carrinho', color: '#94a3b8', ownColor: OWN_COLOR, marker: true },
    { color: '#a78bfa' },
    { mold: 'moeda', color: '#e879f9' },
    { color: '#ef4444' },
    { color: '#4ade80' },
    { color: '#64748b' },
  ])

/** O texto de cada reação das regras: 0 = acerto instantâneo, 1 = bala. */
export const GAME_3D_ADVANCED_REACTIONS: readonly string[] = Object.freeze([
  'Acerto instantâneo!',
  'Acerto de bala!',
])
