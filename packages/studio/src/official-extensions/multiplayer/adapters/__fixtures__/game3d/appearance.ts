/**
 * A aparência aprovada do parque 3D, na ordem de `rules.entities` (a chave `kind` do catálogo):
 * herói, plataforma, moeda, espinhos, chão, parede, bola e rampa. Cores da identidade Kids: o
 * próprio herói em amarelo, os outros em azul.
 */
import type { Game3dReplicaAppearance } from '../../game3dRuntimeBridge'

export const OWN_HERO_COLOR = '#facc15'
export const OTHER_HERO_COLOR = '#38bdf8'

export const GAME_3D_APPEARANCE: readonly Game3dReplicaAppearance[] = Object.freeze([
  { color: OTHER_HERO_COLOR, ownColor: OWN_HERO_COLOR, followCamera: true },
  { color: '#a78bfa' },
  // Moeda em lilás: no Chromium o amarelo fica só para o próprio herói (conferência de pixel).
  { color: '#e879f9', model: 'moeda' },
  { color: '#ef4444' },
  { color: '#4ade80' },
  { color: '#64748b' },
  { color: '#fb923c' },
  { color: '#cbd5e1' },
])

/** Os índices de `kind`, pelo nome da definição. */
export const KIND = Object.freeze({
  hero: 0,
  platform: 1,
  coin: 2,
  spikes: 3,
  ground: 4,
  wall: 5,
  ball: 6,
  ramp: 7,
})
