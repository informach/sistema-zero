import type { PythonPgzeroAppearance } from '../../pythonPgzeroRuntimeBridge'

/**
 * Aparência aprovada de cada definição, na ordem de `rules.entities` (a chave `kind`). A nave usa a
 * imagem do jogo da criança, se ela já a carregou; o tamanho é sempre o do collider.
 */
export const PGZERO_APPEARANCE: readonly PythonPgzeroAppearance[] = Object.freeze([
  { role: 'player', image: 'images/nave.png' },
  { role: 'item', color: '#facc15', pattern: 'dots', label: 'Estrela' },
  { role: 'item', color: '#f97316', pattern: 'checks', label: 'Perigo' },
])

export const PGZERO_DEFINITIONS = Object.freeze(['nave', 'estrela', 'perigo'])

export const PGZERO_TEAMS = Object.freeze({
  familia: 'Família',
  p1: 'Jogador 1',
  p2: 'Jogador 2',
  p3: 'Jogador 3',
  p4: 'Jogador 4',
})

export const PGZERO_PRIVATE_FIELD = Object.freeze({ id: 'ficha', label: 'Sua ficha' })
