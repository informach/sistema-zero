import type { PythonRaylibAppearance } from '../../pythonRaylibRuntimeBridge'

/**
 * Raylib 2D: a mesma partida de naves do Pygame Zero, na ordem de `rules.entities` (a chave
 * `kind`). O Raylib desenha o próprio personagem no WebGL dele e a camada nunca recebe as texturas
 * do jogo: a nave é o formato do collider, com a cor, o padrão e o nome da vaga.
 */
export const RAYLIB2D_APPEARANCE: readonly PythonRaylibAppearance[] = Object.freeze([
  { role: 'player' },
  { role: 'item', color: '#facc15', pattern: 'dots', label: 'Estrela' },
  { role: 'item', color: '#f97316', pattern: 'checks', label: 'Perigo' },
])

/**
 * Raylib 3D: o parque 3D (herói, plataforma, moeda, espinhos, chão, parede, bola e rampa). O
 * cenário sólido e parado (chão, paredes e a rampa, que nem tem formato de marcador) é desenhado
 * pelo jogo: a camada não pinta nada por cima dele.
 */
export const RAYLIB3D_DEFINITIONS: readonly string[] = Object.freeze([
  'hero',
  'platform',
  'coin',
  'spikes',
  'ground',
  'wall',
  'ball',
  'ramp',
])
export const RAYLIB3D_APPEARANCE: readonly PythonRaylibAppearance[] = Object.freeze([
  { role: 'player' },
  { role: 'item', color: '#a78bfa', pattern: 'stripes', label: 'Plataforma' },
  { role: 'item', color: '#e879f9', pattern: 'dots', label: 'Moeda' },
  { role: 'item', color: '#ef4444', pattern: 'checks', label: 'Espinhos' },
  { role: 'item', color: '#4ade80', scenery: true },
  { role: 'item', color: '#64748b', scenery: true },
  { role: 'item', color: '#fb923c', label: 'Bola' },
  { role: 'item', color: '#cbd5e1', scenery: true },
])
